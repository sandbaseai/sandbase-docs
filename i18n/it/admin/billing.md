---
i18nSource: a10fbae3778d48b2
title: Fatturazione e crediti
description: Rivedi il saldo dell'organizzazione SandBase, acquista crediti con Stripe o Airwallex, configura il ricaricamento automatico, riscatta coupon e comprendi i controlli di spesa della API key.
---

# Fatturazione e crediti {#billing-and-credits}

Questa pagina copre la gestione della fatturazione nella [SandBase Console](https://www.sandbase.ai/console). Per tariffe e ottimizzazione dei costi, vedi [Pricing](/guides/billing).

SandBase addebita i carichi di lavoro supportati dal saldo dell'organizzazione. I prezzi attuali, le offerte, i provider di pagamento,
gli importi minimi di ricarica e la disponibilità regionale sono mostrati nella Console e possono cambiare indipendentemente da questa
guida.

## Saldo {#balance}

Apri [Developer → Billing](https://www.sandbase.ai/console/billing). La pagina **Credits** mostra della organizzazione attiva:

| Voce | Significato |
|------|-------------|
| **Saldo disponibile** | Pronto all'uso su Models e API |
| **Limite di credito** | Budget di spesa del workspace |
| **Livello attuale** | Il tier dell'account, che definisce i suoi [limiti di concorrenza](/guides/concurrency-limits) e i [limiti di velocità](/guides/rate-limiting) al minuto |

Lo stesso saldo appare nella scheda **Balance** della Console Dashboard e nell'intestazione del sito quando hai effettuato l'accesso.
Considera la Console come fonte di verità per promozioni e termini di checkout; non automatizzare le sue richieste di rete
interne.

## Acquista crediti {#buy-credits}

1. Apri [Billing](https://www.sandbase.ai/console/billing) e verifica che **Credits go to** mostri il workspace che vuoi finanziare.
2. In **Buy credits**, scegli un importo predefinito oppure inserisci un **Custom amount** in USD. La ricarica minima è mostrata nella pagina.
3. Se viene offerto più di un **Payment provider**, scegli **Stripe** (carte e wallet globali) oppure **Airwallex** (carte e metodi di pagamento locali).
4. Rivedi **Pay**, **Bonus** e **Receive** nell'anteprima, quindi seleziona **Continue with Stripe** (o il provider che hai scelto) e completa il checkout ospitato.
5. Conferma il saldo aggiornato in **Credit transactions** prima di avviare un carico di lavoro sensibile ai costi.

SandBase non memorizza mai i dettagli della carta; il provider ospita la pagina di pagamento.

### Bonus della prima ricarica {#first-top-up-bonus}

Quando l'account e il workspace non hanno mai effettuato una ricarica, **Current offers** mostra un bonus per la prima ricarica. La pagina indica
la percentuale del bonus e il suo tetto massimo. Un bonus si applica per account e per workspace, e i rimborsi recuperano il bonus
proporzionalmente. Il bonus appare come una riga propria in **Credit transactions**.

## Ricarica automatica {#auto-top-up}

**Auto Top-up** ricarica il saldo con una carta salvata quando scende sotto una soglia. Attualmente supporta solo Stripe,
e solo i proprietari e gli amministratori del workspace possono gestirlo.

1. In **Payment cards**, seleziona **Add Card** e salva una carta in Stripe.
2. Seleziona **Turn on auto top-up**, quindi imposta **When balance goes below**, **Top-up amount**, un **Monthly limit** opzionale e la carta.
3. Seleziona **I authorize these automatic charges** e conferma.

Una volta raggiunto il limite mensile, la ricarica automatica si interrompe per il resto del mese solare (UTC). Gli addebiti automatici
appaiono in **Credit transactions** con il canale `Auto top-up · Stripe`.

## Riscatta un coupon {#redeem-a-coupon}

Inserisci il **Coupon code** in **Redeem a coupon**, quindi seleziona **Redeem credit**. Un coupon si applica solo al workspace
attivo, quindi conferma prima l'organizzazione selezionata.

## Controlli di spesa {#spending-controls}

| Controllo | Ambito | Comportamento |
|-----------|--------|---------------|
| Organization funding boundary | Intera org | Saldo disponibile più eventuale limite di credito configurato; una richiesta non finanziata può restituire HTTP 402 |
| Key spending limit | Per API key | Tetto opzionale per singola key, vincolato al saldo dell'org |
| Auto top-up monthly limit | Intera org | Limita gli addebiti automatici per mese solare (UTC) |

Per impostare un limite di spesa per singola key, vedi [API Keys](/getting-started/api-keys).

## Attività e analisi {#activities-and-analysis}

[Developer → Activities](https://www.sandbase.ai/console/activities) ha due schede:

- **Request History** elenca le singole richieste con API key, model, stato, latenza e costo.
- **Usage** mostra richieste e costi su 7 o 30 giorni, **Model APIs by Archived Spend** e **Billing Records**. Entrambe le tabelle hanno **Export CSV**. L'esportazione dei billing records include una colonna **Free Quota** che contrassegna le chiamate coperte dalla quota gratuita giornaliera.

[Developer → Analysis](https://www.sandbase.ai/console/analytics) aggiunge **Overview**, **Cost analysis** e
**Health diagnostics** per gli ultimi 7 o 30 giorni completi UTC.

Per i prezzi pubblici e i contratti di costo delle task, vedi [Pricing and Usage](/guides/billing) e
[Get Task Cost](/api-reference/tasks/cost).