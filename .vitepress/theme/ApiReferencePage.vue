<script setup lang="ts">
import { computed, inject, ref } from 'vue'
import { useData } from 'vitepress'
import { generatedApiReferenceSpecs } from './generatedApiReferenceSpecs'
import { useI18n } from './i18n'
import { fieldDirections } from './docs-agent.mjs'
import { docsFieldKey } from './docsField'

type ApiField = {
  name: string
  type: string
  required?: boolean
  description: string
  default?: string
  constraints?: string
}

type ApiFieldGroup = {
  title: string
  description?: string
  schema?: string
  fields: ApiField[]
}

type ApiExample = {
  label: string
  language: string
  code: string
}

type ApiError = {
  status: number | string
  type: string
  description: string
}

type ApiReference = {
  title: string
  method: string
  path: string
  description: string
  operation?: string
  signature?: string
  groups?: ApiFieldGroup[]
  examples: ApiExample[]
  response?: {
    status: string
    code: string
  }
  notes?: Array<{ title: string; description: string }>
  errors?: ApiError[]
}

// Environment resources are internal implementation details. Older generated
// references may still contain environment_id in examples or response samples;
// strip those fields at render time so public docs never advertise the retired
// Environment API.
function sanitizePublicReference(reference: ApiReference): ApiReference {
  const clone = JSON.parse(JSON.stringify(reference)) as ApiReference
  const stripInternalFields = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(stripInternalFields)
    if (!value || typeof value !== 'object') return value
    return Object.fromEntries(
      Object.entries(value)
        .filter(([key]) => key !== 'environment_id' && key !== 'environment_binding')
        .map(([key, entry]) => [key, stripInternalFields(entry)]),
    )
  }
  clone.groups = clone.groups?.map((group) => ({
    ...group,
    fields: group.fields.filter((field) => field.name !== 'environment_id'),
  }))
  clone.examples = (clone.examples ?? []).map((example) => ({
    ...example,
    code: example.code
      .replace(/\s*\\n\s*\\?\s*"environment_id"\s*:\s*"[^"]+",?/g, '')
      .replace(/\s*"environment_id"\s*:\s*"[^"]+",?/g, ''),
  }))
  if (clone.response?.code) {
    try {
      const body = JSON.parse(clone.response.code)
      clone.response.code = JSON.stringify(stripInternalFields(body), null, 2)
    } catch {
      clone.response.code = clone.response.code.replace(/\s*\\n\s*\\?\s*"environment_id"\s*:\s*"[^"]+",?/g, '')
    }
  }
  return clone
}

const { frontmatter } = useData()
const { tx } = useI18n()
const spec = computed<ApiReference>(() => {
  if (frontmatter.value.apiReference) return sanitizePublicReference(frontmatter.value.apiReference)
  if (frontmatter.value.apiReferenceJson) return sanitizePublicReference(JSON.parse(frontmatter.value.apiReferenceJson))
  return sanitizePublicReference(generatedApiReferenceSpecs[frontmatter.value.apiReferenceKey])
})
const askField = inject(docsFieldKey)
const directions = computed(() => fieldDirections(spec.value.groups))
function askLabel(field: ApiField) {
  return directions.value.get(field) === 'request'
    ? tx('Ask about request field {name}', { name: field.name })
    : tx('Ask about response field {name}', { name: field.name })
}
function ask(event: MouseEvent, field: ApiField) {
  const direction = directions.value.get(field)
  if (direction) askField?.value?.(event, { direction, name: field.name })
}
const activeLanguage = ref(0)
const copied = ref(false)
const pageActionsOpen = ref(false)
const pageCopied = ref(false)

