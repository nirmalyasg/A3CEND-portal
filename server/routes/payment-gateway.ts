import { Router } from "express";
import Stripe from "stripe";

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error('Missing required Stripe secret: STRIPE_SECRET_KEY');
}

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2023-10-16",
});

const router = Router();

export { router as paymentGatewayRouter };
// Generate Stripe payment link for an invoice
router.post("/stripe/create-payment-link", async (req, res) => {
    console.log("Payment link request received from user:", req.user?.id);
    console.log("Request body:", req.body);
    
    if (!req.isAuthenticated()) {
      console.log("Authentication failed - user not authenticated");
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    try {
      const { invoiceId, invoiceNumber, amount, currency = "usd", description } = req.body;

      // Create a Stripe payment link
      const paymentLink = await stripe.paymentLinks.create({
        line_items: [{
          price_data: {
            currency: currency.toLowerCase(),
            product_data: {
              name: `Invoice ${invoiceNumber}`,
              description: description || `Payment for invoice ${invoiceNumber}`,
            },
            unit_amount: Math.round(amount), // amount should already be in cents
          },
          quantity: 1,
        }],
        metadata: {
          invoiceId: invoiceId.toString(),
          invoiceNumber,
        },
      });

      res.json({
        success: true,
        data: {
          paymentLink: paymentLink.url,
          linkId: paymentLink.id,
        }
      });
    } catch (error: any) {
      console.error("Stripe payment link creation error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to create payment link: " + error.message
      });
    }
  });

// Get payment link status
router.get("/stripe/payment-link/:linkId", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    try {
      const { linkId } = req.params;
      const paymentLink = await stripe.paymentLinks.retrieve(linkId);
      
      res.json({
        success: true,
        data: paymentLink
      });
    } catch (error: any) {
      console.error("Stripe payment link retrieval error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to retrieve payment link: " + error.message
      });
    }
  });

// Webhook handler for payment success
router.post("/stripe/webhook", async (req, res) => {
  // This would handle Stripe webhook events
  // For now, just acknowledge receipt
  res.json({ received: true });
});