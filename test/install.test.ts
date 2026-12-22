import { describe, expect, it } from 'vitest'
import { createApp } from '../src/app'
import { makeEnv, TOKEN } from './helpers'

const get = (path: string) => createApp().request(`http://decisions.test${path}`, {}, makeEnv())

describe('public install pages', () => {
  it('/install.md is public markdown with the endpoint of the current host', async () => {
    const r = await get('/install.md')
    expect(r.status).toBe(200)
    expect(r.headers.get('content-type')).toBe('text/markdown; charset=utf-8')
    const t = await r.text()
    expect(t).toContain('claude mcp add --transport http --scope user decisions http://decisions.test/mcp')
    expect(t).not.toContain(TOKEN)
  })

  it('/install is public HTML that hands the agent the .md URL', async () => {
    const r = await get('/install')
    expect(r.status).toBe(200)
    expect(r.headers.get('content-type')).toContain('text/html')
    const t = await r.text()
    expect(t).toContain('from http://decisions.test/install.md</pre>')
    expect(t).not.toContain(TOKEN)
  })

  it('exempts only those exact paths from auth', async () => {
    for (const p of ['/install/', '/install/x', '/install.md/x', '/installer', '/', '/visualize', '/v1/calls', '/mcp']) {
      expect((await get(p)).status, p).toBe(401)
    }
  })
})
