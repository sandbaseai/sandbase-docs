---
i18nSource: 7ac5e20719822439
title: Limites de concurrence
description: Combien de tâches votre organisation peut exécuter en même temps, comment la limite évolue avec votre niveau de compte, et comment gérer les erreurs 429 et 402 lors des soumissions vidéo.
---

# Limites de concurrence {#concurrency-limits}

Les limites de concurrence contrôlent combien de tâches votre organisation peut avoir en cours en même temps. Chaque organisation a un niveau de compte, et ce niveau définit sa limite de concurrence. Lorsque vous atteignez la limite, les nouvelles soumissions sur les points de terminaison vérifiés ci-dessous sont rejetées avec `429` jusqu’à ce que l’une de vos tâches en cours se termine. Elles ne sont pas mises en file d’attente.

La limite s’applique à toute l’organisation, sur toutes les clés API. Les soumissions vérifiées dépendent du point de terminaison :

- `POST /v1/run` et les appels de l’API Platform via `/v1/api/{vendor}/...` sont vérifiés pour chaque type de modèle, y compris les opérations d’image, d’audio, de LLM et de data API, aux niveaux Bronze et Silver. Aux niveaux Gold et Platinum, seules les tâches vidéo sont comptabilisées.
- Les autres points de terminaison, tels que Chat Completions, Responses, Messages, OpenAI Images, ainsi que les points de terminaison compatibles avec le protocole Gemini et Volcengine, ne vérifient que les soumissions vidéo.

## Comment cela fonctionne {#how-it-works}

Lorsque vous soumettez une tâche vérifiée, SandBase compte les tâches que votre organisation a actuellement en cours, c’est-à-dire les tâches dans l’état `pending` ou `running`. Si ce nombre est déjà à votre limite, la soumission est rejetée immédiatement avec `429`. Aucune tâche n’est créée et rien n’est facturé.

Aux niveaux Bronze et Silver, le comptage couvre chaque requête en cours dans votre organisation, pas seulement la vidéo. Une complétion de chat en streaming qui est encore ouverte lorsque vous soumettez une tâche vérifiée utilise un emplacement. Si la même organisation exécute de longs chats en streaming et des tâches vidéo, tenez compte de tous ces éléments lors de la planification de la capacité. Aux niveaux Gold et Platinum, seules les tâches vidéo en cours sont comptabilisées.

Un emplacement se libère dès qu’une tâche atteint un état final (`completed`, `failed`, ou `timeout`). Il n’y a rien à libérer de votre côté. Comme les emplacements se libèrent lorsque les tâches se terminent, et non sur un minuteur, ce `429` est différent d’une [limite de débit](/guides/rate-limiting) par minute. Attendre un intervalle fixe ne garantit pas qu’un emplacement sera disponible. Attendez plutôt qu’une de vos tâches se termine.

## Limites par défaut {#default-limits}

Toute nouvelle organisation commence au niveau **Bronze**, avec une limite de 2 tâches simultanées. Votre niveau augmente automatiquement en fonction du montant d’un seul rechargement réussi.

| Niveau | Rechargement unique | Concurrence |
|-------|---------------|-------------|
| Bronze | Par défaut | 2 tâches |
| Silver | 10 $ ou plus | 10 tâches |
| Gold | 100 $ ou plus | 20 vidéos |
| Platinum | 500 $ ou plus | 100 vidéos |
| Diamond | Contacter les ventes | Personnalisé |

