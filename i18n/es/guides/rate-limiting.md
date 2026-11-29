---
i18nSource: db83eea22d1dbfa8
title: Límites de tasa
description: Gestiona de forma segura los límites de tasa de la API de SandBase con reintentos acotados, jitter, colas y manejo de solicitudes con conciencia de idempotencia.
---

# Límites de tasa {#rate-limits}

Tu organización tiene límites de solicitudes por minuto establecidos por su [nivel de cuenta](/guides/concurrency-limits#default-limits).
Se comparten entre todas las claves API de la organización y se contabilizan en una ventana deslizante de un minuto. Los proveedores de modelos upstream también pueden devolver sus propias respuestas `429 Too Many Requests`.

## Límites predeterminados por nivel de cuenta {#default-limits-by-account-level}

Tu nivel se establece según tu mayor recarga única de pago, como se describe en [Límites de concurrencia](/guides/concurrency-limits#default-limits).

| Nivel | Recarga única | Solicitudes de LLM / min | Solicitudes de imagen / min | Modelos gratuitos / min |
|-------|---------------|--------------------------|-----------------------------|-------------------------|
| Bronze | Predeterminado | 120 | 20 | 30 |
| Silver | $10 o más | 600 | 60 | 60 |
| Gold | $100 o más | 2,000 | 300 | 200 |
| Platinum | $500 o más | 5,000 | 1,000 | 500 |
| Diamond | Contactar ventas | Personalizado | Personalizado | Personalizado |

- **Solicitudes de LLM** cuentan `POST /v1/chat/completions`, `POST /v1/responses`, `POST /v1/messages`, y los endpoints Gemini `generateContent` y `streamGenerateContent`, incluidos los modelos de imagen llamados a través de Gemini `generateContent`.
- **Solicitudes de imagen** cuentan los modelos de imagen enviados a través de `POST /v1/run`, `POST /v1/chat/completions`, y los endpoints de OpenAI Images (`/v1/images/generations`, `/v1/images/edits`). Un modelo de imagen llamado a través de Chat Completions cuenta tanto para el límite de LLM como para el de imagen. Los modelos de imagen llamados a través de Gemini `generateContent` cuentan solo para el límite de LLM.
- **Modelos gratuitos** son modelos cuyo ID termina en `:free`, como `deepseek/deepseek-v4.1-flash:free`. Se contabilizan por separado del límite de LLM, y ambos aplican. El modelo de pago con el mismo ID menos `:free` no tiene límite de modelo gratuito.
- Los límites **Diamond** se establecen para tu carga de trabajo con SandBase sales. [Contactar ventas](https://www.sandbase.ai/contact-sales) para más que los límites de Platinum.
- Un límite que SandBase ha establecido para tu organización reemplaza el límite predeterminado de LLM, ya sea mayor o menor. También se aplica a `POST /v1/run`, `POST /v1/upload`, `POST /v1beta/interactions`, y a los endpoints de tareas compatibles con Volcengine y Tripo, que no tienen límite predeterminado de LLM. Cada clave API de la organización cuenta para los mismos límites, así que crear más claves no los aumenta.
- Si tu carga de trabajo necesita un límite más alto, contacta con el soporte de SandBase con la organización, la aplicación, la tasa sostenida esperada y la tasa de ráfaga esperada.
- Los endpoints de sondeo, como `GET /v1/run/{id}`, no se contabilizan.

## Gestionar una respuesta 429 {#handle-a-429-response}

Las respuestas de límite de tasa generadas por la plataforma para `/v1/*` usan un cuerpo de error plano:

```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/json

{"error":"organization rate limit exceeded"}
```

Los límites de imagen y de modelos gratuitos devuelven un mensaje que comienza con `Image rate limit reached` o
`Free model rate limit reached` y nombra el límite, la recarga que lo eleva y, para los modelos gratuitos, el modelo de pago
al que cambiar. Los endpoints compatibles con el protocolo devuelven el mismo `429` en su propio contenedor de error,
como la forma de error de Anthropic o Google. Una respuesta originada por el proveedor puede usar la forma de error del
endpoint compatible y puede incluir encabezados de límite de tasa del proveedor.

`Retry-After` y los encabezados de cuota restante no están garantizados. Si `Retry-After` está presente, respétalo. De lo contrario, usa
retroceso exponencial con jitter y un número máximo de intentos.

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

El SDK de OpenAI también admite reintentos integrados mediante `max_retries`. Elige deliberadamente entre los reintentos del SDK o un bucle de reintentos
de la aplicación para que los reintentos no se multipliquen entre capas.

## Reintentar solo operaciones seguras {#retry-only-safe-operations}

Una solicitud de inferencia repetida puede crear una segunda generación e incurrir en coste adicional. Reinténtala solo cuando tu
aplicación acepte la regeneración. No reintentes automáticamente una solicitud que cambie el estado a menos que la operación documente
idempotencia o tu aplicación pueda demostrar que el primer intento no tuvo éxito.

Para solicitudes de streaming, un `429` normalmente llega antes de que comience el stream. Una vez que han llegado bytes, trata una desconexión
como una generación interrumpida en lugar de asumir un error de límite de tasa. Conserva o descarta la salida parcial según
los requisitos de tu producto; empezar de nuevo crea una nueva generación.

## Controlar el rendimiento {#control-throughput}

- Limita la concurrencia en lugar de liberar un lote ilimitado de una vez.
- Encola el trabajo con ráfagas y suaviza la tasa de envío.
- Evita solicitudes duplicadas y almacena en caché resultados reutilizables cuando los requisitos de privacidad y frescura lo permitan.
- Usa claves separadas para propiedad, controles de gasto y revocación, no para eludir los límites de la plataforma.
- Registra el endpoint, el modelo, el estado HTTP y el cuerpo de error saneado para la resolución de problemas.
- Contacta con el soporte de SandBase cuando una carga de trabajo necesite un límite superior al que proporciona su nivel de cuenta.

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

La concurrencia no es lo mismo que las solicitudes por minuto. Ajusta ambas según la latencia observada y los
límites de tu nivel de cuenta.

::: info Llamadas gratuitas diarias a la API
Las 100 llamadas gratuitas diarias a la API de datos de la organización por día UTC son una asignación de facturación, no un límite de tasa. Las llamadas que la superen
se facturan por llamada en lugar de rechazarse. Consulta [Llamadas gratuitas diarias a la API](/guides/billing#daily-free-api-calls).
:::

::: tip Concurrencia
Los envíos de tareas también están limitados por cuántas tareas puede ejecutar tu organización a la vez, según su nivel de cuenta:
cada tipo de modelo en `POST /v1/run` y `/v1/api/*` en Bronze y Silver, y las tareas de video en cada endpoint.
Ese `429` indica `organization concurrency limit exceeded` y se despeja cuando termina una tarea en ejecución, no por temporizador. Consulta
[Límites de concurrencia](/guides/concurrency-limits).
:::

## Guía relacionada {#related-guidance}

- [Gestión de errores](/guides/error-handling)
- [Streaming](/guides/streaming)
- [Referencia de errores de la API](/api-reference/errors)
- [Claves API](/getting-started/api-keys)