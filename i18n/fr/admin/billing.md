---
i18nSource: a10fbae3778d48b2
title: Facturation et crédits
description: Consultez le solde de l’organisation SandBase, achetez des crédits avec Stripe ou Airwallex, configurez le rechargement automatique, utilisez des coupons et comprenez les contrôles de dépenses des clés API.
---

# Facturation et crédits {#billing-and-credits}

Cette page couvre la gestion de la facturation dans le [SandBase Console](https://www.sandbase.ai/console). Pour les tarifs et l’optimisation des coûts, voir [Tarification](/guides/billing).

SandBase facture les charges de travail prises en charge à partir du solde de l’organisation. Les prix actuels, les offres, les fournisseurs de paiement,
les montants minimaux de rechargement et la disponibilité régionale sont affichés dans le Console et peuvent changer indépendamment de ce
guide.

## Solde {#balance}

Ouvrez [Developer → Billing](https://www.sandbase.ai/console/billing). La page **Credits** affiche, pour l’organisation active :

| Élément | Signification |
|------|---------------|
| **Solde disponible** | Prêt à être utilisé pour Models et APIs |
| **Limite de crédit** | Allocation de dépenses du workspace |
| **Niveau actuel** | Le niveau du compte, qui définit ses [concurrency](/guides/concurrency-limits) et ses [rate limits](/guides/rate-limiting) par minute |

Le même solde apparaît sur la carte **Balance** du Console Dashboard et dans l’en-tête du site lorsque vous êtes connecté.
Considérez le Console comme la source de vérité pour les promotions et les conditions de paiement ; n’automatisez pas ses requêtes réseau internes.

## Acheter des crédits {#buy-credits}

1. Ouvrez [Billing](https://www.sandbase.ai/console/billing) et vérifiez que **Credits go to** indique le workspace que vous souhaitez approvisionner.
2. Sous **Buy credits**, choisissez un montant prédéfini ou saisissez un **Custom amount** en USD. Le rechargement minimum est indiqué sur la page.
3. Si plus d’un **Payment provider** est proposé, choisissez **Stripe** (cartes et portefeuilles internationaux) ou **Airwallex** (cartes et moyens de paiement locaux).
4. Vérifiez **Pay**, **Bonus** et **Receive** dans l’aperçu, puis sélectionnez **Continue with Stripe** (ou le fournisseur que vous avez choisi) et terminez le paiement hébergé.
5. Confirmez le solde mis à jour sous **Credit transactions** avant de lancer une charge de travail sensible aux coûts.

SandBase ne stocke jamais les détails de carte ; le fournisseur héberge la page de paiement.

### Bonus du premier rechargement {#first-top-up-bonus}

Lorsque le compte et le workspace n’ont jamais été rechargés, **Current offers** affiche un bonus de premier rechargement. La page indique
le pourcentage du bonus et son plafond. Un seul bonus s’applique par compte et par workspace, et les remboursements récupèrent le bonus
proportionnellement. Le bonus apparaît comme sa propre ligne dans **Credit transactions**.

## Rechargement automatique {#auto-top-up}

**Auto Top-up** recharge le solde avec une carte enregistrée lorsqu’il passe sous un seuil. Il prend actuellement en charge Stripe
uniquement, et seuls les propriétaires et administrateurs du workspace peuvent le gérer.

1. Sous **Payment cards**, sélectionnez **Add Card** et enregistrez une carte dans Stripe.
2. Sélectionnez **Turn on auto top-up**, puis définissez **When balance goes below**, **Top-up amount**, un **Monthly limit** facultatif, et la carte.
3. Cochez **I authorize these automatic charges** et confirmez.

Une fois la limite mensuelle atteinte, le rechargement automatique s’arrête pour le reste du mois civil (UTC). Les prélèvements automatiques
apparaissent dans **Credit transactions** avec le canal `Auto top-up · Stripe`.

## Utiliser un coupon {#redeem-a-coupon}

Saisissez le **Coupon code** sous **Redeem a coupon**, puis sélectionnez **Redeem credit**. Un coupon s’applique uniquement au workspace
actif, alors confirmez d’abord l’organisation sélectionnée.

## Contrôles des dépenses {#spending-controls}

| Contrôle | Portée | Comportement |
|---------|-------|----------|
| Limite de financement de l’organisation | Organisation entière | Solde disponible plus toute limite de crédit configurée ; une requête non financée peut renvoyer HTTP 402 |
| Limite de dépenses de clé | Par clé API | Plafond facultatif par clé, borné par le solde de l’organisation |
| Limite mensuelle de rechargement automatique | Organisation entière | Plafonne les prélèvements automatiques par mois civil (UTC) |

Pour définir une limite de dépenses par clé, voir [API Keys](/getting-started/api-keys).

## Activités et analyse {#activities-and-analysis}

[Developer → Activities](https://www.sandbase.ai/console/activities) comporte deux onglets :

- **Request History** répertorie les requêtes individuelles avec la clé API, le modèle, le statut, la latence et le coût.
- **Usage** affiche les requêtes et les coûts sur 7 ou 30 jours, **Model APIs by Archived Spend**, et **Billing Records**. Les deux tableaux disposent de **Export CSV**. L’export des billing records inclut une colonne **Free Quota** qui indique les appels couverts par le quota gratuit quotidien.

[Developer → Analysis](https://www.sandbase.ai/console/analytics) ajoute **Overview**, **Cost analysis** et
**Health diagnostics** pour les 7 ou 30 derniers jours UTC complets.

Pour la tarification publique et les contrats de coût des tâches, voir [Pricing and Usage](/guides/billing) et
[Get Task Cost](/api-reference/tasks/cost).