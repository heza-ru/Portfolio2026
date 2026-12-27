import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './expression/expression.css'
import { installPress } from './expression/press'

/** Hydrate HTML written by scripts/prerender.mjs; in dev #root is empty, so render from scratch. */
export function mount(app) {
    const root = document.getElementById('root')
    const tree = <StrictMode>{app}</StrictMode>
    installPress()
    if (root.hasChildNodes()) hydrateRoot(root, tree)
    else createRoot(root).render(tree)
}
