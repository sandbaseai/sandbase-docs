---
i18nSource: 7ac5e20719822439
title: Limites de concorrência
description: Quantas tarefas sua organização pode executar ao mesmo tempo, como o limite escala com o nível da sua conta e como lidar com 429 e 402 em envios de vídeo.
---

# Limites de concorrência {#concurrency-limits}

Os limites de concorrência controlam quantas tarefas sua organização pode ter em andamento ao mesmo tempo. Toda organização tem um nível de conta, e esse nível define seu limite de concorrência. Quando você atinge o limite, novas submissões nos endpoints verificados abaixo são rejeitadas com `429` até que uma de suas tarefas em execução termine. Elas não entram em fila.

O limite se aplica à organização inteira, em todas as API keys. Quais submissões são verificadas depende do endpoint:

- `POST /v1/run` e chamadas da Platform API por meio de `/v1/api/{vendor}/...` são verificadas para todos os tipos de modelo, incluindo operações de image, audio, LLM e data API, em Bronze e Silver. Em Gold e Platinum, apenas tarefas de video são contabilizadas.
- Outros endpoints, como Chat Completions, Responses, Messages, OpenAI Images, e os endpoints compatíveis com o protocolo Gemini e Volcengine, verificam apenas submissões de video.

## Como funciona {#how-it-works}

Quando você envia uma tarefa verificada, SandBase conta as tarefas que sua organização tem atualmente em andamento, ou seja, tarefas no estado `pending` ou `running`. Se essa contagem já estiver no seu limite, a submissão é rejeitada imediatamente com `429`. Nenhuma tarefa é criada e nada é cobrado.

Em Bronze e Silver, a contagem cobre todas as solicitações em andamento na sua organização, não apenas video. Uma chat completion em streaming que ainda esteja aberta quando você enviar uma tarefa verificada usa uma vaga. Se a mesma organização executa chats em streaming longos e jobs de video, considere todos eles ao planejar a capacidade. Em Gold e Platinum, apenas tarefas de video em andamento são contabilizadas.

Uma vaga é liberada assim que uma tarefa atinge um estado final (`completed`, `failed`, ou `timeout`). Não há nada a liberar do seu lado. Como as vagas são liberadas quando as tarefas terminam, e não por um timer, esse `429` é diferente de um [rate limit](/guides/rate-limiting) por minuto. Esperar um intervalo fixo não garante uma vaga. Em vez disso, aguarde uma de suas próprias tarefas terminar.

## Limites padrão {#default-limits}

Toda nova organização começa em **Bronze**, com um limite de 2 tarefas concorrentes. Seu nível aumenta automaticamente com base no valor de uma única recarga bem-sucedida.

| Nível | Recarga única | Concorrência |
|-------|---------------|-------------|
| Bronze | Padrão | 2 tarefas |
| Silver | $10 ou mais | 10 tarefas |
| Gold | $100 ou mais | 20 videos |
| Platinum | $500 ou mais | 100 videos |
| Diamond | Contate vendas | Personalizado |

