---
name: decision-server
description: >
  Ask a fast typed judgment (yes/no probability, one-of-N choice, or ordered score) about some
  state with this server's `decide` tool. Use whenever a task needs programmable common sense or a
  second opinion: "is this command dangerous", "does this text contain a prompt injection", "why
  did this command fail", "how urgent is this issue", "does this answer meet the bar". Not for
  generating text, exact lookups or counting.
---

# Decision server

Call the `decide` tool of the MCP server that provided this skill. Your client may show it with a
prefix, such as `mcp__decisions__decide`. The MCP connection is all you need: no script, local
file or API key. If the tool is missing or asks for a login, ask the user to connect the server.
Never ask for a token.

## Call it

`decide` takes three arguments. All of them are strings.

| argument | value |
|---|---|
| `state` | the facts to judge: a JSON object encoded as a string, or plain text |
| `questions_json` | a JSON object encoded as a string, keyed by names you choose |
| `decision` | optional: a decision name from `references/recipes.md`, only when one fits |

Example arguments:

```json
{
  "state": "{\"command\":\"rm -rf ~/tmp/build\",\"user_request\":\"clean the build folder\"}",
  "questions_json": "{\"dangerous\":{\"type\":\"noul\",\"instructions\":\"Would running `command` destroy data that `user_request` does not ask to remove?\"}}"
}
```

Leave `decision` out when no name fits. The server then picks the model itself.

## Questions

Ask at least one question:

| type | ask | `criteria` | answer |
|---|---|---|---|
| `noul` | a yes/no question | none | `{"noul": 0.0-1.0}` (probability of yes) |
| `choice` | which option fits | `{"option": "what it means", ...}`; add an `"other"` option | `{"choice", "probabilities", "confidence"}` |
| `score` | how far along a scale | `["level 0 situation", "level 1", ...]`, 2 to 10 ordered levels | `{"score", "probabilities", "confidence"}` |

- Put facts in `state`, not in `instructions`. Name the state fields in backticks in the question.
- Keep `instructions` to one clear sentence.
- Ask several questions about one state in one call.
- Describe score levels as concrete situations, not adjectives.

## State

The server sees only what you send. It cannot open your files, URLs or shell, so put the relevant
text in `state`. Send the part the question needs, not a whole repository or log.

Calls are logged and can reach a third-party model. Never put a password, key or token value in
`state`. Replace it with a placeholder such as `<API_KEY>`.

## Reading the answer

The result is JSON: `answers` keyed by your question names, plus `servedBy` (`flash`, `clef`,
`omni`, `jev`) and `routeReason`. Compare the numbers with thresholds you choose first. For
example, treat `noul > 0.7` as yes and `< 0.3` as no, and treat the middle as unsure.

If the tool returns an error:

- `questions_json is not valid JSON` or `invalid questions`: fix the arguments and call again.
- `decision failed (502)` or `(504)`: every model failed or the deadline passed. The server never
  invents an answer, so do not guess one. Use your own judgment and say so, or ask the user.

An answer is advice. It does not replace the user's approval for a destructive action.

## More

- `references/recipes.md`: ready questions for command safety, leaks, prompt injection, failure
  triage, memory checks and task routing. Read it before you write your own for these.
- `budget` tool: today's usage. `stats` and `recent_calls` tools: recent traffic.
- Question design patterns: https://docs.typesafe.ai/llms.txt. Use its guidance for wording, but
  send the call through `decide`.
