---
i18nSource: eadadb3edba4094d
title: Documentação legível por IA
description: Tudo o que um agente de IA precisa para descobrir e usar a API SandBase — resumo em uma página.
---

# Visão Geral da API Amigável para IA {#ai-friendly-api-overview}

::: info Contrato de sessão
Uma Session (`ses_*`) executa uma versão salva de Agent; crie-a diretamente com `POST /v1/agents/sessions`. As instâncias em runtime permanecem internas e nunca são retornadas.
:::

> Uma referência concisa para humanos e agentes de IA. Para versões em texto simples otimizadas para ingestão por LLM, veja [`llms.txt`](https://www.sandbase.ai/docs/llms.txt).

## O que é SandBase? {#what-is-sandbase}

SandBase é uma plataforma de infraestrutura para agentes de IA. Uma única chave de API pode acessar Models e APIs habilitados em linguagem, imagem, vídeo, áudio, busca e dados, além de fluxos de trabalho de Agent. Descubra o catálogo atual em vez de depender de uma contagem fixa.

## URL Base da API {#api-base-url}

```
https://api.sandbase.ai/v1
```

## Autenticação {#authentication}

Todas as solicitações exigem um token Bearer:

```
Authorization: Bearer sk-YOUR_KEY
```

Obtenha sua chave em [Developer → API Keys](https://www.sandbase.ai/console/keys).

## Exemplo Rápido {#quick-example}

```bash
curl https://api.sandbase.ai/v1/chat/completions \
  -H "Authorization: Bearer sk-YOUR_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "openai/gpt-5.6-luna",
    "messages": [{"role": "user", "content": "Hello!"}]
  }'
```

## APIs Principais {#core-apis}

| Método | Rota | Descrição |
|--------|------|-------------|
| `POST` | `/v1/chat/completions` | Chat compatível com OpenAI; capacidades opcionais dependem do model selecionado |
| `POST` | `/v1/messages` | API de mensagens compatível com Anthropic |
| `POST` | `/v1/run` | Envie uma geração de model usando seu schema específico do model |
| `GET` | `/v1/run/{id}` | Consulte o status da geração assíncrona e recupere os resultados |
| `GET` | `/v1/models` | Liste os models lógicos habilitados; o padrão é o tipo LLM |
| `GET` | `/v1/models/{id_or_name}` | Obtenha detalhes do model, schema, capabilities e preços |
| `GET` | `/v1/tasks/{task_id}/cost` | Obtenha o custo e o uso da task |

## Grupos de API Adicionais {#additional-api-groups}

Além das APIs principais de geração, SandBase fornece APIs para gerenciamento do ciclo de vida de Agent. Veja o [Guia da API de IA](./full) para fluxos de trabalho comuns e a [especificação OpenAPI](https://www.sandbase.ai/docs/openapi.yaml) para o contrato completo.

| Grupo | Rotas principais | Finalidade |
|-------|------------------|------------|
| **Agents** | `POST /v1/agents`, `GET /v1/agents`, `POST /v1/agents/{agent_id}` | Criar e versionar definições salvas de Agent |
| **Sessions** | `POST /v1/agents/sessions`, `POST /v1/agents/sessions/{session_id}/events`, `GET /v1/agents/sessions/{session_id}/events` | Executar um Agent, enviar entrada e transmitir eventos ao vivo |
| **Skills** | `POST /v1/skills`, `GET /v1/skills` | Pacotes de instruções versionados que Agents montam |
| **Conexões MCP e Segredos** | `POST /v1/mcp-connections`, `POST /v1/secrets` | Ferramentas MCP remotas via HTTPS e seus tokens Bearer somente gravação |

Os recursos da plataforma Agents aceitam `Authorization: Bearer` ou `X-API-Key` e retornam `{"error":{"type","code","param","message"}}` em caso de falha.

## Modelo de Preços {#pricing-model}

Pague por uso. Os preços são específicos do model e podem mudar independentemente desta página:

- **Preços do model**: leia a fórmula e as unidades atuais do model selecionado em `model_card`
- **Preços de tokens**: podem incluir componentes de entrada, saída, cache ou raciocínio quando declarados por esse model
- **Mídia e outras operações**: podem usar unidades por solicitação, duração, resolução ou outras unidades específicas do model
- **APIs de dados** (busca, social, scraping, e-commerce, finanças): cada organização recebe 100 chamadas gratuitas por dia UTC, compartilhadas entre as APIs de dados elegíveis; depois disso, as chamadas são cobradas por chamada, não bloqueadas. Em MCP, as ferramentas elegíveis mostram `pricing.free_quota` em `sandbase_inspect`, e `sandbase_account` retorna `free_api_quota` (`daily_limit`, `used_today`, `remaining`, `resets_at`). Veja [Chamadas diárias gratuitas de API](/guides/billing#daily-free-api-calls).

Descubra o ID atual do model com `GET /v1/models`, depois inspecione `GET /v1/models/{id_or_name}` antes de enviar uma solicitação. Não assuma que preços ou descontos de cache são compartilhados entre provedores.

Quando uma operação retorna um task ID, inspecione o custo registrado:

```bash
curl https://api.sandbase.ai/v1/tasks/{task_id}/cost \
  -H "Authorization: Bearer sk-YOUR_KEY"
```

## Limites de Taxa {#rate-limits}

Os limites por minuto para solicitações de LLM, imagem e free-model, e o limite de concorrência, dependem do nível da conta da organização e são compartilhados por todas as suas chaves de API. Veja [Limites de taxa](/guides/rate-limiting#default-limits-by-account-level). Uma resposta `429` não inclui cabeçalhos de quota ou `Retry-After`; use backoff exponencial com jitter e limite. Veja o [Guia de Erros](./errors).

---

## Leitura Adicional {#further-reading}

- [Guia da API de IA](./full) — fluxos de trabalho principais, formatos de request/response e exemplos de curl
- [Models & Pricing](./models) — descoberta ao vivo de models, preços e orientação de capabilities
- [Guia de Erros](./errors) — formatos de resposta documentados, tratamento de HTTP e segurança de retry
- [Especificação OpenAPI](https://www.sandbase.ai/docs/openapi.yaml) — OpenAPI 3.1 legível por máquina

## Versões em Texto Simples (para agentes de IA) {#plain-text-versions-for-ai-agents}

| Arquivo | URL | Conteúdo |
|---------|-----|----------|
| `llms.txt` | [/docs/llms.txt](https://www.sandbase.ai/docs/llms.txt) | Resumo compacto (~60 linhas) |
| `llms-full.txt` | [/docs/llms-full.txt](https://www.sandbase.ai/docs/llms-full.txt) | Guia de API expandido orientado para IA |
| `openapi.yaml` | [/docs/openapi.yaml](https://www.sandbase.ai/docs/openapi.yaml) | Especificação OpenAPI 3.1 legível por máquina |