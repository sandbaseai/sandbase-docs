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

export async function docsAgentEnabled(signal) {
  try {
    const response = await fetch('/lab/api/general-agent/docs-config', {
      method: 'GET', credentials: 'omit', cache: 'no-store', redirect: 'error',
      referrerPolicy: 'no-referrer', signal,
    })
    if (response.status !== 200 || response.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') return false
    const data = await response.json()
    return !signal.aborted && data?.enabled === true && Object.keys(data).length === 1
  } catch {
    return false
  }
}
