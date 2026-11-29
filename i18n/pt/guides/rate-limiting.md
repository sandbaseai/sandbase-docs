---
i18nSource: db83eea22d1dbfa8
title: Limites de taxa
description: Lide com os limites de taxa da API do SandBase com segurança usando tentativas limitadas, jitter, filas e tratamento de solicitações com consciência de idempotência.
---

# Limites de taxa {#rate-limits}

Sua organização tem limites de requisições por minuto definidos pelo seu [nível de conta](/guides/concurrency-limits#default-limits).
Eles são compartilhados por todas as chaves de API na organização e contados em uma janela deslizante de um minuto. Provedores de modelos upstream também podem retornar seus próprios `429 Too Many Requests`.

## Limites padrão por nível de conta {#default-limits-by-account-level}

Seu nível é definido pelo seu maior único recarregamento pago, conforme descrito em [Limites de concorrência](/guides/concurrency-limits#default-limits).

| Nível | Recarregamento único | Requisições de LLM / min | Requisições de imagem / min | Modelos gratuitos / min |
|-------|----------------------|--------------------------|-----------------------------|-------------------------|
| Bronze | Padrão | 120 | 20 | 30 |
| Silver | $10 ou mais | 600 | 60 | 60 |
| Gold | $100 ou mais | 2,000 | 300 | 200 |
| Platinum | $500 ou mais | 5,000 | 1,000 | 500 |
| Diamond | Contate vendas | Personalizado | Personalizado | Personalizado |

- **Requisições de LLM** contam `POST /v1/chat/completions`, `POST /v1/responses`, `POST /v1/messages`, e os endpoints Gemini `generateContent` e `streamGenerateContent`, incluindo modelos de imagem chamados por meio de Gemini `generateContent`.
- **Requisições de imagem** contam modelos de imagem enviados por meio de `POST /v1/run`, `POST /v1/chat/completions`, e os endpoints de Imagens da OpenAI (`/v1/images/generations`, `/v1/images/edits`). Um modelo de imagem chamado por meio de Chat Completions conta tanto para o limite de LLM quanto para o de imagem. Modelos de imagem chamados por meio de Gemini `generateContent` contam apenas para o limite de LLM.
- **Modelos gratuitos** são modelos cujo ID termina em `:free`, como `deepseek/deepseek-v4.1-flash:free`. Eles são contados separadamente do limite de LLM, e ambos se aplicam. O modelo pago com o mesmo ID menos `:free` não tem limite de modelo gratuito.
- Os limites **Diamond** são definidos para sua carga de trabalho com a equipe de vendas da SandBase. [Contate vendas](https://www.sandbase.ai/contact-sales) para limites acima dos de Platinum.
- Um limite definido pela SandBase para sua organização substitui o limite padrão de LLM, seja ele maior ou menor. Ele também se aplica a `POST /v1/run`, `POST /v1/upload`, `POST /v1beta/interactions`, e aos endpoints de tarefas compatíveis com Volcengine e Tripo, que não têm limite padrão de LLM. Todas as chaves de API na organização contam para os mesmos limites, então criar mais chaves não os aumenta.
- Se sua carga de trabalho precisar de um limite maior, contate o suporte da SandBase com a organização, a aplicação, a taxa sustentada esperada e a taxa de pico esperada.
- Endpoints de polling, como `GET /v1/run/{id}`, não são contados.

## Tratar uma resposta 429 {#handle-a-429-response}

As respostas de limite de taxa geradas pela plataforma para `/v1/*` usam um corpo de erro simples:

```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/json

{"error":"organization rate limit exceeded"}
```

Os limites de imagem e de modelo gratuito retornam uma mensagem que começa com `Image rate limit reached` ou
`Free model rate limit reached` e informa o nome do limite, o recarregamento que o aumenta e (para modelos gratuitos) o modelo pago
para o qual mudar. Endpoints compatíveis com o protocolo retornam o mesmo `429` em seu próprio envelope de erro,
como o formato de erro da Anthropic ou do Google. Uma resposta originada pelo provedor pode usar o formato de erro
do endpoint compatível e pode incluir cabeçalhos de limite de taxa do provedor.

`Retry-After` e cabeçalhos de cota restante não são garantidos. Se `Retry-After` estiver presente, respeite-o. Caso contrário, use
backoff exponencial com jitter e um número máximo de tentativas.

```python
import os
import random
import time

from openai import OpenAI, RateLimitError

client = OpenAI(
    base_url="https://api.sandbase.ai/v1",
    api_key=os.environ["SANDBASE_API_KEY"],
    max_retries=0,
)

def create_with_backoff(**request):
    for attempt in range(5):
        try:
            return client.chat.completions.create(**request)
        except RateLimitError:
            if attempt == 4:
                raise
            delay = min(2 ** attempt, 30) + random.random()
            time.sleep(delay)
```

O SDK da OpenAI também oferece suporte a novas tentativas integradas por meio de `max_retries`. Escolha deliberadamente entre novas tentativas do SDK ou um loop de novas tentativas da aplicação para que as tentativas não se multipliquem entre camadas.

## Repetir apenas operações seguras {#retry-only-safe-operations}

Uma solicitação de inferência repetida pode criar uma segunda geração e incorrer em custo adicional. Repita-a apenas quando sua
aplicação aceitar a regeneração. Não tente novamente automaticamente uma solicitação que altera estado, a menos que a operação documente
idempotência ou sua aplicação possa provar que a primeira tentativa não teve sucesso.

Para solicitações em streaming, um `429` normalmente chega antes do início do stream. Depois que bytes tiverem chegado, trate uma desconexão
como uma geração interrompida, em vez de assumir um erro de limite de taxa. Preserve ou descarte a saída parcial de acordo com
os requisitos do seu produto; começar novamente cria uma nova geração.

## Controlar a taxa de transferência {#control-throughput}

- Limite a concorrência em vez de liberar um lote ilimitado de uma vez.
- Coloque em fila trabalhos com picos e suavize a taxa de envio.
- Evite solicitações duplicadas e armazene em cache resultados reutilizáveis quando os requisitos de privacidade e atualidade permitirem.
- Use chaves separadas para propriedade, controles de gasto e revogação — não para contornar os limites da plataforma.
- Registre o endpoint, o modelo, o status HTTP e o corpo de erro sanitizado para solução de problemas.
- Contate o suporte da SandBase quando uma carga de trabalho precisar de um limite maior do que o fornecido pelo seu nível de conta.

```python
import asyncio

semaphore = asyncio.Semaphore(8)

async def run_one(client, prompt):
    async with semaphore:
        return await client.chat.completions.create(
            model="deepseek/deepseek-v4-flash",
            messages=[{"role": "user", "content": prompt}],
        )
```

Concorrência não é a mesma coisa que requisições por minuto. Ajuste ambos com base na latência observada e nos
limites do seu nível de conta.

::: info Chamadas diárias gratuitas da API
As 100 chamadas gratuitas diárias da API de dados da organização por dia UTC são uma franquia de cobrança, não um limite de taxa. Chamadas além disso são
cobradas por chamada em vez de serem rejeitadas. Veja [Chamadas diárias gratuitas da API](/guides/billing#daily-free-api-calls).
:::

::: tip Concorrência
Envios de tarefas também são limitados pela quantidade de tarefas que sua organização pode executar ao mesmo tempo, com base no seu nível de conta:
todo tipo de modelo em `POST /v1/run` e `/v1/api/*` no Bronze e Silver, e tarefas de vídeo em todos os endpoints.
Esse `429` informa `organization concurrency limit exceeded` e é liberado quando uma tarefa em execução termina, não em um cronômetro. Veja
[Limites de concorrência](/guides/concurrency-limits).
:::

## Orientações relacionadas {#related-guidance}

- [Tratamento de erros](/guides/error-handling)
- [Streaming](/guides/streaming)
- [Referência de erros da API](/api-reference/errors)
- [Chaves de API](/getting-started/api-keys)