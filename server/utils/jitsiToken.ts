import jwt from "jsonwebtoken";
import dotenv from "dotenv";

dotenv.config();
interface JitsiTokenPayload {
  aud: string;
  iss: string;
  sub: string;
  room: string;
  exp?: number;
  nbf?: number;
  context: {
    user: {
      name: string;
      email?: string;
      id?: string;
      avatar?: string;
      moderator?: string; // JaaS requires this to be string "true"/"false"
    };
    features?: {
      livestreaming?: string; // JaaS requires these to be string "true"/"false"
      recording?: string;
      transcription?: string;
      outbound_call?: string;
    };
    room?: {
      regex?: boolean;
    };
  };
}

// Define JitsiJwtHeader to extend the standard JwtHeader with kid
interface JitsiJwtHeader {
  alg: string;
  typ: string;
  kid: string;
}

/**
 * Generate a JWT token for Jitsi as a Service (JaaS)
 * Based on the official Jitsi JaaS documentation
 *
 * @param appId - The Jitsi App ID (e.g., vpaas-magic-cookie-...)
 * @param privateKey - The JWT secret key (password or private key)
 * @param roomName - The name of the meeting room
 * @param userName - The display name of the participant
 * @param userEmail - Optional email of the participant
 * @param isModerator - Whether the user is a moderator/host
 * @param expiresIn - Token expiration time in seconds (default: 24 hours)
 * @returns The signed JWT token
 */
