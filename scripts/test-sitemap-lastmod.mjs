import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import test from 'node:test'
import {
  gitLastmodForFile,
  hasReliableGitHistory,
  lastmodForSitemapUrl,
  sourceFileForSitemapUrl,
} from '../.vitepress/sitemap-lastmod.mjs'

function gitDate(file) {
  return execFileSync('git', ['log', '-1', '--format=%cI', '--', file], { encoding: 'utf8' }).trim()
}

test('sitemap URLs map to the Markdown source that supplies the page', () => {
  assert.equal(sourceFileForSitemapUrl(''), 'index.md')
  assert.equal(sourceFileForSitemapUrl('/'), 'index.md')
  assert.equal(sourceFileForSitemapUrl('guides/streaming'), 'guides/streaming.md')
  assert.equal(sourceFileForSitemapUrl('setup/'), 'setup/index.md')
  assert.equal(sourceFileForSitemapUrl('https://www.sandbase.ai/docs/'), 'index.md')
  assert.equal(sourceFileForSitemapUrl('https://www.sandbase.ai/docs/admin/billing'), 'admin/billing.md')
  assert.equal(sourceFileForSitemapUrl('zh-CN/'), 'i18n/zh-CN/index.md')
  assert.equal(sourceFileForSitemapUrl('zh-CN/guides/streaming'), 'i18n/zh-CN/guides/streaming.md')
  assert.equal(sourceFileForSitemapUrl('https://www.sandbase.ai/docs/ja/setup/'), 'i18n/ja/setup/index.md')
  assert.equal(sourceFileForSitemapUrl('ko/api-reference/mcp-connections/'), 'i18n/ko/api-reference/mcp-connections/index.md')
  assert.equal(sourceFileForSitemapUrl('getting-started/quickstart-cn'), 'getting-started/quickstart-cn.md')
  assert.equal(sourceFileForSitemapUrl('guides/skills/zh/'), 'guides/skills/zh/index.md')
})

test('lastmod uses git history of the page source and is omitted without it', () => {
  assert.equal(hasReliableGitHistory(), true)
  const english = lastmodForSitemapUrl('guides/streaming')
  const chinese = lastmodForSitemapUrl('zh-CN/guides/streaming')
  assert.equal(english, gitDate('guides/streaming.md'))
  assert.equal(chinese, gitDate('i18n/zh-CN/guides/streaming.md'))
  assert.equal(gitLastmodForFile('guides/streaming.md'), english)
  assert.equal(lastmodForSitemapUrl('this-page-does-not-exist'), undefined)
  assert.notEqual(english, chinese)
})
