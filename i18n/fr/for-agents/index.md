---
i18nSource: eadadb3edba4094d
title: Documentation lisible par l’IA
description: Tout ce dont un agent IA a besoin pour découvrir et utiliser l’API SandBase — résumé sur une seule page.
---

# Vue d'ensemble de l'API adaptée à l'IA {#ai-friendly-api-overview}

::: info Contrat de session
Une Session (`ses_*`) exécute une version enregistrée de Agent ; créez-la directement avec `POST /v1/agents/sessions`. Les instances d'exécution restent internes et ne sont jamais renvoyées.
:::

> Une référence concise pour les humains et les agents IA. Pour des versions en texte brut optimisées pour l'ingestion par les LLM, voir [`llms.txt`](https://www.sandbase.ai/docs/llms.txt).

## Qu'est-ce que SandBase ? {#what-is-sandbase}

SandBase est une plateforme d'infrastructure d'agents IA. Une seule clé API peut accéder aux Models et APIs activés dans les domaines du langage, de l'image, de la vidéo, de l'audio, de la recherche et des données, ainsi qu'aux workflows Agent. Découvrez le catalogue actuel au lieu de vous fier à un nombre fixe.

## URL de base de l'API {#api-base-url}

```
https://api.sandbase.ai/v1
```

## Authentification {#authentication}

Toutes les requêtes nécessitent un jeton Bearer :

```
Authorization: Bearer sk-YOUR_KEY
```

Obtenez votre clé dans [Developer → API Keys](https://www.sandbase.ai/console/keys).

## Exemple rapide {#quick-example}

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

| Méthode | Route | Description |
|--------|-------------|-------------|
| `POST` | `/v1/chat/completions` | Chat compatible OpenAI ; les capacités optionnelles dépendent du model sélectionné |
| `POST` | `/v1/messages` | API de messages compatible Anthropic |
| `POST` | `/v1/run` | Soumettre une génération de model en utilisant son schéma spécifique au model |
| `GET` | `/v1/run/{id}` | Interroger l'état d'une génération asynchrone et récupérer les résultats |
| `GET` | `/v1/models` | Lister les models logiques activés ; par défaut, le type LLM |
| `GET` | `/v1/models/{id_or_name}` | Obtenir les détails du model, le schéma, les capacités et la tarification |
| `GET` | `/v1/tasks/{task_id}/cost` | Obtenir le coût et l'utilisation de la tâche |

## Groupes d'API supplémentaires {#additional-api-groups}

Au-delà des APIs de génération principales, SandBase fournit des APIs pour la gestion du cycle de vie des agents. Voir le [Guide de l'API IA](./full) pour les workflows courants et la [spécification OpenAPI](https://www.sandbase.ai/docs/openapi.yaml) pour le contrat complet.

| Groupe | Routes clés | Objectif |
|-------|---------------|---------|
| **Agents** | `POST /v1/agents`, `GET /v1/agents`, `POST /v1/agents/{agent_id}` | Créer et versionner des définitions Agent enregistrées |
| **Sessions** | `POST /v1/agents/sessions`, `POST /v1/agents/sessions/{session_id}/events`, `GET /v1/agents/sessions/{session_id}/events` | Exécuter un Agent, envoyer des entrées et diffuser les événements en direct |
| **Skills** | `POST /v1/skills`, `GET /v1/skills` | Bundles d'instructions versionnés que les Agents montent |
| **Connexions MCP et secrets** | `POST /v1/mcp-connections`, `POST /v1/secrets` | Outils MCP HTTPS distants et leurs jetons Bearer en écriture seule |

Les ressources de la plateforme Agents acceptent `Authorization: Bearer` ou `X-API-Key` et renvoient `{"error":{"type","code","param","message"}}` en cas d'échec.

## Modèle de tarification {#pricing-model}

Paiement à l'utilisation. La tarification dépend du model et peut changer indépendamment de cette page :

- **Tarification du model** : lire la formule et les unités actuelles du model sélectionné dans `model_card`
- **Tarification des tokens** : peut inclure des composants d'entrée, de sortie, de cache ou de raisonnement lorsqu'ils sont déclarés par ce model
- **Médias et autres opérations** : peuvent utiliser des unités par requête, durée, résolution ou d'autres unités spécifiques au model
- **APIs de données** (recherche, social, scraping, e-commerce, finance) : chaque organisation reçoit 100 appels gratuits par jour UTC, partagés entre les APIs de données éligibles ; après cela, les appels sont facturés à l'appel, sans blocage. Dans MCP, les outils éligibles affichent `pricing.free_quota` dans `sandbase_inspect`, et `sandbase_account` renvoie `free_api_quota` (`daily_limit`, `used_today`, `remaining`, `resets_at`). Voir [Appels API gratuits quotidiens](/guides/billing#daily-free-api-calls).

Découvrez l'ID actuel du model avec `GET /v1/models`, puis inspectez `GET /v1/models/{id_or_name}` avant d'envoyer une requête. Ne supposez pas que la tarification ou les remises de cache sont partagées entre les providers.

Lorsqu'une opération renvoie un ID de tâche, inspectez son coût enregistré :

```bash
curl https://api.sandbase.ai/v1/tasks/{task_id}/cost \
  -H "Authorization: Bearer sk-YOUR_KEY"
```

## Limites de débit {#rate-limits}

Les limites par minute pour les requêtes LLM, image et free-model, ainsi que la limite de concurrence, dépendent du niveau de compte de l'organisation et sont partagées par toutes ses clés API. Voir [Limites de débit](/guides/rate-limiting#default-limits-by-account-level). Une réponse `429` n'inclut pas de quotas ni d'en-têtes `Retry-After` ; utilisez un backoff exponentiel borné avec jitter. Voir le [Guide des erreurs](./errors).

---

## Lectures complémentaires {#further-reading}

- [Guide de l'API IA](./full) — workflows principaux, formes des requêtes/réponses et exemples curl
- [Models & Pricing](./models) — découverte en direct des models, tarification et conseils sur les capacités
- [Guide des erreurs](./errors) — formes de réponse documentées, gestion HTTP et sécurité des retries
- [Spécification OpenAPI](https://www.sandbase.ai/docs/openapi.yaml) — OpenAPI 3.1 lisible par machine

## Versions en texte brut (pour les agents IA) {#plain-text-versions-for-ai-agents}

| Fichier | URL | Contenu |
|------|-----|---------|
| `llms.txt` | [/docs/llms.txt](https://www.sandbase.ai/docs/llms.txt) | Résumé compact (~60 lignes) |
| `llms-full.txt` | [/docs/llms-full.txt](https://www.sandbase.ai/docs/llms-full.txt) | Guide API étendu orienté IA |
| `openapi.yaml` | [/docs/openapi.yaml](https://www.sandbase.ai/docs/openapi.yaml) | Spécification OpenAPI 3.1 lisible par machine |