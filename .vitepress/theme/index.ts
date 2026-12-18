import DefaultTheme from 'vitepress/theme'
import { h, defineAsyncComponent, shallowRef, onMounted, watchEffect } from 'vue'
import { useData } from 'vitepress'
import HomePage from './HomePage.vue'
import ApiReferencePage from './ApiReferencePage.vue'
import QuickstartOnboard from './QuickstartOnboard.vue'
import QuickstartResources from './QuickstartResources.vue'
import QuickstartPaths from './QuickstartPaths.vue'
import SiteHeader from './SiteHeader.vue'
import SiteFooter from './SiteFooter.vue'
import DocsAgent from './DocsAgent.vue'
import { docsFieldKey } from './docsField'
import DocsSearch from './DocsSearch.vue'
import ChatwootWidget from './ChatwootWidget.vue'
import DocsSectionTabs from './DocsSectionTabs.vue'
import TutorialCopyAction from './TutorialCopyAction.vue'
import TranslationFallbackNotice from './TranslationFallbackNotice.vue'
import { pageView, startAnalytics } from './analytics'
import './custom.css'

export default {
  ...DefaultTheme,
  Layout() {
    return h(DefaultTheme.Layout, null, {
      // Replace VitePress's default top nav with a 1:1 replica of the
      // sandbase.ai site header, and render the site footer full-width at the
      // bottom. The default nav is hidden via custom.css but stays mounted so
      // its search hotkey and mobile sidebar plumbing keep working.
      // The docs sidebar leads with a "Search docs" button (matching the
      // reference design) that triggers VitePress's local search.
      'sidebar-nav-before': () => [h(DocsSearch), h(DocsSectionTabs)],
      'layout-top': () => h(SiteHeader),
      'doc-before': () => [h(TranslationFallbackNotice), h(TutorialCopyAction), h(DocsAgent)],
      'layout-bottom': () => [h(SiteFooter), h(ChatwootWidget)],
    })
  },
  setup() {
    // VitePress resets <html lang> to the locale's language after each
    // navigation. This effect runs after render, so a page's `lang`
    // frontmatter (single-language pages) wins.
    const { frontmatter, lang } = useData()
    onMounted(() => {
      watchEffect(() => {
        document.documentElement.lang = frontmatter.value.lang || lang.value
      }, { flush: 'post' })
    })
  },
  enhanceApp({ app, router }) {
    app.provide(docsFieldKey, shallowRef())
    // K02 analytics: same GA4 property, PostHog project, consent and
    // first-touch attribution as the main site. Route views after start.
    if (typeof window !== 'undefined') {
      const previous = router.onAfterRouteChange
      router.onAfterRouteChange = (to) => {
        void previous?.(to)
        pageView()
      }
      startAnalytics()
    }
    app.component('SandboxPlayground', defineAsyncComponent(() => import('./SandboxPlayground.vue')))
    app.component('HomePage', HomePage)
    app.component('ApiReferencePage', ApiReferencePage)
    app.component('QuickstartOnboard', QuickstartOnboard)
    app.component('QuickstartResources', QuickstartResources)
    app.component('QuickstartPaths', QuickstartPaths)

    // Sync theme with the main site. sandbase-fe stores 'system' | 'light' | 'dark'
    // under localStorage 'theme' (src/theme/theme.ts); 'system' or no value follows the OS.
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('theme')
        const preference = stored === 'light' || stored === 'dark' ? stored : 'system'
        const dark = preference === 'dark' || (preference === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
        document.documentElement.classList.toggle('dark', dark)
        // Keep VitePress's pre-paint script in agreement on the next load.
        localStorage.setItem('vitepress-theme-appearance', preference === 'system' ? 'auto' : preference)
      } catch {
        /* privacy mode */
      }
    }
  }
}
