import { maskApprovedSandboxPageHrefs, sandboxAPIPath } from './public-sandbox-page-links.mjs'
import { hasReliableGitHistory, lastmodForSitemapUrl } from '../.vitepress/sitemap-lastmod.mjs'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, '.vitepress', 'dist')

assert.ok(existsSync(dist), 'Built docs directory is missing; run npm run build first')

for (const retiredPage of [
  'README.html',
  'CONTRIBUTING.html',
  'DEPLOYMENT.html',
  'agents/endpoint-quickstart.html',
  'admin/api-keys.html',
  'setup/cli.html',
  'setup/groups.html',
  'agents/services.html',
  'agents/schedules.html',
  'agents/deployments.html',
  'store',
  'models',
  'model-api-reference',
  'api-reference/services',
  'api-reference/schedules',
  'api-reference/deployments',
  'api-reference/endpoints',
  'api-reference/credentials',
]) {
  assert.ok(!existsSync(path.join(dist, retiredPage)), `${retiredPage} must not be included in the public docs build`)
}

const sitemap = readFileSync(path.join(dist, 'sitemap.xml'), 'utf8')
for (const excludedUrl of ['/docs/README', '/docs/CONTRIBUTING', '/docs/DEPLOYMENT', '/docs/admin/api-keys', '/docs/setup/cli', '/docs/setup/groups']) {
  assert.ok(!sitemap.includes(`<loc>https://www.sandbase.ai${excludedUrl}</loc>`), `${excludedUrl} must not be indexed in the sitemap`)
}
// Removed pages are answered by Worker 301s; none may reappear in the sitemap.
const retiredSitemapPrefix = /<loc>https:\/\/www\.sandbase\.ai\/docs\/(?:store|models|agents\/(?:services|schedules|deployments)|api-reference\/(?:services|schedules|deployments|endpoints|credentials)|model-api-reference)(?:[/.<])/
assert.doesNotMatch(sitemap, retiredSitemapPrefix, 'Removed docs pages must not be in the sitemap')
for (const keptUrl of ['/docs/api-reference/volcengine-contents-generations', '/docs/api-reference/images/generations', '/docs/agents/api-credentials', '/docs/api-reference/mcp-connections/', '/docs/agents/sessions']) {
  assert.ok(sitemap.includes(`<loc>https://www.sandbase.ai${keptUrl}</loc>`), `${keptUrl} must be indexed in the sitemap`)
}
for (const archived of ['guides/site-agent-integration.html', 'use-cases', 'api-reference/embeds', 'api-reference/environments', 'api-reference/endpoints/mcp.html', 'api-reference/endpoints/acp.html', 'api-reference/deployments/create.html', 'api-reference/sessions/list-events.html']) {
  assert.ok(!existsSync(path.join(dist, archived)), `${archived} must not be published`)
}

