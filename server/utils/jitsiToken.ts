import jwt from 'jsonwebtoken';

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
      moderator?: boolean;
    };
    features?: {
      livestreaming?: boolean;
      recording?: boolean;
      transcription?: boolean;
      outbound_call?: boolean;
    };
    room?: {
      name: string;
      id: string;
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
  expiresIn: number = 86400 // 24 hours
): string {
  if (!appId || !privateKey) {
    throw new Error('Missing Jitsi App ID or Private Key');
  }

  // According to Jitsi Meet documentation, the kid in header must be the tenant name
  // which is typically the first part of the app ID (before any domain part)
  // For example, from vpaas-magic-cookie-abc123/xyz.example.com, we just need vpaas-magic-cookie-abc123
  const formattedAppId = appId.split('/')[0];
  
  // Current time in seconds
  const now = Math.floor(Date.now() / 1000);

  // This is crucial for JaaS: extract only the app ID part before any domain
  // For example: "vpaas-magic-cookie-1a2b3c4d5e/example.jitsi.net" => "vpaas-magic-cookie-1a2b3c4d5e"
  const appIdOnly = appId.split('/')[0];
  
  // Create the JWT payload according to JaaS specification
  // Following the Jitsi Meet documentation for JWT tokens
  const payload: JitsiTokenPayload = {
    // Standard JWT fields - minimum required by JaaS
    aud: 'jitsi', // Must be exactly 'jitsi'
    iss: appIdOnly, // Use the appId as issuer - critical for authentication
    sub: 'chat', // Use 'chat' for sub as required in the error message
    room: '*', // Use wildcard to allow any room 
    exp: now + expiresIn,
    nbf: now, // Not before - token becomes valid immediately
    
    // User context - only the required fields
    context: {
      user: {
        name: userName,
        email: userEmail || undefined, // Explicitly undefined if not provided
        moderator: isModerator === true // Force boolean value
      },
      // Include features object as required by Jitsi
      features: {
        livestreaming: isModerator,
        recording: isModerator,
        transcription: isModerator
      },
      // Add domain configuration
      room: {
        name: roomName,
        id: roomName
      }
    }
  };

  // Sign the token using HS256 algorithm
  try {
    // The kid (Key ID) should be exactly the same as the iss and sub in the payload
    // This is a crucial requirement for Jitsi token authentication
    const token = jwt.sign(payload, privateKey, { 
      algorithm: 'HS256',
      header: {
        alg: 'HS256',
        typ: 'JWT',
        kid: appIdOnly // Must match iss value which is now the App ID
      }
    });
    
    return token;
  } catch (error) {
    console.error('Error signing JWT token:', error);
    throw new Error(`Failed to sign JWT token: ${error instanceof Error ? error.message : String(error)}`);
  }
}

// Helper function to extract key info from JWT token with enhanced analysis
export function analyzeJwtToken(token: string | undefined): any {
  if (!token) return { error: 'No token provided' };
  
  try {
    // Decode the token (doesn't verify signature)
    const decoded = jwt.decode(token, { complete: true }) as any;
    if (!decoded) {
      return { error: 'Invalid token format' };
    }
    
    // Extract key parts for analysis
    const header = decoded.header || {};
    const payload = decoded.payload || {};
    
    // Check for critical fields
    const analysis = {
      header: {
        ...header,
        isValid: !!(header.alg && header.typ && header.kid)
      },
      payload: {
        ...payload,
        isValid: !!(payload.aud && payload.iss && payload.sub && payload.room)
      },
      tokenStructure: {
        length: token.length,
        parts: token.split('.').length,
        isValidFormat: token.split('.').length === 3
      },
      criticalChecks: {
        headerKidMatchesIss: header.kid === payload.iss, // kid should match iss
        subIsChat: payload.sub === 'chat', // sub should be 'chat'
        issIsAppId: payload.iss?.includes('vpaas-magic-cookie'),
        audienceIsJitsi: payload.aud === 'jitsi',
        contextHasUser: !!payload.context?.user,
        contextHasValidFeatures: payload.context?.features ? 
          !!(typeof payload.context.features === 'object') : false // Features must exist and be an object
      }
    };
    
    // Overall validity assessment
    const isValidStructure = analysis.tokenStructure.isValidFormat;
    const isValidHeader = analysis.header.isValid;
    const isValidPayload = analysis.payload.isValid;
    const isValidRelationship = analysis.criticalChecks.headerKidMatchesIss && 
                               analysis.criticalChecks.issIsAppId &&
                               analysis.criticalChecks.audienceIsJitsi &&
                               analysis.criticalChecks.contextHasValidFeatures &&
                               analysis.criticalChecks.subIsChat; // Make sure sub is 'chat'
    
    return { 
      decoded,
      analysis,
      validity: {
        isValidStructure,
        isValidHeader,
        isValidPayload,
        isValidRelationship,
        isFullyValid: isValidStructure && isValidHeader && isValidPayload && isValidRelationship
      }
    };
  } catch (error) {
    return { 
      error: 'Failed to decode token',
      details: error instanceof Error ? error.message : String(error)
    };
  }
}