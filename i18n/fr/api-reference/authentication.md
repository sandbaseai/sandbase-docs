---
i18nSource: 1ca587f67952664e
title: Authentification de l'API
description: Authentifiez les API SandBase avec des jetons Bearer et des en-têtes de clé API compatibles avec les protocoles pris en charge.
---

# Authentification {#authentication}

SandBase utilise des clés API pour authentifier les requêtes de l’API publique. Cette page couvre les méthodes d’intégration prises en charge et les bonnes pratiques de gestion des clés. L’authentification Console et ses API internes ne font pas partie du contrat de l’API publique.

## Méthodes d’authentification {#authentication-methods}

Les endpoints standard SandBase `/v1/*` nécessitent un jeton Bearer. Les opérations compatibles avec Anthropic Messages et Google Gemini acceptent également leurs emplacements de clé API natifs compatibles SDK.

### Jeton Bearer {#bearer-token}

Incluez la clé dans l’en-tête `Authorization` :

```http
Authorization: Bearer sk-your-api-key
```

C’est la méthode standard utilisée par les SDK compatibles OpenAI.

### Anthropic Messages : en-tête x-api-key {#anthropic-messages-x-api-key-header}

Incluez la clé dans l’en-tête `x-api-key` :

```http
x-api-key: sk-your-api-key
```

Cet en-tête n’est pris en charge que par `POST /v1/messages`. Les autres endpoints publics ne l’extraient pas ; utilisez l’authentification Bearer pour Chat Completions, `/v1/run` et les API de ressources.

### Priorité {#priority}

Pour `POST /v1/messages` uniquement, `x-api-key` est prioritaire lorsque les deux en-têtes sont présents.

### Clés API compatibles Google Gemini {#google-gemini-compatible-api-keys}

Les opérations Gemini GenerateContent et Interactions acceptent `x-goog-api-key`, `Authorization: Bearer …` ou le paramètre de requête `key`, dans cet ordre de priorité. Préférez un en-tête, car les identifiants dans la chaîne de requête peuvent apparaître dans les journaux et l’historique du navigateur. Consultez [Google Gemini](/api-reference/gemini-generate-content) et [Gemini Interactions](/api-reference/gemini-interactions) pour les chemins pris en charge.

### Logique d’extraction {#extraction-logic}

Les endpoints standard lisent uniquement `Authorization: Bearer <key>`. Le middleware Anthropic Messages lit d’abord `x-api-key`, puis revient à l’en-tête Bearer. Les ressources de la plateforme Agents acceptent `Authorization: Bearer` ou `X-API-Key` (voir ci-dessous). L’[API des événements webhook](/api-reference/webhooks) (`/events/webhooks*`) accepte également l’un ou l’autre en-tête et utilise l’en-tête Bearer lorsque les deux sont présents. L’absence d’identifiant pris en charge renvoie `401 Unauthorized`.

### Ressources de la plateforme Agents {#agents-platform-resources}

`/v1/agents*` (y compris `/v1/agents/sessions*`), `/v1/mcp-connections*`, `/v1/secrets*`,
et `/v1/skills*` acceptent la clé dans l’un ou l’autre en-tête :

```bash
curl https://api.sandbase.ai/v1/agents \
  -H "X-API-Key: $SANDBASE_API_KEY"
```