const seedancePage = readFileSync(path.join(dist, 'api-reference', 'volcengine-contents-generations.html'), 'utf8')
assert.doesNotMatch(seedancePage, /<meta name="robots" content="noindex/, 'The Seedance protocol reference must be indexable')
const forbidden = [
  [/\/v1\/generations(?:\/|\b)/i, 'withdrawn generation API'],
  [/\/v1\/blog\/assets(?:\/|\b)/i, 'internal Blog publishing storage API'],
  [sandboxAPIPath, 'Sandbox API'],
  [/\/v1\/endpoints\/[A-Za-z0-9_{}%.-]+\/mcp\b/i, 'Endpoint MCP transport'],
  [/\/v1\/endpoint_runtime_profiles\b/i, 'Endpoint runtime-profile discovery'],
  [/\/v1\/mcp(?!-connections)(?:\/|\b)/i, 'generic MCP transport or discovery'],
  [/\/v1\/mcp\/(?:servers|[A-Za-z0-9_{}%.-]+\/config)\b/i, 'MCP discovery or runtime config'],
  [/\/mcp\/[A-Za-z0-9_{}%.-]+\/sse\b/i, 'MCP SSE proxy'],
  [/\/v1\/skills\/[A-Za-z0-9_{}%.-]+\/mcp-publications\b/i, 'Skill MCP publication creation'],
  [/\/v1\/skill-mcp-publications(?:\/|\b)/i, 'Skill MCP publication management'],
  [/\/v1\/capabilities\/[A-Za-z0-9_{}%.-]+\/mcp\b/i, 'Capability MCP transport'],
  [/\/v1\/skill-mcp\/[A-Za-z0-9_{}%.-]+\/mcp\b/i, 'published Skill MCP transport'],
  [/\/v1\/(?:services|schedules)(?:\/|\b)/i, 'retired Services or Schedules API'],
  [/href="\/docs\/(?:agents\/(?:services|schedules|deployments)|api-reference\/(?:services|schedules|deployments|endpoints|credentials)\/|store\/|models\/|model-api-reference\b)/, 'link to a removed docs page'],
]

let inspected = 0
let htmlPages = 0

function inspect(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const filename = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      inspect(filename)
      continue
    }
    if (!/\.(?:html|js|css|json|xml|txt)$/.test(entry.name)) continue
    const content = readFileSync(filename, 'utf8')
    const relative = path.relative(dist, filename)
    inspected += 1
    if (entry.name.endsWith('.html') && relative !== '404.html') {
      htmlPages += 1
      for (const [pattern, label] of [
        [/<title>[^<]+<\/title>/g, 'document title'],
        [/<meta name="description" content="[^"]+">/g, 'meta description'],
        [/<link rel="canonical" href="[^"]+">/g, 'canonical URL'],
        [/<meta name="robots" content="[^"]+">/g, 'robots directive'],
        [/<meta property="og:title" content="[^"]+">/g, 'Open Graph title'],
        [/<meta property="og:description" content="[^"]+">/g, 'Open Graph description'],
      ]) {
        assert.equal(content.match(pattern)?.length ?? 0, 1, `${relative} must contain exactly one ${label}`)
      }
    }
    for (const [pattern, label] of forbidden) {
      if (label === 'Sandbox API') {
        // The experimental documentation routes and their dedicated lazy UI chunk are public.
        // Keep all former Sandbox API reference pages and unrelated bundles protected.
        if (/^assets\/(?:chunks\/)?SandboxPlayground\.[^/]+\.js$/.test(relative)) continue
        const withoutGuideLinks = maskApprovedSandboxPageHrefs(content).replace(/\/(?:docs\/)?sandbox\/(?:(?:playground|quickstart|index)(?:\.html)?)?(?=["'<\s?#])/g, '/experimental-guide')
        assert.doesNotMatch(withoutGuideLinks, pattern, `${relative} must not publish the hidden ${label}`)
        continue
      }
      assert.doesNotMatch(content, pattern, `${relative} must not publish the hidden ${label}`)
    }
  }
}

inspect(dist)
assert.ok(inspected > 0, 'Built docs directory did not contain inspectable output')
assert.ok(htmlPages > 0, 'Built docs directory did not contain indexable HTML pages')
// Language tags: translated pages list every version (hreflang), point
// canonical at themselves, and pages written only in Chinese say so.
const page = (file) => readFileSync(path.join(dist, file), 'utf8')
const headTags = (html) => ({
  lang: html.match(/<html lang="([^"]+)"/)?.[1],
  canonical: [...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map((match) => match[1]),
  alternates: Object.fromEntries([...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map((match) => [match[1], match[2]])),
})
const docsUrl = 'https://www.sandbase.ai/docs'
// VitePress emits sitemap links separately from the HTML head. Check both
// directions against built pages, excluding the HTML-only x-default alias.
const groups = new Map()
const sitemapLastmods = new Set()
const reliableGitHistory = hasReliableGitHistory()
for (const [, entry] of sitemap.matchAll(/<url>(.*?)<\/url>/gs)) {
  const loc = entry.match(/<loc>([^<]+)<\/loc>/)?.[1]
  assert.ok(loc?.startsWith(`${docsUrl}/`), `Invalid docs location: ${loc}`)
  const lastmod = entry.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1]
  const expectedLastmod = lastmodForSitemapUrl(loc)
  if (reliableGitHistory) {
    assert.ok(expectedLastmod, `${loc} is missing a git lastmod for its source file`)
    assert.equal(lastmod, new Date(expectedLastmod).toISOString(), `${loc} lastmod must match the source file git history`)
    sitemapLastmods.add(lastmod)
  } else {
    assert.equal(lastmod, undefined, `${loc} must omit lastmod when git history is unavailable`)
  }
  const relative = loc.slice(docsUrl.length + 1)
  const html = page(relative.replace(/(^|\/)$/, '$1index') + '.html')
  const tags = headTags(html)
  assert.doesNotMatch(html, /href="\/docs\/(?:[^"]+\/)?sandbox\/index"/, loc)
  if (!Object.keys(tags.alternates).length) {
    for (const locale of ['zh-CN', 'ja', 'ko']) {
      assert.ok(!html.includes(`href="/docs/${locale}/${relative}"`), `Missing translation linked from ${loc}`)
    }
  }
  assert.deepEqual(tags.canonical, [loc], loc)
  const links = Object.fromEntries([...entry.matchAll(/<xhtml:link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)]
    .map(([, lang, href]) => [lang, href]))
  delete tags.alternates['x-default']
  assert.deepEqual(links, tags.alternates, loc)
  if (Object.keys(links).length) assert.equal(links[tags.lang], loc, loc)
  groups.set(loc, links)
}
assert.ok(groups.size > 0, 'Missing sitemap entries')
if (reliableGitHistory) {
  assert.ok(sitemapLastmods.size > 1, 'Sitemap lastmod values must come from page history, not a single build timestamp')
}
for (const [loc, links] of groups) {
  for (const href of Object.values(links)) {
    assert.deepEqual(groups.get(href), links, `Missing or inconsistent return link: ${loc} -> ${href}`)
  }
}

const streaming = headTags(page('ja/guides/streaming.html'))
assert.equal(streaming.lang, 'ja')
assert.deepEqual(streaming.canonical, [`${docsUrl}/ja/guides/streaming`])
assert.deepEqual(streaming.alternates, {
  en: `${docsUrl}/guides/streaming`,
  'zh-CN': `${docsUrl}/zh-CN/guides/streaming`,
  ja: `${docsUrl}/ja/guides/streaming`,
  ko: `${docsUrl}/ko/guides/streaming`,
  'x-default': `${docsUrl}/guides/streaming`,
})
for (const [file, url] of [['getting-started/quickstart-cn.html', 'getting-started/quickstart-cn'], ['guides/skills/zh/local-use.html', 'guides/skills/zh/local-use']]) {
  const tags = headTags(page(file))
  assert.equal(tags.lang, 'zh-CN', `${file} is written in Chinese`)
  assert.deepEqual(tags.canonical, [`${docsUrl}/${url}`])
  assert.deepEqual(tags.alternates, {}, `${file} has no other language versions`)
}
console.log(`built public surface: ok (${inspected} files, ${htmlPages} HTML pages)`)
