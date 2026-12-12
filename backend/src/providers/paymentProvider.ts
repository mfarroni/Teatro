import crypto from 'node:crypto';
import Stripe from 'stripe';
import { env } from '../config/env.js';

const stripeClient = env.stripeSecretKey
  ? new Stripe(env.stripeSecretKey)
  : null;

export interface PaymentIntentResult {
  paymentIntentId: string;
  clientSecret: string;
  simulated: boolean;
}

export interface RefundResult {
  refundId: string;
  status: 'succeeded';
  simulated: boolean;
}

export const paymentProvider = {
  isSimulated: () => !stripeClient,

  async createPaymentIntent(params: {
    amountCents: number;
    orderCode: string;
    metadata?: Record<string, string>;
  }): Promise<PaymentIntentResult> {
    if (!stripeClient) {
      const id = `pi_sim_${crypto.randomBytes(8).toString('hex')}`;
      return {
        paymentIntentId: id,
        clientSecret: `${id}_secret_simulated`,
        simulated: true,
      };
    }

    const intent = await stripeClient.paymentIntents.create({
      amount: params.amountCents,
      currency: 'eur',
      metadata: {
        orderCode: params.orderCode,
        ...(params.metadata || {}),
      },
      automatic_payment_methods: { enabled: true },
    });

    return {
      paymentIntentId: intent.id,
      clientSecret: intent.client_secret || '',
      simulated: false,
    };
  },

  async verifyPaymentIntent(paymentIntentId: string): Promise<boolean> {
    if (!stripeClient) {
      return paymentIntentId.startsWith('pi_sim_');
    }
    const intent = await stripeClient.paymentIntents.retrieve(paymentIntentId);
    return intent.status === 'succeeded';
  },

  verifyWebhookSignature(rawBody: Buffer, signature: string) {
    if (!stripeClient || !env.stripeWebhookSecret) {
      throw new Error('Stripe webhook secret non configurato');
    }
    return stripeClient.webhooks.constructEvent(
      rawBody,
      signature,
      env.stripeWebhookSecret
    );
  },

  async refundPayment(paymentIntentId: string, amountCents: number): Promise<RefundResult> {
    if (!stripeClient) {
      return {
        refundId: `re_sim_${crypto.randomBytes(6).toString('hex')}`,
        status: 'succeeded',
        simulated: true,
      };
    }

    const refund = await stripeClient.refunds.create({
      payment_intent: paymentIntentId,
      amount: amountCents,
    });

    return {
      refundId: refund.id,
      status: 'succeeded',
      simulated: false,
    };
  },
};
