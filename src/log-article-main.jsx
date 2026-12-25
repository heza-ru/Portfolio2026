import { mount } from './mount'
import LogArticle from './pages/LogArticle'
import { loadArticle } from './pages/logArticleSources'

function parsePostIdFromPath() {
    const path = (window.location.pathname || '/').replace(/\/+$/, '') || '/'
    const m = path.match(/^\/logs\/(\d+)$/)
    return m ? Number(m[1]) : NaN
}

const postId = parsePostIdFromPath()
/* If the text fails to load, leave the prerendered article on screen. */
loadArticle(postId).then(() => mount(<LogArticle postId={postId} />), console.error)
