import { memorySkillFiles, SkillsExtension, type SkillCatalog } from '@modelcontextprotocol/server/ext/skills'
import skillMd from './skills/decision-server/SKILL.md?raw'
import recipesMd from './skills/decision-server/references/recipes.md?raw'

/** Skills served over MCP (`skills/list`, `skills/get`, `resources/read`). Paths are `<skill>/<file>`; add new files here. */
export const SKILL_FILES: Record<string, string> = {
  'decision-server/SKILL.md': skillMd,
  'decision-server/references/recipes.md': recipesMd,
}

let catalog: Promise<SkillCatalog> | undefined

/** One catalog per isolate. Built on first use because Workers forbid async crypto (the file digests) in global scope. */
export function skillCatalog(): Promise<SkillCatalog> {
  return (catalog ??= SkillsExtension.load(memorySkillFiles(SKILL_FILES), { strict: true, cacheHint: { ttlMs: 300_000, cacheScope: 'private' } }))
}
