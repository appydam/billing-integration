/**
 * Stripe Billing Integration for New Pricing Tiers
 * 
 * Product IDs:
 * - Starter (Free): prod_U1zG29v3Mq08TL
 * - Professional: prod_U1zFg4Z08uaG5q
 * - Enterprise: prod_U1zGo9vcRCR5Iu
 * 
 * Price IDs:
 * - Professional Monthly ($49): price_1T3vHaLnPagJnuOlNjX9sVWL
 * - Professional Annual ($470): price_1T3vHrLnPagJnuOlmLOvaf83
 */

import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-11-20.acacia',
});

export const PRICING_TIERS = {
  starter: {
    productId: 'prod_U1zG29v3Mq08TL',
    name: 'Starter',
    features: ['5K events/month', '7-day data retention', 'Community support'],
    limits: {
      events: 5000,
      retentionDays: 7,
      seats: 1,
    }
  },
  professional: {
    productId: 'prod_U1zFg4Z08uaG5q',
    name: 'Professional',
    prices: {
      monthly: 'price_1T3vHaLnPagJnuOlNjX9sVWL',
      annual: 'price_1T3vHrLnPagJnuOlmLOvaf83',
    },
    features: [
      'Unlimited events',
      '90-day data retention',
      'Priority support',
      'Advanced analytics',
      'Team collaboration',
      'Custom integrations'
    ],
    limits: {
      events: -1, // unlimited
      retentionDays: 90,
      seats: 5,
    }
  },
  enterprise: {
    productId: 'prod_U1zGo9vcRCR5Iu',
    name: 'Enterprise',
    features: [
      'Unlimited everything',
      'Unlimited data retention',
      'Dedicated support',
      'SLA guarantees',
      'Advanced security (SSO, SAML)',
      'Custom contracts',
      'Volume discounts'
    ],
    limits: {
      events: -1,
      retentionDays: -1, // unlimited
      seats: -1, // unlimited
    }
  }
};

/**
 * Create a subscription for a customer
 */
export async function createSubscription(params: {
  customerId: string;
  priceId: string;
  trialDays?: number;
}) {
  const { customerId, priceId, trialDays = 14 } = params;

  const subscription = await stripe.subscriptions.create({
    customer: customerId,
    items: [{ price: priceId }],
    trial_period_days: trialDays,
    payment_behavior: 'default_incomplete',
    payment_settings: { save_default_payment_method: 'on_subscription' },
    expand: ['latest_invoice.payment_intent'],
  });

  return subscription;
}

/**
 * Upgrade/downgrade subscription with proration
 */
export async function changeSubscriptionPlan(params: {
  subscriptionId: string;
  newPriceId: string;
  prorationBehavior?: 'create_prorations' | 'none' | 'always_invoice';
}) {
  const { subscriptionId, newPriceId, prorationBehavior = 'create_prorations' } = params;

  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  const currentItem = subscription.items.data[0];

  const updatedSubscription = await stripe.subscriptions.update(subscriptionId, {
    items: [{
      id: currentItem.id,
      price: newPriceId,
    }],
    proration_behavior: prorationBehavior,
  });

  return updatedSubscription;
}

/**
 * Cancel subscription at period end
 */
export async function cancelSubscription(subscriptionId: string, immediate = false) {
  if (immediate) {
    return await stripe.subscriptions.cancel(subscriptionId);
  }
  
  return await stripe.subscriptions.update(subscriptionId, {
    cancel_at_period_end: true,
  });
}

/**
 * Get customer's current plan limits
 */
export async function getCustomerPlanLimits(customerId: string) {
  const subscriptions = await stripe.subscriptions.list({
    customer: customerId,
    status: 'active',
    limit: 1,
  });

  if (subscriptions.data.length === 0) {
    return PRICING_TIERS.starter.limits; // Default to free tier
  }

  const subscription = subscriptions.data[0];
  const productId = subscription.items.data[0].price.product as string;

  // Find tier by product ID
  const tier = Object.values(PRICING_TIERS).find(t => t.productId === productId);
  return tier?.limits || PRICING_TIERS.starter.limits;
}

/**
 * Create Stripe customer with metadata
 */
export async function createCustomer(params: {
  email: string;
  name?: string;
  metadata?: Record<string, string>;
}) {
  return await stripe.customers.create({
    email: params.email,
    name: params.name,
    metadata: {
      ...params.metadata,
      created_at: new Date().toISOString(),
    },
  });
}

export default stripe;
