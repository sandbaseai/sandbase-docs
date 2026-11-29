---
i18nSource: 71b2b38016497f33
title: Erreurs de l'API
description: Gérez les erreurs de l'API SandBase selon le statut HTTP, la famille d'endpoint, la forme de réponse documentée et la sécurité des tentatives de reprise.
---

# Erreurs API {#api-errors}

SandBase utilise des codes d’état HTTP standard, mais n’expose pas un corps d’erreur universel. Commencez par le code d’état HTTP, puis analysez le schéma de réponse documenté pour l’endpoint appelé. N’exigez pas que chaque erreur contienne `code`, `param`, `message` ou `request_id`.

## Formes de réponse {#response-shapes}

Le middleware principal et plusieurs endpoints `/v1/*` renvoient une erreur plate :

```json
{"error":"organization rate limit exceeded"}
```

Les ressources de la plateforme Agents (`/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`, `/v1/skills*`) renvoient un objet de style OpenAI avec un `code` stable. Voir [Erreurs de la plateforme Agents](#agents-platform-errors) :

```json
{"error":{"type":"invalid_request_error","code":"invalid_request","param":null,"message":"invalid request"}}
```

L’API d’événements de webhook (`/events/webhooks*`) renvoie `{"code":<http status>,"message":"..."}`. Voir [Webhooks](/api-reference/webhooks#authentication-and-errors).

Les endpoints compatibles OpenAI conservent une enveloppe compatible OpenAI. `POST /v1/messages` conserve une enveloppe compatible Anthropic :

```json
{
  "type": "error",
  "error": {
    "type": "invalid_request_error",
    "message": "max_tokens is required"
  }
}
```

Utilisez la [spécification OpenAPI](/openapi.yaml) pour connaître les codes d’état et les schémas exacts d’une opération publique.

## Gestion des codes d’état HTTP {#http-status-handling}

| Status | Signification typique | Action du client |
|---|---|---|
| `400` | Entrée invalide ou paramètre non pris en charge | Corrigez la requête à l’aide de l’endpoint et du schéma du modèle sélectionné. |
| `401` | Identifiant manquant, invalide, révoqué ou expiré | Remplacez ou faites tourner l’identifiant ; ne réessayez pas sans modification. |
| `402` | La requête ne peut pas être financée ou une limite de dépenses a été atteinte | Résolvez le solde ou la limite de clé avant de réessayer. |
| `403` | L’identifiant n’a pas l’autorisation, ou un endpoint de compatibilité mappe un échec de dépense vers 403 | Inspectez l’enveloppe spécifique à l’endpoint et utilisez une clé autorisée. |
| `404` | Le modèle ou la ressource n’est pas disponible pour l’appelant | Vérifiez l’ID du modèle ou l’ID de la ressource actuel. |
| `409` | Conflit d’état de la ressource | Lisez l’état le plus récent avant de décider si une nouvelle tentative est sûre. |
| `422` | Entrée de ressource sémantiquement invalide | Corrigez les valeurs de champ documentées. |
| `429` | Limite de requêtes par minute de l’organisation ou limite de concurrence | Réessayez avec un backoff borné et du jitter lorsque l’opération peut être répétée sans risque. |
| `500`, `502`, `503`, `504` | Échec de SandBase ou du service en amont | Réessayez uniquement lorsque l’opération peut être répétée sans risque. |

Tous les endpoints ne documentent pas chaque statut de ce tableau. La carte des réponses OpenAPI de l’opération fait autorité.

## Erreurs d’authentification {#authentication-errors}

Les messages d’authentification documentés incluent :

- `missing API key in Authorization header`
- `invalid API key`
- `API key has been revoked`
- `API key has expired`

Une clé à portée utilisée en dehors de sa portée renvoie `403` avec un corps imbriqué à la place : `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`. Les ressources de la plateforme Agents renvoient le même `code` dans leur propre enveloppe.

Utilisez `Authorization: Bearer $SANDBASE_API_KEY` pour les endpoints standard. `POST /v1/messages` accepte aussi `x-api-key`; les endpoints Google compatibles avec le protocole documentent leurs propres en-têtes de clé pris en charge.

Une clé révoquée ne peut pas être réactivée. Créez-en une de remplacement, mettez à jour l’application consommatrice, vérifiez-la, puis supprimez toute référence restante à l’ancienne clé.

## Limites de débit {#rate-limits}

`organization rate limit exceeded` (`429`) signifie que votre organisation a atteint sa limite de requêtes LLM par minute, partagée par toutes ses clés API. La valeur par défaut dépend du niveau de votre compte ; une limite définie par SandBase pour votre organisation la remplace. Les requêtes d’image et de modèle gratuit (`:free`) ont leurs propres limites par minute ; leur message `429` commence par `Image rate limit reached` ou `Free model rate limit reached` et indique la limite ainsi que le rechargement qui l’augmente. Les endpoints compatibles avec le protocole renvoient ces erreurs dans leur propre enveloppe. Voir [Limites de débit](/guides/rate-limiting#default-limits-by-account-level) pour les chiffres.

Si une réponse inclut `Retry-After`, respectez-le. Sinon, utilisez un backoff exponentiel borné avec jitter. Voir [Limites de débit](/guides/rate-limiting) pour les schémas de lissage des requêtes.

Les soumissions de tâches comportent deux vérifications supplémentaires. `organization concurrency limit exceeded` (`429`) signifie que votre organisation a déjà autant de tâches en cours que le niveau de son compte l’autorise ; cela se résout lorsqu’une tâche en cours se termine. Au niveau Bronze et Silver, cela s’applique à tous les types de modèles sur `POST /v1/run` et `/v1/api/*`, ainsi qu’aux soumissions vidéo sur d’autres endpoints. Au niveau Gold et Platinum, seules les tâches vidéo sont comptabilisées. `insufficient credit for estimated video cost` (`402`) signifie que le coût estimé est supérieur à votre solde plus votre ligne de crédit ; rechargez avant de réessayer. Voir [Limites de concurrence](/guides/concurrency-limits).

## Sécurité des tentatives {#retry-safety}

Utilisez cet ordre de décision :

1. Déterminez si l’opération a déjà produit un effet visible de l’extérieur.
2. Ne réessayez pas une requête `400`, `401`, `402`, `403`, `404` ou `422` inchangée.
3. Pour `409`, lisez l’état actuel de la ressource avant de réessayer.
4. Ne réessayez les réponses `429` et les `5xx` transitoires qu’un petit nombre borné de fois.
5. Avant de répéter une requête de création, de déclenchement, de téléversement ou d’action externe, confirmez que l’opération est idempotente ou que votre application peut réconcilier les doublons.

Un délai approprié est :

```text
delay = min(base_delay * 2^attempt, max_delay) + random_jitter
```
## Erreurs de la plateforme Agents {#agents-platform-errors}

Agents, Sessions, Skills, les connexions MCP et les Secrets renvoient un seul enveloppe. Pour la plupart des codes, `message` est une phrase fixe et sûre ; `invalid_request` peut contenir une brève explication, par exemple quelle forme d’entrée ou quelle option n’est pas prise en charge. Faites la branche sur `code`, pas sur `message`.

```json
{"error":{"type":"invalid_request_error","code":"conflict","param":null,"message":"conflicting request"}}
```

`type` vaut `authentication_error` pour 401, `server_error` pour 5xx, et `invalid_request_error` sinon.

| HTTP | `code` | Signification | Que faire |
|---|---|---|---|
| 400 | `invalid_request` | Champs mal formés ou inconnus, validation échouée, ou option non prise en charge | Corrigez la requête ; ne réessayez pas sans modification |
| 400 | `skill_not_found` | Un Skill ou une version référencés ne sont pas disponibles | Corrigez les `skills` de l'Agent |
| 401 | `unauthorized` | En-têtes de clé API manquants, invalides ou en conflit | Vérifiez `Authorization` / `X-API-Key` |
| 402 | `spending_limit_exceeded` | La limite de dépenses de la clé ou le solde de l’organisation est épuisé | Ajoutez des crédits ou augmentez la limite |
| 403 | `insufficient_scope` | La clé est limitée par un scope et ne peut pas utiliser les ressources Agents | Utilisez une clé standard créée dans Console |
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

Après le démarrage d’un stream, une erreur peut arriver dans le format de stream de ce protocole au lieu d’une nouvelle réponse HTTP. Traitez le stream comme incomplet, conservez toute sortie partielle dont votre application a besoin, et ne réessayez que lorsque régénérer la requête est sans danger. Ne supposez pas que chaque fournisseur émet le même événement terminal ou la même raison de fin.

## Débogage opérationnel {#operational-debugging}

Enregistrez l’endpoint, le statut HTTP, le modèle sélectionné ou l’ID de ressource, l’horodatage, et tout identifiant de requête sûr renvoyé par le serveur. Ne journalisez jamais les en-têtes d’autorisation, les clés API, les valeurs d’identifiants, ni le contenu sensible des prompts.

Utilisez [Developer → Activities](https://www.sandbase.ai/console/activities) pour inspecter l’historique des requêtes de l’organisation. Lors du signalement d’une défaillance persistante, incluez des métadonnées de requête anonymisées et la plus petite requête reproductible.

## Voir aussi {#see-also}

- [Authentification](/api-reference/authentication)
- [Erreurs et retries](/guides/error-handling)
- [Limites de débit](/guides/rate-limiting)
- [Guide d’erreur lisible par l’IA](/for-agents/errors)