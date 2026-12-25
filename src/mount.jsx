import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'

/** Hydrate HTML written by scripts/prerender.mjs; in dev #root is empty, so render from scratch. */
export function mount(app) {
    const root = document.getElementById('root')
    const tree = <StrictMode>{app}</StrictMode>
    if (root.hasChildNodes()) hydrateRoot(root, tree)
    else createRoot(root).render(tree)
}