export function generateJitsiToken(
  appId: string,
  privateKey: string,
  roomName: string,
  userName: string,
  userEmail?: string,
  isModerator: boolean = false,
  expiresIn: number = 86400, // 24 hours
  userId?: number
): string {
  if (!appId || !privateKey) {
    throw new Error("Missing Jitsi App ID or Private Key");
  }

   // Current time in seconds
  const now = Math.floor(Date.now() / 1000);

  // CRITICAL: Extract EXACTLY the app ID part in the correct format
  // According to Jitsi docs, the "kid" in header MUST match the "sub" claim EXACTLY

  // Start with clean input (no whitespace, etc.)
  // let appIdOnly = appId.trim().replace(/\s+/g, '').replace(/["']/g, '');
  let appIdOnly = appId.trim().replace(/\s+/g, "").replace(/["']/g, "");

  // If the app ID includes a domain part (e.g., "vpaas-magic-cookie-xxxx/domain.com"),
  // we must extract only the first part for both kid and sub
  if (appIdOnly.includes("/")) {
    appIdOnly = appIdOnly.split("/")[0].trim();
  }

  // Verify that the app ID starts with the expected prefix
  if (!appIdOnly.startsWith("vpaas-magic-cookie-")) {
    console.warn(
      'WARNING: App ID may be invalid - does not start with "vpaas-magic-cookie-"',
    );
  }

  // Remove any trailing elements we don't need
  if (appIdOnly.includes(" ")) {
    appIdOnly = appIdOnly.split(" ")[0].trim();
  }

  console.log("Using exact appId for both sub and kid:", appIdOnly);

  // Double-check that our formatted app ID doesn't have any hidden/unexpected characters
  const appIdChars = appIdOnly.split("");
  const appIdBytes = appIdChars.map((c) => c.charCodeAt(0));
  if (appIdBytes.some((code) => code < 32 || code > 126)) {
    console.warn(
      "WARNING: AppID contains non-printable characters which may cause JWT validation issues:",
      appIdBytes
        .filter((code) => code < 32 || code > 126)
        .map((code) => `\\u${code.toString(16).padStart(4, "0")}`),
    );
  }

  console.log("Using exact appId for both sub and kid:", appIdOnly)
  // Create the JWT payload exactly according to JaaS specification
  // Following the latest Jitsi Meet documentation for JWT tokens
  const payload: JitsiTokenPayload = {
    // Required standard JWT fields - exactly as specified by JaaS
    aud: "jitsi", // Must be exactly 'jitsi'
    iss: "chat", // Must be exactly 'chat' for JaaS
    sub: appId, // Must be the appId without domain for proper authentication
    room: roomName, // The room name (can be "*" for wildcard)
    exp: now + expiresIn,
    nbf: now,

    // Context object with user and features according to JaaS docs
    context: {
      user: {
        id:userId?userId+'':undefined,
        // User identification
        name: userName,
        // Optional fields
        ...(userEmail ? { email: userEmail } : {}),
        // CRITICAL: moderator must be a string "true" or "false", not a boolean
        moderator: isModerator ? "true" : "false",
      },
      // Features need to be strings "true"/"false", not booleans
      features: {
        livestreaming: isModerator ? "true" : "false",
        recording: isModerator ? "true" : "false",
        transcription: "false",
        // Do not include outbound-call or sip-outbound-call unless needed
      },
      room: {
        regex: false, // Exact room name matching, not regex
      },
    },
  };

  // Sign the token using the appropriate algorithm based on key format
  try {
    // Determine the algorithm to use based on the private key format
    // If it's a PEM formatted key (contains BEGIN/END lines), use RS256
    // Otherwise, fall back to HS256 (for string secrets)
    const isPEM = privateKey.includes("BEGIN") && privateKey.includes("END");
    const algorithm = isPEM ? "RS256" : "HS256";

    // Log the detected algorithm for debugging
    console.log(
      `Detected JWT signing algorithm: ${algorithm} based on key format`,
    );

    // The kid in header MUST match the sub field exactly - this is critical for JaaS
    const kid = process.env.VITE_JAAS_KID
    const token = jwt.sign(payload, privateKey, {
      algorithm: algorithm,
      header: {
        alg: algorithm, // Must match the algorithm used
        typ: "JWT",
        kid, // MUST match the sub value exactly in the payload
      },
    });

    // Validate the token before returning
    const analysis = analyzeJwtToken(token);
    if (!analysis.validity?.isFullyValid) {
      console.warn(
        "Generated token may have issues:",
        analysis.analysis?.criticalChecks,
      );
    } else {
      console.log("Generated a valid JWT token for Jitsi");
    }

    return token;
  } catch (error) {
    console.error("Error signing JWT token:", error);
    throw new Error(
      `Failed to sign JWT token: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

// Helper function to extract key info from JWT token with enhanced analysis
export function analyzeJwtToken(token: string | undefined): any {
  if (!token) return { error: "No token provided" };

  try {
    // Decode the token (doesn't verify signature)
    const decoded = jwt.decode(token, { complete: true }) as any;
    if (!decoded) {
      return { error: "Invalid token format" };
    }

    // Extract key parts for analysis
    const header = decoded.header || {};
    const payload = decoded.payload || {};

    // Check for critical fields based on official JaaS documentation
    const analysis = {
      header: {
        ...header,
        isValid: !!(header.alg && header.typ && header.kid),
        requiredFields: {
          alg: !!header.alg,
          typ: !!header.typ,
          kid: !!header.kid,
        },
      },
      payload: {
        ...payload,
        isValid: !!(
          payload.aud &&
          payload.iss &&
          payload.sub &&
          payload.room &&
          payload.context
        ),
        requiredFields: {
          aud: !!payload.aud && payload.aud === "jitsi",
          iss: !!payload.iss && payload.iss === "chat",
          sub: !!payload.sub && payload.sub.includes("vpaas-magic-cookie"),
          room: !!payload.room,
          exp: !!payload.exp,
          nbf: !!payload.nbf,
          context: !!payload.context,
        },
      },
      context: {
        user: payload.context?.user
          ? {
              ...payload.context.user,
              requiredFields: {
                name: !!payload.context.user.name,
                moderator:
                  payload.context.user.moderator === "true" ||
                  payload.context.user.moderator === "false",
              },
            }
          : null,
        features: payload.context?.features
          ? {
              ...payload.context.features,
              valuesAreStrings: Object.values(payload.context.features).every(
                (v) => v === "true" || v === "false",
              ),
            }
          : null,
      },
      tokenStructure: {
        length: token.length,
        parts: token.split(".").length,
        isValidFormat: token.split(".").length === 3,
      },
      criticalChecks: {
        // THIS IS THE CRITICAL CHECK - kid in header MUST match sub in payload exactly
        headerKidMatchesSub: header.kid === payload.sub,
        issIsChat: payload.iss === "chat",
        subIsAppId: payload.sub?.includes("vpaas-magic-cookie"),
        audienceIsJitsi: payload.aud === "jitsi",
        contextHasUser: !!payload.context?.user,
        moderatorIsString: typeof payload.context?.user?.moderator === "string",
        featuresValuesAreStrings: payload.context?.features
          ? Object.values(payload.context.features).every(
              (v) => v === "true" || v === "false",
            )
          : false,
      },
    };

    // Overall validity assessment
    const isValidStructure = analysis.tokenStructure.isValidFormat;
    const isValidHeader = analysis.header.isValid;
    const isValidPayload = analysis.payload.isValid;
    const isValidRelationship =
      analysis.criticalChecks.headerKidMatchesSub &&
      analysis.criticalChecks.issIsChat &&
      analysis.criticalChecks.subIsAppId &&
      analysis.criticalChecks.audienceIsJitsi &&
      analysis.criticalChecks.contextHasUser &&
      analysis.criticalChecks.moderatorIsString &&
      analysis.criticalChecks.featuresValuesAreStrings;

    return {
      decoded,
      analysis,
      validity: {
        isValidStructure,
        isValidHeader,
        isValidPayload,
        isValidRelationship,
        isFullyValid:
          isValidStructure &&
          isValidHeader &&
          isValidPayload &&
          isValidRelationship,
      },
    };
  } catch (error) {
    return {
      error: "Failed to decode token",
      details: error instanceof Error ? error.message : String(error),
    };
  }
}
