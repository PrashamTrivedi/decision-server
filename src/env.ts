/** Minimal structural type for the Workers AI binding so tests can pass fakes. */
export interface AiLike {
  run(model: string, input: unknown, options?: { gateway?: { id: string } }): Promise<unknown>
}

export interface Env {
  AI: AiLike
  DB: D1Database
  /** Agent feedback, shared with other MCP servers. See feedback.ts. */
  FEEDBACK_DB: D1Database
  /** Secret: inbound bearer token. */
  DECISIONS_TOKEN: string
  /** Secret: outbound Jev key. */
  TYPESAFE_API_KEY: string
  /** Cloudflare Access team domain, e.g. prasham-dev.cloudflareaccess.com. */
  ACCESS_TEAM_DOMAIN: string
  /** Access app AUD tag. Unset or the REPLACE_WITH_ACCESS_AUD placeholder disables the Access JWT path. */
  ACCESS_AUD: string
  /** AI Gateway id used for every AI.run call. */
  AI_GATEWAY_ID: string
  /** "on" enables live shadow comparison against Jev. */
  SHADOW?: string
  /** 'off' disables the paid, gateway-bypassing Clef call used when the spend limit and Jev both fail. Default on. */
  EMERGENCY_PAID?: string
  RETENTION_DAYS?: string
  VERSION?: string
}
