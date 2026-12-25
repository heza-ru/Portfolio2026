/**
 * Each `logs/articles/{id}/article.md` is its own chunk, so a page downloads only its own text.
 * Await loadArticle(id) before rendering; getArticleMarkdown then reads it synchronously, which
 * keeps the first client render identical to the prerendered HTML.
 * Images are not imported here — keep them in `logs/articles/{id}/images/` (see README there).
 */

const modules = import.meta.glob('../../logs/articles/*/article.md', {
    query: '?raw',
    import: 'default',
})

const byId = {}

export async function loadArticle(postId) {
    byId[postId] ??= await modules[`../../logs/articles/${postId}/article.md`]?.()
}

export function getArticleMarkdown(postId) {
    return byId[postId] ?? null
}

/** Turn `./images/foo.png` into site-root URLs for the browser. */
export function rewriteRelativeMediaPaths(markdown, postId) {
    return String(markdown)
        .replace(/\]\(\.\/images\//g, `](/logs/articles/${postId}/images/`)
        .replace(/\]\(images\//g, `](/logs/articles/${postId}/images/`)
}