- **Rechargement unique, pas un total cumulé.** Deux rechargements de 60 $ vous maintiennent au niveau Silver. Un seul rechargement de 100 $ vous fait passer au niveau Gold.
- **Uniquement des montées en niveau.** Un rechargement ultérieur plus faible ne fait jamais baisser votre niveau.
- **Uniquement les rechargements payés.** Les crédits promotionnels, les crédits d’inscription et les coupons ne modifient pas votre niveau.
- **Prend effet immédiatement.** Les nouvelles limites s’appliquent à votre prochaine requête une fois le paiement réussi.
- **Gold et Platinum comptent uniquement les vidéos.** Les autres tâches en cours n’utilisent pas leurs emplacements. Les limites par minute pour les requêtes LLM et image sont सूचीées dans [Limites de débit](/guides/rate-limiting#default-limits-by-account-level).

## Augmenter votre limite {#increasing-your-limit}

La manière la plus directe d’augmenter votre limite est d’effectuer un seul rechargement qui atteint le seuil suivant dans le tableau ci-dessus.

Pour plus de 100 vidéos simultanées, ou pour une ligne de crédit mensuelle, [contactez les ventes](https://www.sandbase.ai/contact-sales) ou envoyez un e-mail à [contact@sandbase.ai](mailto:contact@sandbase.ai) au sujet du niveau **Diamond**. Les limites Diamond sont convenues avec l’équipe commerciale de SandBase en fonction de votre charge de travail. Le niveau est configuré par l’équipe SandBase et n’est jamais modifié par des rechargements.

## Vérification du crédit sur les soumissions vidéo {#credit-check-on-video-submissions}

En plus de la vérification de concurrence, SandBase estime le coût de chaque tâche vidéo avant de l’accepter. Si l’estimation est supérieure à votre crédit disponible (solde plus toute ligne de crédit), la soumission est rejetée avec `402`. Aucune tâche n’est créée et rien n’est facturé.

- Chaque soumission est vérifiée par rapport à votre solde actuel. Les tâches encore en cours n’ont pas encore été facturées, donc gardez une marge lorsque vous soumettez plusieurs vidéos à la fois.
- Si le prix d’un modèle dépend d’une sortie qui n’existe qu’après son exécution, le coût ne peut pas être estimé à l’avance. La soumission est acceptée et facturée normalement lorsque la tâche se termine.

## Gestion des erreurs de concurrence {#handling-concurrency-errors}

### 429 : limite de concurrence atteinte {#_429-concurrency-limit-reached}

```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/json

{
  "error": "organization concurrency limit exceeded"
}
```

Aucun en-tête `Retry-After` n’est envoyé. La limite est connue à l’avance, donc l’approche la plus fiable consiste à ne jamais la dépasser. Limitez côté client le nombre de tâches vidéo que vous avez en vol, et ne soumettez la suivante qu’après la fin d’une précédente :

::: code-group

```python [Python]
import asyncio

MAX_CONCURRENT_VIDEOS = 2  # your level's limit: 2 Bronze, 10 Silver, 20 Gold, 100 Platinum
slots = asyncio.Semaphore(MAX_CONCURRENT_VIDEOS)

async def generate_video(submit, wait_for_result, payload):
    # Hold a slot for the whole lifetime of the task, not just the submit call.
    async with slots:
        task = await submit(payload)
        return await wait_for_result(task)

async def main(submit, wait_for_result, payloads):
    return await asyncio.gather(
        *(generate_video(submit, wait_for_result, p) for p in payloads)
    )
```

```javascript [JavaScript]
const MAX_CONCURRENT_VIDEOS = 2; // your level's limit: 2 Bronze, 10 Silver, 20 Gold, 100 Platinum

async function runAll(payloads, submit, waitForResult) {
  const results = [];
  const queue = [...payloads.entries()];

  async function worker() {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const [index, payload] = next;
      // Each worker holds one slot until its task finishes.
      const task = await submit(payload);
      results[index] = await waitForResult(task);
    }
  }

  await Promise.all(
    Array.from({ length: MAX_CONCURRENT_VIDEOS }, worker)
  );
  return results;
}
```

:::

Si vous obtenez quand même un `429`, par exemple parce qu’un autre service dans la même organisation en soumet aussi, faites une pause puis réessayez. Utilisez un backoff exponentiel avec jitter, et abandonnez après un nombre borné de tentatives plutôt que de réessayer en boucle serrée.

### 402 : crédit insuffisant pour cette vidéo {#_402-not-enough-credit-for-this-video}

```http
HTTP/1.1 402 Payment Required
Content-Type: application/json

{
  "error": "insufficient credit for estimated video cost"
}
```

Ne réessayez pas. Rechargez, ou choisissez une durée plus courte ou une résolution plus faible qui coûte moins cher.

### API compatibles {#compatible-apis}

Les points de terminaison compatibles avec le protocole renvoient ces erreurs dans leur format natif. Par exemple, le point de terminaison compatible Volcengine `/api/v3/contents/generations/tasks` renvoie `RateLimitExceeded` pour `429` et `AccountOverdueError` pour `402`.

## Liés {#related}

- [Limites de débit](/guides/rate-limiting) : limites de requêtes par minute
- [Tarification](/guides/billing) : crédits et rechargements
- [Erreurs](/api-reference/errors) : tous les codes d’erreur