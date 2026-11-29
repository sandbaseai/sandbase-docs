---
i18nSource: 9b70935eb68b9dc1
title: Preços e Uso
description: Encontre os preços atuais dos modelos, inspecione os custos das tarefas e gerencie a cobrança do SandBase com segurança.
---

# Preços e Uso {#pricing-and-usage}

SandBase usa cobrança pay-as-you-go. A disponibilidade de modelos, fórmulas de preço, multiplicadores de cache e cobranças específicas por capacidade podem mudar de forma independente, então as integrações devem ler metadados em tempo real em vez de depender de tabelas de preços copiadas.

## Chamadas diárias gratuitas da API {#daily-free-api-calls}

Toda organização recebe 100 chamadas gratuitas de API de dados (search, social, scraping, e-commerce, finance) por dia UTC. A franquia é compartilhada por todas as APIs de dados elegíveis e por todas as chaves da organização, e é redefinida às 00:00 UTC. LLMs e modelos de mídia não são elegíveis. Algumas APIs de dados também não são elegíveis: as mais caras ou com preço por fórmula, como alguns endpoints batch, endpoints crawl, Xiaohongshu PGY e as rotas `kol-*` do Douyin Xingtu, são cobradas desde a primeira chamada. Para verificar uma ferramenta, execute `sandbase_inspect`: ferramentas elegíveis carregam `pricing.free_quota`, e ferramentas sem isso são sempre cobradas.

- Chamadas dentro da franquia não são cobradas, e uma organização com saldo zero ainda pode usá-las.
- Após a 100ª chamada, as chamadas elegíveis continuam funcionando e são cobradas por chamada pelo preço exibido pela ferramenta. Elas não são rejeitadas nem limitadas por taxa porque a franquia foi esgotada.
- Chamadas não utilizadas não são acumuladas para o dia seguinte.

Em [Ferramentas MCP do SandBase](/setup/), `sandbase_inspect` marca ferramentas elegíveis com `pricing.free_quota`
(`daily_limit`, `scope`, `resets`). `sandbase_account` retorna a franquia de hoje como `free_api_quota` com
`daily_limit`, `used_today`, `remaining` e `resets_at`; `used_today` e `remaining` são omitidos quando a contagem está
temporariamente indisponível. Depois que uma execução é liquidada, `sandbase_run` e `sandbase_run_get` informam `free_quota_status`:
`free` (coberto pela franquia), `overage` (cobrado após a franquia ter sido esgotada) ou `degraded` (não cobrado
porque a contagem da franquia estava indisponível).

## Gerenciar cobrança no Console {#manage-billing-in-the-console}

Use **Developer → Billing** para ver seu saldo, comprar créditos, configurar recarga automática, resgatar cupons e gerenciar as configurações de cobrança disponíveis para sua
organização. Abra **Developer → Activities → Usage** para ver resumos de solicitações, tokens e custos no nível da organização.

::: info Limite da API pública
Endpoints de saldo, recarga, exportação de cobrança e uso em toda a organização não fazem atualmente parte da API pública
suportada. Não automatize solicitações de rede do Console nem dependa de rotas internas do Console.
:::

## Ler o preço atual do modelo {#read-current-model-pricing}

Primeiro descubra um modelo habilitado:

```bash
curl 'https://api.sandbase.ai/v1/models?q=gpt' \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

Depois solicite o cartão completo do modelo:

```bash
curl https://api.sandbase.ai/v1/models/deepseek/deepseek-v4-flash \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

O endpoint de lista é otimizado para descoberta e omite intencionalmente preços detalhados de token, cache e reasoning.
Leia o preço detalhado do modelo selecionado em `model_card` na resposta de detalhe. Não existe uma fórmula universal
que se aplique a todo LLM, modelo de mídia, modelo de embedding ou capacidade de API.

## Verificar o custo registrado de uma tarefa {#check-one-task-s-recorded-cost}

Quando uma operação retorna um ID de tarefa, consulte o registro de liquidação:

```bash
curl https://api.sandbase.ai/v1/tasks/{task_id}/cost \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

A resposta distingue o `cost` atual de `estimated_cost` e informa se a liquidação é final. Não use `cost` para
conciliação de cobrança até que `settled` seja `true`. Registros de tarefa são dados operacionais de consulta, e não
um livro-razão contábil. Use os registros de cobrança e as exportações CSV disponíveis em **Developer → Activities → Usage**
para conciliação e registros de longo prazo.

## Práticas de controle de custos {#cost-control-practices}

- Resolva o cartão atual do modelo antes de iniciar uma nova carga de trabalho.
- Verifique `capability_tags`, `supported_modes` e `unified_schema`; alternativas mais baratas só são úteis quando
  suportam o comportamento de entrada e saída necessário.
- Limite o contexto desnecessário do prompt e defina um limite apropriado de tokens de saída quando o modelo selecionado suportar isso.
- Trate o cache como específico do modelo. Verifique o cartão do modelo e os campos de uso retornados em vez de assumir
  um desconto em toda a plataforma do provedor.
- Registre IDs de tarefa apenas para a consulta de custo da tarefa; para trabalho assíncrono `/v1/run`, registre o ID opaco de execução retornado e faça polling de `GET /v1/run/{id}` apenas enquanto o status for `pending` ou `running`.
- Use os controles de gasto expostos no Console para sua organização.

## Erros de pagamento {#payment-errors}

Uma operação de API pode retornar HTTP `402` quando a organização não consegue financiar a solicitação. Os envelopes de erro variam conforme a superfície de compatibilidade da API, então trate o status HTTP e o objeto de erro documentado em vez de corresponder a uma única string de mensagem. Depois de resolver a cobrança no Console, tente novamente de acordo com as regras de idempotência e recuperação da operação.

Envios de vídeo também são verificados em relação ao custo estimado antes de começarem. Uma única recarga de $10 ou mais
eleva o nível da sua conta, o que permite que mais tarefas sejam executadas ao mesmo tempo e mais solicitações por minuto. Veja
[Limites de concorrência](/guides/concurrency-limits) e [Limites de taxa](/guides/rate-limiting).

Veja [Modelos e Preços](/for-agents/models), [Custo da Tarefa](/api-reference/tasks/cost) e
[Erros](/api-reference/errors) para os contratos públicos atuais.