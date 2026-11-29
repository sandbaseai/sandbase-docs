---
i18nSource: 71b2b38016497f33
title: Erros da API
description: Lide com erros da API SandBase por status HTTP, família de endpoint, formato de resposta documentado e segurança de repetição.
---

# Erros da API {#api-errors}

SandBase usa códigos de status HTTP padrão, mas não expõe um corpo de erro universal. Faça a ramificação primeiro com base no status HTTP e, em seguida, analise o esquema de resposta documentado para o endpoint que você chamou. Não exija que todo erro contenha `code`, `param`, `message` ou `request_id`.

## Formatos de resposta {#response-shapes}

O middleware principal e vários endpoints `/v1/*` retornam um erro plano:

```json
{"error":"organization rate limit exceeded"}
```

Os recursos da plataforma Agents (`/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`, `/v1/skills*`) retornam um objeto no estilo OpenAI com um `code` estável. Veja [Erros da plataforma Agents](#agents-platform-errors):

```json
{"error":{"type":"invalid_request_error","code":"invalid_request","param":null,"message":"invalid request"}}
```

A API de Events do webhook (`/events/webhooks*`) retorna `{"code":<http status>,"message":"..."}`. Veja [Webhooks](/api-reference/webhooks#authentication-and-errors).

Endpoints compatíveis com OpenAI mantêm um envelope compatível com OpenAI. `POST /v1/messages` mantém um envelope compatível com Anthropic:

```json
{
  "type": "error",
  "error": {
    "type": "invalid_request_error",
    "message": "max_tokens is required"
  }
}
```

Use a [especificação OpenAPI](/openapi.yaml) para os códigos de status exatos e os esquemas de uma operação pública.

## Tratamento de status HTTP {#http-status-handling}

| Status | Significado típico | Ação do cliente |
|---|---|---|
| `400` | Entrada inválida ou parâmetro não suportado | Corrija a solicitação usando o endpoint e o esquema do modelo selecionado. |
| `401` | Credencial ausente, inválida, revogada ou expirada | Substitua ou gire a credencial; não tente novamente sem alterações. |
| `402` | A solicitação não pode ser financiada ou um limite de gasto foi atingido | Resolva o saldo ou o limite da chave antes de tentar novamente. |
| `403` | A credencial não tem permissão, ou um endpoint de compatibilidade mapeia uma falha de gasto para 403 | Inspecione o envelope específico do endpoint e use uma chave autorizada. |
| `404` | O modelo ou recurso não está disponível para o chamador | Verifique o ID do modelo ou o ID do recurso atual. |
| `409` | Conflito no estado do recurso | Leia o estado mais recente antes de decidir se uma nova tentativa é segura. |
| `422` | Entrada de recurso semanticamente inválida | Corrija os valores de campo documentados. |
| `429` | Limite de solicitações por minuto da organização ou limite de concorrência | Tente novamente com backoff limitado e jitter quando a operação for segura para repetir. |
| `500`, `502`, `503`, `504` | Falha do SandBase ou do upstream | Tente novamente apenas quando a operação for segura para repetir. |

Nem todo endpoint documenta todos os status nesta tabela. O mapa de respostas OpenAPI da operação é a fonte de verdade.

## Erros de autenticação {#authentication-errors}

As mensagens de autenticação documentadas incluem:

- `missing API key in Authorization header`
- `invalid API key`
- `API key has been revoked`
- `API key has expired`

Uma chave com escopo usada fora do seu escopo retorna `403` com um corpo aninhado em vez disso: `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`. Os recursos da plataforma Agents retornam o mesmo `code` em seu próprio envelope.

Use `Authorization: Bearer $SANDBASE_API_KEY` para endpoints padrão. `POST /v1/messages` também aceita `x-api-key`; endpoints compatíveis com o protocolo Google documentam seus próprios cabeçalhos de chave suportados.

Uma chave revogada não pode ser reativada. Crie uma substituta, atualize o aplicativo consumidor, verifique-a e, então, remova quaisquer referências restantes à chave antiga.

## Limites de taxa {#rate-limits}

`organization rate limit exceeded` (`429`) significa que sua organização atingiu o limite de solicitações por minuto para LLMs, compartilhado por todas as suas chaves de API. O padrão depende do nível da sua conta; um limite definido pelo SandBase para sua organização o substitui. Solicitações de imagem e de modelo gratuito (`:free`) têm seus próprios limites por minuto; a mensagem `429` delas começa com `Image rate limit reached` ou `Free model rate limit reached` e informa o limite e a recarga que o aumenta. Endpoints compatíveis com o protocolo retornam esses erros em seu próprio envelope. Veja [Limites de taxa](/guides/rate-limiting#default-limits-by-account-level) para os números.

Se uma resposta incluir `Retry-After`, respeite-o. Caso contrário, use backoff exponencial limitado com jitter. Veja [Limites de taxa](/guides/rate-limiting) para padrões de suavização de solicitações.

Envios de tarefas têm duas verificações adicionais. `organization concurrency limit exceeded` (`429`) significa que sua organização já tem tantas tarefas em andamento quanto seu nível de conta permite; isso é liberado quando uma tarefa em execução termina. Em Bronze e Silver, isso se aplica a todos os tipos de modelo em `POST /v1/run` e `/v1/api/*`, e a envios de vídeo em outros endpoints. Em Gold e Platinum, apenas tarefas de vídeo são contabilizadas. `insufficient credit for estimated video cost` (`402`) significa que o custo estimado é maior do que seu saldo mais a linha de crédito; recarregue antes de tentar novamente. Veja [Limites de concorrência](/guides/concurrency-limits).

## Segurança de repetição {#retry-safety}

Use esta ordem de decisão:

1. Determine se a operação já produziu um efeito visível externamente.
2. Não tente novamente uma solicitação `400`, `401`, `402`, `403`, `404` ou `422` sem alterações.
3. Para `409`, leia o estado atual do recurso antes de tentar novamente.
4. Tente novamente respostas `429` e transitórias `5xx` apenas um pequeno número limitado de vezes.
5. Antes de repetir uma solicitação de criação, acionamento, upload ou ação externa, confirme que a operação é idempotente ou que seu aplicativo pode reconciliar duplicatas.

Um atraso adequado é:

```text
delay = min(base_delay * 2^attempt, max_delay) + random_jitter
```
## Erros da plataforma Agents {#agents-platform-errors}

Agents, Sessions, Skills, conexões MCP e Secrets retornam um único envelope. Para a maioria dos códigos, `message` é uma frase fixa e segura; `invalid_request` pode trazer uma breve explicação, como qual formato de entrada ou opção não é suportado. Faça a ramificação com base em `code`, não em `message`.

```json
{"error":{"type":"invalid_request_error","code":"conflict","param":null,"message":"conflicting request"}}
```

`type` é `authentication_error` para 401, `server_error` para 5xx, e `invalid_request_error` caso contrário.

| HTTP | `code` | Significado | O que fazer |
|---|---|---|---|
| 400 | `invalid_request` | Campos malformados ou desconhecidos, validação falhou, ou uma opção não suportada | Corrija a solicitação; não tente novamente sem alterações |
| 400 | `skill_not_found` | Um Skill ou versão referenciado não está disponível | Corrija os `skills` do Agent |
| 401 | `unauthorized` | Cabeçalhos de chave de API ausentes, inválidos ou conflitantes | Verifique `Authorization` / `X-API-Key` |
| 402 | `spending_limit_exceeded` | Limite de gastos da chave ou saldo da organização esgotado | Adicione créditos ou aumente o limite |
| 403 | `insufficient_scope` | A chave tem escopo restrito e não pode usar recursos de Agents | Use uma chave padrão criada no Console |
| 403 | `org_disabled` | A organização não tem permissão para executar Agents | Entre em contato com o suporte |
| 404 | `not_found` | O recurso não existe na sua organização | Verifique o ID |
| 409 | `conflict` | `row_version` desatualizado, um estado que não permite a alteração, ou um `Idempotency-Key` reutilizado com um corpo diferente | Leia o recurso novamente e então decida |
| 409 | `session_input_pending` | Uma entrada anterior ainda está sendo entregue | Aguarde; não reenvie com uma nova chave |
| 409 | `session_input_expired` | A admissão da entrada expirou | Inspecione o histórico antes de enviar novamente |
| 409 | `session_environment_unavailable` | O ambiente de execução está indisponível | Aguarde ou crie uma nova Session |
| 413 | `request_too_large` | O corpo da solicitação, ou a configuração da Session congelada a partir dele, excede o limite de tamanho | Envie um corpo menor; não tente novamente sem alterações |
| 429 | `quota_exceeded` | Cota de Agents excedida | Tente novamente mais tarde |
| 502 | `executor_rejected`, `executor_contract_error` | A camada de execução rejeitou a solicitação ou respondeu de forma inesperada | Verifique a configuração do Agent e tente novamente |
| 503 | `executor_unavailable`, `storage_unavailable`, `skill_unavailable`, `tenant_unavailable`, `tenant_provisioning_failed`, `authorization_unavailable`, `admission_unavailable`, `internal_error` | Uma dependência está temporariamente indisponível | Tente novamente com backoff e o mesmo `Idempotency-Key` |

`skill_runtime_incompatible` também pode aparecer; ele é retornado como 503 com a mensagem `internal error`.

## Falhas de streaming {#streaming-failures}

Depois que um stream começa, um erro pode chegar no formato de stream desse protocolo em vez de como uma nova resposta HTTP. Trate o stream como incompleto, preserve qualquer saída parcial de que sua aplicação precise e tente novamente somente quando regenerar a solicitação for seguro. Não assuma que todo provedor emite o mesmo evento terminal ou motivo de término.

## Depuração operacional {#operational-debugging}

Registre o endpoint, o status HTTP, o modelo selecionado ou o ID do recurso, o timestamp e qualquer identificador seguro da solicitação retornado pelo servidor. Nunca registre cabeçalhos de autorização, chaves de API, valores de credenciais ou conteúdo sensível de prompt.

Use [Developer → Activities](https://www.sandbase.ai/console/activities) para inspecionar o histórico de solicitações da organização. Ao relatar uma falha persistente, inclua metadados sanitizados da solicitação e a menor solicitação reproduzível possível.

## Veja também {#see-also}

- [Autenticação](/api-reference/authentication)
- [Erros e tentativas](/guides/error-handling)
- [Limites de taxa](/guides/rate-limiting)
- [Guia de Erros legível por IA](/for-agents/errors)