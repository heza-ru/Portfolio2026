import { classify, decoy } from './shield.js'

export default {
    async fetch(request, env) {
        const url = new URL(request.url)

        // Redirect www to the canonical non-www domain.
        // Needs `run_worker_first` in wrangler.toml, otherwise assets are served before this runs.
        if (url.hostname.startsWith('www.')) {
            url.hostname = url.hostname.slice(4)
            return Response.redirect(url.toString(), 301)
        }

        let threat = null
        try {
            threat = classify(request)
        } catch (err) {
            // A bug in the shield must never take the site down.
            console.error('shield failed', err)
        }

        if (threat) {
            // No IP address: enough to spot patterns without storing personal data.
            console.warn(JSON.stringify({
                shield: threat,
                method: request.method,
                path: url.pathname.slice(0, 200),
                userAgent: (request.headers.get('user-agent') || '').slice(0, 200),
                asn: request.cf?.asn,
                country: request.cf?.country,
            }))
            return decoy(request, threat)
        }

        // Nothing here accepts input, so only reads are allowed.
        if (request.method !== 'GET' && request.method !== 'HEAD') {
            return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET, HEAD' } })
        }

        return env.ASSETS.fetch(request)
    },
}
