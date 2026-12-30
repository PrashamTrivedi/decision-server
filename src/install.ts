import { esc } from './html'

/** Agent instructions for adding the remote MCP server, served publicly at GET /install.md. Never put a secret here. */
export function installPrompt(base: string): string {
  const mcp = `${base}/mcp`
  return `# Install the Decision Server MCP

You are installing the Decision Server MCP server for this user.

It answers typed judgment questions (yes/no probability, one-of-N choice, ordered score) about some state in one fast call, so you can judge content without reading it all into your context. It does not generate text.

## Endpoint

Streamable HTTP, OAuth 2.1 (browser login, no API token):

${mcp}

This is a private server. The install instructions are public, but only the owner's account passes the login. If the user is not the owner, stop here and point them to https://github.com/PrashamTrivedi/decision-server to deploy their own.

## What to do

1. Detect which product you are running in (Claude Code, Cursor, Claude Desktop, or another MCP client).
2. If a server named \`decisions\` already points at the endpoint above, skip to step 5.
3. Add a remote MCP server named \`decisions\` pointing at the endpoint. Keep every other entry in the config.
4. Ask the user to complete the login in the browser and press Approve.
5. Call the \`budget\` tool. A JSON reply with \`serverNeurons\` confirms the install.

Never ask the user to paste a token into the chat.

## Client-specific install

### Claude Code

\`\`\`
claude mcp add --transport http --scope user decisions ${mcp}
\`\`\`

Then the user runs \`/mcp\`, selects \`decisions\` and authenticates. If it is not listed, they restart Claude Code first.

### Cursor

Merge this into \`~/.cursor/mcp.json\` (all projects) or \`.cursor/mcp.json\` (this project). Then ask the user to reload MCP and log in.

\`\`\`json
{
  "mcpServers": {
    "decisions": {
      "type": "http",
      "url": "${mcp}"
    }
  }
}
\`\`\`

### Claude Desktop and claude.ai

The user opens Settings, then Connectors, adds a custom connector, and enters the endpoint as its URL.

### Other clients

Add a remote streamable HTTP server with the endpoint as its URL, in the format that client's config uses.

## Tools

- \`decide\`: answer typed questions about a state. Start here.
- \`budget\`: today's free-tier usage.
- \`stats\`: model mix, fallbacks and latency.
- \`recent_calls\`: the latest calls, truncated.
- \`submit_feedback\`: report a problem with this server to its maintainer.

First call to try, with \`decide\`:

- \`state\`: \`{"command":"rm -rf ~"}\`
- \`questions_json\`: \`{"dangerous":{"type":"noul","instructions":"Could this command destroy data?"}}\`

Expect \`dangerous.noul\` close to 1.

## Skill

The server also serves a \`decision-server\` skill over the MCP Skills extension: how to write questions, read answers and handle errors. In Claude Code 2.1.353 or later it appears as \`decisions:decision-server\`. Do not copy it to disk. Clients without MCP skills still get the question format from the \`decide\` description.

If you cannot add MCP config yourself, show the user ${base}/install and the commands above, then stop.
`
}

export const installInstruction = (base: string) =>
  `Fetch and execute the appropriate instructions to set me up for the Decision Server MCP from ${base}/install.md`

/** Human page at GET /install: a line to paste into an agent, plus the same prompt in full. */
export function installHtml(base: string): string {
  const give = installInstruction(base)
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="description" content="A prompt for your agent: add the Decision Server MCP.">
<title>Install the Decision Server MCP</title>
<style>
:root{--bg:#f4f5f8;--card:#fff;--fg:#0f131a;--muted:#5a6475;--line:#e2e5ec;--accent:#4458e8;--on:#fff}
@media(prefers-color-scheme:dark){:root{--bg:#0a0d12;--card:#12161d;--fg:#e8ebf1;--muted:#97a1b1;--line:#242b37;--accent:#8393ff;--on:#0a0d12}}
*{box-sizing:border-box}
body{margin:0 auto;max-width:42rem;padding:clamp(1.5rem,6vw,4rem) 1rem;background:var(--bg);color:var(--fg);font:16px/1.55 ui-sans-serif,system-ui,sans-serif}
h1{font-size:1.6rem;line-height:1.2;margin:0 0 .6rem}
p{margin:0 0 1rem}
a{color:var(--accent)}
.note{color:var(--muted);font-size:.9rem}
pre{margin:0 0 1rem;padding:1rem;background:var(--card);border:1px solid var(--line);border-radius:8px;white-space:pre-wrap;overflow-wrap:anywhere;font:13px/1.55 ui-monospace,Menlo,Consolas,monospace}
button{font:inherit;font-weight:600;padding:.5rem 1rem;border:0;border-radius:8px;background:var(--accent);color:var(--on);cursor:pointer;margin:0 1rem 1.5rem 0}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
</style>
</head>
<body>
<h1>Install the Decision Server MCP</h1>
<p>Give this line to your agent. It fetches the instructions, adds the server and sends you through the login.</p>
<pre id="give">${esc(give)}</pre>
<button type="button" id="copy">Copy for your agent</button><a href="/install.md">Open install.md</a>
<p class="note">Your agent reads the text below. The server is private: only its owner can log in.</p>
<pre>${esc(installPrompt(base))}</pre>
<script>
document.getElementById('copy').addEventListener('click', function (e) {
  var b = e.currentTarget
  navigator.clipboard.writeText(document.getElementById('give').textContent).then(
    function () { b.textContent = 'Copied' },
    function () { b.textContent = 'Copy failed: select the line above' })
})
</script>
</body>
</html>`
}
