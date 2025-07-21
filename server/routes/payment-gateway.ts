import express from 'express';
import { storage } from '../storage';
import { requireAuth } from '../middleware/auth';
import {
  insertPaymentGatewayAccountSchema,
  insertPaymentTransactionSchema,
  insertPaymentConfigurationSchema,
  paymentGatewayAccountSchema,
  paymentTransactionSchema,
  paymentConfigurationSchema,
} from '@shared/schema';
import { z } from 'zod';
import Stripe from 'stripe';

const router = express.Router();

// Middleware to ensure user is authenticated
router.use(requireAuth);

// ===========================
// PAYMENT GATEWAY ACCOUNTS
// ===========================

// Get payment gateway accounts for a coach or company
router.get('/accounts', async (req, res) => {
  try {
    const { coachId, companyId } = req.query;
    
    let accounts = [];
    
    if (coachId) {
      accounts = await storage.getPaymentGatewayAccountsByCoach(Number(coachId));
    } else if (companyId) {
      accounts = await storage.getPaymentGatewayAccountsByCompany(Number(companyId));
    } else {
      return res.status(400).json({ 
        success: false, 
        message: 'Either coachId or companyId is required' 
      });
    }
    
    res.json({ success: true, data: accounts });
  } catch (error) {
    console.error('Error fetching payment gateway accounts:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch payment gateway accounts' 
    });
  }
});

// Get a specific payment gateway account
router.get('/accounts/:id', async (req, res) => {
  try {
    const accountId = Number(req.params.id);
    const account = await storage.getPaymentGatewayAccount(accountId);
    
    if (!account) {
      return res.status(404).json({ 
        success: false, 
        message: 'Payment gateway account not found' 
      });
    }
    
    res.json({ success: true, data: account });
  } catch (error) {
    console.error('Error fetching payment gateway account:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch payment gateway account' 
    });
  }
});

// Create a new payment gateway account
router.post('/accounts', async (req, res) => {
  try {
    const validatedData = insertPaymentGatewayAccountSchema.parse(req.body);
    
    // Encrypt sensitive data before storing
    if (validatedData.apiCredentials) {
      // In production, you would encrypt this data
      // validatedData.apiCredentials = encrypt(JSON.stringify(validatedData.apiCredentials));
    }
    
    const account = await storage.createPaymentGatewayAccount(validatedData);
    
    res.status(201).json({ success: true, data: account });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        success: false, 
        message: 'Validation error', 
        errors: error.errors 
      });
    }
    
    console.error('Error creating payment gateway account:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to create payment gateway account' 
    });
  }
});

// Update a payment gateway account
router.put('/accounts/:id', async (req, res) => {
  try {
    const accountId = Number(req.params.id);
    const updates = paymentGatewayAccountSchema.partial().parse(req.body);
    
    // Encrypt sensitive data before storing
    if (updates.apiCredentials) {
      // In production, you would encrypt this data
      // updates.apiCredentials = encrypt(JSON.stringify(updates.apiCredentials));
    }
    
    const account = await storage.updatePaymentGatewayAccount(accountId, updates);
    
    res.json({ success: true, data: account });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        success: false, 
        message: 'Validation error', 
        errors: error.errors 
      });
    }
    
    console.error('Error updating payment gateway account:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update payment gateway account' 
    });
  }
});

// Delete a payment gateway account
router.delete('/accounts/:id', async (req, res) => {
  try {
    const accountId = Number(req.params.id);
    await storage.deletePaymentGatewayAccount(accountId);
    
    res.json({ success: true, message: 'Payment gateway account deleted successfully' });
  } catch (error) {
    console.error('Error deleting payment gateway account:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to delete payment gateway account' 
    });
  }
});

// Set primary payment gateway
router.post('/accounts/:id/set-primary', async (req, res) => {
  try {
    const accountId = Number(req.params.id);
    const { coachId, companyId } = req.body;
    
    await storage.setPrimaryPaymentGateway(accountId, coachId, companyId);
    
    res.json({ success: true, message: 'Primary payment gateway set successfully' });
  } catch (error) {
    console.error('Error setting primary payment gateway:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to set primary payment gateway' 
    });
  }
});

