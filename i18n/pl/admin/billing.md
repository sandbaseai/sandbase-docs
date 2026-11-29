---
i18nSource: a10fbae3778d48b2
title: Rozliczenia i kredyty
description: Sprawdź saldo organizacji SandBase, kup kredyty przez Stripe lub Airwallex, skonfiguruj automatyczne doładowanie, zrealizuj kupony i poznaj kontrolę wydatków klucza API.
---

# Rozliczenia i kredyty {#billing-and-credits}

Ta strona opisuje zarządzanie rozliczeniami w [SandBase Console](https://www.sandbase.ai/console). Informacje o stawkach i optymalizacji kosztów znajdziesz w [Pricing](/guides/billing).

SandBase rozlicza obsługiwane obciążenia z salda organizacji. Aktualne ceny, oferty, dostawcy płatności,
minimalne kwoty doładowania i dostępność regionalna są pokazane w Console i mogą zmieniać się niezależnie od tego
przewodnika.

## Saldo {#balance}

Otwórz [Developer → Billing](https://www.sandbase.ai/console/billing). Strona **Credits** pokazuje dla aktywnej organizacji:

| Item | What it means |
|------|---------------|
| **Available balance** | Gotowe do użycia w Models i API |
| **Credit limit** | Limit wydatków workspace |
| **Current level** | Poziom konta, który określa jego [concurrency](/guides/concurrency-limits) oraz dzienne [rate limits](/guides/rate-limiting) na minutę |

To samo saldo pojawia się na karcie **Balance** w Console Dashboard oraz w nagłówku witryny, gdy jesteś zalogowany.
Traktuj Console jako źródło prawdy dla promocji i warunków płatności; nie automatyzuj jego wewnętrznych żądań
sieciowych.

## Kup kredyty {#buy-credits}

1. Otwórz [Billing](https://www.sandbase.ai/console/billing) i potwierdź, że **Credits go to** pokazuje workspace, który chcesz doładować.
2. W sekcji **Buy credits** wybierz gotową kwotę albo wpisz **Custom amount** w USD. Minimalna kwota doładowania jest pokazana na stronie.
3. Jeśli oferowany jest więcej niż jeden **Payment provider**, wybierz **Stripe** (globalne karty i portfele) albo **Airwallex** (karty i lokalne metody płatności).
4. Sprawdź **Pay**, **Bonus** i **Receive** w podglądzie, a następnie wybierz **Continue with Stripe** (lub wybranego dostawcę) i dokończ hostowany checkout.
5. Potwierdź zaktualizowane saldo w **Credit transactions** przed rozpoczęciem obciążającego kosztowo zadania.

SandBase nigdy nie przechowuje danych karty; dostawca hostuje stronę płatności.

### Bonus za pierwsze doładowanie {#first-top-up-bonus}

Gdy konto i workspace nigdy wcześniej nie były doładowane, **Current offers** pokazuje bonus za pierwsze doładowanie. Strona podaje
procent bonusu i jego limit. Jeden bonus przysługuje na konto i na workspace, a zwroty odzyskują bonus
proporcjonalnie. Bonus pojawia się jako osobny wiersz w **Credit transactions**.

## Automatyczne doładowanie {#auto-top-up}

**Auto Top-up** uzupełnia saldo zapisaną kartą, gdy spadnie ono poniżej progu. Obecnie obsługuje tylko Stripe
i tylko właściciele oraz administratorzy workspace mogą nim zarządzać.

1. W sekcji **Payment cards** wybierz **Add Card** i zapisz kartę w Stripe.
2. Wybierz **Turn on auto top-up**, a następnie ustaw **When balance goes below**, **Top-up amount**, opcjonalny **Monthly limit** oraz kartę.
3. Zaznacz **I authorize these automatic charges** i potwierdź.

Gdy zostanie osiągnięty miesięczny limit, auto top-up zatrzymuje się na resztę miesiąca kalendarzowego (UTC). Automatyczne obciążenia
pojawiają się w **Credit transactions** z kanałem `Auto top-up · Stripe`.

## Zrealizuj kupon {#redeem-a-coupon}

Wpisz **Coupon code** w sekcji **Redeem a coupon**, a następnie wybierz **Redeem credit**. Kupon dotyczy tylko aktywnego
workspace, więc najpierw potwierdź wybraną organizację.

## Kontrole wydatków {#spending-controls}

| Control | Scope | Behavior |
|---------|-------|----------|
| Granica finansowania organizacji | Cała org | Dostępne saldo plus skonfigurowany limit kredytowy; niezafundowane żądanie może zwrócić HTTP 402 |
| Limit wydatków klucza | Na klucz API | Opcjonalny limit dla pojedynczego klucza, ograniczony saldem org |
| Miesięczny limit auto top-up | Cała org | Ogranicza automatyczne obciążenia na każdy miesiąc kalendarzowy (UTC) |

Aby ustawić limit wydatków dla pojedynczego klucza, zobacz [API Keys](/getting-started/api-keys).

## Aktywności i analiza {#activities-and-analysis}

[Developer → Activities](https://www.sandbase.ai/console/activities) ma dwie karty:

- **Request History** zawiera pojedyncze żądania z API key, modelem, statusem, opóźnieniem i kosztem.
- **Usage** pokazuje żądania i koszt z ostatnich 7 lub 30 dni, **Model APIs by Archived Spend** oraz **Billing Records**. Obie tabele mają **Export CSV**. Eksport billing-records zawiera kolumnę **Free Quota**, która oznacza wywołania objęte dziennym darmowym limitem.

[Developer → Analysis](https://www.sandbase.ai/console/analytics) dodaje **Overview**, **Cost analysis** oraz
**Health diagnostics** dla ostatnich 7 lub 30 pełnych dni UTC.

Publiczne ceny i umowy kosztów zadań znajdziesz w [Pricing and Usage](/guides/billing) oraz
[Get Task Cost](/api-reference/tasks/cost).