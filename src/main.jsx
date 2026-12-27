import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './expression/expression.css'
import { installPress } from './expression/press'
import App from './App.jsx'

installPress()
createRoot(document.getElementById('root')).render(
    <StrictMode>
        <App />
    </StrictMode>,
)
