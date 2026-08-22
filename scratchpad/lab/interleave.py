#!/usr/bin/env python3
"""
Run an interleaved multi-session transaction scenario against Postgres and
capture exactly what happens -- including statements that block on locks and
statements that fail with serialization errors.

Scenario file format:
    # comment
    !setup  SQL...                 -- run on a throwaway admin connection first
    T1| BEGIN;
    T1| SELECT balance FROM accounts WHERE id=1;
    T2| UPDATE accounts SET balance=700 WHERE id=1;
    !final  SELECT * FROM accounts ORDER BY id;

    T1@REPEATABLE READ| BEGIN;     -- set a session's isolation level on first use

Blocked statements are detected out-of-band via pg_stat_activity/pg_blocking_pids
from an independent admin connection -- never by parsing client output. A blocked
statement stays pending; when a later statement unblocks it, its result is
reported at the point it actually completed.
"""
import re, sys, threading, queue, time
import psycopg

DSN = "host=localhost port=5439 user=postgres password=lab dbname=lab"


class Session:
    def __init__(self, name, isolation=None):
        self.name, self.isolation = name, isolation
        self.cmd, self.res = queue.Queue(), queue.Queue()
        self.pid = None
        self.pending = None          # sql that is currently blocked
        self.ready = threading.Event()
        self.t = threading.Thread(target=self._run, daemon=True)
        self.t.start()
        self.ready.wait(10)

    def _run(self):
        conn = psycopg.connect(DSN, autocommit=True)
        with conn.cursor() as c:
            c.execute("select pg_backend_pid()")
            self.pid = c.fetchone()[0]
            c.execute("select set_config('application_name', %s, false)", (f"ilv_{self.name}",))
            if self.isolation:
                c.execute(f"set session characteristics as transaction isolation level {self.isolation}")
        self.ready.set()
        while True:
            sql = self.cmd.get()
            if sql is None:
                break
            try:
                with conn.cursor() as c:
                    c.execute(sql)
                    rows = c.fetchall() if c.description else None
                    cols = [d.name for d in c.description] if c.description else None
                    self.res.put(("ok", rows, cols, c.statusmessage))
            except Exception as e:
                self.res.put(("err", None, None, f"{type(e).__name__}: {e}".strip()))
        conn.close()

    def send(self, sql):
        self.cmd.put(sql)

    def collect(self, timeout):
        try:
            return self.res.get(timeout=timeout)
        except queue.Empty:
            return None


def fmt(result, indent="        "):
    kind, rows, cols, status = result
    out = []
    if kind == "err":
        out.append(f"{indent}!! {status}")
        return out
    if rows is not None and cols:
        w = [max(len(str(c)), *(len(str(r[i])) for r in rows)) if rows else len(str(c))
             for i, c in enumerate(cols)]
        out.append(indent + " | ".join(str(c).ljust(w[i]) for i, c in enumerate(cols)))
        out.append(indent + "-+-".join("-" * x for x in w))
        for r in rows:
            out.append(indent + " | ".join(str(v).ljust(w[i]) for i, v in enumerate(r)))
        out.append(f"{indent}({len(rows)} row{'s' if len(rows)!=1 else ''})")
    elif status:
        out.append(f"{indent}-- {status}")
    return out


def main(path):
    admin = psycopg.connect(DSN, autocommit=True)

    def blocked_by(pid):
        with admin.cursor() as c:
            c.execute("""select wait_event_type, wait_event, pg_blocking_pids(pid)
                         from pg_stat_activity where pid=%s""", (pid,))
            r = c.fetchone()
        return r if r and r[0] == "Lock" else None

    lines = [l.rstrip("\n") for l in open(path)
             if l.strip() and not l.strip().startswith("#")]

    sessions, order, final_sql = {}, [], None
    script = []
    for l in lines:
        if l.startswith("!setup"):
            with admin.cursor() as c:
                c.execute(l[len("!setup"):].strip())
            continue
        if l.startswith("!final"):
            final_sql = l[len("!final"):].strip()
            continue
        head, sql = l.split("|", 1)
        head, sql = head.strip(), sql.strip()
        iso = None
        if "@" in head:
            head, iso = head.split("@", 1)
            head, iso = head.strip(), iso.strip()
        if head not in sessions:
            sessions[head] = Session(head, iso)
            order.append(head)
        script.append((head, sql))

    print("=" * 72)
    print(f"  {path}")
    with admin.cursor() as c:
        c.execute("show server_version")
        print(f"  PostgreSQL {c.fetchone()[0]}   sessions: {', '.join(order)}")
    print("=" * 72)

    def drain_pending(exclude=None):
        """report any previously-blocked session that has now completed"""
        for nm, s in sessions.items():
            if s.pending is None or nm == exclude:
                continue
            r = s.collect(0.4)
            if r is not None:
                print(f"        >> [{nm}] unblocked: {s.pending}")
                for line in fmt(r):
                    print(line)
                s.pending = None

    for name, sql in script:
        s = sessions[name]
        if s.pending:
            print(f"\n  [{name}] {sql}")
            print(f"        !! skipped -- session still blocked on: {s.pending}")
            continue
        s.send(sql)
        r = s.collect(1.0)
        print(f"\n  [{name}] {sql}")
        if r is None:
            time.sleep(0.3)
            b = blocked_by(s.pid)
            if b:
                print(f"        >> BLOCKED  wait={b[0]}/{b[1]}  blocked_by_pid={b[2]}")
            else:
                print("        >> still running...")
            s.pending = sql
        else:
            for line in fmt(r):
                print(line)
        drain_pending(exclude=name)

    time.sleep(0.4)
    drain_pending()

    if final_sql:
        print("\n  --- final state ---")
        with admin.cursor() as c:
            c.execute(final_sql)
            rows, cols = c.fetchall(), [d.name for d in c.description]
        for line in fmt(("ok", rows, cols, None), indent="  "):
            print(line)


if __name__ == "__main__":
    main(sys.argv[1])
