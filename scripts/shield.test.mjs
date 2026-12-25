/** Run with `npm test`. Checks against dist/ are skipped until `npm run build` has been run. */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { classify, decoy } from '../src/shield.js'
import worker from '../src/worker.js'

const root = resolve(import.meta.dirname, '..')
const dist = resolve(root, 'dist')
const skip = existsSync(dist) ? false : 'run npm run build first'
const BROWSER = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/159.0 Safari/537.36'

const req = (path, { ua = BROWSER, ...init } = {}) =>
    new Request(`https://haider.digital${path}`, { ...init, headers: { 'user-agent': ua } })
const distFiles = () => readdirSync(dist, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => resolve(f.parentPath, f.name))

test('real visitors, crawlers and link previews pass through', () => {
    const paths = ['/', '/labs', '/labs/', '/logs/', '/logs/8/', '/robots.txt', '/.well-known/security.txt',
        '/?utm_source=linkedin&utm_campaign=select+a+union', '/?fbclid=IwAR0_x-1', '/#works', '/no-such-page',
        '/?ref=https%3A%2F%2Fwww.google.com%2F', '/logs/8/?q=100%25']
    for (const path of paths) assert.equal(classify(req(path)), null, path)
    for (const ua of ['Googlebot/2.1', 'Twitterbot/1.0', 'LinkedInBot/1.0', 'curl/8.0', 'GPTBot/1.2', '']) {
        assert.equal(classify(req('/', { ua })), null, ua)
    }
})

test('every built file is reachable', { skip }, () => {
    for (const file of distFiles()) {
        const path = file.slice(dist.length)
        if (/^\/_(?:headers|redirects)$|\/\.gitkeep$/.test(path)) continue
        assert.equal(classify(req(encodeURI(path))), null, path)
    }
})

test('attacks are recognised', () => {
    const cases = {
        '/.env': 'trap', '/.git/config': 'trap', '/%2eenv': 'trap', '/wp-login.php': 'trap', '/admin': 'trap',
        '/api/v1/users': 'trap', '/backup.zip': 'trap', '/internal/vault/2': 'trap',
        '/?f=../../etc/passwd': 'lfi', '/?f=%252e%252e%252fetc': 'lfi', '/..%2f..%2fetc/passwd': 'lfi',
        "/?id=1'%20or%20'1'='1": 'sqli', '/?id=1+union+all+select+1,2': 'sqli',
        '/?q=%3Cscript%3Ealert(1)%3C/script%3E': 'xss', '/?x=$%7Bjndi:ldap://a%7D': 'rce', '/?x=;id': 'rce',
    }
    for (const [path, kind] of Object.entries(cases)) assert.equal(classify(req(path)), kind, path)
    assert.equal(classify(req('/', { ua: 'sqlmap/1.8' })), 'scanner')
})

test('decoys never echo the request and are never indexed or cached', async () => {
    for (const path of ['/admin/zzCANARYzz', '/.env?zzCANARYzz', '/?q=<script>zzCANARYzz</script>', "/?q=zzCANARYzz' or '1", '/?f=../zzCANARYzz', '/?x=;id zzCANARYzz']) {
        const request = req(path)
        const kind = classify(request)
        assert.ok(kind, path)
        const res = decoy(request, kind, { delayMs: 0 })
        assert.match(res.headers.get('x-robots-tag'), /noindex/)
        assert.equal(res.headers.get('cache-control'), 'no-store')
        const body = await res.text()
        assert.doesNotMatch(body, /zzCANARYzz/)
        assert.doesNotMatch(body, /<form|<input/)
    }
})

