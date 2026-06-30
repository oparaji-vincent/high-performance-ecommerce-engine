import express from 'express';
import Stripe from 'stripe';
import pool from '../config/database.js';
import dotenv from 'dotenv';

dotenv.config();

const router = express.Router();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// Create payment intent
router.post('/create-intent', async (req, res, next) => {
  try {
    const { order_id, amount, currency = 'usd' } = req.body;

    if (!order_id || !amount) {
      return res.status(400).json({ error: 'order_id and amount are required' });
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100), // Convert to cents
      currency,
      metadata: { order_id },
    });

    // Update order with payment intent ID
    await pool.query(
      'UPDATE orders SET payment_intent_id = $1 WHERE id = $2',
      [paymentIntent.id, order_id]
    );

    res.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
    });
  } catch (error) {
    next(error);
  }
});

// Confirm payment
router.post('/confirm', async (req, res, next) => {
  try {
    const { payment_intent_id, order_id } = req.body;

    if (!payment_intent_id || !order_id) {
      return res.status(400).json({ error: 'payment_intent_id and order_id are required' });
    }

    const paymentIntent = await stripe.paymentIntents.retrieve(payment_intent_id);

    if (paymentIntent.status === 'succeeded') {
      // Update order status
      await pool.query(
        'UPDATE orders SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        ['completed', order_id]
      );

      res.json({
        success: true,
        message: 'Payment successful',
        status: paymentIntent.status,
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Payment not completed',
        status: paymentIntent.status,
      });
    }
  } catch (error) {
    next(error);
  }
});

// Webhook for Stripe events
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res, next) => {
  try {
    const sig = req.headers['stripe-signature'];
    const event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );

    switch (event.type) {
      case 'payment_intent.succeeded':
        const paymentIntent = event.data.object;
        const { order_id } = paymentIntent.metadata;
        await pool.query(
          'UPDATE orders SET status = $1 WHERE id = $2',
          ['completed', order_id]
        );
        console.log(`✅ Payment succeeded for order ${order_id}`);
        break;

      case 'payment_intent.payment_failed':
        const failedIntent = event.data.object;
        const { order_id: failedOrderId } = failedIntent.metadata;
        await pool.query(
          'UPDATE orders SET status = $1 WHERE id = $2',
          ['failed', failedOrderId]
        );
        console.log(`❌ Payment failed for order ${failedOrderId}`);
        break;
    }

    res.json({ received: true });
  } catch (error) {
    next(error);
  }
});

export default router;
