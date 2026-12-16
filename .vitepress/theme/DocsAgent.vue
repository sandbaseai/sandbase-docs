<script setup lang="ts">
import { inject, onMounted, ref, watch } from 'vue'
import { useData, useRoute } from 'vitepress'
import { useI18n } from './i18n'
import { articleTitle, docsAgentEnabled, studioFrame } from './docs-agent.mjs'
import { docsFieldKey, type FieldHint } from './docsField'

const askField = inject(docsFieldKey)!
const hint = ref<FieldHint & { path: string }>()
let invoker: HTMLElement | undefined
const { page } = useData()
const route = useRoute()
const { tx, locale } = useI18n()
const title = ref('')
const active = ref(false)
const panel = ref<HTMLDialogElement>()
let frameKeys: AbortController | undefined

// Keyboard events in a child browsing context do not bubble to the dialog.
function bindEscape(event: Event) {
  frameKeys?.abort()
  const child = (event.currentTarget as HTMLIFrameElement).contentDocument
  if (!child || !active.value) return
  frameKeys = new AbortController()
  child.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !event.defaultPrevented && !event.isComposing) panel.value?.close()
  }, { signal: frameKeys.signal })
}

onMounted(() => {
  if (window !== window.top) return
  watch(() => route.path, async (_, __, onCleanup) => {
    const path = window.location.pathname
    const label = articleTitle(path, page.value.title)
    if (!label || page.value.isNotFound) return
    const request = new AbortController()
    const timeout = window.setTimeout(() => request.abort(), 4000)
    onCleanup(() => {
      askField.value = undefined
      invoker = undefined
      hint.value = undefined
      request.abort()
      window.clearTimeout(timeout)
      frameKeys?.abort()
      panel.value?.close()
      active.value = false
      title.value = ''
    })
    const enabled = await docsAgentEnabled(request.signal)
    window.clearTimeout(timeout)
    if (!enabled || request.signal.aborted || path !== window.location.pathname) return
    title.value = label
    askField.value = (event, field) => {
      if (!request.signal.aborted && path === window.location.pathname && page.value.title.trim() === label)
        open(event, { ...field, path })
    }
  }, { immediate: true, flush: 'post' })
})

function open(event: MouseEvent, field?: FieldHint & { path: string }) {
  if (!panel.value || panel.value.open || active.value) return
  invoker = event.currentTarget as HTMLElement
  hint.value = field
  panel.value.showModal()
  active.value = true
}
function closed() {
  frameKeys?.abort()
  active.value = false
  hint.value = undefined
  invoker?.focus({ preventScroll: true })
  invoker = undefined
}
</script>

<template>
  <div v-if="title" class="docs-agent">
    <button type="button" :data-sb-doc-title="title" aria-haspopup="dialog"
      :aria-expanded="active" @click="open">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M20 13v3a2 2 0 0 1-2 2H9l-5 3V6a2 2 0 0 1 2-2h5M17 2l1.6 4.4L23 8l-4.4 1.6L17 14l-1.6-4.4L11 8l4.4-1.6Z"/>
      </svg>
      {{ tx('Ask about this page') }}
    </button>
    <dialog ref="panel" :aria-label="tx('Ask about this page')" @close="closed" @click.self="panel?.close()">
      <header>
        <strong>{{ tx('Ask about this page') }}</strong>
        <button type="button" autofocus :aria-label="tx('Close')" @click="panel?.close()">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg>
        </button>
      </header>
      <iframe v-if="active" :src="studioFrame(locale)" :title="tx('Ask about this page')"
        :data-sb-doc-path="hint?.path" :data-sb-doc-direction="hint?.direction" :data-sb-doc-field="hint?.name"
        referrerpolicy="no-referrer" @load="bindEscape" />
    </dialog>
  </div>
</template>

<style scoped>
.docs-agent { display: flex; justify-content: flex-end; margin-bottom: 16px; }
button { display: inline-flex; align-items: center; gap: 8px; min-height: 36px; padding: 0 12px; border: 1px solid var(--vp-c-divider); background: var(--vp-c-bg); color: var(--vp-c-text-1); cursor: pointer; font-size: 13px; font-weight: 500; }
button:hover { background: var(--vp-c-bg-soft); }
button:focus-visible { outline: 2px solid var(--vp-c-brand-1); outline-offset: 3px; }
svg { width: 17px; height: 17px; fill: none; stroke: currentColor; stroke-width: 1.65; stroke-linecap: round; stroke-linejoin: round; }
dialog { position: fixed; inset: 0 0 0 auto; margin: 0; padding: 0; width: min(100%, 30rem); max-width: 100%; height: 100dvh; max-height: 100%; border: 0; background: var(--vp-c-bg); color: var(--vp-c-text-1); box-shadow: -10px 0 36px rgb(0 0 0 / 12%); }
dialog[open] { display: flex; flex-direction: column; }
dialog::backdrop { background: rgb(10 12 22 / 30%); }
header { display: flex; align-items: center; justify-content: space-between; padding: 8px 12px 8px 20px; border-bottom: 1px solid var(--vp-c-divider); font-size: 15px; }
header button { border: 0; min-height: 44px; }
header svg { width: 20px; height: 20px; }
iframe { display: block; width: 100%; min-height: 0; flex: 1; border: 0; }
:global(html:has(.docs-agent dialog[open])) { overflow: hidden; }
</style>
