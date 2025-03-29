import jwt from 'jsonwebtoken';

interface JitsiTokenPayload {
  aud: string;
  iss: string;
  sub: string;
  room: string;
  exp?: number;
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

/**
 * Generate a JWT token for Jitsi as a Service (JaaS)
 * 
 * @param appId - The Jitsi App ID (e.g., vpaas-magic-cookie-...)
 * @param appSecret - The JWT token secret from environment variables
 * @param roomName - The name of the meeting room
 * @param userName - The display name of the participant
 * @param userEmail - Optional email of the participant
 * @param isModerator - Whether the user is a moderator/host
 * @param expiresIn - Token expiration time in seconds (default: 24 hours)
 * @returns The signed JWT token
 */
export function generateJitsiToken(
  appId: string,
  appSecret: string,
  roomName: string, 
  userName: string,
  userEmail?: string,
  isModerator: boolean = false,
  expiresIn: number = 86400 // 24 hours
): string {
  if (!appId || !appSecret) {
    throw new Error('Missing Jitsi App ID or JWT Secret');
  }

  // Format the application ID properly
  const formattedAppId = appId.replace('vpaas-magic-cookie-', '');

  // Create the JWT payload
  const payload: JitsiTokenPayload = {
    aud: 'jitsi',
    iss: 'chat',
    sub: appId,
    room: roomName,
    exp: Math.floor(Date.now() / 1000) + expiresIn,
    context: {
      user: {
        name: userName,
        email: userEmail,
        moderator: isModerator
      },
      features: {
        livestreaming: true,
        recording: true,
        transcription: true,
        outbound_call: false
      }
    }
  };

  // Sign and return the JWT token
  return jwt.sign(payload, appSecret, { algorithm: 'HS256' });
}

// Helper function to extract key info from current VITE_JAAS_JWT
export function analyzeExistingJwtToken(token: string | undefined): any {
  if (!token) return { error: 'No token provided' };
  
  try {
    // This doesn't verify the signature, just decodes the payload
    const decoded = jwt.decode(token);
    return { decoded };
  } catch (error) {
    return { 
      error: 'Failed to decode token',
      details: error instanceof Error ? error.message : String(error)
    };
  }
}