---
i18nSource: 5a1c3cd4c6fe37bc
title: Guia de Erros Legível por IA
description: Lide com erros da API SandBase por família de endpoint, status HTTP, segurança de repetição e formato de resposta documentado.
---

# Tratamento de erros para clientes de IA {#error-handling-for-ai-clients}

SandBase não expõe um esquema universal de erro. Faça a ramificação primeiro pelo status HTTP e, em seguida, analise a forma da resposta
documentada para a família de endpoints. Não assuma que toda resposta contém `code`, `param`, `request_id` ou uma
string de mensagem específica.

## Formas de resposta públicas {#public-response-shapes}

O middleware principal `/v1/*` e vários endpoints de modelo ou recurso retornam um erro plano:

```json
{"error":"organization rate limit exceeded"}
```

Recursos da plataforma Agents (`/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`,
`/v1/skills*`) retornam um objeto no estilo OpenAI com um `code` estável. Veja [Erros da plataforma Agents](#agents-platform-errors):

```json
{"error":{"type":"invalid_request_error","code":"invalid_request","param":null,"message":"invalid request"}}
```

Gateways compatíveis com OpenAI mantêm um envelope compatível com OpenAI. `POST /v1/messages` mantém o
envelope compatível com Anthropic:

```json
{
  "type": "error",
  "error": {
    "type": "invalid_request_error",
    "message": "max_tokens is required"
  }
}
```

## Tratamento de status HTTP {#http-status-handling}

| Status | Significado | Ação do cliente |
|---|---|---|
| `400` | Entrada inválida ou parâmetro não suportado | Corrija a solicitação usando o endpoint e o esquema do modelo selecionados. |
| `401` | Credencial ausente, inválida, revogada ou expirada | Substitua ou gire a credencial; não tente novamente sem alterações. |
| `402` | A solicitação não pode ser financiada ou um limite de gastos foi atingido | Resolva a cobrança ou os limites da chave antes de tentar novamente. |
| `403` | A credencial não tem permissão, ou uma superfície de compatibilidade mapeia uma falha de gastos para 403 | Inspecione o envelope documentado e use uma chave autorizada. |
| `404` | Modelo ou recurso não encontrado | Verifique o nome atual do modelo ou o ID do recurso. |
| `409` | Conflito no estado do recurso | Leia o estado mais recente do recurso antes de decidir se uma nova tentativa é segura. |
| `429` | Limite de solicitações por minuto da organização ou limite de concorrência | Tente novamente com backoff exponencial limitado e jitter. |
| `500`, `502`, `503`, `504` | Falha transitória do SandBase ou upstream | Tente novamente apenas quando a operação for segura para repetir. |

## Mensagens de autenticação e limite de taxa {#authentication-and-rate-limit-messages}

As mensagens de autenticação documentadas incluem:

- `missing API key in Authorization header`
- `invalid API key`
- `API key has been revoked`
- `API key has expired`

Uma chave com escopo usada fora do seu escopo retorna `403` com um corpo aninhado em vez disso: `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`. Os recursos da plataforma Agents retornam o mesmo `code` em seu próprio envelope.

A mensagem de limite de taxa do LLM é `organization rate limit exceeded` (o limite de solicitações por minuto da organização,
compartilhado por todas as suas chaves de API). Os limites de imagem e de modelo gratuito (`:free`) retornam uma mensagem que nomeia o limite e o
top-up que o aumenta. Atualmente, uma resposta `429` não inclui os cabeçalhos `Retry-After` ou `X-RateLimit-*`. Os padrões
dependem do nível da conta; veja [Limites de taxa](/guides/rate-limiting#default-limits-by-account-level) e
[Limites de concorrência](/guides/concurrency-limits#default-limits).

## Consulta de modelo e recurso {#model-and-resource-lookup}

Use `GET /v1/models` para descobrir os IDs de modelo habilitados e `GET /v1/models/{id_or_name}` para inspecionar um modelo antes
da execução. Trate um ID de recurso como opaco e verifique-o com a operação de listagem ou obtenção relevante. Não construa uma
URL de polling diferente a partir de um prefixo de ID.

## Algoritmo de retry {#retry-algorithm}

Use backoff exponencial limitado com jitter:

```text
delay = min(base_delay * 2^attempt, max_delay) + random_jitter
```

Aplique estas regras:

- tente novamente `429` após um atraso calculado pelo cliente;
- tente novamente respostas transitórias `5xx` apenas um número pequeno e limitado de vezes;
- não tente novamente uma solicitação `400`, `401`, `402`, `403` ou `404` inalterada;
- verifique a idempotência antes de repetir qualquer solicitação de criação, disparo ou ação externa;
- retenha a saída parcial quando um stream falhar e decida se continuar ou reiniciar é seguro;
- exponha o status HTTP final e o erro sanitizado específico do endpoint ao chamador.

## Erros da plataforma Agents {#agents-platform-errors}

Agents, Sessions, Skills, conexões MCP e Secrets retornam um único envelope. Para a maioria dos códigos, `message` é uma frase fixa e segura; `invalid_request` pode trazer uma breve explicação, como qual forma de entrada ou opção não é suportada. Faça a ramificação com base em `code`, não em `message`.

```json
{"error":{"type":"invalid_request_error","code":"conflict","param":null,"message":"conflicting request"}}
```

`type` é `authentication_error` para 401, `server_error` para 5xx e `invalid_request_error` caso contrário.

| HTTP | `code` | Significado | O que fazer |
|---|---|---|---|
| 400 | `invalid_request` | Campos malformados ou desconhecidos, validação falhou ou uma opção não suportada | Corrija a solicitação; não tente novamente sem alterações |
| 400 | `skill_not_found` | Um Skill ou versão referenciado não está disponível | Corrija os `skills` do Agent |
| 401 | `unauthorized` | Cabeçalhos de chave de API ausentes, inválidos ou conflitantes | Verifique `Authorization` / `X-API-Key` |
| 402 | `spending_limit_exceeded` | Limite de gastos da chave ou saldo da organização esgotado | Adicione créditos ou aumente o limite |
| 403 | `insufficient_scope` | A chave tem escopo e não pode usar recursos de Agents | Use uma chave padrão criada no Console |
| 403 | `org_disabled` | A organização não tem permissão para executar Agents | Entre em contato com o suporte |
| 404 | `not_found` | O recurso não existe na sua organização | Verifique o ID |
| 409 | `conflict` | `row_version` desatualizado, um estado que não permite a alteração ou um `Idempotency-Key` reutilizado com um corpo diferente | Leia o recurso novamente e então decida |
| 409 | `session_input_pending` | A entrada anterior ainda está sendo entregue | Aguarde; não reenvie com uma nova chave |
| 409 | `session_input_expired` | A admissão da entrada expirou | Inspecione o histórico antes de enviar novamente |
| 409 | `session_environment_unavailable` | O ambiente de execução não está disponível | Aguarde ou crie uma nova Session |
| 413 | `request_too_large` | O corpo da solicitação, ou a configuração da Session congelada a partir dele, excede o limite de tamanho | Envie um corpo menor; não tente novamente sem alterações |
| 429 | `quota_exceeded` | Cota de Agents excedida | Tente novamente mais tarde |
| 502 | `executor_rejected`, `executor_contract_error` | A camada de execução rejeitou a solicitação ou respondeu de forma inesperada | Verifique a configuração do Agent e então tente novamente |
| 503 | `executor_unavailable`, `storage_unavailable`, `skill_unavailable`, `tenant_unavailable`, `tenant_provisioning_failed`, `authorization_unavailable`, `admission_unavailable`, `internal_error` | Uma dependência está temporariamente indisponível | Tente novamente com backoff e o mesmo `Idempotency-Key` |

`skill_runtime_incompatible` também pode aparecer; ele é retornado como 503 com a mensagem `internal error`.

## Falhas de streaming {#streaming-failures}

Depois que uma resposta de streaming tiver começado, uma falha pode chegar no formato de stream do protocolo em vez de como um novo
status HTTP. Trate o stream como incompleto, feche-o, retenha qualquer conteúdo parcial necessário pela aplicação e
tente novamente apenas quando a solicitação for segura para repetir.

## Veja também {#see-also}

- [Códigos de erro](/api-reference/errors) — formatos públicos de resposta e status HTTP comuns
- [Limites de taxa](/guides/rate-limiting) — tratamento de 429 e suavização de solicitações
- [Erros e retries](/guides/error-handling) — padrões de implementação
- [Autenticação](/api-reference/authentication) — credenciais suportadas e ciclo de vida da chave