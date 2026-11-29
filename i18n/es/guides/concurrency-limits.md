---
i18nSource: 7ac5e20719822439
title: Límites de concurrencia
description: Cuántas tareas puede ejecutar tu organización a la vez, cómo escala el límite con el nivel de tu cuenta y cómo gestionar 429 y 402 en envíos de video.
---

# Límites de concurrencia {#concurrency-limits}

Los límites de concurrencia controlan cuántas tareas puede tener en curso su organización al mismo tiempo. Cada organización tiene un nivel de cuenta, y ese nivel establece su límite de concurrencia. Cuando alcanza el límite, las nuevas solicitudes en los endpoints verificados de abajo se rechazan con `429` hasta que una de sus tareas en ejecución finaliza. No se ponen en cola.

El límite se aplica a toda la organización, en todas las API keys. Qué solicitudes se verifican depende del endpoint:

- `POST /v1/run` y las llamadas de Platform API a través de `/v1/api/{vendor}/...` se verifican para todos los tipos de modelo, incluidas las operaciones de image, audio, LLM y data API, en Bronze y Silver. En Gold y Platinum solo se cuentan las tareas de video.
- Otros endpoints, como Chat Completions, Responses, Messages, OpenAI Images, y los endpoints compatibles con el protocolo de Gemini y Volcengine, solo verifican las solicitudes de video.

## Cómo funciona {#how-it-works}

Cuando envía una tarea verificada, SandBase cuenta las tareas que su organización tiene actualmente en curso, es decir, las tareas en estado `pending` o `running`. Si ese recuento ya está en su límite, la solicitud se rechaza inmediatamente con `429`. No se crea ninguna tarea y no se cobra nada.

En Bronze y Silver, el recuento cubre todas las solicitudes en curso de su organización, no solo video. Una chat completion en streaming que sigue abierta cuando envía una tarea verificada usa una ranura. Si la misma organización ejecuta chats en streaming largos y trabajos de video, tenga en cuenta todos ellos al planificar la capacidad. En Gold y Platinum solo se cuentan las tareas de video en curso.

Una ranura se libera en cuanto una tarea alcanza un estado final (`completed`, `failed` o `timeout`). No hay nada que liberar por su parte. Como las ranuras se liberan cuando las tareas terminan, no por temporizador, este `429` es diferente de un [límite de tasa](/guides/rate-limiting) por minuto. Esperar un intervalo fijo no garantiza una ranura. En su lugar, espere a que termine una de sus propias tareas.

## Límites predeterminados {#default-limits}

Toda organización nueva comienza en **Bronze**, con un límite de 2 tareas concurrentes. Su nivel aumenta automáticamente según el importe de una única recarga exitosa.

| Nivel | Recarga única | Concurrencia |
|-------|---------------|-------------|
| Bronze | Predeterminado | 2 tareas |
| Silver | $10 o más | 10 tareas |
| Gold | $100 o más | 20 videos |
| Platinum | $500 o más | 100 videos |
| Diamond | Contactar con ventas | Personalizado |

- **Recarga única, no un total acumulado.** Dos recargas de $60 lo mantienen en Silver. Una recarga de $100 lo lleva a Gold.
- **Solo mejoras.** Una recarga posterior más pequeña nunca reduce su nivel.
- **Solo recargas de pago.** Los créditos promocionales, los créditos de registro y los cupones no cambian su nivel.
- **Surte efecto de inmediato.** Los nuevos límites se aplican a su siguiente solicitud una vez que el pago se completa.
- **Gold y Platinum cuentan solo videos.** Las demás tareas en ejecución no usan sus ranuras. Los límites por minuto para solicitudes de LLM e image se enumeran en [Límites de tasa](/guides/rate-limiting#default-limits-by-account-level).

## Aumentar su límite {#increasing-your-limit}

La forma más directa de aumentar su límite es una única recarga que alcance el siguiente umbral de la tabla anterior.

Para más de 100 videos concurrentes, o para una línea de crédito mensual, [contacte con ventas](https://www.sandbase.ai/contact-sales) o envíe un correo a [contact@sandbase.ai](mailto:contact@sandbase.ai) sobre el nivel **Diamond**. Los límites Diamond se acuerdan con ventas de SandBase para su carga de trabajo. El nivel lo configura el equipo de SandBase y nunca se cambia mediante recargas.

## Comprobación de crédito en solicitudes de video {#credit-check-on-video-submissions}

Junto con la comprobación de concurrencia, SandBase estima el costo de cada tarea de video antes de aceptarla. Si la estimación es mayor que su crédito disponible (saldo más cualquier línea de crédito), la solicitud se rechaza con `402`. No se crea ninguna tarea y no se cobra nada.

- Cada solicitud se comprueba frente a su saldo actual. Las tareas que siguen en ejecución aún no se han cobrado, así que deje margen cuando envíe varios videos a la vez.
- Si el precio de un modelo depende de una salida que solo existe después de ejecutarse, el costo no puede estimarse por adelantado. La solicitud se acepta y se factura normalmente cuando la tarea finaliza.

## Gestión de errores de concurrencia {#handling-concurrency-errors}

### 429: se alcanzó el límite de concurrencia {#_429-concurrency-limit-reached}

```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/json

{
  "error": "organization concurrency limit exceeded"
}
```

No se envía ningún encabezado `Retry-After`. El límite se conoce de antemano, así que el enfoque más fiable es no superarlo nunca. Limite en el lado del cliente el número de tareas de video que tiene en vuelo, y envíe la siguiente solo después de que finalice una anterior:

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

Si aún recibe un `429`, por ejemplo porque otro servicio de la misma organización también está enviando solicitudes, haga backoff y reintente. Use backoff exponencial con jitter, y abandone después de un número limitado de intentos en lugar de reintentar en un bucle cerrado.

### 402: no hay suficiente crédito para este video {#_402-not-enough-credit-for-this-video}

```http
HTTP/1.1 402 Payment Required
Content-Type: application/json

{
  "error": "insufficient credit for estimated video cost"
}
```

No reintente. Recargue, o elija una duración más corta o una resolución más baja que cueste menos.

### APIs compatibles {#compatible-apis}

Los endpoints compatibles con el protocolo devuelven estos errores en su propio formato nativo. Por ejemplo, el endpoint compatible con Volcengine `/api/v3/contents/generations/tasks` devuelve `RateLimitExceeded` para `429` y `AccountOverdueError` para `402`.

## Relacionado {#related}

- [Límites de tasa](/guides/rate-limiting): límites de solicitudes por minuto
- [Precios](/guides/billing): créditos y recargas
- [Errores](/api-reference/errors): todos los códigos de error