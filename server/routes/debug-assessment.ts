import { Router, Request, Response } from "express";
import { requireAuth, requireAdmin } from "../middleware/auth";
import { analyzeAssessmentReport } from "../utils/openai";

const router = Router();

// Debugging endpoint to directly test assessment analysis
router.post("/test-analysis", requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const { text } = req.body;
    
    if (!text || typeof text !== 'string' || text.length < 10) {
      return res.status(400).json({
        success: false,
        error: "Please provide valid text content (minimum 10 characters)"
      });
    }
    
    console.log(`Starting test analysis with text length: ${text.length} chars`);
    
    // Call the OpenAI analysis directly
    const result = await analyzeAssessmentReport(text);
    
    res.json({
      success: true,
      data: result,
      meta: {
        textLength: text.length,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error("Error in test analysis:", error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

export const debugAssessmentRouter = router;