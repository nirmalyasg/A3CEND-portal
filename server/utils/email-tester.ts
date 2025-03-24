import nodemailer from "nodemailer";

/**
 * Tests SMTP configuration by attempting to send a test email
 */
export async function testSmtpConnection(): Promise<{ 
  success: boolean; 
  message: string;
  details?: {
    host?: string;
    port?: number;
    secure?: boolean;
    user?: string;
    error?: string;
  }
}> {
  console.log("Testing SMTP connection...");
  
  // Check if SMTP environment variables are set
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return {
      success: false,
      message: "Missing required SMTP configuration",
      details: {
        host: process.env.SMTP_HOST || undefined,
        port: process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT) : undefined,
        user: process.env.SMTP_USER || undefined
      }
    };
  }

  // Create the transport with detailed diagnostics
  try {
    const port = parseInt(process.env.SMTP_PORT || "587");
    const secure = port === 465;
    
    console.log(`SMTP Config: Host=${process.env.SMTP_HOST}, Port=${port}, Secure=${secure}, User=${process.env.SMTP_USER}`);
    
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: port,
      secure: secure,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      },
      debug: true, // Show debug output
      logger: true, // Log information to console
      tls: {
        // Do not fail on invalid certificates
        rejectUnauthorized: false
      }
    });

    // Verify SMTP connection
    try {
      await transporter.verify();
      console.log("SMTP connection verified successfully");
      
      return {
        success: true,
        message: "SMTP connection successful",
        details: {
          host: process.env.SMTP_HOST,
          port: port,
          secure: secure,
          user: process.env.SMTP_USER
        }
      };
    } catch (verifyError) {
      console.error("SMTP verification failed:", verifyError);
      return {
        success: false,
        message: "SMTP verification failed",
        details: {
          host: process.env.SMTP_HOST,
          port: port,
          secure: secure,
          user: process.env.SMTP_USER,
          error: (verifyError as Error).message
        }
      };
    }
  } catch (transportError) {
    console.error("Error creating SMTP transport:", transportError);
    return {
      success: false,
      message: "Failed to create SMTP transport",
      details: {
        error: (transportError as Error).message
      }
    };
  }
}

/**
 * Sends a test email to verify SMTP functionality
 */
export async function sendTestEmail(
  recipient: string
): Promise<{ 
  success: boolean; 
  message: string;
  details?: any;
}> {
  console.log(`Sending test email to ${recipient}...`);
  
  // First verify the connection
  const connectionTest = await testSmtpConnection();
  if (!connectionTest.success) {
    return connectionTest;
  }
  
  // Create the transport
  try {
    const port = parseInt(process.env.SMTP_PORT || "587");
    const secure = port === 465;
    
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST!,
      port: port,
      secure: secure,
      auth: {
        user: process.env.SMTP_USER!,
        pass: process.env.SMTP_PASS!
      },
      debug: true,
      logger: true,
      tls: {
        rejectUnauthorized: false
      }
    });

    // Send a test email
    try {
      const info = await transporter.sendMail({
        from: `"LMS System" <${process.env.SMTP_USER}>`,
        to: recipient,
        subject: "Test Email from Learning Management System",
        text: "This is a test email from the Learning Management System to verify SMTP functionality.",
        html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #1c64f2;">SMTP Test Email</h2>
          <p>This is a test email from the Learning Management System to verify SMTP functionality.</p>
          <p>If you received this email, it means your SMTP configuration is working correctly.</p>
          <p>Configuration details:</p>
          <ul>
            <li>Host: ${process.env.SMTP_HOST}</li>
            <li>Port: ${port}</li>
            <li>Secure: ${secure}</li>
            <li>User: ${process.env.SMTP_USER}</li>
          </ul>
          <p style="color: #666; font-size: 12px; margin-top: 30px;">
            Sent from the Learning Management System
          </p>
        </div>
        `
      });
      
      console.log("Test email sent successfully:", info.messageId);
      
      return {
        success: true,
        message: "Test email sent successfully",
        details: {
          messageId: info.messageId,
          recipient: recipient,
          response: info.response
        }
      };
    } catch (sendError) {
      console.error("Error sending test email:", sendError);
      return {
        success: false,
        message: "Failed to send test email",
        details: {
          error: (sendError as Error).message,
          errorCode: (sendError as any).code,
          errorResponse: (sendError as any).response
        }
      };
    }
  } catch (transportError) {
    console.error("Error creating SMTP transport:", transportError);
    return {
      success: false,
      message: "Failed to create SMTP transport",
      details: {
        error: (transportError as Error).message
      }
    };
  }
}