# Stripe Billing Integration

## Overview
Billing integration for 3-tier pricing structure.

## Pricing Tiers

### Starter (Free)
- **Product ID:** `prod_U1zG29v3Mq08TL`
- **Features:** 5K events/month, 7-day retention, 1 seat
- **Price:** Free

### Professional
- **Product ID:** `prod_U1zFg4Z08uaG5q`
- **Monthly:** `price_1T3vHaLnPagJnuOlNjX9sVWL` ($49/month)
- **Annual:** `price_1T3vHrLnPagJnuOlmLOvaf83` ($470/year, ~$39/month)
- **Features:** Unlimited events, 90-day retention, 5 seats, priority support
- **Trial:** 14 days

### Enterprise
- **Product ID:** `prod_U1zGo9vcRCR5Iu`
- **Price:** Custom (contact sales)
- **Features:** Unlimited everything, dedicated support, SLA, SSO/SAML

## Integration Guide

### 1. Environment Setup
```bash
npm install stripe
```

```env
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
```

### 2. Create Subscription
```typescript
import { createSubscription, PRICING_TIERS } from './stripe-billing';

const subscription = await createSubscription({
  customerId: 'cus_xxx',
  priceId: PRICING_TIERS.professional.prices.monthly,
  trialDays: 14
});
```

### 3. Upgrade/Downgrade
```typescript
import { changeSubscriptionPlan } from './stripe-billing';

await changeSubscriptionPlan({
  subscriptionId: 'sub_xxx',
  newPriceId: PRICING_TIERS.professional.prices.annual,
  prorationBehavior: 'create_prorations'
});
```

### 4. Proration Behavior
- **create_prorations** (default): Pro-rate and credit/charge difference
- **none**: No proration, changes take effect at next billing cycle
- **always_invoice**: Always create invoice immediately

### 5. Plan Limits Enforcement
```typescript
import { getCustomerPlanLimits } from './stripe-billing';

const limits = await getCustomerPlanLimits('cus_xxx');
if (currentUsage.events >= limits.events && limits.events !== -1) {
  throw new Error('Event limit exceeded. Upgrade to continue.');
}
```

## Webhook Handling

Key events to handle:
- `customer.subscription.created` - New subscription
- `customer.subscription.updated` - Plan change, proration
- `customer.subscription.deleted` - Cancellation
- `invoice.payment_succeeded` - Successful payment
- `invoice.payment_failed` - Payment failure

## Testing

Use Stripe test mode and test cards:
- Success: `4242 4242 4242 4242`
- Declined: `4000 0000 0000 0002`

## Migration Notes

See `customer-migration-tracker` Google Sheet for customer-by-customer migration plan.

## QA Test Cases

See Jira tickets (tagged `pricing-qa`) for comprehensive edge case testing.
