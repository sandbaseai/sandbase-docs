// Git-backed lastmod values for the docs sitemap. Dates come from the last
// commit that touched each page source. Missing or unreliable history omits
// lastmod instead of inventing a date or stamping the build time.
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { SOURCE_LOCALE, TARGET_LOCALE_CODES } from './i18n/locales.mjs'
import { DOCS_ROOT, TRANSLATIONS_DIR } from './i18n/pages.mjs'

const lastmodCache = new Map()
let gitHistoryState

function git(args, options = {}) {
  return execFileSync('git', args, {
    cwd: DOCS_ROOT,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
    ...options,
  }).trim()
}

/** True when git can report a distinct last-commit date for each tracked file. */
export function hasReliableGitHistory() {
  if (gitHistoryState !== undefined) return gitHistoryState
  try {
    if (git(['rev-parse', '--is-inside-work-tree']) !== 'true') {
      gitHistoryState = false
      return gitHistoryState
    }
    // A shallow clone records every path as introduced by the tip commit, which
    // would make unchanged pages look updated.
    gitHistoryState = git(['rev-parse', '--is-shallow-repository']) !== 'true'
  } catch {
    gitHistoryState = false
  }
  return gitHistoryState
}

function markdownPath(pagePath) {
  if (!pagePath || pagePath.endsWith('/')) return `${pagePath}index.md`
  if (pagePath.endsWith('.md')) return pagePath
  return `${pagePath}.md`
}

/**
 * Map a VitePress sitemap path or published docs URL to the Markdown source
 * that actually supplies the page body.
 *
 * English: `guides/streaming` -> `guides/streaming.md`
 * Localized: `zh-CN/guides/streaming` -> `i18n/zh-CN/guides/streaming.md`
 */
export function sourceFileForSitemapUrl(itemUrl) {
  let relative = String(itemUrl ?? '')
  relative = relative.replace(/^https?:\/\/[^/]+/i, '')
  relative = relative.replace(/^\/docs\/?/, '')
  relative = relative.replace(/^\//, '')
  relative = relative.replace(/[?#].*$/, '')

  let locale = SOURCE_LOCALE
  let pagePath = relative
  const localeMatch = relative.match(new RegExp(`^(${TARGET_LOCALE_CODES.join('|')})(?:/(.*))?$`))
  if (localeMatch) {
    locale = localeMatch[1]
    pagePath = localeMatch[2] ?? ''
  }

  const file = markdownPath(pagePath)
  return locale === SOURCE_LOCALE ? file : path.posix.join(TRANSLATIONS_DIR, locale, file)
}

function parseGitDate(value) {
  if (!value) return undefined
  const timestamp = Date.parse(value)
  if (Number.isNaN(timestamp)) return undefined
  return value
}

/** Last committer date for a tracked source file, or undefined when unknown. */
export function gitLastmodForFile(relativeFile) {
  if (lastmodCache.has(relativeFile)) return lastmodCache.get(relativeFile)
  let lastmod
  if (hasReliableGitHistory() && existsSync(path.join(DOCS_ROOT, relativeFile))) {
    try {
      lastmod = parseGitDate(git(['log', '-1', '--format=%cI', '--', relativeFile]))
    } catch {
      lastmod = undefined
    }
  }
  lastmodCache.set(relativeFile, lastmod)
  return lastmod
}

/** Sitemap lastmod for one URL, omitted when the source date is unknown. */
export function lastmodForSitemapUrl(itemUrl) {
  return gitLastmodForFile(sourceFileForSitemapUrl(itemUrl))
}
