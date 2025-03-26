import { Router, Request, Response } from "express";
import { requireAuth, requireAdmin } from "../middleware/auth";
import { analyzeAssessmentReport } from "../utils/openai";
import { isOpenAIConfigured, testOpenAIAccess } from "../utils/openai-client";

const router = Router();

// Debugging endpoint to test OpenAI configuration
router.get("/test-openai", requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    console.log("Testing OpenAI API access...");
    
    // Check if OpenAI is configured
    if (!isOpenAIConfigured()) {
      console.warn("OpenAI API key is not configured");
      return res.json({
        success: false,
        configured: false,
        message: "OpenAI API key is not configured"
      });
    }
    
    // Test direct API access
    const testResult = await testOpenAIAccess();
    console.log("OpenAI test result:", testResult);
    
    return res.json({
      success: testResult.success,
      configured: true,
      message: testResult.message
    });
  } catch (error) {
    console.error("Error testing OpenAI:", error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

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
    
    // Check if OpenAI is configured first
    if (!isOpenAIConfigured()) {
      return res.status(500).json({
        success: false,
        error: "OpenAI API key is not configured"
      });
    }
    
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