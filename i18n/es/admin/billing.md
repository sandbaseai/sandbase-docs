---
i18nSource: a10fbae3778d48b2
title: Facturación y créditos
description: Revisa el saldo de la organización de SandBase, compra créditos con Stripe o Airwallex, configura la recarga automática, canjea cupones y entiende los controles de gasto de la API key.
---

# Facturación y créditos {#billing-and-credits}

Esta página cubre la gestión de facturación en la [SandBase Console](https://www.sandbase.ai/console). Para tarifas y optimización de costos, consulta [Pricing](/guides/billing).

SandBase factura las cargas de trabajo compatibles desde el saldo de la organización. Los precios actuales, las ofertas, los proveedores de pago,
los importes mínimos de recarga y la disponibilidad regional se muestran en la Console y pueden cambiar de forma independiente de esta
guía.

## Saldo {#balance}

Abre [Developer → Billing](https://www.sandbase.ai/console/billing). La página **Credits** muestra de la organización activa:

| Elemento | Qué significa |
|------|---------------|
| **Saldo disponible** | Listo para usar en Models y APIs |
| **Límite de crédito** | Asignación de gasto del workspace |
| **Nivel actual** | El nivel de la cuenta, que establece sus [límites de concurrencia](/guides/concurrency-limits) y [límites de tasa](/guides/rate-limiting) por minuto |

El mismo saldo aparece en la tarjeta **Balance** del Dashboard de la Console y en el encabezado del sitio cuando has iniciado sesión.
Trata la Console como la fuente de verdad para promociones y términos de pago; no automatices sus solicitudes de red internas.

## Comprar créditos {#buy-credits}

1. Abre [Billing](https://www.sandbase.ai/console/billing) y confirma que **Credits go to** muestra el workspace que quieres financiar.
2. En **Buy credits**, elige un importe preestablecido o introduce un **Custom amount** en USD. La recarga mínima se muestra en la página.
3. Si se ofrece más de un **Payment provider**, elige **Stripe** (tarjetas y wallets globales) o **Airwallex** (tarjetas y métodos de pago locales).
4. Revisa **Pay**, **Bonus** y **Receive** en la vista previa, luego selecciona **Continue with Stripe** (o el proveedor que elegiste) y completa el checkout alojado.
5. Confirma el saldo actualizado en **Credit transactions** antes de iniciar una carga de trabajo sensible al costo.

SandBase nunca almacena los datos de la tarjeta; el proveedor aloja la página de pago.

### Bono de primera recarga {#first-top-up-bonus}

Cuando la cuenta y el workspace nunca han realizado una recarga, **Current offers** muestra un bono de primera recarga. La página indica
el porcentaje del bono y su tope. Se aplica un bono por cuenta y por workspace, y los reembolsos recuperan el bono
proporcionalmente. El bono aparece como su propia fila en **Credit transactions**.

## Recarga automática {#auto-top-up}

**Auto Top-up** repone el saldo con una tarjeta guardada cuando cae por debajo de un umbral. Actualmente solo admite Stripe
y solo los propietarios y administradores del workspace pueden gestionarlo.

1. En **Payment cards**, selecciona **Add Card** y guarda una tarjeta en Stripe.
2. Selecciona **Turn on auto top-up**, luego configura **When balance goes below**, **Top-up amount**, un **Monthly limit** opcional y la tarjeta.
3. Marca **I authorize these automatic charges** y confirma.

Una vez alcanzado el límite mensual, la recarga automática se detiene durante el resto del mes calendario (UTC). Los cargos automáticos
aparecen en **Credit transactions** con el canal `Auto top-up · Stripe`.

## Canjear un cupón {#redeem-a-coupon}

Introduce el **Coupon code** en **Redeem a coupon**, luego selecciona **Redeem credit**. Un cupón se aplica solo al workspace
activo, así que primero confirma la organización seleccionada.

## Controles de gasto {#spending-controls}

| Control | Alcance | Comportamiento |
|---------|-------|----------|
| Límite de financiación de la organización | Toda la org | Saldo disponible más cualquier límite de crédito configurado; una solicitud sin fondos puede devolver HTTP 402 |
| Límite de gasto de la clave | Por clave de API | Tope opcional por clave, limitado por el saldo de la org |
| Límite mensual de recarga automática | Toda la org | Limita los cargos automáticos por mes calendario (UTC) |

Para establecer un límite de gasto por clave, consulta [API Keys](/getting-started/api-keys).

## Actividades y análisis {#activities-and-analysis}

[Developer → Activities](https://www.sandbase.ai/console/activities) tiene dos pestañas:

- **Request History** enumera solicitudes individuales con API key, model, status, latency y cost.
- **Usage** muestra solicitudes y costo durante 7 o 30 días, **Model APIs by Archived Spend** y **Billing Records**. Ambas tablas tienen **Export CSV**. La exportación de billing-records incluye una columna **Free Quota** que marca las llamadas cubiertas por la cuota gratuita diaria.

[Developer → Analysis](https://www.sandbase.ai/console/analytics) añade **Overview**, **Cost analysis** y
**Health diagnostics** para los últimos 7 o 30 días completos UTC.

Para precios públicos y contratos de costo de tareas, consulta [Pricing and Usage](/guides/billing) y
[Get Task Cost](/api-reference/tasks/cost).