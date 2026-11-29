---
i18nSource: 5a1c3cd4c6fe37bc
title: Guía de errores legible por IA
description: Gestiona los errores de la API de SandBase por familia de endpoint, estado HTTP, seguridad de reintento y formato de respuesta documentado.
---

# Manejo de errores para clientes de IA {#error-handling-for-ai-clients}

SandBase no expone un único esquema universal de errores. Primero, ramifique según el estado HTTP y luego analice la forma de respuesta
documentada para la familia de endpoints. No asuma que cada respuesta contiene `code`, `param`, `request_id` ni un
mensaje específico.

## Formas de respuesta públicas {#public-response-shapes}

El middleware principal `/v1/*` y varios endpoints de modelos o recursos devuelven un error plano:

```json
{"error":"organization rate limit exceeded"}
```

Los recursos de la plataforma Agents (`/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`,
`/v1/skills*`) devuelven un objeto con estilo OpenAI y un `code` estable. Consulte [Errores de la plataforma Agents](#agents-platform-errors):

```json
{"error":{"type":"invalid_request_error","code":"invalid_request","param":null,"message":"invalid request"}}
```

Los gateways compatibles con OpenAI conservan un contenedor compatible con OpenAI. `POST /v1/messages` conserva el
contenedor compatible con Anthropic:

```json
{
  "type": "error",
  "error": {
    "type": "invalid_request_error",
    "message": "max_tokens is required"
  }
}
```

## Manejo de estados HTTP {#http-status-handling}

| Status | Significado | Acción del cliente |
|---|---|---|
| `400` | Entrada no válida o parámetro no compatible | Corrija la solicitud usando el esquema del endpoint y del modelo seleccionados. |
| `401` | Credencial ausente, inválida, revocada o caducada | Reemplace o rote la credencial; no reintente sin cambios. |
| `402` | La solicitud no puede financiarse o se alcanzó un límite de gasto | Resuelva la facturación o los límites de la clave antes de reintentar. |
| `403` | La credencial no tiene permiso, o una superficie de compatibilidad asigna un fallo de gasto a 403 | Inspeccione el contenedor documentado y use una clave autorizada. |
| `404` | Modelo o recurso no encontrado | Verifique el nombre actual del modelo o el ID del recurso. |
| `409` | Conflicto de estado del recurso | Lea el estado más reciente del recurso antes de decidir si un reintento es seguro. |
| `429` | Límite de solicitudes por minuto de la organización o límite de concurrencia | Reintente con backoff exponencial acotado y jitter. |
| `500`, `502`, `503`, `504` | Fallo transitorio de SandBase o del upstream | Reintente solo cuando la operación sea segura de repetir. |

## Mensajes de autenticación y límite de tasa {#authentication-and-rate-limit-messages}

Los mensajes de autenticación documentados incluyen:

- `missing API key in Authorization header`
- `invalid API key`
- `API key has been revoked`
- `API key has expired`

Una clave con ámbito usada fuera de su ámbito devuelve `403` con un cuerpo anidado en su lugar: `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`. Los recursos de la plataforma Agents devuelven el mismo `code` en su propio contenedor.

El mensaje de límite de tasa de LLM es `organization rate limit exceeded` (el límite de solicitudes por minuto de la organización,
compartido por todas sus API keys). Los límites de imagen y de modelo gratuito (`:free`) devuelven un mensaje que nombra el límite y el
top-up que lo aumenta. Actualmente, una respuesta `429` no incluye encabezados `Retry-After` ni `X-RateLimit-*`. Los valores predeterminados
dependen del nivel de la cuenta; consulte [Límites de tasa](/guides/rate-limiting#default-limits-by-account-level) y
[Límites de concurrencia](/guides/concurrency-limits#default-limits).

## Búsqueda de modelos y recursos {#model-and-resource-lookup}

Use `GET /v1/models` para descubrir los IDs de modelo habilitados y `GET /v1/models/{id_or_name}` para inspeccionar un modelo antes de
la ejecución. Trate un ID de recurso como opaco y verifíquelo con la operación de lista o de obtención correspondiente. No construya una
URL de sondeo diferente a partir de un prefijo de ID.

## Algoritmo de reintento {#retry-algorithm}

Use backoff exponencial acotado con jitter:

```text
delay = min(base_delay * 2^attempt, max_delay) + random_jitter
```

Aplique estas reglas:

- reintente `429` después de un retraso calculado por el cliente;
- reintente respuestas transitorias `5xx` solo un número pequeño y acotado de veces;
- no reintente una solicitud `400`, `401`, `402`, `403` o `404` sin cambios;
- compruebe la idempotencia antes de repetir cualquier solicitud de creación, activación o acción externa;
- conserve la salida parcial cuando falle un stream y decida si continuar o reiniciar es seguro;
- exponga al llamador el estado HTTP final y el error saneado específico del endpoint.

## Errores de la plataforma Agents {#agents-platform-errors}

Agents, Sessions, Skills, conexiones MCP y Secrets devuelven un solo contenedor. Para la mayoría de los códigos, `message` es una frase fija y segura; `invalid_request` puede incluir una breve explicación, como qué forma de entrada u opción no es compatible. Ramifique según `code`, no según `message`.

```json
{"error":{"type":"invalid_request_error","code":"conflict","param":null,"message":"conflicting request"}}
```

`type` es `authentication_error` para 401, `server_error` para 5xx, y `invalid_request_error` en caso contrario.

| HTTP | `code` | Significado | Qué hacer |
|---|---|---|---|
| 400 | `invalid_request` | Campos mal formados o desconocidos, validación fallida o una opción no compatible | Corrija la solicitud; no reintente sin cambios |
| 400 | `skill_not_found` | Un Skill o versión referenciado no está disponible | Corrija los `skills` del Agent |
| 401 | `unauthorized` | Encabezados de API key ausentes, inválidos o en conflicto | Revise `Authorization` / `X-API-Key` |
| 402 | `spending_limit_exceeded` | Se agotó el límite de gasto de la clave o el saldo de la organización | Añada créditos o aumente el límite |
| 403 | `insufficient_scope` | La clave tiene ámbito restringido y no puede usar recursos de Agents | Use una clave estándar creada en Console |
| 403 | `org_disabled` | La organización no tiene अनुमति para ejecutar Agents | Contacte con soporte |
| 404 | `not_found` | El recurso no existe en su organización | Revise el ID |
| 409 | `conflict` | `row_version` obsoleto, un estado que no permite el cambio, o un `Idempotency-Key` reutilizado con un cuerpo diferente | Lea el recurso de nuevo y luego decida |
| 409 | `session_input_pending` | La entrada anterior todavía se está entregando | Espere; no reenvíe con una nueva clave |
| 409 | `session_input_expired` | La admisión de entrada expiró | Inspeccione el historial antes de enviar de nuevo |
| 409 | `session_environment_unavailable` | El entorno de ejecución no está disponible | Espere o cree una nueva Session |
| 413 | `request_too_large` | El cuerpo de la solicitud, o la configuración de Session congelada a partir de él, supera el límite de tamaño | Envíe un cuerpo más pequeño; no reintente sin cambios |
| 429 | `quota_exceeded` | Se superó la cuota de Agents | Reintente más tarde |
| 502 | `executor_rejected`, `executor_contract_error` | La capa de ejecución rechazó la solicitud o respondió de forma inesperada | Revise la configuración del Agent y luego reintente |
| 503 | `executor_unavailable`, `storage_unavailable`, `skill_unavailable`, `tenant_unavailable`, `tenant_provisioning_failed`, `authorization_unavailable`, `admission_unavailable`, `internal_error` | Una dependencia no está disponible temporalmente | Reintente con backoff y el mismo `Idempotency-Key` |

`skill_runtime_incompatible` también puede aparecer; se devuelve como 503 con el mensaje `internal error`.

## Fallos de streaming {#streaming-failures}

Después de que una respuesta de streaming haya comenzado, un fallo puede llegar en el formato de stream del protocolo en lugar de como un nuevo
estado HTTP. Trate el stream como incompleto, ciérrelo, conserve cualquier contenido parcial que necesite la aplicación y
reintente solo cuando la solicitud sea segura de repetir.

## Ver también {#see-also}

- [Códigos de error](/api-reference/errors) — formatos de respuesta públicos y estados HTTP comunes
- [Límites de tasa](/guides/rate-limiting) — manejo de 429 y suavizado de solicitudes
- [Errores y reintentos](/guides/error-handling) — patrones de implementación
- [Autenticación](/api-reference/authentication) — credenciales compatibles y ciclo de vida de las claves