import { Router, Request, Response } from "express";
import { generateJitsiToken, analyzeJwtToken } from "../utils/jitsiToken";
import dotenv from "dotenv";

dotenv.config();
const router = Router();

// Simple debug endpoint to check server is available
router.get("/health", (_req: Request, res: Response) => {
  return res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    message: "Jitsi API endpoint is working",
  });
});

// Debug endpoint to verify our JWT algorithms are correctly configured
router.get("/validate-jwt-config", (_req: Request, res: Response) => {
  try {
    // Get the Jitsi App ID and JWT private key from environment variables
    const appId = process.env.VITE_JAAS_APP_ID;
    const privateKey = process.env.JAAS_PRIVATE_KEY;

    if (!appId || !privateKey) {
      return res.status(500).json({
        success: false,
        error: "Jitsi configuration missing",
      });
    }

    // Check if the private key appears to be in the correct format for RS256
    const isRsaPrivateKey =
      privateKey.includes("BEGIN RSA PRIVATE KEY") ||
      privateKey.includes("BEGIN PRIVATE KEY");

    // Generate a test token
    const testRoomName = `test-room-${Date.now()}`;
    const testUserName = "JWT Configuration Test";

    // Try to generate a token
    let token;
    let tokenError = null;
    try {
      token = generateJitsiToken(
        appId,
        privateKey,
        testRoomName,
        testUserName,
        undefined,
        true,
      );
    } catch (error) {
      tokenError = error;
    }

    return res.json({
      success: !!token,
      timestamp: new Date().toISOString(),
      configStatus: {
        hasAppId: !!appId,
        hasPrivateKey: !!privateKey,
        privateKeyFormat: isRsaPrivateKey ? "RSA PEM" : "Unknown/Invalid",
        tokenGenerated: !!token,
        tokenGenerationError: tokenError
          ? tokenError instanceof Error
            ? tokenError.message
            : String(tokenError)
          : null,
      },
      tokenAnalysis: token ? analyzeJwtToken(token) : null,
    });
  } catch (error) {
    console.error("Error in validate-jwt-config endpoint:", error);
    return res.status(500).json({
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Unknown error validating JWT config",
    });
  }
});

// Generate a JWT token for Jitsi meetings
router.post("/generate-token", (req: Request, res: Response) => {
  try {
    const { roomName, displayName, isHost = false, email } = req.body;
  
    if (!roomName || !displayName) {
      return res.status(400).json({
        success: false,
        error:
          "Missing required parameters: roomName and displayName are required",
      });
    }

    const userId = req.user?.id;
     // Get the Jitsi App ID and JWT private key from environment variables
    const appId = process.env.VITE_JAAS_APP_ID;
    const privateKey = process.env.JAAS_PRIVATE_KEY;
 
    if (!appId || !privateKey) {
      console.error(
        "Jitsi configuration missing. Environment variables not set properly.",
      );
      return res.status(500).json({
        success: false,
        error:
          "Jitsi configuration missing. Please set VITE_JAAS_APP_ID and VITE_JAAS_PRIVATE_KEY environment variables.",
      });
    }

    try {
      // Log details about the token generation parameters
      console.log("Token generation parameters:");
      console.log("- Room name:", roomName);
      console.log("- Display name:", displayName);
      console.log("- Is host:", isHost);
      console.log("- App ID length:", appId.length);
      console.log("- App ID prefix:", appId.substring(0, 15) + "...");
      console.log("- Private key length:", privateKey.length);

      // Generate the JWT token
      const token = generateJitsiToken(
        appId,
        privateKey,
        roomName,
        displayName,
        email,
        isHost,
        86400,
        userId
      );

      // Log success with minimal details
      console.log(
        `Successfully generated Jitsi token for room: ${roomName}, user: ${displayName}`,
      );
      console.log(
        `Token length: ${token.length}, prefix: ${token.substring(0, 15)}...`,
      );

      // Analyze token and log its structure (but not the full token)
      const analysis = analyzeJwtToken(token);
      console.log("Token structure:", JSON.stringify(analysis, null, 2));

      return res.json({
        success: true,
        token,
        appId,
        // Include tokenInfo to help with debugging client-side
        tokenInfo: {
          length: token.length,
          prefix: token.substring(0, 15) + "...",
          parsed: analysis,
        },
      });
    } catch (tokenError) {
      console.error("Error in token generation function:", tokenError);
      return res.status(500).json({
        success: false,
        error:
          tokenError instanceof Error
            ? tokenError.message
            : "Failed to generate secure token",
      });
    }
  } catch (error) {
    console.error("Error generating Jitsi token:", error);
    return res.status(500).json({
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Unknown error generating token",
    });
  }
});

