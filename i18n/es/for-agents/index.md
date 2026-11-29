---
i18nSource: eadadb3edba4094d
title: Documentación legible por IA
description: Todo lo que un agente de IA necesita para descubrir y usar la API de SandBase — resumen de una sola página.
---

# Descripción general de la API amigable para IA {#ai-friendly-api-overview}

::: info Contrato de sesión
Una Session (`ses_*`) ejecuta una sola versión guardada de Agent; créala directamente con `POST /v1/agents/sessions`. Las instancias en tiempo de ejecución permanecen internas y nunca se devuelven.
:::

> Una referencia concisa para humanos y agentes de IA. Para versiones en texto plano optimizadas para la ingesta de LLM, consulta [`llms.txt`](https://www.sandbase.ai/docs/llms.txt).

## ¿Qué es SandBase? {#what-is-sandbase}

SandBase es una plataforma de infraestructura para agentes de IA. Una sola clave de API puede acceder a los Models y APIs habilitados en lenguaje, imagen, video, audio, búsqueda y datos, además de flujos de trabajo de Agent. Descubre el catálogo actual en lugar de depender de un recuento fijo.

## URL base de la API {#api-base-url}

```
https://api.sandbase.ai/v1
```

## Autenticación {#authentication}

Todas las solicitudes requieren un token Bearer:

```
Authorization: Bearer sk-YOUR_KEY
```

Obtén tu clave en [Developer → API Keys](https://www.sandbase.ai/console/keys).

## Ejemplo rápido {#quick-example}

```bash
curl https://api.sandbase.ai/v1/chat/completions \
  -H "Authorization: Bearer sk-YOUR_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "openai/gpt-5.6-luna",
    "messages": [{"role": "user", "content": "Hello!"}]
  }'
```

## APIs principales {#core-apis}

| Método | Ruta | Descripción |
|--------|----------|-------------|
| `POST` | `/v1/chat/completions` | Chat compatible con OpenAI; las capacidades opcionales dependen del modelo seleccionado |
| `POST` | `/v1/messages` | API de mensajes compatible con Anthropic |
| `POST` | `/v1/run` | Envía una generación de modelo usando su esquema específico del modelo |
| `GET` | `/v1/run/{id}` | Consulta el estado de la generación asíncrona y recupera los resultados |
| `GET` | `/v1/models` | Lista los modelos lógicos habilitados; por defecto, el tipo LLM |
| `GET` | `/v1/models/{id_or_name}` | Obtiene detalles del modelo, esquema, capacidades y precios |
| `GET` | `/v1/tasks/{task_id}/cost` | Obtiene el costo y el uso de la tarea |

## Grupos de API adicionales {#additional-api-groups}

Más allá de las APIs principales de generación, SandBase proporciona APIs para la gestión del ciclo de vida de Agent. Consulta la [Guía de API de IA](./full) para flujos de trabajo comunes y la [especificación OpenAPI](https://www.sandbase.ai/docs/openapi.yaml) para el contrato completo.

| Grupo | Rutas clave | Propósito |
|-------|---------------|---------|
| **Agents** | `POST /v1/agents`, `GET /v1/agents`, `POST /v1/agents/{agent_id}` | Crear y versionar definiciones guardadas de Agent |
| **Sessions** | `POST /v1/agents/sessions`, `POST /v1/agents/sessions/{session_id}/events`, `GET /v1/agents/sessions/{session_id}/events` | Ejecutar un Agent, enviar entrada y transmitir eventos en vivo |
| **Skills** | `POST /v1/skills`, `GET /v1/skills` | Paquetes de instrucciones versionados que montan los Agents |
| **Conexiones MCP y secretos** | `POST /v1/mcp-connections`, `POST /v1/secrets` | Herramientas MCP remotas HTTPS y sus tokens Bearer de solo escritura |

Los recursos de la plataforma Agents aceptan `Authorization: Bearer` o `X-API-Key` y devuelven `{"error":{"type","code","param","message"}}` en caso de fallo.

## Modelo de precios {#pricing-model}

Paga por uso. Los precios son específicos del modelo y pueden cambiar de forma independiente a esta página:

- **Precios del modelo**: lee la fórmula y las unidades actuales del modelo seleccionado en `model_card`
- **Precios por token**: pueden incluir componentes de entrada, salida, caché o razonamiento cuando ese modelo los declare
- **Medios y otras operaciones**: pueden usar unidades por solicitud, duración, resolución u otras unidades específicas del modelo
- **APIs de datos** (búsqueda, social, scraping, comercio electrónico, finanzas): cada organización obtiene 100 llamadas gratis por día UTC, compartidas entre las APIs de datos elegibles; después de eso, las llamadas se facturan por llamada, no se bloquean. En MCP, las herramientas elegibles muestran `pricing.free_quota` en `sandbase_inspect`, y `sandbase_account` devuelve `free_api_quota` (`daily_limit`, `used_today`, `remaining`, `resets_at`). Consulta [Llamadas API gratuitas diarias](/guides/billing#daily-free-api-calls).

Descubre el ID actual del modelo con `GET /v1/models`, luego inspecciona `GET /v1/models/{id_or_name}` antes de enviar una solicitud. No asumas que los precios o los descuentos de caché se comparten entre proveedores.

Cuando una operación devuelve un ID de tarea, inspecciona su costo registrado:

```bash
curl https://api.sandbase.ai/v1/tasks/{task_id}/cost \
  -H "Authorization: Bearer sk-YOUR_KEY"
```

## Límites de tasa {#rate-limits}

Los límites por minuto para solicitudes de LLM, imagen y modelos gratuitos, así como el límite de concurrencia, dependen del nivel de cuenta de la organización y se comparten entre todas sus claves de API. Consulta [Límites de tasa](/guides/rate-limiting#default-limits-by-account-level). Una respuesta `429` no incluye encabezados de cuota ni `Retry-After`; usa retroceso exponencial acotado con jitter. Consulta la [Guía de errores](./errors).

---

## Lecturas adicionales {#further-reading}

- [Guía de API de IA](./full) — flujos de trabajo principales, formas de solicitud/respuesta y ejemplos de curl
- [Modelos y precios](./models) — descubrimiento en vivo de modelos, precios y orientación sobre capacidades
- [Guía de errores](./errors) — formas de respuesta documentadas, manejo de HTTP y seguridad de reintentos
- [Especificación OpenAPI](https://www.sandbase.ai/docs/openapi.yaml) — OpenAPI 3.1 legible por máquina

## Versiones en texto plano (para agentes de IA) {#plain-text-versions-for-ai-agents}

| Archivo | URL | Contenido |
|------|-----|---------|
| `llms.txt` | [/docs/llms.txt](https://www.sandbase.ai/docs/llms.txt) | Resumen compacto (~60 líneas) |
| `llms-full.txt` | [/docs/llms-full.txt](https://www.sandbase.ai/docs/llms-full.txt) | Guía ampliada de API orientada a IA |
| `openapi.yaml` | [/docs/openapi.yaml](https://www.sandbase.ai/docs/openapi.yaml) | Especificación OpenAPI 3.1 legible por máquina |