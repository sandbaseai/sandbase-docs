import assert from 'node:assert/strict'
import worker from '../worker/index.js'
const redirectingAssets = {
  async fetch() {
    return new Response(null, { status: 307, headers: { Location: '/models/supported' } })
  },
}
const rewritten = await worker.fetch(
  new Request('https://www.sandbase.ai/docs/guides/streaming.html'),
  { ASSETS: redirectingAssets },
)
// Clean-URL redirects keep the docs mount point and are permanent.
assert.equal(rewritten.status, 301)
assert.equal(rewritten.headers.get('Location'), '/docs/models/supported')
const outside = await worker.fetch(new Request('https://www.sandbase.ai/models/supported'), { ASSETS: redirectingAssets })
assert.equal(outside.status, 404)

const okAssets = { async fetch() { return new Response('ok', { status: 200 }) } }
const retired = async (path) => {
  const response = await worker.fetch(new Request(`https://www.sandbase.ai${path}`), { ASSETS: okAssets })
  return [response.status, response.headers.get('Location')]
}
// Per-model references moved to the main site, in one hop.
assert.deepEqual(await retired('/docs/model-api-reference/platform-apis/tiktok/analytics/detect-fake-views'), [301, 'https://www.sandbase.ai/apis/tiktok/analytics/detect-fake-views/docs'])
assert.deepEqual(await retired('/docs/model-api-reference/platform-apis/tiktok/analytics/detect-fake-views.html'), [301, 'https://www.sandbase.ai/apis/tiktok/analytics/detect-fake-views/docs'])
assert.deepEqual(await retired('/docs/model-api-reference/llm-models/openai/gpt-5.5'), [301, 'https://www.sandbase.ai/models/openai/gpt-5.5/docs'])
assert.deepEqual(await retired('/docs/model-api-reference/platform-apis'), [301, 'https://www.sandbase.ai/apis'])
// A model page that still exists wins over the generic list (GSC-listed URLs, 2026-11-24).
assert.deepEqual(await retired('/docs/model-api-reference/llm-models/google/gemma-4-31b-it'), [301, 'https://www.sandbase.ai/models/google/gemma-4-31b-it'])
// Retired catalog and product pages.
assert.deepEqual(await retired('/docs/store/'), [301, 'https://www.sandbase.ai/models'])
assert.deepEqual(await retired('/docs/models/supported'), [301, 'https://www.sandbase.ai/models'])
assert.deepEqual(await retired('/docs/agents/schedules'), [301, 'https://www.sandbase.ai/docs/agents/'])
assert.deepEqual(await retired('/docs/api-reference/services/create'), [301, 'https://www.sandbase.ai/docs/api-reference/agents/'])
assert.deepEqual(await retired('/docs/api-reference/deployments/create.html'), [301, 'https://www.sandbase.ai/docs/api-reference/agents/'])
// Kept pages are served, including the Seedance protocol reference and Secrets.
assert.deepEqual(await retired('/docs/model-api-reference/official-native-api/openai/gpt-image-2'), [301, 'https://www.sandbase.ai/docs/api-reference/images/generations'])
assert.deepEqual(await retired('/docs/model-api-reference/official-native-api/bytedance/seedance-2.5-official.html'), [301, 'https://www.sandbase.ai/docs/api-reference/volcengine-contents-generations'])
assert.deepEqual(await retired('/docs/model-api-reference/'), [301, 'https://www.sandbase.ai/docs/api-reference/'])
assert.deepEqual(await retired('/docs/model-api-reference'), [301, 'https://www.sandbase.ai/docs/api-reference/'])
assert.deepEqual(await retired('/docs/model-api-reference/official-native-api/google/unknown-page'), [301, 'https://www.sandbase.ai/docs/api-reference/'])
assert.deepEqual(await retired('/docs/api-reference/volcengine-contents-generations'), [200, null])
assert.deepEqual(await retired('/docs/admin/rate-limits.html'), [301, 'https://www.sandbase.ai/docs/guides/rate-limiting'])
assert.deepEqual(await retired('/docs/api-reference/secrets/'), [301, 'https://www.sandbase.ai/docs/agents/api-credentials#with-the-api'])
assert.deepEqual(await retired('/docs/guides/streaming'), [200, null])
console.log('Worker routing: ok (docs mount preserved, clean URLs permanent, retired pages redirect once)')

// Withdrawn languages send readers to the English page.
assert.deepEqual(await retired('/docs/fr/guides/streaming'), [301, 'https://www.sandbase.ai/docs/guides/streaming'])
assert.deepEqual(await retired('/docs/zh-TW/'), [301, 'https://www.sandbase.ai/docs/'])
assert.deepEqual(await retired('/docs/de'), [301, 'https://www.sandbase.ai/docs/'])
// Published languages and English sections that start with a locale code are served.
assert.deepEqual(await retired('/docs/ja/guides/streaming'), [200, null])
assert.deepEqual(await retired('/docs/id-card'), [200, null])
