const MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
]

/* Built from the ISO string, not Date/toLocaleDateString: the prerendered HTML and the
   visitor's browser must print the same text whatever their time zone. */

/** '2026-05-06' → 'May 6, 2026' */
export function formatStoryDate(isoDate) {
    const [y, m, d] = isoDate.split('-').map(Number)
    return `${MONTHS[m - 1].slice(0, 3)} ${d}, ${y}`
}

/** '2026-05-06' → 'May 2026' */
export function formatStoryMonth(isoDate) {
    const [y, m] = isoDate.split('-').map(Number)
    return `${MONTHS[m - 1]} ${y}`
}

/** Opening of an excerpt for the compact list rows: whole sentences, stopping once there are 60 characters. */
export function shortExcerpt(text) {
    return text.match(/^.{60,}?[.!?][”"’)]*(?=\s|$)/)?.[0] ?? text
}
