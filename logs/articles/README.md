# Logs articles (content + images)

Add and edit posts here. Read [STYLE.md](./STYLE.md) before writing. Built pages (`logs/1/index.html`, etc.) load markdown from this folder.

## Layout

```text
logs/articles/
  README.md          ← you are here
  1/
    article.md       ← body (Markdown)
    images/          ← optional: screenshots, diagrams (any filename)
  2/
    article.md
    images/
```

- **One folder per numeric post id** — the id must match `id` in `src/data/logPosts.js` and the URL `/logs/{id}/`.
- **Body file** must be named exactly `article.md`. At build time it becomes its own small JS chunk, loaded only by its own page, and its text is written into the page's HTML.
- **Images** live under `images/`. In markdown, reference them with a **relative** path so URLs rewrite correctly:

```markdown
![Architecture sketch](./images/architecture.png)
```

That becomes `/logs/articles/1/images/architecture.png` in the browser.

## Checklist when publishing a new story

1. Add metadata in `src/data/logPosts.js` (`id`, `status: 'published'`, title, excerpt, `section`, `tags`, `lastmod`, …). `section` is one of AI, Developer Culture, Web Engineering, Ownership.
2. Create `logs/articles/{id}/article.md` (and `images/` if needed).
3. Copy `logs/1/index.html` → `logs/{id}/index.html` and edit `<title>`, description, canonical, Open Graph and the JSON-LD block. Use `/logs/articles/{id}/images/og.jpg` as the share image; the build always creates it.
4. Title image: save it as `logs/articles/{id}/images/hero.png` (1672×941). The build makes `hero.avif` and a small `hero-836.avif`, shows them on the listing and the article, and makes the share image from it. Afterwards you can delete the PNG to keep the repo small. Describe the picture in `imageAlt` in `logPosts.js`. Without one, the title itself is the cover.
5. Rebuild (`npm run build`). Vite picks up new article HTML entries from published ids; images are copied into `dist/logs/articles/{id}/images/`.

Long-form UI appears automatically when `article.md` exists for that id.
