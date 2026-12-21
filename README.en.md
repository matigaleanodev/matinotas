<p align="center">
  <img src="src/assets/brand/favicon.svg" alt="" width="72" height="72">
</p>

<h1 align="center">Matinotas</h1>

<p align="center">
  Ideas, projects and other things worth a closer look.<br>
  <a href="https://notas.matiasgaleano.dev"><strong>notas.matiasgaleano.dev</strong></a>
</p>

<p align="center">
  <a href="README.md">Español</a> · <strong>English</strong>
</p>

![Matinotas home page: the name in large type with its underline, a sticky note and the featured note on cream-colored paper](docs/imagenes/portada.jpg)

## What this is

Matinotas is my notebook. It's where the things that keep going around in my head end up: a project before it's finished, something I learned by throwing away a design, an idea that came up on a walk.

It isn't a tutorial blog, and you don't need to know how to code to read it. I wanted a place to tell how things get thought through, with the handwriting, arrows and scribbled margins a real notebook would have.

The notes are written in Spanish. If you want to read them, [start here](https://notas.matiasgaleano.dev). If you want to see how it's made, keep scrolling.

## What you'll find

- A home page with featured and recent notes, and a list with all of them.
- Reading pages that adapt to phones, tablets and desktops.
- Drawings, sticky notes, underlines and screenshots annotated by hand.
- Motion that follows the reading and turns off when your system asks for less movement. Without JavaScript, the content reads just the same.
- An [RSS](https://notas.matiasgaleano.dev/rss.xml) feed and tidy previews when you share a link.
- No accounts, cookies or analytics.

![A reading page: a screenshot of a discarded home page, with three handwritten annotations and arrows pointing out what changed](docs/imagenes/lectura.jpg)

## How it's made

[Astro](https://astro.build) generates a fully static site. The rest is TypeScript, [Tailwind CSS](https://tailwindcss.com) and [GSAP](https://gsap.com) for motion, with [Vitest](https://vitest.dev) and [Playwright](https://playwright.dev) making sure nothing breaks. It's published on [Cloudflare Workers](https://developers.cloudflare.com/workers/static-assets/) as a static-assets-only site: no server, no database and no code running on each visit.

```mermaid
flowchart LR
  nota["Markdown note<br/>with its resources"] --> astro["Astro<br/>validates and builds"]
  astro --> dist["Static site"]
  dist --> worker["Cloudflare Workers"]
  worker --> sitio(["notas.matiasgaleano.dev"])
  gha["GitHub Actions"] -. "validates every PR<br/>and publishes from main" .-> worker

  classDef papel fill:#f4f0e6,stroke:#77243b,color:#25211e
  classDef destino fill:#77243b,stroke:#77243b,color:#f4f0e6
  class nota,astro,dist,worker,gha papel
  class sitio destino
```

How I got to Astro and why design came first is in [this post on my blog](https://matiasgaleano.dev/blog/disenar-primero-programar-despues-mi-experiencia-con-astro) (in Spanish).

## Running it locally

You need the Node version set in [`.nvmrc`](.nvmrc).

```sh
git clone https://github.com/matigaleanodev/matinotas.git
cd matinotas
npm ci
npm run dev
```

The site runs at `http://localhost:4321`.

| Command                  | What it does                                            |
| ------------------------ | ------------------------------------------------------- |
| `npm run dev`            | Development, with draft previews under `/verificacion/` |
| `npm run build`          | Builds the site into `dist/`                            |
| `npm run preview`        | Serves that build                                       |
| `npm run preview:worker` | Serves it as in production, with its headers            |
| `npm run lint`           | Lints the code                                          |
| `npm run format`         | Applies formatting (`format:check` only checks it)      |
| `npm run check`          | Types, schemas and content                              |
| `npm test`               | Unit tests (`test:coverage` adds coverage)              |
| `npm run test:e2e`       | Builds the site and tests it in a browser               |

Before the first `test:e2e` run, install the browser with `npx playwright install chromium` (on Linux, add `--with-deps` if libraries are missing).

## How a note is written

Each note is a Markdown file in `src/content/notas/`. Its frontmatter holds its data (title, date, status) and the graphic resources it uses; in the body, a line like `[[recurso:la-caminata]]` marks where each one goes, and `==like this==` underlines a phrase.

The resources are a closed set of pieces: images with annotations and arrows, sticky notes, highlighted quotes, hand-drawn sketches and compositions. The note picks which ones to use and what they say; how they look and move is up to the site. That way every page can be different and still feel like the same notebook. Only what is marked as published reaches the site.

For the details (in Spanish): [content guide](docs/contenido.md), [editorial architecture](docs/arquitectura-editorial.md) and [production](docs/produccion.md). Contribution rules are in [AGENTS.md](AGENTS.md).

## Authorship and licenses

The texts, drawings, screenshots and code of Matinotas belong to Matías Galeano. The repository does not declare a reuse license.

The Instrument Serif and Caveat typefaces are distributed under the [SIL Open Font License 1.1](src/assets/fonts/), and GSAP under its [standard license](https://gsap.com/community/standard-license/).

---

<p align="center">
  Made by <strong>Matías Galeano</strong><br>
  <a href="https://matiasgaleano.dev">Portfolio</a> ·
  <a href="https://github.com/matigaleanodev">GitHub</a> ·
  <a href="https://www.linkedin.com/in/matigaleanodev/">LinkedIn</a>
</p>
