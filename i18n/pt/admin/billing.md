---
i18nSource: a10fbae3778d48b2
title: Faturamento e créditos
description: Revise o saldo da organização SandBase, compre créditos com Stripe ou Airwallex, configure recarga automática, resgate cupons e entenda os controles de gastos da API key.
---

# Cobrança e créditos {#billing-and-credits}

Esta página cobre o gerenciamento de cobrança no [SandBase Console](https://www.sandbase.ai/console). Para tarifas e otimização de custos, veja [Pricing](/guides/billing).

SandBase cobra workloads suportadas a partir do saldo da organização. Os preços atuais, ofertas, provedores de pagamento,
valores mínimos de recarga e disponibilidade regional são mostrados no Console e podem mudar independentemente deste
guia.

## Saldo {#balance}

Abra [Developer → Billing](https://www.sandbase.ai/console/billing). A página **Credits** mostra o da organização ativa:

| Item | O que significa |
|------|---------------|
| **Available balance** | Pronto para uso em Models e APIs |
| **Credit limit** | Limite de gastos do workspace |
| **Current level** | O nível da conta, que define seus [concurrency](/guides/concurrency-limits) e [rate limits](/guides/rate-limiting) por minuto |

O mesmo saldo aparece no cartão **Balance** do Console Dashboard e no cabeçalho do site quando você está autenticado.
Trate o Console como a fonte de verdade para promoções e termos de checkout; não automatize suas solicitações de rede
internas.

## Comprar créditos {#buy-credits}

1. Abra [Billing](https://www.sandbase.ai/console/billing) e confirme que **Credits go to** mostra o workspace que você deseja financiar.
2. Em **Buy credits**, escolha um valor predefinido ou insira um **Custom amount** em USD. A recarga mínima é mostrada na página.
3. Se houver mais de um **Payment provider** disponível, escolha **Stripe** (cartões e carteiras globais) ou **Airwallex** (cartões e métodos de pagamento locais).
4. Revise **Pay**, **Bonus** e **Receive** na pré-visualização, depois selecione **Continue with Stripe** (ou o provedor que você escolheu) e conclua o checkout hospedado.
5. Confirme o saldo atualizado em **Credit transactions** antes de iniciar um workload sensível a custos.

SandBase nunca armazena os dados do cartão; o provedor hospeda a página de pagamento.

### Bônus da primeira recarga {#first-top-up-bonus}

Quando a conta e o workspace nunca fizeram recarga, **Current offers** mostra um bônus da primeira recarga. A página informa
a porcentagem do bônus e seu limite. Um bônus se aplica por conta e por workspace, e reembolsos recuperam o bônus
proporcionalmente. O bônus aparece como sua própria linha em **Credit transactions**.

## Recarga automática {#auto-top-up}

**Auto Top-up** recarrega o saldo com um cartão salvo quando ele cai abaixo de um limite. Atualmente, suporta apenas Stripe,
e somente proprietários e administradores do workspace podem gerenciá-lo.

1. Em **Payment cards**, selecione **Add Card** e salve um cartão no Stripe.
2. Selecione **Turn on auto top-up**, depois defina **When balance goes below**, **Top-up amount**, um **Monthly limit** opcional e o cartão.
3. Marque **I authorize these automatic charges** e confirme.

Quando o limite mensal é atingido, a recarga automática para pelo restante do mês civil (UTC). Cobranças automáticas
aparecem em **Credit transactions** com o canal `Auto top-up · Stripe`.

## Resgatar um cupom {#redeem-a-coupon}

Digite o **Coupon code** em **Redeem a coupon**, depois selecione **Redeem credit**. Um cupom se aplica apenas ao workspace
ativo, então confirme primeiro a organização selecionada.

## Controles de gastos {#spending-controls}

| Controle | Escopo | Comportamento |
|---------|-------|----------|
| Limite de financiamento da organização | Organização inteira | Saldo disponível mais qualquer limite de crédito configurado; uma solicitação sem fundos pode retornar HTTP 402 |
| Limite de gastos da chave | Por chave de API | Teto opcional por chave, limitado pelo saldo da organização |
| Limite mensal de recarga automática | Organização inteira | Limita cobranças automáticas por mês civil (UTC) |

Para definir um limite de gastos por chave, veja [API Keys](/getting-started/api-keys).

## Atividades e Análise {#activities-and-analysis}

[Developer → Activities](https://www.sandbase.ai/console/activities) tem duas abas:

- **Request History** lista solicitações individuais com API key, model, status, latência e custo.
- **Usage** mostra solicitações e custo ao longo de 7 ou 30 dias, **Model APIs by Archived Spend** e **Billing Records**. Ambas as tabelas têm **Export CSV**. A exportação de billing records inclui uma coluna **Free Quota** que marca chamadas cobertas pela cota gratuita diária.

[Developer → Analysis](https://www.sandbase.ai/console/analytics) adiciona **Overview**, **Cost analysis** e
**Health diagnostics** para os últimos 7 ou 30 dias completos em UTC.

Para preços públicos e contratos de custo de tarefas, veja [Pricing and Usage](/guides/billing) e
[Get Task Cost](/api-reference/tasks/cost).