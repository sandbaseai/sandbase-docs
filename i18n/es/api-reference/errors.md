---
i18nSource: 71b2b38016497f33
title: Errores de API
description: Gestiona los errores de la API de SandBase por estado HTTP, familia de endpoint, estructura de respuesta documentada y seguridad de reintento.
---

# Errores de API {#api-errors}

SandBase usa códigos de estado HTTP estándar, pero no expone un único cuerpo de error universal. Ramifique primero según el estado HTTP y luego analice el esquema de respuesta documentado para el endpoint que llamó. No exija que todos los errores contengan `code`, `param`, `message` o `request_id`.

## Formas de respuesta {#response-shapes}

El middleware central y varios endpoints `/v1/*` devuelven un error plano:

```json
{"error":"organization rate limit exceeded"}
```

Los recursos de la plataforma Agents (`/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`, `/v1/skills*`) devuelven un objeto con estilo OpenAI y un `code` estable. Consulte [Errores de la plataforma Agents](#agents-platform-errors):

```json
{"error":{"type":"invalid_request_error","code":"invalid_request","param":null,"message":"invalid request"}}
```

La API de Events de webhook (`/events/webhooks*`) devuelve `{"code":<http status>,"message":"..."}`. Consulte [Webhooks](/api-reference/webhooks#authentication-and-errors).

Los endpoints compatibles con OpenAI conservan un contenedor compatible con OpenAI. `POST /v1/messages` conserva un contenedor compatible con Anthropic:

```json
{
  "type": "error",
  "error": {
    "type": "invalid_request_error",
    "message": "max_tokens is required"
  }
}
```

Use la [especificación OpenAPI](/openapi.yaml) para conocer los códigos de estado exactos y los esquemas de una operación pública.

## Manejo de estados HTTP {#http-status-handling}

| Estado | Significado típico | Acción del cliente |
|---|---|---|
| `400` | Entrada no válida o parámetro no compatible | Corrija la solicitud usando el endpoint y el esquema del modelo seleccionado. |
| `401` | Credencial faltante, inválida, revocada o caducada | Reemplace o rote la credencial; no reintente sin cambios. |
| `402` | La solicitud no puede financiarse o se alcanzó un límite de gasto | Resuelva el saldo o el límite de la clave antes de reintentar. |
| `403` | La credencial no tiene permiso, o un endpoint de compatibilidad asigna un fallo de gasto a 403 | Inspeccione el contenedor específico del endpoint y use una clave autorizada. |
| `404` | El modelo o recurso no está disponible para quien llama | Verifique el ID del modelo o el ID del recurso actual. |
| `409` | Conflicto de estado del recurso | Lea el estado más reciente antes de decidir si un reintento es seguro. |
| `422` | Entrada de recurso semánticamente no válida | Corrija los valores de campo documentados. |
| `429` | Límite de solicitudes por minuto de la organización o límite de concurrencia | Reintente con retroceso acotado y jitter cuando la operación sea segura de repetir. |
| `500`, `502`, `503`, `504` | Fallo de SandBase o del upstream | Reintente solo cuando la operación sea segura de repetir. |

No todos los endpoints documentan todos los estados de esta tabla. El mapa de respuestas OpenAPI de la operación es la autoridad.

## Errores de autenticación {#authentication-errors}

Los mensajes de autenticación documentados incluyen:

- `missing API key in Authorization header`
- `invalid API key`
- `API key has been revoked`
- `API key has expired`

Una clave con ámbito usada fuera de su ámbito devuelve `403` con un cuerpo anidado en su lugar: `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`. Los recursos de la plataforma Agents devuelven el mismo `code` en su propio contenedor.

Use `Authorization: Bearer $SANDBASE_API_KEY` para los endpoints estándar. `POST /v1/messages` también acepta `x-api-key`; los endpoints compatibles con el protocolo de Google documentan sus propios encabezados de clave admitidos.

Una clave revocada no puede volver a habilitarse. Cree una de reemplazo, actualice la aplicación consumidora, verifíquela y luego elimine cualquier referencia restante a la clave antigua.

## Límites de tasa {#rate-limits}

`organization rate limit exceeded` (`429`) significa que su organización alcanzó su límite de solicitudes LLM por minuto, que comparten todas sus API keys. El valor predeterminado depende del nivel de su cuenta; un límite que SandBase haya establecido para su organización lo reemplaza. Las solicitudes de imagen y de modelo gratuito (`:free`) tienen sus propios límites por minuto; su mensaje `429` comienza con `Image rate limit reached` o `Free model rate limit reached` y nombra el límite y la recarga que lo aumenta. Los endpoints compatibles con el protocolo devuelven estos errores en su propio contenedor. Consulte [Límites de tasa](/guides/rate-limiting#default-limits-by-account-level) para ver los números.

Si una respuesta incluye `Retry-After`, respételo. De lo contrario, use retroceso exponencial acotado con jitter. Consulte [Límites de tasa](/guides/rate-limiting) para patrones de suavizado de solicitudes.

Las envíos de tareas tienen dos comprobaciones adicionales. `organization concurrency limit exceeded` (`429`) significa que su organización ya tiene tantas tareas en progreso como permite su nivel de cuenta; se libera cuando termina una tarea en ejecución. En Bronze y Silver se aplica a todos los tipos de modelo en `POST /v1/run` y `/v1/api/*`, y a los envíos de video en otros endpoints. En Gold y Platinum solo se cuentan las tareas de video. `insufficient credit for estimated video cost` (`402`) significa que el costo estimado es mayor que su saldo más la línea de crédito; recargue antes de reintentar. Consulte [Límites de concurrencia](/guides/concurrency-limits).

## Seguridad de reintento {#retry-safety}

Use este orden de decisión:

1. Determine si la operación ya ha producido un efecto visible externamente.
2. No reintente una solicitud `400`, `401`, `402`, `403`, `404` o `422` sin cambios.
3. Para `409`, lea el estado actual del recurso antes de reintentar.
4. Reintente respuestas `429` y transitorias `5xx` solo un número pequeño y acotado de veces.
5. Antes de repetir una solicitud de creación, activación, carga o acción externa, confirme que la operación sea idempotente o que su aplicación pueda reconciliar duplicados.

Un retraso adecuado es:

```text
delay = min(base_delay * 2^attempt, max_delay) + random_jitter
```
## Errores de la plataforma Agents {#agents-platform-errors}

Agents, Sessions, Skills, conexiones MCP y Secrets devuelven un único sobre. Para la mayoría de los códigos, `message` es una frase fija y segura; `invalid_request` puede incluir una breve explicación, como qué forma de entrada u opción no es compatible. Ramifique según `code`, no según `message`.

```json
{"error":{"type":"invalid_request_error","code":"conflict","param":null,"message":"conflicting request"}}
```

`type` es `authentication_error` para 401, `server_error` para 5xx, y `invalid_request_error` en caso contrario.

| HTTP | `code` | Significado | Qué hacer |
|---|---|---|---|
| 400 | `invalid_request` | Campos mal formados o desconocidos, validación fallida o una opción no compatible | Corrija la solicitud; no reintente sin cambios |
| 400 | `skill_not_found` | Un Skill o versión referenciado no está disponible | Corrija los `skills` del Agent |
| 401 | `unauthorized` | Encabezados de clave API ausentes, inválidos o en conflicto | Revise `Authorization` / `X-API-Key` |
| 402 | `spending_limit_exceeded` | Se agotó el límite de gasto de la clave o el saldo de la organización | Añada créditos o aumente el límite |
| 403 | `insufficient_scope` | La clave tiene ámbito restringido y no puede usar recursos de Agents | Use una clave estándar creada en Console |
| 403 | `org_disabled` | La organización no tiene अनुमति para ejecutar Agents | Contacte con soporte |
| 404 | `not_found` | El recurso no existe en su organización | Revise el ID |
| 409 | `conflict` | `row_version` obsoleto, un estado que no permite el cambio, o un `Idempotency-Key` reutilizado con un cuerpo diferente | Lea el recurso de nuevo y luego decida |
| 409 | `session_input_pending` | La entrada anterior aún se está entregando | Espere; no reenvíe con una nueva clave |
| 409 | `session_input_expired` | La admisión de entrada expiró | Inspeccione el historial antes de enviar de nuevo |
| 409 | `session_environment_unavailable` | El entorno de ejecución no está disponible | Espere o cree una nueva Session |
| 413 | `request_too_large` | El cuerpo de la solicitud, o la configuración de Session congelada a partir de él, supera el límite de tamaño | Envíe un cuerpo más pequeño; no reintente sin cambios |
| 429 | `quota_exceeded` | Se superó la cuota de Agents | Reintente más tarde |
| 502 | `executor_rejected`, `executor_contract_error` | La capa de ejecución rechazó la solicitud o respondió de forma inesperada | Revise la configuración del Agent y luego reintente |
| 503 | `executor_unavailable`, `storage_unavailable`, `skill_unavailable`, `tenant_unavailable`, `tenant_provisioning_failed`, `authorization_unavailable`, `admission_unavailable`, `internal_error` | Una dependencia no está disponible temporalmente | Reintente con backoff y el mismo `Idempotency-Key` |

`skill_runtime_incompatible` también puede aparecer; se devuelve como 503 con el mensaje `internal error`.

## Fallos de streaming {#streaming-failures}

Después de que comience un stream, un error puede llegar en el formato de stream de ese protocolo en lugar de como una nueva respuesta HTTP. Trate el stream como incompleto, conserve cualquier salida parcial que su aplicación necesite y reintente solo cuando regenerar la solicitud sea seguro. No asuma que todos los proveedores emiten el mismo evento terminal o motivo de finalización.

## Depuración operativa {#operational-debugging}

Registre el endpoint, el estado HTTP, el modelo seleccionado o el ID del recurso, la marca de tiempo y cualquier identificador seguro de solicitud devuelto por el servidor. Nunca registre encabezados de autorización, claves API, valores de credenciales ni contenido sensible del prompt.

Use [Developer → Activities](https://www.sandbase.ai/console/activities) para inspeccionar el historial de solicitudes de la organización. Al informar de un fallo persistente, incluya metadatos de solicitud saneados y la solicitud reproducible más pequeña.

## Ver también {#see-also}

- [Autenticación](/api-reference/authentication)
- [Errores y reintentos](/guides/error-handling)
- [Límites de tasa](/guides/rate-limiting)
- [Guía de errores legible por IA](/for-agents/errors)