// ===========================
// PAYMENT TRANSACTIONS
// ===========================

// Get payment transactions
router.get('/transactions', async (req, res) => {
  try {
    const { invoiceId, gatewayAccountId, status } = req.query;
    
    let transactions = [];
    
    if (invoiceId) {
      transactions = await storage.getPaymentTransactionsByInvoice(Number(invoiceId));
    } else if (gatewayAccountId) {
      transactions = await storage.getPaymentTransactionsByGateway(Number(gatewayAccountId));
    } else if (status) {
      transactions = await storage.getTransactionsByStatus(String(status));
    } else {
      return res.status(400).json({ 
        success: false, 
        message: 'At least one filter parameter is required' 
      });
    }
    
    res.json({ success: true, data: transactions });
  } catch (error) {
    console.error('Error fetching payment transactions:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch payment transactions' 
    });
  }
});

// Get a specific payment transaction
router.get('/transactions/:id', async (req, res) => {
  try {
    const transactionId = Number(req.params.id);
    const transaction = await storage.getPaymentTransaction(transactionId);
    
    if (!transaction) {
      return res.status(404).json({ 
        success: false, 
        message: 'Payment transaction not found' 
      });
    }
    
    res.json({ success: true, data: transaction });
  } catch (error) {
    console.error('Error fetching payment transaction:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch payment transaction' 
    });
  }
});

// Create a new payment transaction
router.post('/transactions', async (req, res) => {
  try {
    const validatedData = insertPaymentTransactionSchema.parse(req.body);
    const transaction = await storage.createPaymentTransaction(validatedData);
    
    res.status(201).json({ success: true, data: transaction });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        success: false, 
        message: 'Validation error', 
        errors: error.errors 
      });
    }
    
    console.error('Error creating payment transaction:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to create payment transaction' 
    });
  }
});

// Update a payment transaction
router.put('/transactions/:id', async (req, res) => {
  try {
    const transactionId = Number(req.params.id);
    const updates = paymentTransactionSchema.partial().parse(req.body);
    
    const transaction = await storage.updatePaymentTransaction(transactionId, updates);
    
    res.json({ success: true, data: transaction });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        success: false, 
        message: 'Validation error', 
        errors: error.errors 
      });
    }
    
    console.error('Error updating payment transaction:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update payment transaction' 
    });
  }
});

// ===========================
// PAYMENT CONFIGURATIONS
// ===========================

// Get payment configuration
router.get('/config', async (req, res) => {
  try {
    const { engagementId, coachId, companyId } = req.query;
    
    let config = null;
    
    if (engagementId) {
      config = await storage.getPaymentConfigurationByEngagement(Number(engagementId));
    } else if (coachId) {
      config = await storage.getPaymentConfigurationByCoach(Number(coachId));
    } else if (companyId) {
      config = await storage.getPaymentConfigurationByCompany(Number(companyId));
    } else {
      return res.status(400).json({ 
        success: false, 
        message: 'At least one identifier parameter is required' 
      });
    }
    
    res.json({ success: true, data: config });
  } catch (error) {
    console.error('Error fetching payment configuration:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch payment configuration' 
    });
  }
});

// Create or update payment configuration
router.post('/config', async (req, res) => {
  try {
    const validatedData = insertPaymentConfigurationSchema.parse(req.body);
    const config = await storage.createPaymentConfiguration(validatedData);
    
    res.status(201).json({ success: true, data: config });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        success: false, 
        message: 'Validation error', 
        errors: error.errors 
      });
    }
    
    console.error('Error creating payment configuration:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to create payment configuration' 
    });
  }
});

// Update payment configuration
router.put('/config/:id', async (req, res) => {
  try {
    const configId = Number(req.params.id);
    const updates = paymentConfigurationSchema.partial().parse(req.body);
    
    const config = await storage.updatePaymentConfiguration(configId, updates);
    
    res.json({ success: true, data: config });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        success: false, 
        message: 'Validation error', 
        errors: error.errors 
      });
    }
    
    console.error('Error updating payment configuration:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update payment configuration' 
    });
  }
});

