---
i18nSource: 1ca587f67952664e
title: Autenticação da API
description: Autentique as APIs do SandBase com tokens Bearer e cabeçalhos de chave de API compatíveis com os protocolos suportados.
---

# Autenticação {#authentication}

SandBase usa chaves de API para autenticar solicitações da API pública. Esta página cobre os métodos de integração suportados e
as práticas de gerenciamento de chaves. A autenticação do Console e suas APIs internas não fazem parte do contrato da API pública.

## Métodos de Autenticação {#authentication-methods}

Os endpoints padrão `/v1/*` do SandBase exigem um token Bearer. As operações compatíveis com Anthropic Messages e Google Gemini também aceitam seus locais nativos de chave de API compatíveis com SDK.

### Token Bearer {#bearer-token}

Inclua a chave no cabeçalho `Authorization`:

```http
Authorization: Bearer sk-your-api-key
```

Este é o método padrão usado por SDKs compatíveis com OpenAI.

### Anthropic Messages: cabeçalho x-api-key {#anthropic-messages-x-api-key-header}

Inclua a chave no cabeçalho `x-api-key`:

```http
x-api-key: sk-your-api-key
```

Este cabeçalho é suportado apenas por `POST /v1/messages`. Outros endpoints públicos não o extraem; use autenticação Bearer
para Chat Completions, `/v1/run` e APIs de recursos.

### Prioridade {#priority}

Apenas para `POST /v1/messages`, `x-api-key` tem prioridade quando ambos os cabeçalhos estão presentes.

### Chaves de API compatíveis com Google Gemini {#google-gemini-compatible-api-keys}

As operações Gemini GenerateContent e Interactions aceitam `x-goog-api-key`, `Authorization: Bearer …` ou o parâmetro de consulta `key`, nessa ordem de prioridade. Prefira um cabeçalho porque credenciais na query string podem aparecer em logs e no histórico do navegador. Veja [Google Gemini](/api-reference/gemini-generate-content) e [Gemini Interactions](/api-reference/gemini-interactions) para os caminhos suportados.

### Lógica de Extração {#extraction-logic}

Os endpoints padrão leem apenas `Authorization: Bearer <key>`. O middleware do Anthropic Messages lê `x-api-key`
primeiro e depois recorre ao cabeçalho Bearer. Os recursos da plataforma Agents aceitam `Authorization: Bearer` ou
`X-API-Key` (veja abaixo). A [API de Eventos de webhook](/api-reference/webhooks) (`/events/webhooks*`) também aceita qualquer
um dos cabeçalhos e usa o cabeçalho Bearer quando ambos estão presentes. A ausência de uma credencial suportada retorna `401 Unauthorized`.

### Recursos da plataforma Agents {#agents-platform-resources}

`/v1/agents*` (incluindo `/v1/agents/sessions*`), `/v1/mcp-connections*`, `/v1/secrets*`,
e `/v1/skills*` aceitam a chave em qualquer um dos cabeçalhos:

```bash
curl https://api.sandbase.ai/v1/agents \
  -H "X-API-Key: $SANDBASE_API_KEY"
```

