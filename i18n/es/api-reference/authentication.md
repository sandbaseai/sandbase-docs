---
i18nSource: 1ca587f67952664e
title: Autenticación de API
description: Autentica las APIs de SandBase con tokens Bearer y encabezados de clave de API compatibles con los protocolos admitidos.
---

# Autenticación {#authentication}

SandBase usa claves API para autenticar solicitudes de la API pública. Esta página cubre los métodos de integración compatibles y
las prácticas de gestión de claves. La autenticación de Console y sus APIs internas no forman parte del contrato de la API pública.

## Métodos de autenticación {#authentication-methods}

Los endpoints estándar de SandBase `/v1/*` requieren un token Bearer. Las operaciones compatibles con Anthropic Messages y Google Gemini también aceptan sus ubicaciones nativas de clave API compatibles con SDK.

### Token Bearer {#bearer-token}

Incluye la clave en el encabezado `Authorization`:

```http
Authorization: Bearer sk-your-api-key
```

Este es el método estándar usado por los SDK compatibles con OpenAI.

### Anthropic Messages: encabezado x-api-key {#anthropic-messages-x-api-key-header}

Incluye la clave en el encabezado `x-api-key`:

```http
x-api-key: sk-your-api-key
```

Este encabezado solo es compatible con `POST /v1/messages`. Otros endpoints públicos no lo extraen; usa autenticación Bearer
para Chat Completions, `/v1/run`, y las APIs de recursos.

### Prioridad {#priority}

Solo para `POST /v1/messages`, `x-api-key` tiene prioridad cuando ambos encabezados están presentes.

### Claves API compatibles con Google Gemini {#google-gemini-compatible-api-keys}

Las operaciones Gemini GenerateContent e Interactions aceptan `x-goog-api-key`, `Authorization: Bearer …`, o el parámetro de consulta `key`, en ese orden de prioridad. Prefiere un encabezado porque las credenciales en la cadena de consulta pueden aparecer en registros e historial del navegador. Consulta [Google Gemini](/api-reference/gemini-generate-content) y [Gemini Interactions](/api-reference/gemini-interactions) para las rutas compatibles.

### Lógica de extracción {#extraction-logic}

Los endpoints estándar leen solo `Authorization: Bearer <key>`. El middleware de Anthropic Messages lee primero `x-api-key`
y luego recurre al encabezado Bearer. Los recursos de la plataforma Agents aceptan `Authorization: Bearer` o
`X-API-Key` (ver abajo). La [API de eventos de webhook](/api-reference/webhooks) (`/events/webhooks*`) también acepta cualquiera de los
dos encabezados y usa el encabezado Bearer cuando ambos están presentes. Si falta una credencial compatible, se devuelve `401 Unauthorized`.

### Recursos de la plataforma Agents {#agents-platform-resources}

`/v1/agents*` (incluyendo `/v1/agents/sessions*`), `/v1/mcp-connections*`, `/v1/secrets*`,
y `/v1/skills*` aceptan la clave en cualquiera de los dos encabezados:

```bash
curl https://api.sandbase.ai/v1/agents \
  -H "X-API-Key: $SANDBASE_API_KEY"
```

