---
i18nSource: 5a1c3cd4c6fe37bc
title: Guide d’erreurs lisible par l’IA
description: Gérez les erreurs de l’API SandBase par famille de point de terminaison, statut HTTP, sécurité des nouvelles tentatives et forme de réponse documentée.
---

# Gestion des erreurs pour les clients IA {#error-handling-for-ai-clients}

SandBase n’expose pas un schéma d’erreur universel. Commencez par distinguer le statut HTTP, puis analysez la forme de réponse
documentée pour la famille d’endpoint concernée. Ne supposez pas que chaque réponse contient `code`, `param`, `request_id`, ou une
chaîne de message spécifique.

## Formes de réponse publiques {#public-response-shapes}

Le middleware principal `/v1/*` et plusieurs endpoints de modèle ou de ressource renvoient une erreur à structure plate :

```json
{"error":"organization rate limit exceeded"}
```

Les ressources de la plateforme Agents (`/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`,
`/v1/skills*`) renvoient un objet de style OpenAI avec un `code` stable. Voir [Erreurs de la plateforme Agents](#agents-platform-errors) :

```json
{"error":{"type":"invalid_request_error","code":"invalid_request","param":null,"message":"invalid request"}}
```

Les passerelles compatibles OpenAI conservent une enveloppe compatible OpenAI. `POST /v1/messages` conserve l’enveloppe
compatible Anthropic :

```json
{
  "type": "error",
  "error": {
    "type": "invalid_request_error",
    "message": "max_tokens is required"
  }
}
```

## Gestion des statuts HTTP {#http-status-handling}

| Statut | Signification | Action du client |
|---|---|---|
| `400` | Entrée invalide ou paramètre non pris en charge | Corrigez la requête à l’aide du schéma de l’endpoint et du modèle sélectionnés. |
| `401` | Identifiant manquant, invalide, révoqué ou expiré | Remplacez ou faites tourner l’identifiant ; ne réessayez pas sans modification. |
| `402` | La requête ne peut pas être financée ou une limite de dépenses a été atteinte | Résolvez la facturation ou les limites de clé avant de réessayer. |
| `403` | L’identifiant n’a pas l’autorisation, ou une surface de compatibilité mappe un échec de dépenses vers 403 | Inspectez l’enveloppe documentée et utilisez une clé autorisée. |
| `404` | Modèle ou ressource introuvable | Vérifiez le nom actuel du modèle ou l’ID de ressource. |
| `409` | Conflit d’état de ressource | Lisez l’état le plus récent de la ressource avant de décider si une nouvelle tentative est sûre. |
| `429` | Limite de requêtes par minute de l’organisation ou limite de concurrence | Réessayez avec un backoff exponentiel borné et du jitter. |
| `500`, `502`, `503`, `504` | Échec transitoire de SandBase ou de l’amont | Réessayez uniquement lorsque l’opération peut être répétée sans risque. |

## Messages d’authentification et de limite de débit {#authentication-and-rate-limit-messages}

Les messages d’authentification documentés incluent :

- `missing API key in Authorization header`
- `invalid API key`
- `API key has been revoked`
- `API key has expired`

Une clé à portée utilisée hors de sa portée renvoie `403` avec un corps imbriqué à la place : `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`. Les ressources de la plateforme Agents renvoient le même `code` dans leur propre enveloppe.

Le message de limite de débit LLM est `organization rate limit exceeded` (la limite de requêtes par minute de l’organisation,
partagée par toutes ses clés API). Les limites pour les images et les modèles gratuits (`:free`) renvoient un message qui nomme la limite et le
rechargement qui l’augmente. Une réponse `429` n’inclut actuellement pas d’en-têtes `Retry-After` ni `X-RateLimit-*`. Les valeurs par défaut
dépendent du niveau du compte ; voir [Limites de débit](/guides/rate-limiting#default-limits-by-account-level) et
[Limites de concurrence](/guides/concurrency-limits#default-limits).

## Recherche de modèle et de ressource {#model-and-resource-lookup}

Utilisez `GET /v1/models` pour découvrir les IDs de modèle activés et `GET /v1/models/{id_or_name}` pour inspecter un modèle avant
l’exécution. Traitez un ID de ressource comme opaque et vérifiez-le avec l’opération de liste ou de récupération appropriée. Ne construisez pas une
URL de polling différente à partir d’un préfixe d’ID.

## Algorithme de retry {#retry-algorithm}

Utilisez un backoff exponentiel borné avec jitter :

```text
delay = min(base_delay * 2^attempt, max_delay) + random_jitter
```

Appliquez ces règles :

- réessayez `429` après un délai calculé côté client ;
- réessayez les réponses transitoires `5xx` seulement un petit nombre de fois, borné ;
- ne réessayez pas une requête `400`, `401`, `402`, `403`, ou `404` inchangée ;
- vérifiez l’idempotence avant de répéter toute requête de création, de déclenchement ou d’action externe ;
- conservez la sortie partielle lorsqu’un flux échoue et décidez si la poursuite ou le redémarrage est sûr ;
- exposez au caller le statut HTTP final et l’erreur assainie spécifique à l’endpoint.

## Erreurs de la plateforme Agents {#agents-platform-errors}

Agents, Sessions, Skills, MCP connections, et Secrets renvoient une seule enveloppe. Pour la plupart des codes, `message` est une phrase fixe et sûre ; `invalid_request` peut contenir une brève explication, par exemple sur la forme d’entrée ou l’option non prise en charge. Branchez-vous sur `code`, pas sur `message`.

```json
{"error":{"type":"invalid_request_error","code":"conflict","param":null,"message":"conflicting request"}}
```

`type` vaut `authentication_error` pour 401, `server_error` pour les 5xx, et `invalid_request_error` sinon.

| HTTP | `code` | Signification | Que faire |
|---|---|---|---|
| 400 | `invalid_request` | Champs mal formés ou inconnus, validation échouée, ou option non prise en charge | Corrigez la requête ; ne réessayez pas sans modification |
| 400 | `skill_not_found` | Un Skill ou une version référencée n’est pas disponible | Corrigez les `skills` de l’Agent |
| 401 | `unauthorized` | En-têtes de clé API manquants, invalides ou en conflit | Vérifiez `Authorization` / `X-API-Key` |
| 402 | `spending_limit_exceeded` | Limite de dépenses de la clé ou solde de l’organisation épuisé | Ajoutez des crédits ou augmentez la limite |
| 403 | `insufficient_scope` | La clé est à portée et ne peut pas utiliser les ressources Agents | Utilisez une clé standard créée dans Console |
| 403 | `org_disabled` | L’organisation n’est pas autorisée à exécuter Agents | Contactez le support |
| 404 | `not_found` | La ressource n’existe pas dans votre organisation | Vérifiez l’ID |
| 409 | `conflict` | `row_version` obsolète, état qui n’autorise pas la modification, ou `Idempotency-Key` réutilisée avec un corps différent | Relisez la ressource, puis décidez |
| 409 | `session_input_pending` | Une entrée précédente est encore en cours de livraison | Attendez ; ne renvoyez pas avec une nouvelle clé |
| 409 | `session_input_expired` | L’admission de l’entrée a expiré | Inspectez l’historique avant d’envoyer à nouveau |
| 409 | `session_environment_unavailable` | L’environnement d’exécution est indisponible | Attendez ou créez une nouvelle Session |
| 413 | `request_too_large` | Le corps de la requête, ou la configuration de Session figée à partir de celui-ci, dépasse la limite de taille | Envoyez un corps plus petit ; ne réessayez pas sans modification |
| 429 | `quota_exceeded` | Quota Agents dépassé | Réessayez plus tard |
| 502 | `executor_rejected`, `executor_contract_error` | La couche d’exécution a rejeté la requête ou a répondu de manière inattendue | Vérifiez la configuration de l’Agent, puis réessayez |
| 503 | `executor_unavailable`, `storage_unavailable`, `skill_unavailable`, `tenant_unavailable`, `tenant_provisioning_failed`, `authorization_unavailable`, `admission_unavailable`, `internal_error` | Une dépendance est temporairement indisponible | Réessayez avec backoff et le même `Idempotency-Key` |

`skill_runtime_incompatible` peut aussi apparaître ; il est renvoyé comme 503 avec le message `internal error`.

## Échecs de streaming {#streaming-failures}

Après le démarrage d’une réponse en streaming, un échec peut arriver dans le format de flux du protocole au lieu d’un nouveau
statut HTTP. Traitez le flux comme incomplet, fermez-le, conservez tout contenu partiel nécessaire à l’application, et
ne réessayez que lorsque la requête peut être répétée sans risque.

## Voir aussi {#see-also}

- [Codes d’erreur](/api-reference/errors) — formats de réponse publics et statuts HTTP courants
- [Limites de débit](/guides/rate-limiting) — gestion de `429` et lissage des requêtes
- [Erreurs et retries](/guides/error-handling) — modèles d’implémentation
- [Authentification](/api-reference/authentication) — identifiants pris en charge et cycle de vie des clés