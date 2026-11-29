---
i18nSource: 9b70935eb68b9dc1
title: Precios y uso
description: Encuentra los precios actuales de los modelos, revisa los costos de las tareas y gestiona la facturación de SandBase de forma segura.
---

# Precios y uso {#pricing-and-usage}

SandBase usa facturación de pago por uso. La disponibilidad de modelos, las fórmulas de precio, los multiplicadores de caché y los cargos específicos por capacidad pueden cambiar de forma independiente, por lo que las integraciones deben leer metadatos en vivo en lugar de depender de tablas de precios copiadas.

## Llamadas diarias gratuitas a la API {#daily-free-api-calls}

Cada organización recibe 100 llamadas gratuitas a la API de datos (búsqueda, social, scraping, comercio electrónico, finanzas) por día UTC. La asignación se comparte entre todas las APIs de datos elegibles y todas las claves de la organización, y se reinicia a las 00:00 UTC. Los LLMs y los modelos de medios no son elegibles. Algunas APIs de datos tampoco son elegibles: las más costosas o con precio por fórmula, como algunos endpoints por lotes, endpoints de rastreo, Xiaohongshu PGY y las rutas `kol-*` de Douyin Xingtu, se facturan desde la primera llamada. Para comprobar una herramienta, ejecuta `sandbase_inspect`: las herramientas elegibles llevan `pricing.free_quota`, y las herramientas sin él siempre se facturan.

- Las llamadas dentro de la asignación no se cobran, y una organización con saldo cero aún puede usarlas.
- Después de la llamada número 100, las llamadas elegibles siguen funcionando y se facturan por llamada al precio que muestra la herramienta. No se rechazan ni se limitan por tasa porque la asignación se haya agotado.
- Las llamadas no utilizadas no se acumulan para el día siguiente.

En las [herramientas MCP de SandBase](/setup/), `sandbase_inspect` marca las herramientas elegibles con `pricing.free_quota`
(`daily_limit`, `scope`, `resets`). `sandbase_account` devuelve la asignación de hoy como `free_api_quota` con
`daily_limit`, `used_today`, `remaining` y `resets_at`; `used_today` y `remaining` se omiten cuando el conteo no está
disponible temporalmente. Después de que una ejecución se liquida, `sandbase_run` y `sandbase_run_get` informan `free_quota_status`:
`free` (cubierto por la asignación), `overage` (facturado después de que la asignación se agotó) o `degraded` (no cobrado
porque el conteo de la asignación no estaba disponible).

## Gestiona la facturación en la Console {#manage-billing-in-the-console}

Usa **Developer → Billing** para ver tu saldo, comprar créditos, configurar la recarga automática, canjear cupones y gestionar los ajustes de facturación disponibles para tu organización. Abre **Developer → Activities → Usage** para ver resúmenes a nivel de organización de solicitudes, tokens y costes.

::: info Límite de la API pública
Los endpoints de saldo, recarga, exportación de facturación y uso de toda la organización no forman actualmente parte de la API pública compatible. No automatices solicitudes de red de la Console ni dependas de rutas internas de la Console.
:::

## Lee el precio actual de un modelo {#read-current-model-pricing}

Primero descubre un modelo habilitado:

```bash
curl 'https://api.sandbase.ai/v1/models?q=gpt' \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

Luego solicita su ficha completa del modelo:

```bash
curl https://api.sandbase.ai/v1/models/deepseek/deepseek-v4-flash \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

El endpoint de lista está optimizado para el descubrimiento y omite intencionalmente los precios detallados de tokens, caché y razonamiento. Lee el precio detallado del modelo seleccionado desde `model_card` en la respuesta de detalle. No existe una fórmula universal que se aplique a cada LLM, modelo de medios, modelo de embeddings o capacidad de API.

## Comprueba el coste registrado de una tarea {#check-one-task-s-recorded-cost}

Cuando una operación devuelve un ID de tarea, consulta su registro de liquidación:

```bash
curl https://api.sandbase.ai/v1/tasks/{task_id}/cost \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

La respuesta distingue el `cost` actual de `estimated_cost` e informa si la liquidación es definitiva. No uses `cost` para la conciliación de facturación hasta que `settled` sea `true`. Los registros de tareas son datos operativos de consulta, no un libro contable. Usa los registros de facturación y las exportaciones CSV disponibles en **Developer → Activities → Usage** para la conciliación y los registros a más largo plazo.

## Prácticas de control de costes {#cost-control-practices}

- Resuelve la ficha actual del modelo antes de lanzar una nueva carga de trabajo.
- Comprueba `capability_tags`, `supported_modes` y `unified_schema`; las alternativas más baratas solo son útiles cuando admiten el comportamiento de entrada y salida requerido.
- Limita el contexto innecesario del prompt y establece un límite adecuado de tokens de salida cuando el modelo seleccionado lo admita.
- Trata la caché como específica del modelo. Comprueba la ficha del modelo y los campos de uso devueltos en lugar de asumir un descuento a nivel de proveedor.
- Registra los IDs de tarea solo para la consulta del coste de la tarea; para trabajos asíncronos de `/v1/run`, registra el ID opaco de ejecución devuelto y haz polling de `GET /v1/run/{id}` solo mientras el estado sea `pending` o `running`.
- Usa los controles de gasto expuestos en la Console para tu organización.

## Errores de pago {#payment-errors}

Una operación de API puede devolver HTTP `402` cuando la organización no puede financiar la solicitud. Los envoltorios de error varían según la superficie de compatibilidad de la API, así que maneja el estado HTTP y el objeto de error documentado en lugar de hacer coincidir una cadena de mensaje concreta. Después de resolver la facturación en la Console, reintenta según las reglas de idempotencia y recuperación de la operación.

Las envíos de vídeo también se comprueban frente a su coste estimado antes de comenzar. Una sola recarga de $10 o más eleva el nivel de tu cuenta, lo que permite que se ejecuten más tareas al mismo tiempo y más solicitudes por minuto. Consulta [Límites de concurrencia](/guides/concurrency-limits) y [Límites de tasa](/guides/rate-limiting).

Consulta [Modelos y precios](/for-agents/models), [Coste de tarea](/api-reference/tasks/cost) y
[Errores](/api-reference/errors) para conocer los contratos públicos actuales.