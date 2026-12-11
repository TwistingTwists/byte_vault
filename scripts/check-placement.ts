#!/usr/bin/env bun
/**
 * Placement guard for Byte Vault content.
 *
 * The site has two blog instances that share almost everything:
 *   blog/   -> routeBasePath "/"      long-form posts, tags from blog/tags.yml
 *   daily/  -> routeBasePath "/daily" short dated notes, tags from daily/tags.yml
 *
 * Because a file in the wrong folder still builds, the mistake only shows up as a
 * missing route later. This check fails the build instead, on the namespace rules:
 *
 *   1. A tag that exists only in the *other* namespace means the file is in the
 *      wrong folder ("til" is a daily-notes tag; "dist-sys" is a blog tag).
 *      Inline tags are allowed here, so an undefined tag is not an error.
 *   2. Daily notes must be named YYYY-MM-DD-slug.md and their date prefix must
 *      match the `date:` field, so a copied template cannot keep yesterday's date.
 *   3. Required daily front matter: title, date, authors.
 *
 * Run: bun scripts/check-placement.ts   (also run by the deploy workflow)
 */

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = join(import.meta.dir, "..");

type Section = {
  name: string;
  dir: string;
  tagsFile: string;
  /** Extension the section's files use, and whether the extension is required. */
  ext: string;
  requireDatePrefix: boolean;
};

const SECTIONS: Section[] = [
  { name: "blog", dir: join(ROOT, "blog"), tagsFile: join(ROOT, "blog/tags.yml"), ext: ".mdx", requireDatePrefix: false },
  { name: "daily", dir: join(ROOT, "daily"), tagsFile: join(ROOT, "daily/tags.yml"), ext: ".md", requireDatePrefix: true },
];

const BLOG = SECTIONS[0];
const DAILY = SECTIONS[1];

const errors: string[] = [];
const rel = (p: string) => relative(ROOT, p);

/** Top-level keys of a flat YAML mapping. Enough for tags.yml and front matter. */
function parseTopLevelYaml(text: string): Map<string, string[]> {
  const map = new Map<string, string[]>();
  let current: string | null = null;
  for (const raw of text.split("\n")) {
    if (!raw.trim() || raw.trimStart().startsWith("#")) continue;
    const top = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(raw);
    if (top) {
      current = top[1];
      if (!map.has(current)) map.set(current, []);
      // Inline value: `tags: [til, lean]` or `tags: note`
      const inline = top[2].trim();
      if (inline && !inline.startsWith("#")) map.get(current)!.push(...splitInline(inline));
      continue;
    }
    const item = /^\s*-\s*(.+)$/.exec(raw);
    if (item && current) {
      map.get(current)!.push(item[1].trim().replace(/^["']|["']$/g, ""));
    }
  }
  return map;
}

function splitInline(value: string): string[] {
  const bracketed = /^\[(.*)\]$/.exec(value);
  const body = bracketed ? bracketed[1] : value;
  return body
    .split(",")
    .map((s) => s.trim().replace(/^["']|["']$/g, ""))
    .filter(Boolean);
}

/** Front matter of a post, or null when the file has none. */
function frontMatter(text: string): string | null {
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  return match ? match[1] : null;
}

function tagsOf(section: Section): Set<string> {
  const text = readFileSync(section.tagsFile, "utf8");
  return new Set(parseTopLevelYaml(text).keys());
}

function filesIn(section: Section): string[] {
  try {
    statSync(section.dir);
  } catch {
    return [];
  }
  return readdirSync(section.dir)
    .filter((f) => /\.mdx?$/.test(f) && !f.startsWith("_"))
    .map((f) => join(section.dir, f))
    .sort();
}

const tagsBySection = new Map(SECTIONS.map((s) => [s.name, tagsOf(s)]));

function checkFile(section: Section, file: string) {
  const name = rel(file);
  const fm = frontMatter(readFileSync(file, "utf8"));
  if (!fm) {
    errors.push(`${name}: missing front matter`);
    return;
  }
  const meta = parseTopLevelYaml(fm);
  const tags = meta.get("tags") ?? [];
  const other = section.name === "blog" ? DAILY : BLOG;
  const ownTags = tagsBySection.get(section.name)!;
  const otherTags = tagsBySection.get(other.name)!;

  // 1: tag namespace. An undefined tag is fine (inline tags are used here); a tag
  // owned by the other section is not, because it means the file is misplaced.
  for (const tag of tags) {
    if (ownTags.has(tag) || !otherTags.has(tag)) continue;
    errors.push(
      `${name}: tag "${tag}" is defined only in ${rel(other.tagsFile)}, so this file ` +
        `belongs under ${other.name}/. Move it, or retag it for ${section.name}/.`,
    );
  }

  // 2 and 3: daily-note shape.
  if (section.requireDatePrefix) {
    const base = name.split("/").pop()!;
    const match = /^(\d{4}-\d{2}-\d{2})-[a-z0-9-]+\.mdx?$/.exec(base);
    if (!match) {
      errors.push(`${name}: daily notes must be named YYYY-MM-DD-short-slug.md`);
    } else {
      const date = meta.get("date")?.[0];
      if (!date) {
        errors.push(`${name}: missing front matter "date"`);
      } else if (!date.startsWith(match[1])) {
        errors.push(
          `${name}: filename date ${match[1]} does not match front matter date ${date.slice(0, 10)}`,
        );
      }
    }
    for (const key of ["title", "authors"]) {
      if (!meta.get(key)?.length) errors.push(`${name}: missing front matter "${key}"`);
    }
  }
}

for (const section of SECTIONS) {
  for (const file of filesIn(section)) checkFile(section, file);
}

if (errors.length) {
  console.error(`Placement check failed (${errors.length}):\n`);
  for (const e of errors) console.error(`  ✗ ${e}`);
  console.error("\nFix the folder or the tag, then run: bun scripts/check-placement.ts");
  process.exit(1);
}

console.log(
  `Placement check passed: ${filesIn(BLOG).length} blog posts, ${filesIn(DAILY).length} daily notes.`,
);
