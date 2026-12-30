/**
 * `submit_feedback`: agents report problems with this MCP server.
 *
 * Reports go to the `mcp-feedback` D1 database, which all of the maintainer's MCP servers share. Keep the
 * fields and wording here the same in every server. The table is defined in the memory-server repository
 * (`migrations-feedback/`), so change it there, never from this one.
 */
import { z } from 'zod'

export const FEEDBACK_TOOL = 'submit_feedback'

export const feedbackConfig = {
  title: 'Submit feedback about this server',
  description:
    'Report a problem with this MCP server to its maintainer: a tool that failed, returned something wrong, had a confusing ' +
    'description, needed a workaround or was missing. Report each problem once, after you have finished or given up on the task. ' +
    "Do not report the user's own mistakes or a network error that went away on retry. Nobody replies. " +
    "Never include personal data, secrets, or text from the user's files, messages or records: describe them in general terms, " +
    'such as "a name with an apostrophe".',
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
}

export const feedbackShape = {
  tool: z.string().max(100).optional().describe('Name of the tool the report is about. Omit for the server as a whole or a missing tool'),
  severity: z
    .enum(['low', 'medium', 'high'])
    .describe('high: the task could not be done. medium: it needed a workaround. low: an annoyance or an idea'),
  task: z.string().min(1).max(2000).describe('What you were trying to do, in general terms'),
  what_happened: z
    .string()
    .min(1)
    .max(8000)
    .describe('What you called, what you expected and what came back, with the exact error text if it holds no private data'),
  suggested_fix: z.string().max(8000).optional().describe('The change to the server that would fix this, if you can tell'),
}

export type Feedback = z.infer<z.ZodObject<typeof feedbackShape>>

export type FeedbackResult = { saved: true; id: string; message: string } | { saved: false; message: string }

/** Stores one report. Never throws: a lost report must not derail the agent's real task. */
export async function saveFeedback(
  db: D1Database,
  server: { name: string; version: string },
  report: Feedback,
): Promise<FeedbackResult> {
  const id = crypto.randomUUID()
  try {
    // created_at and status ("new") are column defaults.
    await db
      .prepare(
        'INSERT INTO feedback_reports (id, server, server_version, tool, severity, task, what_happened, suggested_fix) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      )
      .bind(
        id,
        server.name,
        server.version,
        report.tool ?? null,
        report.severity,
        report.task,
        report.what_happened,
        report.suggested_fix ?? null,
      )
      .run()
  } catch (e) {
    console.error('submit_feedback: could not store the report', e)
    return { saved: false, message: 'The feedback could not be saved. Do not retry; carry on with the task.' }
  }
  return { saved: true, id, message: 'Feedback saved. Nobody will reply, so carry on with the task.' }
}