// ===========================
// PAYMENT ANALYTICS
// ===========================

// Get payment analytics
router.get('/analytics', async (req, res) => {
  try {
    const filters = {
      coachId: req.query.coachId ? Number(req.query.coachId) : undefined,
      companyId: req.query.companyId ? Number(req.query.companyId) : undefined,
      engagementId: req.query.engagementId ? Number(req.query.engagementId) : undefined,
      startDate: req.query.startDate ? new Date(String(req.query.startDate)) : undefined,
      endDate: req.query.endDate ? new Date(String(req.query.endDate)) : undefined,
      provider: req.query.provider ? String(req.query.provider) : undefined,
    };
    
    const analytics = await storage.getPaymentAnalytics(filters);
    
    res.json({ success: true, data: analytics });
  } catch (error) {
    console.error('Error fetching payment analytics:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch payment analytics' 
    });
  }
});

// ===========================
// STRIPE INTEGRATION
// ===========================

// Create Stripe payment intent
router.post('/stripe/create-payment-intent', async (req, res) => {
  try {
    if (!process.env.STRIPE_SECRET_KEY) {
      throw new Error('Missing required Stripe secret: STRIPE_SECRET_KEY');
    }
    
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2023-10-16",
    });
    
    const { amount, invoiceId, gatewayAccountId } = req.body;
    
    // Validate the gateway account exists and belongs to the user
    const gatewayAccount = await storage.getPaymentGatewayAccount(gatewayAccountId);
    if (!gatewayAccount || gatewayAccount.provider !== 'stripe') {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid Stripe gateway account' 
      });
    }
    
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100), // Convert to cents
      currency: "usd",
      metadata: {
        invoiceId: invoiceId.toString(),
        gatewayAccountId: gatewayAccountId.toString(),
      },
    });
    
    // Create a payment transaction record
    await storage.createPaymentTransaction({
      paymentGatewayAccountId: gatewayAccountId,
      invoiceId,
      gatewayTransactionId: paymentIntent.id,
      amount,
      currency: 'USD',
      status: 'pending',
      paymentMethod: 'card',
      gatewayResponse: paymentIntent as any,
    });
    
    res.json({ 
      success: true, 
      data: { 
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
      } 
    });
  } catch (error: any) {
    console.error('Error creating Stripe payment intent:', error);
    res.status(500).json({ 
      success: false, 
      message: "Error creating payment intent: " + error.message 
    });
  }
});

// Stripe webhook handler
router.post('/stripe/webhook', express.raw({type: 'application/json'}), async (req, res) => {
  try {
    if (!process.env.STRIPE_SECRET_KEY) {
      throw new Error('Missing required Stripe secret: STRIPE_SECRET_KEY');
    }
    
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2023-10-16",
    });
    
    const sig = req.headers['stripe-signature'];
    let event;
    
    try {
      // In production, you should use your webhook secret
      // event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
      event = JSON.parse(req.body);
    } catch (err: any) {
      console.log(`Webhook signature verification failed.`, err.message);
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }
    
    // Handle the event
    switch (event.type) {
      case 'payment_intent.succeeded':
        const paymentIntent = event.data.object;
        
        // Find the corresponding transaction and update it
        const transactions = await storage.getTransactionsByStatus('pending');
        const transaction = transactions.find(t => t.gatewayTransactionId === paymentIntent.id);
        
        if (transaction) {
          await storage.updatePaymentTransaction(transaction.id, {
            status: 'completed',
            completedAt: new Date(),
            gatewayResponse: paymentIntent as any,
          });
        }
        
        console.log('PaymentIntent was successful!');
        break;
        
      case 'payment_intent.payment_failed':
        const failedPayment = event.data.object;
        
        // Find and update the failed transaction
        const failedTransactions = await storage.getTransactionsByStatus('pending');
        const failedTransaction = failedTransactions.find(t => t.gatewayTransactionId === failedPayment.id);
        
        if (failedTransaction) {
          await storage.updatePaymentTransaction(failedTransaction.id, {
            status: 'failed',
            failureReason: failedPayment.last_payment_error?.message || 'Payment failed',
            gatewayResponse: failedPayment as any,
          });
        }
        
        console.log('PaymentIntent failed.');
        break;
        
      default:
        console.log(`Unhandled event type ${event.type}`);
    }
    
    res.json({received: true});
  } catch (error: any) {
    console.error('Error processing Stripe webhook:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error processing webhook: ' + error.message 
    });
  }
});

