---
i18nSource: db83eea22d1dbfa8
title: Limites de débit
description: Gérez les limites de débit de l’API SandBase en toute sécurité avec des tentatives bornées, du jitter, des files d’attente et une gestion des requêtes tenant compte de l’idempotence.
---

# Limites de débit {#rate-limits}

Votre organisation a des limites de requêtes par minute définies par son [niveau de compte](/guides/concurrency-limits#default-limits).
Elles sont partagées par chaque clé API de l’organisation et comptées sur une fenêtre glissante d’une minute. Les fournisseurs de modèles en amont
peuvent également renvoyer leurs propres réponses `429 Too Many Requests`.

## Limites par défaut selon le niveau de compte {#default-limits-by-account-level}

Votre niveau est défini par votre plus gros rechargement payant unique, comme décrit dans [Limites de concurrence](/guides/concurrency-limits#default-limits).

| Niveau | Rechargement unique | Requêtes LLM / min | Requêtes d’image / min | Modèles gratuits / min |
|-------|---------------|--------------------|----------------------|-------------------|
| Bronze | Par défaut | 120 | 20 | 30 |
| Silver | 10 $ ou plus | 600 | 60 | 60 |
| Gold | 100 $ ou plus | 2 000 | 300 | 200 |
| Platinum | 500 $ ou plus | 5 000 | 1 000 | 500 |
| Diamond | Contacter les ventes | Personnalisé | Personnalisé | Personnalisé |

- **Requêtes LLM** comptent `POST /v1/chat/completions`, `POST /v1/responses`, `POST /v1/messages`, ainsi que les points de terminaison Gemini `generateContent` et `streamGenerateContent`, y compris les modèles d’image appelés via Gemini `generateContent`.
- **Requêtes d’image** comptent les modèles d’image soumis via `POST /v1/run`, `POST /v1/chat/completions`, et les points de terminaison OpenAI Images (`/v1/images/generations`, `/v1/images/edits`). Un modèle d’image appelé via Chat Completions est compté à la fois dans la limite LLM et dans la limite d’image. Les modèles d’image appelés via Gemini `generateContent` sont comptés uniquement dans la limite LLM.
- **Modèles gratuits** sont les modèles dont l’ID se termine par `:free`, comme `deepseek/deepseek-v4.1-flash:free`. Ils sont comptés séparément de la limite LLM, et les deux s’appliquent. Le modèle payant ayant le même ID sans `:free` n’a pas de limite de modèle gratuit.
- Les limites **Diamond** sont définies pour votre charge de travail avec l’équipe commerciale de SandBase. [Contacter les ventes](https://www.sandbase.ai/contact-sales) pour dépasser les limites Platinum.
- Une limite définie par SandBase pour votre organisation remplace la limite LLM par défaut, qu’elle soit supérieure ou inférieure. Elle s’applique également à `POST /v1/run`, `POST /v1/upload`, `POST /v1beta/interactions`, ainsi qu’aux points de terminaison de tâches compatibles Volcengine et Tripo, qui n’ont pas de limite LLM par défaut. Chaque clé API de l’organisation est comptée dans les mêmes limites, donc en créer davantage ne les augmente pas.
- Si votre charge de travail nécessite une limite plus élevée, contactez le support SandBase avec l’organisation, l’application, le débit soutenu attendu et le débit en rafale attendu.
- Les points de terminaison de sondage tels que `GET /v1/run/{id}` ne sont pas comptés.

## Gérer une réponse 429 {#handle-a-429-response}

Les réponses de limite de débit générées par la plateforme pour `/v1/*` utilisent un corps d’erreur plat :

```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/json

{"error":"organization rate limit exceeded"}
```

Les limites d’image et de modèle gratuit renvoient un message qui commence par `Image rate limit reached` ou
`Free model rate limit reached` et indique la limite, le rechargement qui l’augmente, et (pour les modèles gratuits) le modèle payant
vers lequel basculer. Les points de terminaison compatibles avec le protocole renvoient le même `429` dans leur propre enveloppe d’erreur,
comme la forme d’erreur Anthropic ou Google. Une réponse provenant d’un fournisseur peut utiliser la forme d’erreur du point de terminaison compatible
et peut inclure des en-têtes de limite de débit du fournisseur.

Les en-têtes `Retry-After` et de quota restant ne sont pas garantis. Si `Retry-After` est présent, respectez-le. Sinon, utilisez
un backoff exponentiel avec jitter et un nombre maximal de tentatives.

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

Le SDK OpenAI prend également en charge les nouvelles tentatives intégrées via `max_retries`. Choisissez délibérément soit les nouvelles tentatives du SDK, soit une boucle de nouvelles tentatives
dans l’application, afin que les tentatives ne se multiplient pas entre les couches.

## Ne relancez que les opérations sûres {#retry-only-safe-operations}

Une requête d’inférence répétée peut créer une deuxième génération et entraîner un coût supplémentaire. Ne la relancez que lorsque votre
application accepte une régénération. Ne relancez pas automatiquement une requête qui modifie l’état, sauf si l’opération documente
l’idempotence ou si votre application peut prouver que la première tentative n’a pas abouti.

Pour les requêtes en streaming, un `429` arrive normalement avant le début du flux. Une fois que des octets ont été reçus, traitez une déconnexion
comme une génération interrompue plutôt que comme une erreur de limite de débit. Conservez ou supprimez la sortie partielle selon
les exigences de votre produit ; recommencer crée une nouvelle génération.

## Contrôler le débit {#control-throughput}

- Limitez la concurrence au lieu de libérer d’un coup un lot illimité.
- Mettez en file d’attente les pics de charge et lissez le débit d’envoi.
- Évitez les requêtes en double et mettez en cache les résultats réutilisables lorsque les exigences de confidentialité et de fraîcheur le permettent.
- Utilisez des clés séparées pour la propriété, les contrôles de dépenses et la révocation — pas pour contourner les limites de la plateforme.
- Enregistrez le point de terminaison, le modèle, le statut HTTP et le corps d’erreur nettoyé pour le dépannage.
- Contactez le support SandBase lorsqu’une charge de travail nécessite une limite plus élevée que celle fournie par son niveau de compte.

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

La concurrence n’est pas la même chose que les requêtes par minute. Ajustez les deux en fonction de la latence observée et des
limites de votre niveau de compte.

::: info Appels API gratuits quotidiens
Les 100 appels API de données gratuits par jour UTC de l’organisation sont une allocation de facturation, pas une limite de débit. Les appels au-delà
sont facturés à l’appel plutôt que rejetés. Voir [Appels API gratuits quotidiens](/guides/billing#daily-free-api-calls).
:::

::: tip Concurrence
Les soumissions de tâches sont également limitées par le nombre de tâches que votre organisation peut exécuter en même temps, selon son niveau de compte :
tous les types de modèles sur `POST /v1/run` et `/v1/api/*` pour Bronze et Silver, ainsi que les tâches vidéo sur chaque point de terminaison.
Ce `429` indique `organization concurrency limit exceeded` et se résorbe lorsqu’une tâche en cours se termine, pas sur un minuteur. Voir
[Limites de concurrence](/guides/concurrency-limits).
:::

## Guides associés {#related-guidance}

- [Gestion des erreurs](/guides/error-handling)
- [Streaming](/guides/streaming)
- [Référence des erreurs API](/api-reference/errors)
- [Clés API](/getting-started/api-keys)