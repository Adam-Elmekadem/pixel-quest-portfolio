# Pixel Quest

A playable 2D pixel-art portfolio for **Adam Elmekadem**, full-stack developer and graphic designer.
Walk through each level to discover the About, Experience and Skills chapters. Recruiters can skip the game:
the **CV** and **Contact** buttons are always visible in the top right corner.

## Stack

- [Phaser 4](https://phaser.io) with arcade physics
- TypeScript + Vite
- Plain HTML/CSS overlay panels for all long text (selectable, screen-reader friendly)

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type check + production build into dist/
npm run preview
```

## Editing portfolio content

All portfolio text lives in JSON, so it can change without touching game code:

| File | What it holds |
| --- | --- |
| `src/content/data/profile.json` | Name, title, bio, stats, contact links, CV link, languages |
| `src/content/data/experience.json` | Timeline entries (`start`/`end` as `YYYY` or `YYYY-MM-DD`, `end: null` = present) |
| `src/content/data/skills.json` | Skill groups; `usedIn` lists the project ids where each skill was used |
| `src/content/data/projects.json` | Projects for the upcoming Gallery level |
| `public/cv/Adam_Elmekadem_CV.pdf` | The downloadable CV |

Types and helpers are in `src/content/index.ts`.

## Deploy

Netlify builds the site with `npm run build` and publishes `dist/` (see `netlify.toml`).
GitHub Actions runs the type check and build on every push and pull request.

## Roadmap

Phase 0 (this): repo, Phaser 4, JSON content, CV download, CI, deploy.
Next: title screen with a "View portfolio" fast path, a hub, and hand-built Tiled levels.