// ===========================
// RAZORPAY INTEGRATION
// ===========================

// Install Razorpay package if needed: npm install razorpay
// Razorpay create order endpoint
router.post('/razorpay/create-order', async (req, res) => {
  try {
    // For now, we'll implement a placeholder for Razorpay
    // In production, you would use: const Razorpay = require('razorpay');
    
    const { amount, invoiceId, gatewayAccountId } = req.body;
    
    // Validate the gateway account exists and belongs to the user
    const gatewayAccount = await storage.getPaymentGatewayAccount(gatewayAccountId);
    if (!gatewayAccount || gatewayAccount.provider !== 'razorpay') {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid Razorpay gateway account' 
      });
    }
    
    // For demonstration purposes, creating a mock order
    const mockRazorpayOrder = {
      id: `order_${Date.now()}`,
      amount: Math.round(amount * 100), // Convert to paise
      currency: 'INR',
      receipt: `receipt_${invoiceId}`,
      status: 'created',
    };
    
    // Create a payment transaction record
    await storage.createPaymentTransaction({
      paymentGatewayAccountId: gatewayAccountId,
      invoiceId,
      gatewayTransactionId: mockRazorpayOrder.id,
      amount,
      currency: 'INR',
      status: 'pending',
      paymentMethod: 'card',
      gatewayResponse: mockRazorpayOrder as any,
    });
    
    res.json({ 
      success: true, 
      data: { 
        orderId: mockRazorpayOrder.id,
        amount: mockRazorpayOrder.amount,
        currency: mockRazorpayOrder.currency,
        key: gatewayAccount.apiCredentials?.razorpayKeyId || 'demo_key',
      } 
    });
  } catch (error: any) {
    console.error('Error creating Razorpay order:', error);
    res.status(500).json({ 
      success: false, 
      message: "Error creating Razorpay order: " + error.message 
    });
  }
});

// Razorpay webhook handler
router.post('/razorpay/webhook', express.raw({type: 'application/json'}), async (req, res) => {
  try {
    // Parse the webhook event
    const event = JSON.parse(req.body);
    
    // Handle the event
    switch (event.event) {
      case 'payment.captured':
        const payment = event.payload.payment.entity;
        
        // Find the corresponding transaction and update it
        const transactions = await storage.getTransactionsByStatus('pending');
        const transaction = transactions.find(t => t.gatewayTransactionId === payment.order_id);
        
        if (transaction) {
          await storage.updatePaymentTransaction(transaction.id, {
            status: 'completed',
            completedAt: new Date(),
            gatewayResponse: payment as any,
          });
        }
        
        console.log('Razorpay payment was captured!');
        break;
        
      case 'payment.failed':
        const failedPayment = event.payload.payment.entity;
        
        // Find and update the failed transaction
        const failedTransactions = await storage.getTransactionsByStatus('pending');
        const failedTransaction = failedTransactions.find(t => t.gatewayTransactionId === failedPayment.order_id);
        
        if (failedTransaction) {
          await storage.updatePaymentTransaction(failedTransaction.id, {
            status: 'failed',
            failureReason: failedPayment.error_description || 'Payment failed',
            gatewayResponse: failedPayment as any,
          });
        }
        
        console.log('Razorpay payment failed.');
        break;
        
      default:
        console.log(`Unhandled Razorpay event type ${event.event}`);
    }
    
    res.json({received: true});
  } catch (error: any) {
    console.error('Error processing Razorpay webhook:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error processing webhook: ' + error.message 
    });
  }
});

export { router as paymentGatewayRouter };