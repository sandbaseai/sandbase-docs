---
i18nSource: a10fbae3778d48b2
title: Биллинг и кредиты
description: Просматривайте баланс организации SandBase, покупайте кредиты через Stripe или Airwallex, настраивайте автопополнение, активируйте купоны и изучайте ограничения расходов по API-ключу.
---

# Биллинг и кредиты {#billing-and-credits}

Эта страница описывает управление биллингом в [SandBase Console](https://www.sandbase.ai/console). Тарифы и оптимизацию затрат см. в [Pricing](/guides/billing).

SandBase списывает оплату за поддерживаемые рабочие нагрузки с баланса организации. Текущие цены, предложения, платёжные провайдеры,
минимальные суммы пополнения и региональная доступность отображаются в Console и могут изменяться независимо от этого
руководства.

## Баланс {#balance}

Откройте [Developer → Billing](https://www.sandbase.ai/console/billing). Страница **Credits** показывает для активной организации:

| Item | Что это означает |
|------|---------------|
| **Available balance** | Готово к использованию в Models и APIs |
| **Credit limit** | Лимит расходов workspace |
| **Current level** | Уровень аккаунта, который задаёт его [concurrency](/guides/concurrency-limits) и почасовые [rate limits](/guides/rate-limiting) |

Тот же баланс отображается на карточке **Balance** в Console Dashboard и в заголовке сайта, когда вы вошли в систему.
Считайте Console источником истины для промоакций и условий оформления заказа; не автоматизируйте его внутренние сетевые
запросы.

## Купить кредиты {#buy-credits}

1. Откройте [Billing](https://www.sandbase.ai/console/billing) и убедитесь, что в **Credits go to** указано нужное вам workspace.
2. В разделе **Buy credits** выберите предустановленную сумму или введите **Custom amount** в USD. Минимальная сумма пополнения указана на странице.
3. Если доступно более одного **Payment provider**, выберите **Stripe** (глобальные карты и кошельки) или **Airwallex** (карты и локальные способы оплаты).
4. Проверьте **Pay**, **Bonus** и **Receive** в предварительном просмотре, затем выберите **Continue with Stripe** (или выбранного вами провайдера) и завершите размещённую страницу оплаты.
5. Подтвердите обновлённый баланс в **Credit transactions** перед запуском рабочей нагрузки, чувствительной к затратам.

SandBase никогда не хранит данные карты; страницу оплаты размещает провайдер.

### Бонус за первое пополнение {#first-top-up-bonus}

Когда у аккаунта и workspace ещё не было пополнений, в **Current offers** отображается бонус за первое пополнение. На странице указаны
процент бонуса и его максимальный размер. Один бонус применяется на аккаунт и на workspace, а при возврате средств бонус
возвращается пропорционально. Бонус отображается отдельной строкой в **Credit transactions**.

## Автопополнение {#auto-top-up}

**Auto Top-up** пополняет баланс с сохранённой карты, когда он опускается ниже порога. Сейчас это поддерживает только Stripe,
и управлять этим могут только владельцы workspace и администраторы.

1. В разделе **Payment cards** выберите **Add Card** и сохраните карту в Stripe.
2. Выберите **Turn on auto top-up**, затем задайте **When balance goes below**, **Top-up amount**, необязательный **Monthly limit** и карту.
3. Отметьте **I authorize these automatic charges** и подтвердите.

После достижения месячного лимита автопополнение останавливается до конца календарного месяца (UTC). Автоматические списания
отображаются в **Credit transactions** с каналом `Auto top-up · Stripe`.

## Погасить купон {#redeem-a-coupon}

Введите **Coupon code** в разделе **Redeem a coupon**, затем выберите **Redeem credit**. Купон применяется только к активному
workspace, поэтому сначала подтвердите выбранную организацию.

## Контроль расходов {#spending-controls}

| Control | Область действия | Поведение |
|---------|------------------|----------|
| Organization funding boundary | Вся org | Доступный баланс плюс любой настроенный credit limit; неоплаченный запрос может вернуть HTTP 402 |
| Key spending limit | На каждый API key | Необязательный лимит для каждого key, ограниченный балансом org |
| Auto top-up monthly limit | Вся org | Ограничивает автоматические списания за календарный месяц (UTC) |

Чтобы задать лимит расходов для каждого key, см. [API Keys](/getting-started/api-keys).

## Activities and Analysis {#activities-and-analysis}

[Developer → Activities](https://www.sandbase.ai/console/activities) имеет две вкладки:

- **Request History** содержит отдельные запросы с API key, model, status, latency и cost.
- **Usage** показывает количество запросов и cost за 7 или 30 дней, **Model APIs by Archived Spend** и **Billing Records**. В обеих таблицах есть **Export CSV**. Экспорт billing-records включает столбец **Free Quota**, который отмечает вызовы, покрытые ежедневной бесплатной квотой.

[Developer → Analysis](https://www.sandbase.ai/console/analytics) добавляет **Overview**, **Cost analysis** и
**Health diagnostics** за последние 7 или 30 полных дней UTC.

Для публичных цен и контрактов стоимости задач см. [Pricing and Usage](/guides/billing) и
[Get Task Cost](/api-reference/tasks/cost).