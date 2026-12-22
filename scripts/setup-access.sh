#!/usr/bin/env bash
# Puts the whole decision-server host behind Cloudflare Access (browser login), with a Bypass app for the
# machine paths that the Worker authenticates itself (decision key on /v1, OAuth on /mcp).
# Order matters: the bypass app is created first so /v1 and /mcp never sit behind the browser login.
#
# Usage: OWNER_EMAIL=you@example.com HOST=decisions.example.com bash scripts/setup-access.sh
# Prints the whole-host app's AUD tag: put it in cloudflare.config.ts as ACCESS_AUD.
#
# Existing setup: `bash scripts/setup-access.sh --install` creates only the bypass app for /install and /install.md.
#
# Previews: `bash scripts/setup-access.sh --previews` creates only the owner-only app for branch preview URLs
# (*-<worker>.<subdomain>.workers.dev) and prints its AUD: put it in cloudflare.config.ts as PREVIEW_ACCESS_AUD.
#   PREVIEW_HOST defaults to *-decision-server.dev-286.workers.dev
set -euo pipefail
: "${OWNER_EMAIL:?set OWNER_EMAIL (the only identity allowed to log in)}"
HOST="${HOST:-decisions.prashamhtrivedi.app}"

bypass=$(jq -nc --arg h "$HOST" '{
  name: "decision-server machine paths (worker-authenticated)", type: "self_hosted",
  domain: ($h + "/v1"),
  self_hosted_domains: [($h+"/v1"), ($h+"/mcp"), ($h+"/oauth/token"), ($h+"/oauth/register"), ($h+"/.well-known")],
  app_launcher_visible: false,
  policies: [{ name: "Bypass: worker enforces decision key / OAuth", decision: "bypass", include: [{ everyone: {} }] }]
}')
public=$(jq -nc --arg h "$HOST" '{
  name: "decision-server public install pages", type: "self_hosted",
  domain: ($h + "/install"), self_hosted_domains: [($h+"/install"), ($h+"/install.md")],
  app_launcher_visible: false,
  policies: [{ name: "Bypass: public install instructions", decision: "bypass", include: [{ everyone: {} }] }]
}')
host=$(jq -nc --arg h "$HOST" --arg e "$OWNER_EMAIL" '{
  name: "decision-server", type: "self_hosted", domain: $h, self_hosted_domains: [$h],
  session_duration: "24h", app_launcher_visible: false,
  policies: [{ name: "Owner only", decision: "allow", include: [{ email: { email: $e } }] }]
}')

if [ "${1:-}" = "--install" ]; then
  echo "Creating bypass app for the public install pages..."
  bunx cf zero-trust access applications create --body "$public" | jq -c '{id, name, self_hosted_domains}'
  exit 0
fi

if [ "${1:-}" = "--previews" ]; then
  PREVIEW_HOST="${PREVIEW_HOST:-*-decision-server.dev-286.workers.dev}"
  previews=$(jq -nc --arg h "$PREVIEW_HOST" --arg e "$OWNER_EMAIL" '{
    name: "decision-server previews", type: "self_hosted", domain: $h, self_hosted_domains: [$h],
    session_duration: "24h", app_launcher_visible: false,
    policies: [{ name: "Owner only", decision: "allow", include: [{ email: { email: $e } }] }]
  }')
  echo "Creating owner-only app for preview URLs ($PREVIEW_HOST)..."
  bunx cf zero-trust access applications create --body "$previews" | jq -r '"PREVIEW_ACCESS_AUD=" + .aud'
  exit 0
fi

echo "Creating bypass app for machine paths..."
bunx cf zero-trust access applications create --body "$bypass" | jq -c '{id, name, self_hosted_domains}'
echo "Creating bypass app for the public install pages..."
bunx cf zero-trust access applications create --body "$public" | jq -c '{id, name, self_hosted_domains}'
echo "Creating whole-host login app..."
bunx cf zero-trust access applications create --body "$host" | jq -r '"ACCESS_AUD=" + .aud'