function curlRequestParts(reference: ApiReference) {
  // Match by content, not label: some cURL tabs are named after the scenario
  // (for example "Background request").
  const curl = reference.examples?.find((example) => /^\s*curl\b/.test(example.code))?.code ?? ''
  const url = curl.match(/https:\/\/[^\s"'\\]+/)?.[0] ?? `https://api.sandbase.ai${reference.path}`
  const body = curl.match(/-d\s+'([\s\S]*?)'\s*$/)?.[1]
  return { method: reference.method.toUpperCase(), url, body }
}

function pythonExample(reference: ApiReference): ApiExample {
  const { method, url, body } = curlRequestParts(reference)
  const payload = body
    ? `\nimport json\n\npayload = json.loads(r'''${body}''')\n`
    : ''
  const payloadArg = body ? ',\n    json=payload' : ''
  return {
    label: 'Python',
    language: 'python',
    code: `import os\nimport requests\n${payload}\nresponse = requests.request(\n    "${method}",\n    "${url}",\n    headers={"Authorization": f"Bearer {os.environ['SANDBASE_API_KEY']}"}${payloadArg},\n)\nresponse.raise_for_status()\nprint(response.json())`,
  }
}

function typeScriptExample(reference: ApiReference): ApiExample {
  const { method, url, body } = curlRequestParts(reference)
  const bodyOption = body ? `,\n  body: JSON.stringify(${body})` : ''
  return {
    label: 'TypeScript',
    language: 'typescript',
    code: `const response = await fetch('${url}', {\n  method: '${method}',\n  headers: {\n    Authorization: \`Bearer \${process.env.SANDBASE_API_KEY}\`,\n    'Content-Type': 'application/json',\n  }${bodyOption},\n});\n\nif (!response.ok) throw new Error(await response.text());\nconsole.log(await response.json());`,
  }
}

const examples = computed<ApiExample[]>(() => {
  const existing = spec.value.examples ?? []
  const result = [...existing]
  if (!existing.some((example) => example.language === 'python')) result.push(pythonExample(spec.value))
  if (!existing.some((example) => ['typescript', 'javascript'].includes(example.language))) {
    result.push(typeScriptExample(spec.value))
  }
  return result
})

// Two Python examples are common (OpenAI SDK and plain requests); name the SDK
// one by the SDK so the tab row fits the narrow code panel.
function tabLabel(label: string) {
  return label === 'Python (OpenAI SDK)' ? 'OpenAI SDK' : label
}
const activeExample = computed(() => examples.value[activeLanguage.value] ?? examples.value[0])
const highlightedExampleCode = computed(() => highlightCode(activeExample.value?.code ?? '', activeExample.value?.language))
const highlightedResponseCode = computed(() => highlightCode(spec.value.response?.code ?? '', 'json'))
const modelIdentifier = computed(() => spec.value.groups
  ?.flatMap((group) => group.fields)
  .find((field) => field.name === 'model')
  ?.default)
const modelDetailUrl = computed(() => {
  if (!modelIdentifier.value?.includes('/')) return 'https://www.sandbase.ai/models'
  const [vendor, ...modelSlugParts] = modelIdentifier.value.split('/')
  // Remaining API reference pages document models (native protocols, inference
  // contracts); model pages live at /models/{vendor}/{model} on the main site.
  return `https://www.sandbase.ai/models/${encodeURIComponent(vendor)}/${modelSlugParts.map(encodeURIComponent).join('/')}`
})
const pageMarkdown = computed(() => apiReferenceMarkdown(spec.value, examples.value))

async function copyCode() {
  if (!activeExample.value?.code || typeof navigator === 'undefined') return
  await navigator.clipboard.writeText(activeExample.value.code)
  copied.value = true
  window.setTimeout(() => (copied.value = false), 1400)
}

async function copyPageMarkdown() {
  if (typeof navigator === 'undefined') return
  await navigator.clipboard.writeText(pageMarkdown.value)
  pageCopied.value = true
  pageActionsOpen.value = false
  window.setTimeout(() => (pageCopied.value = false), 1400)
}

function openMarkdownSource() {
  if (typeof window === 'undefined') return
  const markdownBlob = new Blob([pageMarkdown.value], { type: 'text/markdown;charset=utf-8' })
  const markdownUrl = URL.createObjectURL(markdownBlob)
  window.open(markdownUrl, '_blank', 'noopener,noreferrer')
  window.setTimeout(() => URL.revokeObjectURL(markdownUrl), 60_000)
  pageActionsOpen.value = false
}

function openModelDetail() {
  if (typeof window === 'undefined') return
  window.open(modelDetailUrl.value, '_blank', 'noopener,noreferrer')
  pageActionsOpen.value = false
}

function apiReferenceMarkdown(reference: ApiReference, apiExamples: ApiExample[]) {
  const parts: string[] = [
    `# ${reference.title}`,
    '',
  ]
  if (reference.signature) {
    parts.push(`\`${reference.signature}\``, '')
  }
  parts.push(`\`${reference.method.toUpperCase()} ${reference.path}\``, '', reference.description, '')

  reference.groups?.forEach((group) => {
    parts.push(`## ${group.title}`, '')
    if (group.description) parts.push(group.description, '')
    if (group.schema) parts.push(`${tx('Schema:')} \`${group.schema}\``, '')
    group.fields.forEach((field) => {
      const required = field.required ? tx('required') : tx('optional')
      parts.push(`- \`${field.name}\` (${field.type}, ${required}): ${field.description}`)
      if (field.constraints) parts.push(`  ${field.constraints}`)
      if (field.default !== undefined) parts.push(`  ${tx('Default:')} \`${field.default}\``)
    })
    parts.push('')
  })

  if (apiExamples.length) {
    parts.push(`## ${tx('Examples')}`, '')
    apiExamples.forEach((example) => {
      parts.push(`### ${example.label}`, '', `\`\`\`${example.language}`, example.code, '```', '')
    })
  }

  if (reference.response) {
    parts.push(`## ${tx('Response')}`, '', `${tx('Status:')} \`${reference.response.status}\``, '', '```json', reference.response.code, '```', '')
  }

  if (reference.notes?.length) {
    parts.push(`## ${tx('Response states')}`, '')
    reference.notes.forEach((note) => {
      parts.push(`### ${note.title}`, '')
      try {
        JSON.parse(note.description)
        parts.push('```json', note.description, '```', '')
      } catch {
        parts.push(note.description, '')
      }
    })
  }

  return parts.join('\n').trimEnd()
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function highlightJson(code: string) {
  const escaped = escapeHtml(code)
  return escaped.replace(
    /("(?:\\.|[^"\\])*"(?=\s*:)|"(?:\\.|[^"\\])*"|-?\d+(?:\.\d+)?(?:e[+-]?\d+)?\b|\btrue\b|\bfalse\b|\bnull\b)/gi,
    (token, _match, offset, source) => {
      let tokenClass = 'syntax-number'
      if (token.startsWith('"')) tokenClass = /^\s*:/.test(source.slice(offset + token.length)) ? 'syntax-key' : 'syntax-string'
      if (/^(true|false|null)$/i.test(token)) tokenClass = 'syntax-literal'
      return `<span class="${tokenClass}">${token}</span>`
    },
  )
}

function highlightScript(code: string) {
  const escaped = escapeHtml(code)
  return escaped.replace(
    /(https?:\/\/[^\s'"\\]+)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|((?:^|(?<=\s))(?:#|\/\/)[^\n]*)|\b(curl|const|let|await|async|if|else|throw|new|return|import|from|as|with|def|for|in|not|and|or)\b|\b(True|False|None|true|false|null|\d+(?:\.\d+)?)\b|(\s-{1,2}[A-Za-z][A-Za-z0-9-]*)|\b([A-Za-z_][A-Za-z0-9_]*)(?=\()/gm,
    (token, url, stringValue, comment, keyword, literal, flag, fn) => {
      const tokenClass = url || stringValue
        ? 'syntax-string'
        : comment
          ? 'syntax-comment'
          : keyword || flag
            ? 'syntax-keyword'
            : literal
              ? 'syntax-number'
              : fn
                ? 'syntax-function'
                : ''
      return tokenClass ? `<span class="${tokenClass}">${token}</span>` : token
    },
  )
}
function highlightCode(code: string, language = '') {
  if (language === 'json') return highlightJson(code)
  return highlightScript(code)
}
</script>

<template>
  <article v-if="spec" class="api-reference-page">
    <div class="api-page-actions">
      <div class="api-page-actions-menu">
        <button class="api-page-copy-primary" type="button" @click="copyPageMarkdown">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M8 8h10v12H8z" />
            <path d="M6 16H4V4h12v2" />
          </svg>
          {{ pageCopied ? tx('Copied') : tx('Copy page') }}
        </button>
        <button
          class="api-page-copy-toggle"
          type="button"
          :aria-expanded="pageActionsOpen"
          :aria-label="tx('Open page actions')"
          @click="pageActionsOpen = !pageActionsOpen"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      </div>

      <div v-if="pageActionsOpen" class="api-page-actions-dropdown">
        <button type="button" @click="copyPageMarkdown">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M8 8h10v12H8z" />
            <path d="M6 16H4V4h12v2" />
          </svg>
          {{ tx('Copy page as Markdown') }}
        </button>
        <button type="button" @click="openMarkdownSource">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M7 17 17 7" />
            <path d="M8 7h9v9" />
          </svg>
          {{ tx('Open Markdown') }}
        </button>
        <button type="button" @click="openModelDetail">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M7 17 17 7" />
            <path d="M8 7h9v9" />
          </svg>
          {{ tx('View model details') }}
        </button>
      </div>
    </div>

    <header class="api-reference-hero">
      <h1>{{ spec.title }}</h1>
      <code v-if="spec.signature" class="api-reference-signature">{{ spec.signature }}</code>
      <div class="api-reference-endpoint">
        <span :class="['api-method', `is-${spec.method.toLowerCase()}`]">{{ spec.method }}</span>
        <code>{{ spec.path }}</code>
      </div>
      <p class="api-reference-description">{{ spec.description }}</p>
    </header>

    <div class="api-reference-layout">
      <main class="api-reference-fields">
        <section v-for="group in spec.groups" :key="group.title" class="api-field-group">
          <div class="api-section-heading">
            <h2>{{ group.title }}</h2>
            <p v-if="group.description">{{ group.description }}</p>
          </div>

          <div v-if="group.schema" class="api-schema-heading">
            <span aria-hidden="true">⌄</span>
            <code>{{ group.schema }}</code>
          </div>

          <div :class="['api-field-list', { 'has-schema': group.schema }]">
            <article v-for="field in group.fields" :key="field.name" class="api-field-row">
              <div class="api-field-meta">
                <span class="api-field-type">
                  <template v-if="!field.required">{{ tx('Optional') }}&lt;</template>{{ field.type }}<template v-if="!field.required">&gt;</template>
                </span>
                <code class="api-field-name">{{ field.name }}</code>
                <span v-if="field.required" class="api-field-required">{{ tx('required') }}</span>
                <button v-if="askField && directions.has(field)" type="button" class="api-field-ask"
                  :aria-label="askLabel(field)" :title="askLabel(field)" aria-haspopup="dialog" @click="ask($event, field)">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M20 13v3a2 2 0 0 1-2 2H9l-5 3V6a2 2 0 0 1 2-2h5M17 2l1.6 4.4L23 8l-4.4 1.6L17 14l-1.6-4.4L11 8l4.4-1.6Z"/>
                  </svg>
                </button>
              </div>
              <p>{{ field.description }}</p>
              <p v-if="field.constraints" class="api-field-constraints">{{ field.constraints }}</p>
              <p v-if="field.default !== undefined" class="api-field-default">{{ tx('Default:') }} <code>{{ field.default }}</code></p>
            </article>
          </div>
        </section>

        <section v-if="spec.notes?.length" class="api-notes">
          <article v-for="note in spec.notes" :key="note.title">
            <h3>{{ note.title }}</h3>
            <p>{{ note.description }}</p>
          </article>
        </section>

        <section v-if="spec.errors?.length" class="api-errors">
          <h2>{{ tx('Errors') }}</h2>
          <div v-for="error in spec.errors" :key="`${error.status}-${error.type}`" class="api-error-row">
            <span>{{ error.status }}</span>
            <code>{{ error.type }}</code>
            <p>{{ error.description }}</p>
          </div>
        </section>
      </main>

      <aside class="api-reference-examples" :aria-label="tx('Code examples')">
        <div class="api-examples-sticky">
          <div class="api-example-card">
            <div class="api-example-toolbar">
              <div class="api-example-tabs" role="tablist" :aria-label="tx('Example language')">
                <button
                  v-for="(example, index) in examples"
                  :key="example.label"
                  :class="{ active: activeLanguage === index }"
                  type="button"
                  role="tab"
                  :aria-selected="activeLanguage === index"
                  @click="activeLanguage = index"
                >
                  {{ tabLabel(example.label) }}
                </button>
              </div>
              <button class="api-copy-button" type="button" @click="copyCode">
                {{ copied ? tx('Copied') : tx('Copy') }}
              </button>
            </div>
            <pre><code :class="`language-${activeExample?.language ?? 'text'}`" v-html="highlightedExampleCode"></code></pre>
          </div>

          <div v-if="spec.response" class="api-example-card api-response-card">
            <div class="api-response-heading">
              <span>{{ tx('Response') }}</span>
              <code>{{ spec.response.status }}</code>
            </div>
            <pre><code class="language-json" v-html="highlightedResponseCode"></code></pre>
          </div>

        </div>
      </aside>
    </div>
  </article>
</template>

<style scoped>
.api-reference-page {
  --api-border: var(--vp-c-divider);
  --api-soft: var(--sb-surface-alt);
  --api-muted: var(--sb-ink-subtle);
  --api-green: var(--sb-accent);
  position: relative;
  color: var(--vp-c-text-1);
  min-width: 0;
  overflow: hidden;
}

.api-page-actions {
  position: absolute;
  top: 0;
  right: 0;
  z-index: 3;
  display: grid;
  justify-items: end;
  gap: 8px;
}

.api-page-actions-menu {
  display: inline-flex;
  overflow: hidden;
  border: 1px solid var(--api-border);
  border-radius: 0;
  border-color: var(--color-line-control);
  background: var(--sb-surface);
}

.api-page-copy-primary,
.api-page-copy-toggle,
.api-page-actions-dropdown button {
  border: 0;
  background: transparent;
  color: var(--vp-c-text-1);
  cursor: pointer;
  font: inherit;
}

.api-page-copy-primary {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 34px;
  padding: 0 12px;
  font-size: 13px;
  font-weight: 500;
}

.api-page-copy-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  min-height: 34px;
  border-left: 1px solid var(--api-border);
  color: var(--vp-c-text-2);
}

.api-page-copy-primary:hover,
.api-page-copy-toggle:hover,
.api-page-actions-dropdown button:hover {
  background: var(--api-soft);
}

.api-page-actions svg {
  width: 16px;
  height: 16px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.api-page-actions-dropdown {
  min-width: 220px;
  padding: 8px;
  border-radius: 0;
  background: var(--sb-surface);
  box-shadow: var(--shadow-float);
}

.api-page-actions-dropdown button {
  display: flex;
  align-items: center;
  gap: 11px;
  width: 100%;
  min-height: 38px;
  padding: 0 10px;
  border-radius: 0;
  color: var(--vp-c-text-1);
  font-size: 13px;
  text-align: left;
}

.api-reference-hero {
  max-width: 820px;
  padding-bottom: 42px;
}

.api-reference-hero h1 {
  margin: 0 0 24px;
  border: 0;
  font-size: clamp(30px, 2.6vw, 38px);
  font-weight: 500;
  letter-spacing: -.025em;
  line-height: 1.04;
}

.api-reference-signature {
  display: block;
  margin: 0 0 15px;
  padding: 0;
  background: transparent;
  color: var(--vp-c-text-2);
  font-size: 13px;
  white-space: normal;
}

.api-reference-endpoint {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 22px;
}

.api-reference-endpoint code {
  padding: 0;
  background: transparent;
  color: var(--vp-c-text-2);
  font-size: 15px;
}

.api-method {
  display: inline-flex;
  align-items: center;
  height: 28px;
  padding: 0 9px;
  border-radius: 0;
  border: 0;
  background: var(--color-tint-cyan);
  color: var(--color-tint-fg);
  font-family: var(--vp-font-family-mono);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: .08em;
}

.api-method.is-post { background: var(--sb-ink); color: var(--sb-canvas); }
.api-method.is-delete { background: transparent; box-shadow: inset 0 0 0 1px currentColor; color: var(--sb-error-text, var(--color-error)); }

.api-reference-description {
  margin: 0;
  color: var(--vp-c-text-2);
  max-width: 700px;
  font-size: 14px;
  line-height: 1.55;
}

.api-reference-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(320px, .92fr);
  gap: 32px;
  align-items: start;
}

.api-reference-fields,
.api-reference-examples {
  min-width: 0;
}

.api-field-group,
.api-errors {
  margin: 0 0 38px;
}

.api-section-heading,
.api-errors > h2 {
  margin: 0 0 20px;
}

.api-section-heading h2,
.api-errors > h2 {
  margin: 0 0 6px;
  border: 0;
  font-size: 18px;
  font-weight: 500;
  letter-spacing: -.015em;
}

.api-section-heading p {
  margin: 0;
  color: var(--api-muted);
  font-size: 14px;
}

.api-field-list {
  border-top: 1px solid var(--api-border);
}

.api-schema-heading {
  display: flex;
  align-items: center;
  gap: 9px;
  min-height: 46px;
  padding: 0 2px;
  border-top: 1px solid var(--api-border);
  border-bottom: 1px solid var(--api-border);
  color: var(--vp-c-text-2);
}

.api-schema-heading span {
  font-size: 15px;
}

.api-schema-heading code {
  padding: 0;
  background: transparent;
  color: var(--vp-c-text-1);
  font-size: 12.5px;
  font-weight: 500;
}

.api-field-list.has-schema {
  margin-left: 11px;
  padding-left: 20px;
  border-top: 0;
  border-left: 1px solid var(--api-border);
}

.api-field-row {
  padding: 16px 0 17px;
  border-bottom: 1px solid var(--api-border);
}

.api-field-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
  margin-bottom: 5px;
}

.api-field-ask {
  display: inline-grid;
  place-items: center;
  margin: -5px 0 -5px auto;
  width: 32px;
  height: 32px;
  color: var(--vp-c-text-2);
  border-radius: 6px;
  cursor: pointer;
}
.api-field-ask:hover, .api-field-ask:focus-visible {
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-brand-1);
}
.api-field-ask:focus-visible { outline: 2px solid currentColor; outline-offset: -2px; }
.api-field-ask svg {
  width: 17px;
  height: 17px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.65;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.api-field-name {
  padding: 0;
  background: transparent;
  color: var(--vp-c-text-1);
  font-size: 12.5px;
  font-weight: 500;
}

.api-field-type {
  color: var(--sb-accent);
  font-family: var(--vp-font-family-mono);
  font-size: 12px;
  font-weight: 500;
}

.api-field-required {
  padding: 0;
  border-radius: 0;
  font-size: 11px;
  font-weight: 700;
  font-family: var(--vp-font-family-mono);
  letter-spacing: .03em;
  text-transform: uppercase;
}

.api-field-required { background: transparent; color: var(--sb-error-text, var(--color-error)); }

.api-field-row p {
  margin: 0;
  color: var(--vp-c-text-2);
  font-size: 13px;
  line-height: 1.55;
}

.api-field-row .api-field-default {
  margin-top: 7px;
  color: var(--api-muted);
  font-size: 12px;
}

.api-field-row .api-field-constraints {
  margin-top: 6px;
  color: var(--api-muted);
  font-size: 12px;
}

.api-notes {
  margin: 2px 0 38px;
  border-top: 1px solid var(--api-border);
}

.api-notes article {
  display: grid;
  grid-template-columns: 112px 1fr;
  gap: 16px;
  padding: 15px 0;
  border-bottom: 1px solid var(--api-border);
}

.api-notes h3 { margin: 0; font-size: 13px; }
.api-notes p { margin: 0; color: var(--vp-c-text-2); font-size: 13px; line-height: 1.6; }

.api-error-row {
  display: grid;
  grid-template-columns: 46px 142px 1fr;
  gap: 12px;
  padding: 14px 0;
  border-bottom: 1px solid var(--api-border);
  align-items: baseline;
  font-size: 13px;
}

.api-error-row code { padding: 0; background: transparent; }
.api-error-row p { margin: 0; color: var(--vp-c-text-2); }

.api-examples-sticky {
  position: sticky;
  top: 90px;
  display: grid;
  gap: 16px;
}

.api-example-card {
  overflow: hidden;
  border: 1px solid var(--sb-panel);
  border-radius: 0;
  background: var(--sb-panel);
  color: var(--sb-panel-fg);
}

.api-example-toolbar,
.api-response-heading {
  display: flex;
  min-height: 50px;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0 12px;
  border-bottom: 1px solid color-mix(in srgb, var(--color-panel-fg-label) 30%, transparent);
}

.api-example-tabs {
  display: flex;
  align-self: stretch;
  gap: 0;
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: none;
}

.api-example-tabs::-webkit-scrollbar { display: none; }

.api-example-tabs button,
.api-copy-button {
  border: 0;
  background: transparent;
  color: var(--color-panel-fg-label);
  cursor: pointer;
  font: inherit;
}

.api-example-tabs button {
  padding: 0 8px;
  border-radius: 0;
  font-family: var(--vp-font-family-mono);
  font-size: 11px;
  font-weight: 500;
  letter-spacing: .04em;
  text-transform: uppercase;
  white-space: nowrap;
}

.api-example-tabs button:hover { color: var(--sb-panel-fg); }

.api-example-tabs button.active {
  background: transparent;
  color: var(--sb-panel-fg);
  box-shadow: inset 0 -2px 0 var(--color-tint-cyan);
}

.api-copy-button {
  flex: none;
  padding: 6px 8px;
  font-family: var(--vp-font-family-mono);
  font-size: 11px;
  letter-spacing: .08em;
  text-transform: uppercase;
}

.api-copy-button:hover { color: var(--sb-panel-fg); }

@media (max-width: 480px) {
  .api-example-toolbar { gap: 4px; padding: 0 8px; }
  .api-example-tabs button { padding: 0 6px; letter-spacing: .02em; }
  .api-copy-button { padding: 6px 4px; letter-spacing: .02em; }
}

.api-example-card pre {
  /* Room for a full request on a laptop screen; the response panel sits below. */
  max-height: clamp(360px, calc(100vh - 360px), 640px);
  margin: 0;
  padding: 18px 20px;
  border-radius: 0;
  background: transparent;
  overflow: auto;
}

.api-example-card pre code {
  color: var(--color-panel-fg);
  font-size: 13px;
  line-height: 1.7;
}

.api-example-card pre code :deep(.syntax-key) { color: var(--sb-syntax-property); }
.api-example-card pre code :deep(.syntax-keyword) { color: var(--sb-syntax-keyword); }
.api-example-card pre code :deep(.syntax-string) { color: var(--sb-syntax-string); }
.api-example-card pre code :deep(.syntax-number),
.api-example-card pre code :deep(.syntax-literal) { color: var(--sb-syntax-number); }
.api-example-card pre code :deep(.syntax-function) { color: var(--sb-syntax-function); }
.api-example-card pre code :deep(.syntax-comment) { color: var(--sb-syntax-comment); font-style: italic; }

.api-response-heading {
  color: var(--color-panel-fg-label);
  font-family: var(--vp-font-family-mono);
  font-size: 11px;
  font-weight: 500;
  letter-spacing: .08em;
  text-transform: uppercase;
}

.api-response-heading code {
  /* Match the 11px panel label; inherited code sizing shrank it below 10px. */
  font-size: 11px;
  padding: 2px 7px;
  border: 0;
  background: color-mix(in srgb, var(--color-panel-fg) 12%, transparent);
  color: var(--color-panel-fg);
}

@media (max-width: 1180px) {
  .api-reference-layout {
    grid-template-columns: minmax(0, 1fr) minmax(300px, .9fr);
    gap: 24px;
  }
}

@media (max-width: 920px) {
  .api-page-actions {
    position: static;
    justify-items: start;
    margin-bottom: 24px;
  }

  .api-reference-layout { grid-template-columns: 1fr; }
  .api-examples-sticky { position: static; }
  .api-reference-examples { order: -1; }
}

@media (max-width: 640px) {
  .api-reference-hero { padding-bottom: 28px; }
  .api-reference-endpoint { align-items: flex-start; }
  .api-reference-endpoint code { overflow-wrap: anywhere; }
  .api-error-row { grid-template-columns: 42px 1fr; }
  .api-error-row p { grid-column: 2; }
  .api-notes article { grid-template-columns: 1fr; gap: 4px; }
}
</style>
