import { useEffect, useRef, useState } from 'react'
import MorphText from '../expression/MorphText'

/* Joined only on click, so the address is never in the page, the static HTML
   or the bundle as one string for scrapers to collect. */
const address = () => ['mohammadhaider325', 'gmail.com'].join('@')

/** Opens a new email, and copies the address for anyone without a mail app. */
export default function EmailButton({ className, children = 'Email', ...rest }) {
    const [copied, setCopied] = useState(false)
    const timer = useRef(0)
    useEffect(() => () => clearTimeout(timer.current), [])

    const onClick = () => {
        navigator.clipboard?.writeText(address()).then(() => {
            setCopied(true)
            window.dispatchEvent(new Event('email-copied'))
            clearTimeout(timer.current)
            timer.current = setTimeout(() => setCopied(false), 2500)
        }, () => {})
        window.location.href = `mailto:${address()}`
    }
    return (
        <button type="button" className={className} onClick={onClick} {...rest}>
            {typeof children === 'string'
                ? <MorphText live="polite">{copied ? 'Address copied' : children}</MorphText>
                : <span aria-live="polite">{copied ? 'Address copied' : children}</span>}
        </button>
    )
}
