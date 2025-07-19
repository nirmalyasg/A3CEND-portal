import { MailService } from '@sendgrid/mail';
import { EngagementInvitation, Engagement } from '@shared/schema';

if (!process.env.SENDGRID_API_KEY) {
  throw new Error("SENDGRID_API_KEY environment variable must be set");
}

const mailService = new MailService();
mailService.setApiKey(process.env.SENDGRID_API_KEY);

interface SendInvitationEmailParams {
  invitation: EngagementInvitation;
  engagement: Engagement;
  inviterName: string;
  companyName: string;
}

export async function sendEngagementInvitationEmail(
  params: SendInvitationEmailParams
): Promise<boolean> {
  try {
    const { invitation, engagement, inviterName, companyName } = params;
    
    // Create the invitation acceptance URL
    const baseUrl = process.env.NODE_ENV === 'production' 
      ? 'https://your-domain.com' 
      : 'http://localhost:5000';
    const acceptUrl = `${baseUrl}/accept-engagement-invitation?token=${invitation.invitationToken}`;

    const emailHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Engagement Invitation</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #04aac4 0%, #036a79 100%); color: white; padding: 30px; text-align: center; }
          .content { background: #f9f9f9; padding: 30px; }
          .button { display: inline-block; background: #04aac4; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
          .footer { background: #333; color: white; padding: 20px; text-align: center; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🎯 You're Invited to Join an Engagement</h1>
            <p>A3cend Learning Management Platform</p>
          </div>
          <div class="content">
            <h2>Hello ${invitation.name},</h2>
            <p>You've been invited by <strong>${inviterName}</strong> from <strong>${companyName}</strong> to participate in the following engagement:</p>
            
            <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #04aac4;">
              <h3 style="margin-top: 0; color: #04aac4;">${engagement.title}</h3>
              ${engagement.description ? `<p><strong>Description:</strong> ${engagement.description}</p>` : ''}
              <p><strong>Your Role:</strong> ${invitation.role}</p>
              <p><strong>Engagement Type:</strong> ${engagement.type}</p>
              ${engagement.startDate ? `<p><strong>Start Date:</strong> ${new Date(engagement.startDate).toLocaleDateString()}</p>` : ''}
            </div>

            ${invitation.message ? `
              <div style="background: #f0f8ff; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <h4 style="margin-top: 0;">Personal Message:</h4>
                <p style="margin-bottom: 0;">"${invitation.message}"</p>
              </div>
            ` : ''}

            <p>To accept this invitation and create your account on our platform, please click the button below:</p>
            
            <div style="text-align: center;">
              <a href="${acceptUrl}" class="button">Accept Invitation & Create Account</a>
            </div>

            <p><small>This invitation will expire on ${invitation.expiresAt.toLocaleDateString()}. If you have any questions, please contact the person who invited you.</small></p>
          </div>
          <div class="footer">
            <p>&copy; 2025 A3cend Learning Management Platform. All rights reserved.</p>
            <p>This is an automated message. Please do not reply to this email.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    const emailText = `
      You're Invited to Join an Engagement - A3cend Learning Platform
      
      Hello ${invitation.name},
      
      You've been invited by ${inviterName} from ${companyName} to participate in the engagement: "${engagement.title}"
      
      Your Role: ${invitation.role}
      Engagement Type: ${engagement.type}
      ${engagement.startDate ? `Start Date: ${new Date(engagement.startDate).toLocaleDateString()}` : ''}
      
      ${invitation.message ? `Personal Message: "${invitation.message}"` : ''}
      
      To accept this invitation and create your account, visit:
      ${acceptUrl}
      
      This invitation expires on ${invitation.expiresAt.toLocaleDateString()}.
      
      Best regards,
      A3cend Learning Management Platform
    `;

    await mailService.send({
      to: invitation.email,
      from: {
        email: 'noreply@a3cend.com',
        name: 'A3cend Learning Platform'
      },
      subject: `Invitation to Join: ${engagement.title}`,
      text: emailText,
      html: emailHtml,
    });

    return true;
  } catch (error) {
    console.error('SendGrid email error:', error);
    return false;
  }
}

export async function sendInvitationReminderEmail(
  params: SendInvitationEmailParams
): Promise<boolean> {
  try {
    const { invitation, engagement, inviterName, companyName } = params;
    
    const baseUrl = process.env.NODE_ENV === 'production' 
      ? 'https://your-domain.com' 
      : 'http://localhost:5000';
    const acceptUrl = `${baseUrl}/accept-engagement-invitation?token=${invitation.invitationToken}`;

    await mailService.send({
      to: invitation.email,
      from: {
        email: 'noreply@a3cend.com',
        name: 'A3cend Learning Platform'
      },
      subject: `Reminder: Invitation to Join "${engagement.title}"`,
      text: `
        Reminder: You have a pending invitation to join "${engagement.title}"
        
        Hello ${invitation.name},
        
        This is a friendly reminder that you have a pending invitation from ${inviterName} at ${companyName}.
        
        To accept and create your account, visit: ${acceptUrl}
        
        This invitation expires on ${invitation.expiresAt.toLocaleDateString()}.
      `,
      html: `
        <h2>Reminder: Pending Engagement Invitation</h2>
        <p>Hello ${invitation.name},</p>
        <p>This is a friendly reminder that you have a pending invitation from <strong>${inviterName}</strong> at <strong>${companyName}</strong> to join "${engagement.title}".</p>
        <p><a href="${acceptUrl}" style="background: #04aac4; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Accept Invitation</a></p>
        <p>This invitation expires on ${invitation.expiresAt.toLocaleDateString()}.</p>
      `,
    });

    return true;
  } catch (error) {
    console.error('SendGrid reminder email error:', error);
    return false;
  }
}