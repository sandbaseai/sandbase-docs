---
i18nSource: 9b70935eb68b9dc1
title: Tarifs et utilisation
description: Consultez les tarifs actuels des modèles, examinez les coûts des tâches et gérez la facturation SandBase en toute sécurité.
---

# Tarification et utilisation {#pricing-and-usage}

SandBase utilise une facturation à l’usage. La disponibilité des modèles, les formules de prix, les multiplicateurs de cache et les frais spécifiques aux capacités peuvent changer indépendamment, donc les intégrations doivent lire les métadonnées en direct au lieu de s’appuyer sur des tableaux de prix copiés.

## Appels API quotidiens gratuits {#daily-free-api-calls}

Chaque organisation reçoit 100 appels API de données gratuits (recherche, social, scraping, e-commerce, finance) par jour UTC. L’allocation est partagée par toutes les API de données éligibles et toutes les clés de l’organisation, et se réinitialise à 00:00 UTC. Les LLMs et les modèles média ne sont pas éligibles. Certaines API de données ne sont pas éligibles non plus : celles plus coûteuses ou tarifées par formule, comme certains endpoints batch, endpoints crawl, Xiaohongshu PGY, et les routes Douyin Xingtu `kol-*`, sont facturées dès le premier appel. Pour vérifier un outil, exécutez `sandbase_inspect` : les outils éligibles portent `pricing.free_quota`, et les outils sans celui-ci sont toujours facturés.

- Les appels dans la limite de l’allocation ne sont pas facturés, et une organisation avec un solde nul peut quand même les utiliser.
- Après le 100e appel, les appels éligibles continuent de fonctionner et sont facturés à l’appel au prix affiché par l’outil. Ils ne sont ni rejetés ni limités en débit parce que l’allocation est épuisée.
- Les appels non utilisés ne sont pas reportés au jour suivant.

Dans les [outils SandBase MCP](/setup/), `sandbase_inspect` marque les outils éligibles avec `pricing.free_quota`
(`daily_limit`, `scope`, `resets`). `sandbase_account` renvoie l’allocation d’aujourd’hui sous forme de `free_api_quota` avec
`daily_limit`, `used_today`, `remaining`, et `resets_at`; `used_today` et `remaining` sont omis lorsque le comptage est
temporairement indisponible. Après la finalisation d’une exécution, `sandbase_run` et `sandbase_run_get` signalent `free_quota_status` :
`free` (couvert par l’allocation), `overage` (facturé après épuisement de l’allocation), ou `degraded` (non facturé
parce que le comptage de l’allocation était indisponible).

## Gérer la facturation dans la Console {#manage-billing-in-the-console}

Utilisez **Developer → Billing** pour consulter votre solde, acheter des crédits, configurer le rechargement automatique, échanger des coupons et gérer les paramètres de facturation disponibles pour votre
organisation. Ouvrez **Developer → Activities → Usage** pour obtenir des résumés des requêtes, des jetons et des coûts au niveau de l’organisation.

::: info Limite de l’API publique
Les endpoints de solde, de rechargement, d’export de facturation et d’utilisation à l’échelle de l’organisation ne font pas actuellement partie de l’API publique prise en charge. N’automatisez pas les requêtes réseau de la Console et ne dépendez pas des routes internes de la Console.
:::

## Lire la tarification actuelle d’un modèle {#read-current-model-pricing}

Commencez par découvrir un modèle activé :

```bash
curl 'https://api.sandbase.ai/v1/models?q=gpt' \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

Puis demandez sa fiche modèle complète :

```bash
curl https://api.sandbase.ai/v1/models/deepseek/deepseek-v4-flash \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

L’endpoint de liste est optimisé pour la découverte et omet volontairement les prix détaillés des jetons, du cache et du raisonnement.
Lisez la tarification détaillée du modèle sélectionné à partir de `model_card` dans la réponse de détail. Il n’existe pas de formule universelle
qui s’applique à chaque LLM, modèle média, modèle d’embedding ou capacité d’API.

## Vérifier le coût enregistré d’une tâche {#check-one-task-s-recorded-cost}

Lorsqu’une opération renvoie un ID de tâche, interrogez son enregistrement de règlement :

```bash
curl https://api.sandbase.ai/v1/tasks/{task_id}/cost \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

La réponse distingue le `cost` actuel de `estimated_cost` et indique si le règlement est final. N’utilisez pas `cost` pour la réconciliation de facturation tant que `settled` n’est pas `true`. Les enregistrements de tâche sont des données de recherche opérationnelles plutôt qu’un grand livre comptable. Utilisez les enregistrements de facturation et les exports CSV disponibles sous **Developer → Activities → Usage**
pour la réconciliation et les enregistrements à plus long terme.

## Bonnes pratiques de contrôle des coûts {#cost-control-practices}

- Résolvez la fiche modèle actuelle avant de lancer une nouvelle charge de travail.
- Vérifiez `capability_tags`, `supported_modes`, et `unified_schema`; les alternatives moins chères ne sont utiles que lorsqu’elles
  prennent en charge le comportement d’entrée et de sortie requis.
- Limitez le contexte de prompt inutile et définissez une limite appropriée de jetons de sortie lorsque le modèle sélectionné le prend en charge.
- Traitez la mise en cache comme spécifique au modèle. Vérifiez la fiche modèle et les champs d’utilisation renvoyés au lieu de supposer
  une remise à l’échelle du fournisseur.
- Enregistrez les IDs de tâche uniquement pour la recherche du coût de la tâche ; pour le travail asynchrone `/v1/run`, enregistrez l’ID d’exécution opaque renvoyé et interrogez `GET /v1/run/{id}` uniquement tant que le statut est `pending` ou `running`.
- Utilisez les contrôles de dépenses exposés dans la Console pour votre organisation.

## Erreurs de paiement {#payment-errors}

Une opération API peut renvoyer HTTP `402` lorsque l’organisation ne peut pas financer la requête. Les enveloppes d’erreur varient selon la surface de compatibilité de l’API, donc gérez le statut HTTP et l’objet d’erreur documenté plutôt que de faire correspondre une seule chaîne de message.
Après avoir résolu la facturation dans la Console, réessayez selon les règles d’idempotence et de reprise de l’opération.

Les soumissions vidéo sont également vérifiées par rapport à leur coût estimé avant de démarrer. Un seul rechargement de 10 $ ou plus
augmente le niveau de votre compte, ce qui permet à davantage de tâches de s’exécuter en même temps et à davantage de requêtes par minute. Voir
[Limites de concurrence](/guides/concurrency-limits) et [Limites de débit](/guides/rate-limiting).

Voir [Modèles et tarification](/for-agents/models), [Coût de tâche](/api-reference/tasks/cost), et
[Erreurs](/api-reference/errors) pour les contrats publics actuels.