- Si se envían tanto `Authorization: Bearer` como `X-API-Key`, deben contener la misma clave; valores diferentes devuelven `401 unauthorized`. Repetir cualquiera de los encabezados también devuelve 401.
- `OpenAI-Beta` es opcional. Si está presente, debe ser `agents=v1`.
- Las solicitudes de lectura necesitan el permiso `agents.read` y las de escritura necesitan `agents.write`. Las claves estándar creadas en Console tienen ambos. Las claves con ámbito emitidas por SandBase, como las claves de CLI Login, devuelven `403 insufficient_scope`.
- `402 spending_limit_exceeded` significa que se agotó el límite de gasto de la clave o el saldo de la organización.
- Los fallos usan el [sobre de errores de Agents](/api-reference/errors#agents-platform-errors), no el formato plano `{"error": "…"}` mostrado abajo.

## Formato de la clave API {#api-key-format}

Las nuevas claves API creadas en Console tienen este formato:

```
sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

| Componente | Descripción |
|-----------|-------------|
| `sk-` | Prefijo estándar de "clave secreta" |
| `xxxx...` | 64 caracteres hexadecimales generados a partir de 32 bytes aleatorios |

Las claves heredadas `sk-sb-...` siguen siendo utilizables hasta que expiren o sean revocadas. Los clientes deben tratar las claves como cadenas opacas
en lugar de rechazar una credencial basándose en su prefijo o longitud.

::: warning
Nunca expongas tu clave API en código del lado del cliente, repositorios públicos o registros. Trátala como una contraseña.
:::

## Crear claves API {#create-api-keys}

### Mediante Console {#via-console}

1. Inicia sesión en [SandBase Console](https://www.sandbase.ai/console)
2. Abre **Developer → API Keys**
3. Haz clic en **New key**
4. Dale a la clave un nombre descriptivo (por ejemplo, "Production Backend", "Development")
5. Copia la clave inmediatamente — no se volverá a mostrar

### Propiedades de la clave {#key-properties}

| Propiedad | Descripción |
|----------|-------------|
| Name | Etiqueta legible para identificar |
| Organization | La organización a la que pertenece esta clave |
| Enabled | Si la clave está activa |
| Spending Limit | Límite de gasto opcional por clave |
| Expires At | Fecha de expiración opcional |
| Created At | Cuándo se creó la clave |

Las claves estándar creadas en Console usan acceso a nivel de organización para la API pública documentada. Las credenciales emitidas por SandBase, como las claves de CLI Login, pueden tener un ámbito restringido. Console no expone ámbitos seleccionados por el usuario para las claves estándar.

## Ciclo de vida de la clave {#key-lifecycle}

### Rotación {#rotation}

Para rotar una clave:

1. Crea una nueva clave en Console
2. Actualiza tu aplicación para usar la nueva clave
3. Verifica que la nueva clave funcione en producción
4. Revoca la clave antigua

::: tip
Crea siempre la nueva clave antes de revocar la antigua para evitar tiempo de inactividad.
:::

### Revocación {#revocation}

Las claves revocadas no pueden autenticar nuevas solicitudes. La API devuelve `401 Unauthorized` con el mensaje:

```json
{"error":"API key has been revoked"}
```

### Expiración {#expiration}

Las claves pueden tener opcionalmente una fecha de expiración. Las claves expiradas devuelven `401 Unauthorized` con el mensaje:

```json
{"error":"API key has expired"}
```

## Requisitos de autenticación de endpoints {#endpoint-authentication-requirements}

| Endpoint | Método de autenticación | Descripción |
|----------|-------------|-------------|
| `POST /v1/chat/completions` | API Key (Bearer) | Chat Completions |
| `POST /v1/responses` | API Key (Bearer) | API de Responses compatible con OpenAI |
| `POST /v1/messages` | API Key (Bearer or x-api-key) | Anthropic Messages |
| `/v1beta/models/*` | API Key (x-goog-api-key, Bearer, or query key) | Gemini GenerateContent |
| `/v1beta/interactions*` | API Key (x-goog-api-key, Bearer, or query key) | Gemini Interactions |
| `/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`, `/v1/skills*` | API Key (Bearer or X-API-Key) | Recursos de la plataforma Agents |

La SandBase Console usa un flujo de autenticación del navegador separado. Sus solicitudes internas no son endpoints públicos compatibles y no deben usarse en integraciones.

## Aislamiento de organización {#organization-isolation}

Las claves API tienen ámbito de organización. Cuando te autenticas con una clave:

- Solo puedes acceder a recursos que pertenezcan a tu organización
- El uso y la facturación se rastrean por organización

## Respuestas de error {#error-responses}

| Estado HTTP | Mensaje | Causa |
|-------------|---------|-------|
| 401 | `missing API key in Authorization header` | No se proporcionó ninguna clave |
| 401 | `invalid API key` | La clave no se encontró en la base de datos |
| 401 | `API key has been revoked` | La clave fue deshabilitada |
| 401 | `API key has expired` | La clave superó la fecha de expiración |
| 402 or protocol-specific 403 | `API key spending limit exceeded` | Se alcanzó el límite de gasto a nivel de clave; inspecciona el contrato de error documentado del endpoint |
| 403 | `API key is not authorized for this endpoint` | Se usó una clave con ámbito en un endpoint fuera de su ámbito |

Estos mensajes llegan en el cuerpo plano `{"error":"<message>"}`, excepto los errores de ámbito `403`. En los endpoints de modelo y cuenta
estos usan `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`;
en los recursos de la plataforma Agents usan el [sobre de errores de Agents](/api-reference/errors#agents-platform-errors) con
`code` `insufficient_scope`.
## Mejores prácticas de seguridad {#security-best-practices}

### Hacer {#do}

- **Almacenar claves en variables de entorno** — Nunca codifiques las claves directamente en el código fuente
- **Usar claves separadas por entorno** — Claves diferentes para desarrollo, pruebas y producción
- **Establecer fechas de expiración** — Elige un intervalo de rotación adecuado para tu política de seguridad
- **Supervisar el uso** — Revisa la Console en busca de actividad inesperada
- **Usar claves estándar solo para cargas de trabajo que necesiten acceso público a la API** — Mantén las credenciales de CLI Login con ámbito en su flujo administrado

### No hacer {#don-t}

- **No commitear claves al control de versiones** — Añade `.env` a `.gitignore`
- **No compartir una clave entre aplicaciones no relacionadas** — Las claves separadas hacen que la rotación y la respuesta a incidentes sean más seguras
- **No exponer claves en código del lado del cliente** — Haz siempre proxy a través de tu backend
- **No registrar claves de API** — Redacta las claves en los registros de la aplicación

### Ejemplo de variable de entorno {#environment-variable-example}

::: code-group

```bash [.env]
SANDBASE_API_KEY=sk-your-api-key
```

```python [Python]
import os
from openai import OpenAI

client = OpenAI(
    api_key=os.environ["SANDBASE_API_KEY"],
    base_url="https://api.sandbase.ai/v1"
)
```

```javascript [JavaScript]
import OpenAI from 'openai';

const client = new OpenAI({
  apiKey: process.env.SANDBASE_API_KEY,
  baseURL: 'https://api.sandbase.ai/v1',
});
```

:::

## Limitación de tasa por clave {#rate-limiting-by-key}

Los límites de solicitudes se establecen por organización según su nivel de cuenta y se comparten entre todas sus claves de API, por lo que crear más
claves no los aumenta. La API no envía encabezados de cuota restante.

Consulta [Limitación de tasa](/guides/rate-limiting) para obtener detalles sobre los límites y el manejo de respuestas 429.