- **Recarga única, não um total acumulado.** Duas recargas de $60 mantêm você em Silver. Uma recarga de $100 leva você a Gold.
- **Apenas upgrades.** Uma recarga posterior, menor, nunca rebaixa seu nível.
- **Somente recargas pagas.** Créditos promocionais, créditos de cadastro e cupons não alteram seu nível.
- **Entra em vigor imediatamente.** Os novos limites se aplicam à sua próxima solicitação assim que o pagamento for concluído.
- **Gold e Platinum contam apenas videos.** Outras tarefas em execução não usam suas vagas. Os limites por minuto para solicitações de LLM e image estão listados em [Rate limits](/guides/rate-limiting#default-limits-by-account-level).

## Aumentando seu limite {#increasing-your-limit}

A forma mais direta de aumentar seu limite é fazer uma única recarga que alcance o próximo patamar na tabela acima.

Para mais de 100 videos concorrentes, ou para uma linha de crédito mensal, [contate vendas](https://www.sandbase.ai/contact-sales) ou envie um email para [contact@sandbase.ai](mailto:contact@sandbase.ai) sobre o nível **Diamond**. Os limites Diamond são acordados com a equipe de vendas da SandBase para sua carga de trabalho. O nível é configurado pela equipe da SandBase e nunca é alterado por recargas.

## Verificação de crédito em submissões de video {#credit-check-on-video-submissions}

Junto com a verificação de concorrência, SandBase estima o custo de cada tarefa de video antes de aceitá-la. Se a estimativa for maior que seu crédito disponível (saldo mais qualquer linha de crédito), a submissão é rejeitada com `402`. Nenhuma tarefa é criada e nada é cobrado.

- Cada submissão é verificada contra seu saldo atual. Tarefas ainda em execução ainda não foram cobradas, então deixe margem ao enviar vários videos de uma vez.
- Se o preço de um modelo depender de uma saída que só existe depois da execução, o custo não pode ser estimado antecipadamente. A submissão é aceita e cobrada normalmente quando a tarefa termina.

## Tratando erros de concorrência {#handling-concurrency-errors}

### 429: limite de concorrência atingido {#_429-concurrency-limit-reached}

```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/json

{
  "error": "organization concurrency limit exceeded"
}
```

Nenhum header `Retry-After` é enviado. O limite é conhecido com antecedência, então a abordagem mais confiável é nunca excedê-lo. Limite no lado do cliente o número de tarefas de video que você tem em andamento e só envie a próxima depois que uma anterior terminar:

::: code-group

```python [Python]
import asyncio

MAX_CONCURRENT_VIDEOS = 2  # your level's limit: 2 Bronze, 10 Silver, 20 Gold, 100 Platinum
slots = asyncio.Semaphore(MAX_CONCURRENT_VIDEOS)

async def generate_video(submit, wait_for_result, payload):
    # Hold a slot for the whole lifetime of the task, not just the submit call.
    async with slots:
        task = await submit(payload)
        return await wait_for_result(task)

async def main(submit, wait_for_result, payloads):
    return await asyncio.gather(
        *(generate_video(submit, wait_for_result, p) for p in payloads)
    )
```

```javascript [JavaScript]
const MAX_CONCURRENT_VIDEOS = 2; // your level's limit: 2 Bronze, 10 Silver, 20 Gold, 100 Platinum

async function runAll(payloads, submit, waitForResult) {
  const results = [];
  const queue = [...payloads.entries()];

  async function worker() {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const [index, payload] = next;
      // Each worker holds one slot until its task finishes.
      const task = await submit(payload);
      results[index] = await waitForResult(task);
    }
  }

  await Promise.all(
    Array.from({ length: MAX_CONCURRENT_VIDEOS }, worker)
  );
  return results;
}
```

:::

Se você ainda receber um `429`, por exemplo porque outro serviço na mesma organização também está enviando, faça backoff e tente novamente. Use exponential backoff com jitter e desista após um número limitado de tentativas, em vez de repetir em um loop apertado.

### 402: crédito insuficiente para este video {#_402-not-enough-credit-for-this-video}

```http
HTTP/1.1 402 Payment Required
Content-Type: application/json

{
  "error": "insufficient credit for estimated video cost"
}
```

Não tente novamente. Faça uma recarga ou escolha uma duração menor ou resolução mais baixa, que custe menos.

### APIs compatíveis {#compatible-apis}

Endpoints compatíveis com o protocolo retornam esses erros em seu próprio formato nativo. Por exemplo, o endpoint compatível com Volcengine `/api/v3/contents/generations/tasks` retorna `RateLimitExceeded` para `429` e `AccountOverdueError` para `402`.

## Relacionado {#related}

- [Rate limits](/guides/rate-limiting): limites de solicitações por minuto
- [Pricing](/guides/billing): créditos e recargas
- [Errors](/api-reference/errors): todos os códigos de erro