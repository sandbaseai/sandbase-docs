export function articleTitle(path, title) {
  if (typeof path !== 'string' || path.length > 512 ||
      !/^\/docs\/[a-zA-Z0-9][\w.-]*(?:\/[a-zA-Z0-9][\w.-]*)*\/?$/.test(path)) return ''
  if (typeof title !== 'string' || title.length > 160 || /[\u0000-\u001f\u007f]/.test(title)) return ''
  return title.trim()
}

export function studioFrame(locale) {
  return locale === 'zh-CN'
    ? '/zh-CN/studio/agent?general=1&embed=docs'
    : '/studio/agent?general=1&embed=docs'
}

// Only the anonymous availability check may repeat. Leaving the article
// cancels both the active fetch and any pending reconnect listener.
export async function docsAgentEnabled(signal) {
  for (let attempt = 0; attempt < 2 && !signal.aborted; attempt++) {
    const request = new AbortController()
    const cancel = () => request.abort()
    signal.addEventListener('abort', cancel, { once: true })
    const timeout = setTimeout(cancel, 4000)
    try {
      const enabled = await probe(request.signal)
      if (signal.aborted) return false
      if (enabled !== undefined && !request.signal.aborted) return enabled
    } finally {
      clearTimeout(timeout)
      signal.removeEventListener('abort', cancel)
    }
    if (!attempt) await waitForRetry(signal)
  }
  return false
}

function waitForRetry(signal) {
  return new Promise(resolve => {
    let timer
    function done() {
      clearTimeout(timer)
      window.removeEventListener('online', done)
      signal.removeEventListener('abort', done)
      resolve()
    }
    signal.addEventListener('abort', done, { once: true })
    if (window.navigator.onLine === false) window.addEventListener('online', done, { once: true })
    else timer = setTimeout(done, 1000)
  })
}

async function probe(signal) {
  let response
  try {
    response = await fetch('/lab/api/general-agent/docs-config', {
      method: 'GET', credentials: 'omit', cache: 'no-store', redirect: 'error',
      referrerPolicy: 'no-referrer', signal,
    })
  } catch {
    return undefined
  }
  if ([408, 502, 503, 504].includes(response.status) && !response.headers.has('retry-after')) return undefined
  if (response.status !== 200 || response.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') return false
  try {
    const data = await response.json()
    return data?.enabled === true && Object.keys(data).length === 1
  } catch {
    return false
  }
}

// Keep the group allowlist aligned with Runtime docs-fields.ts. Only use
// published metadata, never the DOM, examples, or a reader's selection.
const requests = new Set([
  'Query parameters', 'Path parameters', 'Headers', 'Request headers', 'Request body', 'Multipart form',
  '查询参数', '路径参数', '请求头', '请求体', 'Multipart 表单',
  'クエリパラメーター', 'パスパラメーター', 'ヘッダー', 'リクエストヘッダー', 'リクエストボディ', 'マルチパートフォーム',
  '쿼리 매개변수', '경로 매개변수', '헤더', '요청 헤더', '요청 본문', 'Multipart 폼',
])
const responses = new Set([
  'Response', 'Response fields', 'Response headers', 'Agent object', 'Session object', 'Artifact object',
  '响应', '响应字段', '响应头', 'Agent 对象', '会话对象', '产物对象',
  'レスポンス', 'レスポンスフィールド', 'レスポンスヘッダー', 'Agent オブジェクト', 'Session オブジェクト', 'アーティファクトオブジェクト',
  '응답', '응답 필드', '응답 헤더', 'Agent 객체', 'Session 객체', '아티팩트 객체',
])

export function fieldDirections(groups = []) {
  const seen = new Map()
  const directions = new Map()
  for (const group of groups) {
    const direction = requests.has(group.title) ? 'request' : responses.has(group.title) ? 'response' : undefined
    if (!direction) continue
    for (const field of group.fields) {
      if (typeof field.name !== 'string') continue
      const names = field.name.split(' · ')
      for (const name of names) {
        if (!/^[A-Za-z][A-Za-z0-9_-]*$/.test(name)) continue
        const key = direction + ':' + name
        // A grouped declaration can also make a standalone field ambiguous.
        if (seen.has(key)) directions.delete(seen.get(key))
        else if (names.length === 1) directions.set(field, direction)
        seen.set(key, field)
      }
    }
  }
  return directions
}