// Debug endpoint to analyze an existing token
router.post("/analyze-token", (req: Request, res: Response) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({
        success: false,
        error: "Missing token parameter",
      });
    }

    const analysis = analyzeJwtToken(token);
    return res.json({
      success: true,
      analysis,
    });
  } catch (error) {
    console.error("Error analyzing Jitsi token:", error);
    return res.status(500).json({
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Unknown error analyzing token",
    });
  }
});

// JaaS connection test endpoint
router.get("/test-config", (req: Request, res: Response) => {
  try {
    const appId = process.env.VITE_JAAS_APP_ID;
    const privateKey = process.env.JAAS_PRIVATE_KEY;

    // Check if configuration exists
    const hasAppId = !!appId;
    const hasPrivateKey = !!privateKey;

    // Check format of private key (should start with -----BEGIN RSA PRIVATE KEY-----)
    const isValidPrivateKeyFormat =
      hasPrivateKey &&
      (privateKey?.includes("BEGIN RSA PRIVATE KEY") ||
        privateKey?.includes("BEGIN PRIVATE KEY"));

    // Create a test token to verify configuration
    let testToken = null;
    let testTokenAnalysis = null;
    let configIssues = [];

    if (hasAppId && hasPrivateKey) {
      try {
        // Generate a test token with a deterministic room name
        testToken = generateJitsiToken(
          appId!,
          privateKey!,
          "test-connection-room",
          "Test User",
          undefined,
          false,
        );

        // Analyze the test token
        testTokenAnalysis = analyzeJwtToken(testToken);

        // Check for specific issues
        if (!testTokenAnalysis.validity.isFullyValid) {
          if (!testTokenAnalysis.criticalChecks.headerKidMatchesSub) {
            configIssues.push(
              "Token KID in header does not match SUB in payload",
            );
          }
          if (!testTokenAnalysis.criticalChecks.issIsChat) {
            configIssues.push('Token ISS value is not set to "chat"');
          }
          if (!testTokenAnalysis.criticalChecks.subIsAppId) {
            configIssues.push("Token SUB does not contain a valid app ID");
          }
          if (!testTokenAnalysis.criticalChecks.audienceIsJitsi) {
            configIssues.push('Token AUD is not set to "jitsi"');
          }
        }
      } catch (tokenError) {
        configIssues.push(
          `Token generation failed: ${tokenError instanceof Error ? tokenError.message : "Unknown error"}`,
        );
      }
    }

    return res.json({
      success: true,
      config: {
        hasAppId,
        hasPrivateKey,
        isValidPrivateKeyFormat,
        appIdPreview: hasAppId ? `${appId?.substring(0, 15)}...` : null,
        testTokenValid: testTokenAnalysis?.validity?.isFullyValid || false,
        configIssues: configIssues.length > 0 ? configIssues : null,
        testTokenAnalysis: testTokenAnalysis || null,
      },
    });
  } catch (error) {
    console.error("Error checking Jitsi configuration:", error);
    return res.status(500).json({
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Unknown error checking Jitsi configuration",
    });
  }
});

export default router;