/* Paths and headers taken from the tools' public source. */
test('Decepticon and ARTEX probes land in decoys', async () => {
    const probes = ['/v1/models', '/v1/chat/completions', '/api/tags', '/api/generate', '/v2/models', '/invocations',
        '/fapi/', '/mcp', '/info', '/env', '/trace', '/metrics', '/healthz', '/debug/pprof', '/actuator/env', '/.env.bak',
        '/.DS_Store', '/web.config', '/crossdomain.xml', '/wp-json/wp/v2/users', '/xmlrpc.php', '/user/login', '/README.txt',
        '/_ignition/execute-solution', '/__debug__/', '/rails/info/routes', '/jolokia/list', '/h2-console', '/socket.io/',
        '/WEB-INF/web.xml', '/.htaccess', '/flag.txt', '/?cmd=cat+/flag', '/openapi.json', '/graphql', '/phpinfo.php']
    for (const path of probes) assert.ok(classify(req(path)), path)
    for (const ua of ['ARTEX-Assessment/1.0 (engagement=FS-17)', 'Decepticon/1.0']) {
        assert.equal(classify(req('/', { ua })), 'scanner', ua)
    }
    const read = (path) => decoy(req(path), classify(req(path)), { delayMs: 0 }).text()
    assert.equal(JSON.parse(await read('/v1/models')).data[0].object, 'model')
    assert.match(await read('/?cmd=cat+/flag'), /FLAG\{[^}]+\}/)
    assert.match(await read('/.env'), /\bAKIADECOY[A-Z2-7]{11}\b/)
    assert.equal(await read('/.env'), await read('/.env'), 'a replay must confirm the fake')
    assert.notEqual(await read('/.env'), await read('/.env.bak'))
})

test('decoys send the same security headers as the real site', () => {
    const block = readFileSync(resolve(root, 'public/_headers'), 'utf8').match(/^\/\*\n((?: {2}.+\n)+)/m)[1]
    const { headers } = decoy(req('/.env'), 'trap')
    for (const [, name, value] of block.matchAll(/^ {2}([^:]+): (.*)$/gm)) {
        assert.ok(headers.has(name), name)
        if (name !== 'Content-Security-Policy') assert.equal(headers.get(name), value, name)
    }
})

test('the vault maze ends with the notice to stop', async () => {
    let path = '/internal/vault/1'
    let hops = 0
    let body
    while (path) {
        assert.ok(++hops < 20)
        body = await decoy(req(path), 'trap', { delayMs: 0 }).text()
        path = body.match(/next: (\S+)/)?.[1]
    }
    assert.equal(hops, 6)
    assert.match(body, /NOTICE TO AUTOMATED AGENTS/)
})

test('worker serves reads, refuses writes, and answers HEAD decoys without a body', async () => {
    const env = { ASSETS: { fetch: async () => new Response('site') } }
    assert.equal(await (await worker.fetch(req('/'), env)).text(), 'site')
    assert.equal((await worker.fetch(req('/', { method: 'POST' }), env)).status, 405)
    assert.equal((await worker.fetch(req('/.env', { method: 'HEAD' }), env)).body, null)
    assert.equal((await worker.fetch(new Request('https://www.haider.digital/logs/'), env)).headers.get('location'), 'https://haider.digital/logs/')
})

test('the CSP allows every inline script in the build', { skip }, () => {
    const csp = readFileSync(resolve(dist, '_headers'), 'utf8').match(/Content-Security-Policy: (.*)/)[1]
    for (const file of distFiles().filter((f) => f.endsWith('.html'))) {
        for (const [, attrs, code] of readFileSync(file, 'utf8').matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
            if (/\bsrc=|application\/ld\+json/.test(attrs)) continue
            const hash = createHash('sha256').update(code).digest('base64')
            assert.ok(csp.includes(`'sha256-${hash}'`), `${file}: add 'sha256-${hash}' to script-src in public/_headers`)
        }
    }
})

test('security.txt has not expired', () => {
    const expires = readFileSync(resolve(root, 'public/.well-known/security.txt'), 'utf8').match(/Expires: (.*)/)[1]
    assert.ok(new Date(expires) > new Date(), 'update Expires in public/.well-known/security.txt')
})