- Si `Authorization: Bearer` et `X-API-Key` sont tous deux envoyés, ils doivent contenir la même clé ; des valeurs différentes renvoient `401 unauthorized`. La répétition de l’un ou l’autre en-tête renvoie également 401.
- `OpenAI-Beta` est facultatif. S’il est présent, il doit être `agents=v1`.
- Les requêtes de lecture nécessitent l’autorisation `agents.read` et les écritures nécessitent `agents.write`. Les clés standard créées dans Console disposent des deux. Les clés SandBase à portée restreinte, telles que les clés CLI Login, renvoient `403 insufficient_scope`.
- `402 spending_limit_exceeded` signifie que la limite de dépenses de la clé ou le solde de l’organisation est épuisé.
- Les échecs utilisent l’[enveloppe d’erreur Agents](/api-reference/errors#agents-platform-errors), et non le format plat `{"error": "…"}` montré ci-dessous.

## Format de clé API {#api-key-format}

Les nouvelles clés API créées dans Console ont ce format :

```
sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

| Composant | Description |
|-----------|-------------|
| `sk-` | Préfixe standard de « clé secrète » |
| `xxxx...` | 64 caractères hexadécimaux générés à partir de 32 octets aléatoires |

Les anciennes clés `sk-sb-...` restent utilisables jusqu’à leur expiration ou leur révocation. Les clients doivent traiter les clés comme des chaînes opaques plutôt que de rejeter un identifiant en fonction de son préfixe ou de sa longueur.

::: warning
N’exposez jamais votre clé API dans du code côté client, des dépôts publics ou des journaux. Traitez-la comme un mot de passe.
:::

## Créer des clés API {#create-api-keys}

### Via Console {#via-console}

1. Connectez-vous à [SandBase Console](https://www.sandbase.ai/console)
2. Ouvrez **Developer → API Keys**
3. Cliquez sur **New key**
4. Donnez à la clé un nom descriptif (par ex. « Production Backend », « Development »)
5. Copiez la clé immédiatement — elle ne sera plus affichée

### Propriétés de la clé {#key-properties}

| Propriété | Description |
|----------|-------------|
| Name | Libellé lisible par l’humain pour l’identification |
| Organization | L’organisation à laquelle cette clé appartient |
| Enabled | Indique si la clé est active |
| Spending Limit | Plafond de dépenses facultatif par clé |
| Expires At | Date d’expiration facultative |
| Created At | Moment de création de la clé |

Les clés standard créées dans Console utilisent un accès au niveau de l’organisation à l’API publique documentée. Les identifiants émis par SandBase, tels que les clés CLI Login, peuvent avoir une portée restreinte. Console n’expose pas les portées sélectionnées par l’utilisateur pour les clés standard.

## Cycle de vie de la clé {#key-lifecycle}

### Rotation {#rotation}

Pour faire tourner une clé :

1. Créez une nouvelle clé dans Console
2. Mettez à jour votre application pour utiliser la nouvelle clé
3. Vérifiez que la nouvelle clé fonctionne en production
4. Révoquez l’ancienne clé

::: tip
Créez toujours la nouvelle clé avant de révoquer l’ancienne afin d’éviter toute interruption de service.
:::

### Révocation {#revocation}

Les clés révoquées ne peuvent pas authentifier de nouvelles requêtes. L’API renvoie `401 Unauthorized` avec le message :

```json
{"error":"API key has been revoked"}
```

### Expiration {#expiration}

Les clés peuvent éventuellement avoir une date d’expiration. Les clés expirées renvoient `401 Unauthorized` avec le message :

```json
{"error":"API key has expired"}
```

## Exigences d’authentification des endpoints {#endpoint-authentication-requirements}

| Endpoint | Méthode d’authentification | Description |
|----------|---------------------------|-------------|
| `POST /v1/chat/completions` | Clé API (Bearer) | Chat Completions |
| `POST /v1/responses` | Clé API (Bearer) | API Responses compatible OpenAI |
| `POST /v1/messages` | Clé API (Bearer ou x-api-key) | Anthropic Messages |
| `/v1beta/models/*` | Clé API (x-goog-api-key, Bearer, ou clé de requête) | Gemini GenerateContent |
| `/v1beta/interactions*` | Clé API (x-goog-api-key, Bearer, ou clé de requête) | Gemini Interactions |
| `/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`, `/v1/skills*` | Clé API (Bearer ou X-API-Key) | Ressources de la plateforme Agents |

SandBase Console utilise un flux d’authentification navigateur distinct. Ses requêtes internes ne sont pas des endpoints publics pris en charge et ne doivent pas être utilisées par les intégrations.

## Isolation de l’organisation {#organization-isolation}

Les clés API sont limitées à une organisation. Lorsque vous vous authentifiez avec une clé :

- Vous ne pouvez accéder qu’aux ressources appartenant à votre organisation
- L’utilisation et la facturation sont suivies par organisation

## Réponses d’erreur {#error-responses}

| Statut HTTP | Message | Cause |
|-------------|---------|-------|
| 401 | `missing API key in Authorization header` | Aucune clé fournie |
| 401 | `invalid API key` | Clé introuvable dans la base de données |
| 401 | `API key has been revoked` | La clé a été désactivée |
| 401 | `API key has expired` | La clé a dépassé sa date d’expiration |
| 402 or protocol-specific 403 | `API key spending limit exceeded` | Limite de dépenses au niveau de la clé atteinte ; consultez le contrat d’erreur documenté de l’endpoint |
| 403 | `API key is not authorized for this endpoint` | Clé à portée restreinte utilisée sur un endpoint hors de sa portée |

Ces messages apparaissent dans le corps plat `{"error":"<message>"}`, sauf pour les erreurs de portée `403`. Sur les endpoints de modèle et de compte, ils utilisent `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`;
sur les ressources de la plateforme Agents, ils utilisent l’[enveloppe d’erreur Agents](/api-reference/errors#agents-platform-errors) avec
`code` `insufficient_scope`.
## Bonnes pratiques de sécurité {#security-best-practices}

### À faire {#do}

- **Stocker les clés dans des variables d’environnement** — Ne jamais coder en dur les clés dans le code source
- **Utiliser des clés distinctes par environnement** — Des clés différentes pour le développement, la préproduction, la production
- **Définir des dates d’expiration** — Choisir un intervalle de rotation adapté à votre politique de sécurité
- **Surveiller l’utilisation** — Vérifier le Console pour détecter toute activité inattendue
- **Utiliser les clés standard uniquement pour les charges de travail qui ont besoin d’un accès public à l’API** — Conserver les identifiants de connexion CLI à portée limitée dans leur flux géré

### À ne pas faire {#don-t}

- **Ne pas commettre de clés dans le contrôle de version** — Ajouter `.env` à `.gitignore`
- **Ne pas partager une seule clé entre des applications sans lien** — Des clés séparées rendent la rotation et la réponse aux incidents plus sûres
- **Ne pas exposer les clés dans le code côté client** — Toujours passer par votre backend
- **Ne pas journaliser les clés API** — Masquer les clés dans les journaux d’application

### Exemple de variable d’environnement {#environment-variable-example}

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

## Limitation de débit par clé {#rate-limiting-by-key}

Les limites de requêtes sont définies par organisation selon son niveau de compte et sont partagées par toutes ses clés API, donc en créer davantage
n’augmente pas ces limites. L’API n’envoie pas d’en-têtes de quota restant.

Voir [Limitation de débit](/guides/rate-limiting) pour plus de détails sur les limites et la gestion des réponses 429.