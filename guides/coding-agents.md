---
title: Use SandBase as your coding agent’s model provider
description: Configure OpenCode, Codex CLI, and Claude Code to use SandBase models. Switch models for one session and troubleshoot connection errors.
---

# Use SandBase as your coding agent’s model provider

Choose the client that sends your prompts to SandBase. If you only want to add SandBase tools to your existing assistant, use [Connect AI tools](/setup/) instead.

| Client | Protocol | Base URL |
| --- | --- | --- |
| [OpenCode](#opencode) | [Chat Completions](./chat-completions) | `https://api.sandbase.ai/v1` |
| [Codex CLI](#codex-cli) | [Responses](./openai-responses) | `https://api.sandbase.ai/v1` |
| [Claude Code](#claude-code) | [Messages](./anthropic-messages) | `https://api.sandbase.ai` |

## Before you start

Create a [workspace API key](https://www.sandbase.ai/console/keys). In Bash or Zsh on macOS or Linux, run this command and paste the key at the hidden prompt. Keep this terminal open.

```bash
{ printf 'SandBase API key: '; read -rs SANDBASE_API_KEY; printf '\n'; export SANDBASE_API_KEY; }
```

Check connectivity and find available IDs with [List Models](/api-reference/models/list). This request does not generate text.

```bash
printf 'Authorization: Bearer %s\n' "$SANDBASE_API_KEY" | \
  curl -sS --connect-timeout 10 -H @- https://api.sandbase.ai/v1/models
```

Use the exact `id` including the vendor prefix. Check that your model supports the client's protocol, streaming and tool calls. The IDs below are examples. Sending a prompt or running background agent tasks may incur charges.

## OpenCode

For a terminal session, run this command in the same shell. It adds a provider through [OpenCode's inline configuration](https://opencode.ai/docs/config/#inline-config) without editing your files.

```bash
OPENCODE_CONFIG_CONTENT='{
  "provider": {
    "sandbase": {
      "npm": "@ai-sdk/openai-compatible",
      "name": "SandBase",
      "options": {
        "baseURL": "https://api.sandbase.ai/v1",
        "apiKey": "{env:SANDBASE_API_KEY}"
      },
      "models": {
        "deepseek/deepseek-v4-flash": { "name": "DeepSeek V4 Flash" }
      }
    }
  }
}' opencode --model sandbase/deepseek/deepseek-v4-flash
```

To switch, change the key inside `models` and the ID after `sandbase/` in `--model`. The first `sandbase/` selects the local provider. Only `deepseek/deepseek-v4-flash` goes to the API.

For a saved configuration, back up `~/.config/opencode/opencode.json` and merge the JSON between the single quotes into it. Preserve other providers. Make the environment variable available to the process that launches OpenCode, then use `/models` to select the model. A desktop app opened from the Dock may not inherit your terminal environment.

## Codex CLI

Choose a GPT model that supports Responses. The command defines a temporary provider and tells Codex which environment variable contains its key.

```bash
(
  printf 'Full GPT model ID: '
  read -r GPT_MODEL
  codex -c 'model_providers.sandbase.name="SandBase"' \
    -c 'model_providers.sandbase.base_url="https://api.sandbase.ai/v1"' \
    -c 'model_providers.sandbase.env_key="SANDBASE_API_KEY"' \
    -c 'model_providers.sandbase.wire_api="responses"' \
    -c 'model_provider="sandbase"' \
    --model "${GPT_MODEL:?Enter a model ID}"
)
```

Run the block again with another ID to switch. For repeat use, see [Codex configuration profiles](https://developers.openai.com/codex/config-advanced/#profiles).

## Claude Code

Choose a Claude model that supports Messages. Claude Code appends `/v1/messages` to the host. Leave `/v1` off the base URL.

```bash
(
  unset ANTHROPIC_API_KEY
  ANTHROPIC_BASE_URL=https://api.sandbase.ai \
  ANTHROPIC_AUTH_TOKEN="$SANDBASE_API_KEY" \
  claude --model anthropic/claude-sonnet-5
)
```

Change `--model` to switch. If your [Claude Code settings](https://code.claude.com/docs/en/settings) specify separate models for helper tasks, check those IDs too.

## Verify and switch back

Start a fresh session and ask it to reply with `OK` without using tools. Check [Activities](https://www.sandbase.ai/console/activities) in the same workspace for the model and usage.

Exit the client and launch it normally to return to your previous settings. If you saved the optional OpenCode configuration, restore the backup or remove just the provider you added. Run `unset SANDBASE_API_KEY` when finished.

## Troubleshoot a failed connection

- **ECONNREFUSED**, including during session compaction — run the model list check from the same machine or container as the agent. If it also fails, check the hostname, network access and whether a configured local proxy is running. If it works, compare the client's base URL, proxy settings and launch environment. Compaction may use a separate model.
- **401 or 403** — check the workspace key and whether the agent process can read it. Never paste your key into chat.
- **404 or model unavailable** — check the protocol, duplicated `/v1` segments and the exact model ID. A display label such as “Paid” is not part of the ID.

If the issue persists, share the client and version, model ID, timestamp with time zone, and any request ID with support. Remove secrets from screenshots and logs.
