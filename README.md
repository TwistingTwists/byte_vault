# Website

This website is built using [Docusaurus](https://docusaurus.io/), a modern static website generator.

### Installation

```
$ bun install
```

### Local Development

```
$ bun run start
```

This command starts a local development server and opens up a browser window. Most changes are reflected live without having to restart the server.

### Build

```
$ bun run build
```

This command generates static content into the `build` directory and can be served using any static contents hosting service.

### Publish a daily note

Publish a note each day. There is no minimum length, and several notes on the same day are welcome.

1. Copy `daily/_TEMPLATE.md` to `daily/YYYY-MM-DD-short-slug.md` using today's date and a unique slug.
2. Set the title, date, and tags. Remove the instruction comment and write the note.
3. For longer notes, keep the opening paragraphs above `<!-- truncate -->` and put the details below it. The daily index shows the preview and a "Read more" link. For short notes, remove the marker to show the whole note.
4. Run `bun run start` and check `/byte_vault/daily` and the full note page.
5. Run `bun run build`, then commit and push to `main`. GitHub Actions builds and publishes the site to GitHub Pages.

### Deployment

Using SSH:

```
$ USE_SSH=true bun run deploy
```

Not using SSH:

```
$ GIT_USER=<Your GitHub username> bun run deploy
```

If you are using GitHub pages for hosting, this command is a convenient way to build the website and push to the `gh-pages` branch.
