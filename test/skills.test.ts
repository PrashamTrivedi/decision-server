import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { createApp } from '../src/app'
import { ROUTE_TABLE } from '../src/routes'
import { questionsSchema } from '../src/schema'
import { SKILL_FILES } from '../src/skills'
import { makeCtx } from './d1fake'
import { auth, fakeAi, makeEnv, TOKEN } from './helpers'

const URI = 'skill://decision-server/SKILL.md'
const REV = '2026-07-28'
const app = createApp()
const env = makeEnv({ AI: fakeAi(() => ({})).ai })

/** A 2026-07-28 request: the revision that has the Skills extension. */
async function rpc(method: string, params: Record<string, unknown> = {}, headers: Record<string, string> = auth) {
  const res = await app.request(
    'http://decisions.test/mcp',
    {
      method: 'POST',
      headers: {
        ...headers, Host: 'decisions.test', 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', 'MCP-Protocol-Version': REV, 'Mcp-Method': method,
        ...(method === 'resources/read' ? { 'Mcp-Name': String(params.uri) } : {}),
      },
      body: JSON.stringify({
        jsonrpc: '2.0', id: 1, method,
        params: { ...params, _meta: { 'io.modelcontextprotocol/protocolVersion': REV, 'io.modelcontextprotocol/clientInfo': { name: 't', version: '1' }, 'io.modelcontextprotocol/clientCapabilities': {} } },
      }),
    },
    env,
    makeCtx() as any,
  )
  const raw = await res.text()
  const line = raw.split('\n').filter((l) => l.startsWith('data:')).pop()
  let json: any = null
  try { json = JSON.parse(line ? line.slice(5) : raw) } catch { /* not JSON */ }
  return { status: res.status, json }
}

describe('skills over MCP', () => {
  it('declares the extension and the resources capability', async () => {
    const r = await rpc('server/discover')
    expect(r.json.result.supportedVersions).toContain(REV)
    expect(r.json.result.capabilities.resources).toBeDefined()
    expect(r.json.result.capabilities.extensions['io.modelcontextprotocol/skills']).toBeDefined()
  })

  it('lists one skill, and every file reads back with its published digest and size', async () => {
    const { skills } = (await rpc('skills/list')).json.result
    expect(skills.map((s: any) => [s.uri, s.frontmatter.name])).toEqual([[URI, 'decision-server']])
    expect(skills[0].resources).toHaveLength(Object.keys(SKILL_FILES).length)
    for (const f of skills[0].resources) {
      const { text } = (await rpc('resources/read', { uri: f.uri })).json.result.contents[0]
      expect(`sha256:${createHash('sha256').update(text).digest('hex')}`, f.uri).toBe(f.digest)
      expect(Buffer.byteLength(text), f.uri).toBe(f.size)
    }
    expect((await rpc('skills/get', { uri: URI })).json.result.skill).toEqual(skills[0])
  })

  it('needs auth', async () => {
    expect((await rpc('skills/list', {}, {})).status).toBe(401)
    expect((await rpc('resources/read', { uri: URI }, {})).status).toBe(401)
  })

  it('works without the owner machine and holds no secret', () => {
    for (const [path, body] of Object.entries(SKILL_FILES)) {
      expect(body, path).not.toMatch(/~\/\.|~\/Code|\.jev-harness|decide\.sh|\/root\/|DECISIONS_TOKEN/)
      expect(body, path).not.toContain(TOKEN)
    }
  })

  it('has valid example questions, and recipe names the router knows', () => {
    const recipes = SKILL_FILES['decision-server/references/recipes.md']
    const blocks = [...recipes.matchAll(/```json\n([\s\S]*?)```/g)].map((m) => JSON.parse(m[1]))
    expect(blocks.length).toBeGreaterThan(5)
    for (const b of blocks) expect(questionsSchema.safeParse(b).success).toBe(true)
    const names = [...recipes.matchAll(/^## .*: `([^`]+)`$/gm)].map((m) => m[1])
    expect(names.length).toBeGreaterThan(5)
    for (const n of names) expect(Object.hasOwn(ROUTE_TABLE, n), n).toBe(true)
    const args = JSON.parse(/```json\n([\s\S]*?)```/.exec(SKILL_FILES['decision-server/SKILL.md'])![1])
    expect(questionsSchema.safeParse(JSON.parse(args.questions_json)).success).toBe(true)
    expect(JSON.parse(args.state).command).toBeTruthy()
  })
})
