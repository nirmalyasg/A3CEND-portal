import { Router } from "express";
import { storage } from "../storage";
import { requireAuth } from "../middleware/auth";
import { z } from "zod";

const router = Router();

// Get user's currency preference
router.get("/", requireAuth, async (req, res) => {
  try {
    const userId = req.session.userId!;
    const userType = req.query.userType as string || req.session.userType || "learner";
    
    const preference = await storage.getCurrencyPreference(userId, userType);
    
    res.json({
      success: true,
      data: preference || {
        userId,
        userType,
        preferredCurrency: "USD", // Default currency
      },
    });
  } catch (error) {
    console.error("Error getting currency preference:", error);
    res.status(500).json({
      success: false,
      error: "Failed to get currency preference",
    });
  }
});

// Update user's currency preference
router.put("/", requireAuth, async (req, res) => {
  try {
    const updateSchema = z.object({
      currency: z.enum(["USD", "EUR", "GBP", "INR", "JPY", "CAD", "AUD", "SGD"]),
      userType: z.enum(["coach", "coaching_company", "admin", "learner"]).optional(),
    });

    const validation = updateSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        error: "Invalid request data",
        details: validation.error.errors,
      });
    }

    const { currency, userType } = validation.data;
    const userId = req.session.userId!;
    const effectiveUserType = userType || req.session.userType || "learner";

    const preference = await storage.updateCurrencyPreference(
      userId,
      effectiveUserType,
      currency
    );

    res.json({
      success: true,
      data: preference,
      message: `Currency preference updated to ${currency}`,
    });
  } catch (error) {
    console.error("Error updating currency preference:", error);
    res.status(500).json({
      success: false,
      error: "Failed to update currency preference",
    });
  }
});

// Delete user's currency preference (revert to default)
router.delete("/", requireAuth, async (req, res) => {
  try {
    const userId = req.session.userId!;
    const userType = req.query.userType as string || req.session.userType || "learner";

    await storage.deleteCurrencyPreference(userId, userType);

    res.json({
      success: true,
      message: "Currency preference reset to default",
    });
  } catch (error) {
    console.error("Error deleting currency preference:", error);
    res.status(500).json({
      success: false,
      error: "Failed to delete currency preference",
    });
  }
});

export default router;