- Se ambos `Authorization: Bearer` e `X-API-Key` forem enviados, eles devem conter a mesma chave; valores diferentes retornam `401 unauthorized`. Repetir qualquer um dos cabeçalhos também retorna 401.
- `OpenAI-Beta` é opcional. Se estiver presente, deve ser `agents=v1`.
- Solicitações de leitura precisam da permissão `agents.read` e gravações precisam de `agents.write`. As chaves padrão criadas no Console têm ambas. Chaves com escopo emitidas pelo SandBase, como chaves de CLI Login, retornam `403 insufficient_scope`.
- `402 spending_limit_exceeded` significa que o limite de gastos da chave ou o saldo da organização foi esgotado.
- As falhas usam o [envelope de erro de Agents](/api-reference/errors#agents-platform-errors), não o formato simples `{"error": "…"}` mostrado abaixo.

## Formato da chave de API {#api-key-format}

As novas chaves de API criadas no Console têm este formato:

```
sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

| Componente | Descrição |
|-----------|-------------|
| `sk-` | Prefixo padrão de "secret key" |
| `xxxx...` | 64 caracteres hexadecimais gerados a partir de 32 bytes aleatórios |

As chaves legadas `sk-sb-...` continuam utilizáveis até expirarem ou serem revogadas. Os clientes devem tratar as chaves como strings opacas
em vez de rejeitar uma credencial com base em seu prefixo ou comprimento.

::: warning
Nunca exponha sua chave de API em código do lado do cliente, repositórios públicos ou logs. Trate-a como uma senha.
:::

## Criar chaves de API {#create-api-keys}

### Via Console {#via-console}

1. Faça login no [SandBase Console](https://www.sandbase.ai/console)
2. Abra **Developer → API Keys**
3. Clique em **New key**
4. Dê à chave um nome descritivo (por exemplo, "Production Backend", "Development")
5. Copie a chave imediatamente — ela não será mostrada novamente

### Propriedades da Chave {#key-properties}

| Propriedade | Descrição |
|----------|-------------|
| Name | Rótulo legível para identificação |
| Organization | A org à qual esta chave pertence |
| Enabled | Se a chave está ativa |
| Spending Limit | Limite opcional de gastos por chave |
| Expires At | Data de expiração opcional |
| Created At | Quando a chave foi criada |

As chaves padrão criadas no Console usam acesso em nível de organização à API pública documentada. Credenciais emitidas pelo SandBase, como chaves de CLI Login, podem ter um escopo restrito. O Console não expõe escopos selecionados pelo usuário para chaves padrão.

## Ciclo de vida da chave {#key-lifecycle}

### Rotação {#rotation}

Para rotacionar uma chave:

1. Crie uma nova chave no Console
2. Atualize sua aplicação para usar a nova chave
3. Verifique se a nova chave funciona em produção
4. Revogue a chave antiga

::: tip
Sempre crie a nova chave antes de revogar a antiga para evitar indisponibilidade.
:::

### Revogação {#revocation}

Chaves revogadas não podem autenticar novas solicitações. A API retorna `401 Unauthorized` com a mensagem:

```json
{"error":"API key has been revoked"}
```

### Expiração {#expiration}

As chaves podem opcionalmente ter uma data de expiração. Chaves expiradas retornam `401 Unauthorized` com a mensagem:

```json
{"error":"API key has expired"}
```

## Requisitos de Autenticação de Endpoint {#endpoint-authentication-requirements}

| Endpoint | Método de Auth | Descrição |
|----------|-------------|-------------|
| `POST /v1/chat/completions` | API Key (Bearer) | Chat Completions |
| `POST /v1/responses` | API Key (Bearer) | API Responses compatível com OpenAI |
| `POST /v1/messages` | API Key (Bearer or x-api-key) | Anthropic Messages |
| `/v1beta/models/*` | API Key (x-goog-api-key, Bearer, or query key) | Gemini GenerateContent |
| `/v1beta/interactions*` | API Key (x-goog-api-key, Bearer, or query key) | Gemini Interactions |
| `/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`, `/v1/skills*` | API Key (Bearer or X-API-Key) | Recursos da plataforma Agents |

O SandBase Console usa um fluxo separado de autenticação no navegador. Suas solicitações internas não são endpoints públicos suportados e não devem ser usadas por integrações.

## Isolamento da Organização {#organization-isolation}

As chaves de API têm escopo limitado a uma organização. Quando você autentica com uma chave:

- Você só pode acessar recursos pertencentes à sua organização
- O uso e a cobrança são rastreados por organização

## Respostas de Erro {#error-responses}

| Status HTTP | Mensagem | Causa |
|-------------|---------|-------|
| 401 | `missing API key in Authorization header` | Nenhuma chave fornecida |
| 401 | `invalid API key` | Chave não encontrada no banco de dados |
| 401 | `API key has been revoked` | Chave foi desativada |
| 401 | `API key has expired` | Chave passou da data de expiração |
| 402 or protocol-specific 403 | `API key spending limit exceeded` | Limite de gastos no nível da chave atingido; inspecione o contrato de erro documentado do endpoint |
| 403 | `API key is not authorized for this endpoint` | Chave com escopo usada em um endpoint fora do seu escopo |

Essas mensagens chegam no corpo simples `{"error":"<message>"}`, exceto erros de escopo `403`. Nos endpoints de modelo e conta
eles usam `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`;
nos recursos da plataforma Agents eles usam o [envelope de erro de Agents](/api-reference/errors#agents-platform-errors) com
`code` `insufficient_scope`.
## Melhores Práticas de Segurança {#security-best-practices}

### Faça {#do}

- **Armazene chaves em variáveis de ambiente** — Nunca codifique chaves diretamente no código-fonte
- **Use chaves separadas por ambiente** — Chaves diferentes para dev, staging, production
- **Defina datas de expiração** — Escolha um intervalo de rotação apropriado para sua política de segurança
- **Monitore o uso** — Verifique o Console em busca de atividade inesperada
- **Use chaves padrão apenas para workloads que precisam de acesso público à API** — Mantenha credenciais de CLI Login com escopo no fluxo gerenciado delas

### Não faça {#don-t}

- **Não faça commit de chaves no controle de versão** — Adicione `.env` ao `.gitignore`
- **Não compartilhe uma chave entre aplicações não relacionadas** — Chaves separadas tornam a rotação e a resposta a incidentes mais seguras
- **Não exponha chaves em código do lado do cliente** — Sempre faça proxy pelo seu backend
- **Não registre chaves de API em logs** — Mascare chaves nos logs da aplicação

### Exemplo de Variável de Ambiente {#environment-variable-example}

::: code-group

```bash [.env]
SANDBASE_API_KEY=sk-your-api-key
```

```python [Python]
import os
from openai import OpenAI

client = OpenAI(
    api_key=os.environ["SANDBASE_API_KEY"],
    base_url="https://api.sandbase.ai/v1"
)
```

```javascript [JavaScript]
import OpenAI from 'openai';

const client = new OpenAI({
  apiKey: process.env.SANDBASE_API_KEY,
  baseURL: 'https://api.sandbase.ai/v1',
});
```

:::

## Limitação de Taxa por Chave {#rate-limiting-by-key}

Os limites de requisição são definidos por organização, de acordo com o nível da conta, e são compartilhados por todas as suas chaves de API, então criar mais
chaves não os aumenta. A API não envia cabeçalhos de quota restante.

Veja [Limitação de Taxa](/guides/rate-limiting) para detalhes sobre limites e tratamento de respostas 429.