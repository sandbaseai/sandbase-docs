import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const header = await readFile(new URL('../.vitepress/theme/SiteHeader.vue', import.meta.url), 'utf8')

// VitePress intercepts same-origin anchors unless they declare a target. In
// production, www.sandbase.ai/docs and the main site share an origin, so every
// main-site link must explicitly opt into a full-page navigation.
const mainSiteAnchors = [...header.matchAll(/<a\b[^>]*:href="siteHref\((?:SITE|`\$\{SITE\}\/[^`]+`|item\.href|card\.href|link\.href|loginHref|consoleHref)\)"[^>]*>/g)]
assert.ok(mainSiteAnchors.length > 10, 'expected to find the desktop and mobile main-site links')
for (const [anchor] of mainSiteAnchors) {
  assert.match(anchor, /\btarget="_self"/, `main-site link must use hard navigation: ${anchor}`)
}

// The menu mirrors sandbase-fe site-header.tsx: Models ▾ / APIs / Skills /
// Agents / Docs / Pricing / Resources ▾. Update both sites together.
const desktopNav = header.match(/<nav class="sh-desktop-nav"[\s\S]*?<\/nav>/)?.[0] ?? ''
// Labels are rendered through tx() so they follow the docs language.
const order = ["tx('Models')", "label: 'APIs'", "label: 'Skills'", "label: 'Agents'", "tx('Docs')", "tx('Pricing')", "tx('Resources')"]
let cursor = -1
for (const marker of order) {
  const source = marker.startsWith('label:') ? header : desktopNav
  const at = source.indexOf(marker)
  assert.ok(at >= 0, `header is missing ${marker}`)
  if (source === desktopNav) {
    assert.ok(at > cursor, `${marker} is out of order in the desktop navigation`)
    cursor = at
  }
}
for (const stale of ['>Store<', 'Build\n', 'Sign in']) {
  assert.ok(!desktopNav.includes(stale), `stale main-site navigation item: ${stale.trim()}`)
}
for (const label of ['Use in AI Tools', 'Open source', 'Influence', "label: 'Lab'"]) {
  assert.ok(header.includes(label), `Resources menu is missing ${label}`)
}

assert.match(header, /localStorage\.getItem\('token'\)/, 'header should read the shared dashboard session')
assert.match(header, /v-if="loggedIn"[^>]*[\s\S]*?>\{\{ tx\('Console'\) \}\}<\/a>/, 'authenticated users should see Console')
assert.match(header, /window\.addEventListener\('storage', syncAuthState\)/, 'header should follow session changes from other tabs')
assert.match(header, /window\.addEventListener\('focus', syncAuthState\)/, 'header should refresh session state when users return')

// The docs link and language menu stay on the docs site in the reader's language.
assert.match(desktopNav, /:href="localeHref\('\/'\)" data-active/, 'Docs link should follow the current language')
assert.match(header, /<LanguageSwitcher \/>/, 'desktop header should offer the language menu')
assert.match(header, /<LanguageSwitcher variant="list"/, 'mobile navigation should offer the language menu')
console.log('Site header navigation and auth bridge: ok')

// Main-site links follow the docs language (sandbase-fe serves every docs
// locale under /<locale>/...), so a Chinese reader lands on the Chinese site.
const footer = await readFile(new URL('../.vitepress/theme/SiteFooter.vue', import.meta.url), 'utf8')
for (const [name, source] of [['header', header], ['footer', footer]]) {
  // Social links open other sites in a new tab and are exempt.
  const raw = [...source.matchAll(/<a\b[^>]*:href="(?:SITE|`\$\{SITE\}[^`]*`|(?:item|card|link|section\.all)\.href|loginHref|consoleHref)"[^>]*>/g)]
    .map(([anchor]) => anchor)
    .filter((anchor) => !anchor.includes('target="_blank"'))
  assert.deepEqual(raw, [], `${name} main-site links must go through siteHref()`)
}
const { localizeSiteHref } = await import('../.vitepress/i18n/locales.mjs')
const cases = [
  ['https://www.sandbase.ai', 'zh-CN', 'https://www.sandbase.ai/zh-CN'],
  ['https://www.sandbase.ai/models', 'zh-CN', 'https://www.sandbase.ai/zh-CN/models'],
  ['https://www.sandbase.ai/contact-sales?source=footer', 'ko', 'https://www.sandbase.ai/ko/contact-sales?source=footer'],
  ['https://www.sandbase.ai/privacy#advertising-preferences', 'ja', 'https://www.sandbase.ai/ja/privacy#advertising-preferences'],
  ['https://www.sandbase.ai/models', 'en', 'https://www.sandbase.ai/models'],
  ['https://www.sandbase.ai/lab/', 'zh-CN', 'https://www.sandbase.ai/lab/'],
  ['https://www.sandbase.ai/images/home/poster-fox.webp', 'zh-CN', 'https://www.sandbase.ai/images/home/poster-fox.webp'],
  ['https://www.sandbase.ai/docs/getting-started/quickstart', 'zh-CN', 'https://www.sandbase.ai/docs/zh-CN/getting-started/quickstart'],
  ['https://www.sandbase.ai/docs/getting-started/quickstart-cn', 'zh-CN', 'https://www.sandbase.ai/docs/getting-started/quickstart-cn'],
  ['https://www.sandbase.ai/blog', 'zh-CN', 'https://www.sandbase.ai/blog/zh-CN/'],
  ['https://www.sandbase.ai/blog', 'ja', 'https://www.sandbase.ai/blog/ja/'],
  ['https://www.sandbase.ai/blog', 'ko', 'https://www.sandbase.ai/blog/ko/'],
  ['https://www.sandbase.ai/blog', 'en', 'https://www.sandbase.ai/blog'],
  ['https://discord.com/invite/4hXv2f5Q9f', 'zh-CN', 'https://discord.com/invite/4hXv2f5Q9f'],
]
for (const [href, locale, expected] of cases) {
  assert.equal(localizeSiteHref(href, locale), expected, `${href} in ${locale}`)
}
