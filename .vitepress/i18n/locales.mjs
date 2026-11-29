// Locales published by the docs site. English is the source language and is
// served without a prefix (/docs/...); every other locale is served under
// /docs/<code>/... . The list mirrors the languages offered on wavespeed.ai.
//
// `label` is the language's own name, shown in the language switcher.
// `name` is the English name, given to the translation model as context.
// `chatwoot` is the Chatwoot widget locale for the support chat.
export const SOURCE_LOCALE = 'en'

export const LOCALES = [
  { code: 'en', label: 'English', name: 'English', chatwoot: 'en' },
  { code: 'zh-CN', label: '简体中文', name: 'Simplified Chinese', chatwoot: 'zh_CN' },
  { code: 'zh-TW', label: '繁體中文', name: 'Traditional Chinese (Taiwan)', chatwoot: 'zh_TW' },
  { code: 'ja', label: '日本語', name: 'Japanese', chatwoot: 'ja' },
  { code: 'ko', label: '한국어', name: 'Korean', chatwoot: 'ko' },
  { code: 'es', label: 'Español', name: 'Spanish', chatwoot: 'es' },
  { code: 'fr', label: 'Français', name: 'French', chatwoot: 'fr' },
  { code: 'de', label: 'Deutsch', name: 'German', chatwoot: 'de' },
  { code: 'pt', label: 'Português', name: 'Portuguese', chatwoot: 'pt' },
  { code: 'ru', label: 'Русский', name: 'Russian', chatwoot: 'ru' },
  { code: 'it', label: 'Italiano', name: 'Italian', chatwoot: 'it' },
  { code: 'id', label: 'Bahasa Indonesia', name: 'Indonesian', chatwoot: 'id' },
  { code: 'vi', label: 'Tiếng Việt', name: 'Vietnamese', chatwoot: 'vi' },
  { code: 'th', label: 'ไทย', name: 'Thai', chatwoot: 'th' },
  { code: 'tr', label: 'Türkçe', name: 'Turkish', chatwoot: 'tr' },
  { code: 'pl', label: 'Polski', name: 'Polish', chatwoot: 'pl' },
  { code: 'hi', label: 'हिन्दी', name: 'Hindi', chatwoot: 'hi' },
]

/** Locales that are produced by translation (everything except the source). */
export const TARGET_LOCALES = LOCALES.filter((locale) => locale.code !== SOURCE_LOCALE)

export const TARGET_LOCALE_CODES = TARGET_LOCALES.map((locale) => locale.code)

/**
 * Pages written for a single language audience. They are published at their
 * current URLs only and are not copied into the locale trees.
 */
export const SINGLE_LANGUAGE_PAGES = [
  'getting-started/quickstart-cn.md',
  'guides/skills/zh/**',
]

/** Whether a source file (`guides/skills/zh/index.md`) is single-language. */
export function isSingleLanguageFile(file) {
  return SINGLE_LANGUAGE_PAGES.some((pattern) => pattern.endsWith('/**')
    ? file.startsWith(pattern.slice(0, -2))
    : file === pattern)
}

/** Whether a site path (`/guides/skills/zh/local-use`) is a single-language page. */
export function isSingleLanguagePath(path) {
  const clean = path.replace(/[?#].*$/, '').replace(/^\//, '').replace(/\.(?:md|html)$/, '')
  return SINGLE_LANGUAGE_PAGES.some((pattern) => pattern.endsWith('/**')
    ? `${clean}/`.startsWith(pattern.slice(0, -2))
    : clean === pattern.replace(/\.md$/, ''))
}

/** Split `/zh-CN/guides/x` into the locale code and the path without it. */
export function splitLocalePath(path) {
  const match = path.match(/^\/([A-Za-z]{2}(?:-[A-Za-z]{2})?)(\/.*|$)/)
  if (match && TARGET_LOCALE_CODES.includes(match[1])) {
    return { locale: match[1], path: match[2] || '/' }
  }
  return { locale: SOURCE_LOCALE, path: path || '/' }
}

/** Prefix a site-relative path (`/guides/x`) with a locale. */
export function withLocale(path, locale) {
  const clean = splitLocalePath(path).path
  if (locale === SOURCE_LOCALE) return clean
  return `/${locale}${clean === '/' ? '/' : clean}`
}

/** Main-site origin; the docs are served from its /docs path. */
export const SITE = 'https://www.sandbase.ai'
/**
 * Main-site paths served outside its locale router (mirrors UNLOCALIZED_PATH in
 * sandbase-fe src/i18n/locales.ts). Links to them never get a locale prefix.
 */
const UNLOCALIZED_SITE_PATH = /^\/(?:blog(?:\/|$)|lab(?:\/|$)|v1(?:\/|$)|service\/|default\/|sandbox-console|agents-console|media-download|og\/|llms(?:-full)?\.txt|sitemap|robots\.txt|images\/|fonts\/|icons\/|logos\/|landing\/|deepseek-harness\/)|\.(?:md|txt|xml|png|jpe?g|gif|svg|webp|avif|ico|pdf|zip|sh|skill|json)(?:[?#]|$)/
/** The blog publishes its home page in these locales under blog.sandbase.ai/<locale>/. */
const BLOG_ORIGIN = 'https://blog.sandbase.ai'
const BLOG_LOCALES = ['zh-CN']
/**
 * Point a main-site or blog URL at the same language as the docs page:
 * `https://www.sandbase.ai/models` becomes `https://www.sandbase.ai/zh-CN/models`.
 * /docs URLs keep the docs locale rules; other URLs are returned unchanged.
 */
export function localizeSiteHref(href, locale) {
  if (locale === SOURCE_LOCALE) return href
  if (/^https:\/\/blog\.sandbase\.ai\/?$/.test(href)) {
    return BLOG_LOCALES.includes(locale) ? `${BLOG_ORIGIN}/${locale}/` : href
  }
  if (!href.startsWith(SITE)) return href
  const rest = href.slice(SITE.length) || '/'
  if (!/^[/?#]/.test(rest)) return href
  const path = rest.split(/[?#]/, 1)[0] || '/'
  const suffix = rest.slice(path.length)
  if (path === '/docs' || path.startsWith('/docs/')) {
    const docsPath = path.slice('/docs'.length) || '/'
    if (isSingleLanguagePath(docsPath) || splitLocalePath(docsPath).locale !== SOURCE_LOCALE) return href
    return `${SITE}/docs${withLocale(docsPath, locale)}${suffix}`
  }
  if (UNLOCALIZED_SITE_PATH.test(rest) || splitLocalePath(path).locale !== SOURCE_LOCALE) return href
  return `${SITE}/${locale}${path === '/' ? '' : path}${suffix}`
}
