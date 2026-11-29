---
i18nSource: a10fbae3778d48b2
title: Abrechnung und Guthaben
description: Überprüfen Sie das SandBase-Organisationsguthaben, kaufen Sie Guthaben mit Stripe oder Airwallex, richten Sie automatische Aufladung ein, lösen Sie Gutscheine ein und verstehen Sie die Ausgabenkontrollen für API-Keys.
---

# Abrechnung und Guthaben {#billing-and-credits}

Diese Seite behandelt die Abrechnungsverwaltung in der [SandBase Console](https://www.sandbase.ai/console). Informationen zu Tarifen und Kostenoptimierung finden Sie unter [Pricing](/guides/billing).

SandBase belastet unterstützte Workloads über das Organisationsguthaben. Aktuelle Preise, Angebote, Zahlungsanbieter,
Mindestaufladebeträge und regionale Verfügbarkeit werden in der Console angezeigt und können sich unabhängig von diesem
Leitfaden ändern.

## Guthaben {#balance}

Öffnen Sie [Developer → Billing](https://www.sandbase.ai/console/billing). Die Seite **Credits** zeigt für die aktive Organisation:

| Element | Bedeutung |
|---------|-----------|
| **Verfügbares Guthaben** | Kann sofort für Models und APIs verwendet werden |
| **Kreditlimit** | Ausgabenlimit des Workspaces |
| **Aktuelles Level** | Die Kontostufe, die ihre [concurrency](/guides/concurrency-limits) und die [rate limits](/guides/rate-limiting) pro Minute festlegt |

Dasselbe Guthaben erscheint auf der Console-Dashboard-Karte **Balance** und in der Kopfzeile der Website, wenn Sie angemeldet sind.
Behandeln Sie die Console als maßgebliche Quelle für Aktionen und Checkout-Bedingungen; automatisieren Sie ihre internen Netzwerk-
anfragen nicht.

## Guthaben kaufen {#buy-credits}

1. Öffnen Sie [Billing](https://www.sandbase.ai/console/billing) und bestätigen Sie, dass **Credits go to** den Workspace anzeigt, den Sie aufladen möchten.
2. Wählen Sie unter **Buy credits** einen voreingestellten Betrag oder geben Sie einen **Custom amount** in USD ein. Der Mindestaufladebetrag wird auf der Seite angezeigt.
3. Wenn mehr als ein **Payment provider** angeboten wird, wählen Sie **Stripe** (globale Karten und Wallets) oder **Airwallex** (Karten und lokale Zahlungsmethoden).
4. Prüfen Sie **Pay**, **Bonus** und **Receive** in der Vorschau, wählen Sie dann **Continue with Stripe** (oder den von Ihnen gewählten Anbieter) und schließen Sie den gehosteten Checkout ab.
5. Bestätigen Sie das aktualisierte Guthaben unter **Credit transactions**, bevor Sie einen kostenintensiven Workload starten.

SandBase speichert niemals Kartendaten; der Anbieter hostet die Zahlungsseite.

### Bonus für die erste Aufladung {#first-top-up-bonus}

Wenn Konto und Workspace noch nie aufgeladen wurden, zeigt **Current offers** einen Bonus für die erste Aufladung an. Die Seite gibt
den Bonusprozentsatz und dessen Obergrenze an. Ein Bonus gilt pro Konto und pro Workspace, und Rückerstattungen ziehen den Bonus
anteilig wieder ein. Der Bonus erscheint als eigene Zeile in **Credit transactions**.

## Automatische Aufladung {#auto-top-up}

**Auto Top-up** füllt das Guthaben mit einer gespeicherten Karte wieder auf, wenn es unter einen Schwellenwert fällt. Derzeit wird nur Stripe
unterstützt, und nur Workspace-Owner und -Admins können es verwalten.

1. Wählen Sie unter **Payment cards** **Add Card** und speichern Sie eine Karte in Stripe.
2. Wählen Sie **Turn on auto top-up**, und legen Sie dann **When balance goes below**, **Top-up amount**, ein optionales **Monthly limit** und die Karte fest.
3. Aktivieren Sie **I authorize these automatic charges** und bestätigen Sie.

Sobald das monatliche Limit erreicht ist, stoppt die automatische Aufladung für den Rest des Kalendermonats (UTC). Automatische Belastungen
erscheinen in **Credit transactions** mit dem Kanal `Auto top-up · Stripe`.

## Einen Coupon einlösen {#redeem-a-coupon}

Geben Sie den **Coupon code** unter **Redeem a coupon** ein und wählen Sie dann **Redeem credit**. Ein Coupon gilt nur für den aktiven
Workspace, bestätigen Sie daher zuerst die ausgewählte Organisation.

## Ausgabenkontrollen {#spending-controls}

| Kontrolle | Umfang | Verhalten |
|-----------|--------|-----------|
| Organisations-Finanzierungsgrenze | Gesamte Organisation | Verfügbares Guthaben plus ein konfiguriertes Kreditlimit; eine nicht finanzierte Anfrage kann HTTP 402 zurückgeben |
| Ausgabenlimit für Schlüssel | Pro API key | Optionales Limit pro Schlüssel, begrenzt durch das Organisationsguthaben |
| Monatliches Limit für automatische Aufladung | Gesamte Organisation | Begrenzt automatische Belastungen pro Kalendermonat (UTC) |

Um ein Ausgabenlimit pro Schlüssel festzulegen, siehe [API Keys](/getting-started/api-keys).

## Aktivitäten und Analyse {#activities-and-analysis}

[Developer → Activities](https://www.sandbase.ai/console/activities) hat zwei Tabs:

- **Request History** listet einzelne Anfragen mit API key, model, status, Latenz und Kosten auf.
- **Usage** zeigt Anfragen und Kosten über 7 oder 30 Tage, **Model APIs by Archived Spend** und **Billing Records**. Beide Tabellen haben **Export CSV**. Der Export der Abrechnungsdatensätze enthält eine Spalte **Free Quota**, die Aufrufe kennzeichnet, die durch das tägliche kostenlose Kontingent abgedeckt sind.

[Developer → Analysis](https://www.sandbase.ai/console/analytics) ergänzt **Overview**, **Cost analysis** und
**Health diagnostics** für die letzten 7 oder 30 vollständigen UTC-Tage.

Für öffentliche Preise und Task-Cost-Verträge siehe [Pricing and Usage](/guides/billing) und
[Get Task Cost](/api-reference/tasks/cost).