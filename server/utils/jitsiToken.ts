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

  // Extract the application ID from the AppID
  // The format is: vpaas-magic-cookie-{AppID}
  const appIdParts = appId.split('vpaas-magic-cookie-');
  const formattedAppId = appIdParts.length > 1 ? appIdParts[1] : appId;
  
  // Current time in seconds
  const now = Math.floor(Date.now() / 1000);

  // Create the JWT payload according to JaaS specification
  const payload: JitsiTokenPayload = {
    // Standard JWT fields
    aud: 'jitsi',
    iss: formattedAppId, // The issuer should be the app ID for JaaS
    sub: formattedAppId, // This must match the kid in the header
    room: roomName,
    nbf: now - 10, // Valid from 10 seconds ago (to account for clock skew)
    exp: now + expiresIn,
    
    // User context and features
    context: {
      user: {
        name: userName,
        email: userEmail,
        moderator: isModerator
      },
      features: {
        livestreaming: true,
        recording: true,
        transcription: true
        // removed outbound_call as it's mentioned in the error message
      }
    }
  };

  // Sign the token using HS256 algorithm which is simpler and works with any private key
  try {
    // Create JWT with header including kid
    const token = jwt.sign(payload, privateKey, { 
      algorithm: 'HS256',
      header: {
        alg: 'HS256',
        typ: 'JWT',
        kid: formattedAppId // Using the appId as the Key ID (kid)
      }
    });
    
    return token;
  } catch (error) {
    console.error('Error signing JWT token:', error);
    throw new Error(`Failed to sign JWT token: ${error instanceof Error ? error.message : String(error)}`);
  }
}

// Helper function to extract key info from JWT token
export function analyzeJwtToken(token: string | undefined): any {
  if (!token) return { error: 'No token provided' };
  
  try {
    // This doesn't verify the signature, just decodes the payload
    const decoded = jwt.decode(token, { complete: true });
    return { decoded };
  } catch (error) {
    return { 
      error: 'Failed to decode token',
      details: error instanceof Error ? error.message : String(error)
    };
  }
}