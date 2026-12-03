---
i18nSource: 7b24f4b0b5cd2c33
title: 构建 Agent
description: 在 SandBase 会话中定义、测试和运行可复用、带版本的 Agent。
---

# 构建 Agent {#build-agent}

在“构建 Agent”中，你可以定义和测试 Agent，然后决定它的运行方式。

Agent 是一份已保存、带版本的配置：包括模型、指令、运行时配置、技能，以及连接外部工具的 MCP 连接。保存 Agent 并不会运行它。

## 什么是 Agent {#what-an-agent-is}

| 问题 | 所在位置 |
|---|---|
| 它要做什么？ | `instructions` |
| 由哪个模型完成工作？ | `model`，即 [Models API](/api-reference/models/) 中的模型 ID |
| 它掌握哪些能力？ | [技能](/agents/mcp-tools#skills)，带版本的指令包 |
| 它可以调用哪些外部工具？ | [MCP 连接](/agents/mcp-tools#mcp-connections)，服务器需要 token 时配合[凭据](/agents/api-credentials)使用 |
| 它如何运行？ | 在 [会话](/agents/sessions) 中运行 |

每次有效修改都会创建一个新的不可变版本。你可以随时列出版本并恢复到之前的版本。

## Agent 如何运行 {#how-an-agent-runs}

Agent 在 [会话](/agents/sessions) 中运行。会话是一个 `ses_` 资源，你可以向它发送输入并从中流式接收事件，适用于交互式对话、测试运行或应用调用。每个会话会冻结其启动时的 Agent 版本，因此你可以继续编辑 Agent，而不会影响已有的会话。

## Agent 生命周期：起草 → 在会话中测试 → 从应用中运行 → 检查会话 {#agent-lifecycle-draft-→-test-in-a-session-→-run-from-your-app-→-inspect-sessions}

### 1. 起草 {#_1-draft}

在控制台的 **Build → Agents** 下创建 Agent，或使用 [`POST /v1/agents`](/agents/agent-api)。从最小可用的工作流开始，仅在指令确实需要时才添加技能和 MCP 连接。

### 2. 在会话中测试 {#_2-test-in-a-session}

为 Agent 创建一个会话，发送有代表性的输入，并查看输出、工具活动和错误。除了正常流程，还要测试缺少输入、工具不可用、结果为空以及输出格式要求等情况。

### 3. 从应用中运行 {#_3-run-from-your-app}

在应用中通过 [会话 API](/api-reference/sessions/) 为测试过的 Agent 创建会话。

### 4. 检查会话 {#_4-inspect-sessions}

使用会话 API 读取每个会话的条目和轮次，查看完整的对话、工具活动和错误。

## 生产检查清单 {#production-checklist}

- `model` 使用 Models API 中当前可用的模型 ID。
- 当行为不能悄然改变时，将技能固定到某个版本。
- MCP 连接通过 `allowed_tools` 仅暴露 Agent 所需的工具。
- token 存储为 [Secret](/agents/api-credentials)，绝不写入指令、输入或元数据。
- 创建会话时发送 `Idempotency-Key`，重试时复用该值。
- 启动后检查会话状态和错误。

## 目录 Agent {#catalog-agents}

公开的 [Agent 目录](/api-reference/agents/catalog)列出了 SandBase 发布的 Agent。你可以读取目录中的 Agent，但如需修改，须先通过 `POST /v1/agents/catalog/{agent_id}/clone` 将其克隆到你的组织中。克隆得到的是一个归你所有、可以运行的新私有 Agent。

::: tip 使用 OpenAI SDK
Agent、会话和技能遵循 OpenAI Agents API，因此官方 OpenAI SDK 可配合 `base_url="https://api.sandbase.ai/v1"` 使用。经过验证的示例和差异说明请参阅 [OpenAI 兼容性](/agents/openai-compatibility)。
:::

## 后续步骤 {#next-steps}

- [定义 Agent](/agents/agent-api)
- [OpenAI 兼容性](/agents/openai-compatibility)
- [技能与 MCP 工具](/agents/mcp-tools)
- [会话](/agents/sessions)
