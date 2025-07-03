/**
 * Email templates for the A3CEND Learning Platform
 * This file contains all the email templates used throughout the application
 */

// Template for password reset emails - simplified for better deliverability
export const passwordResetTemplate = (userName: string, resetLink: string) => ({
  subject: 'Password Reset for A3CEND Learning',
  html: `
<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Reset Your A3CEND Password</title>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f8f8f8; color: #333333;">
  <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; margin: 20px auto; background: #ffffff;">
    <tr>
      <td align="center" style="padding: 20px 0; background-color: #ffffff;">
        <img src="https://a3cend-kb.s3.eu-north-1.amazonaws.com/branding/a3cend-logo-small.png" alt="A3CEND Learning" width="150" style="display: block;" />
      </td>
    </tr>
    <tr>
      <td style="padding: 20px 30px; background-color: #ffffff;">
        <h1 style="color: #333366; font-size: 22px; margin-bottom: 20px;">Password Reset Request</h1>
        <p style="font-size: 16px; line-height: 1.5;">Hello ${userName},</p>
        <p style="font-size: 16px; line-height: 1.5;">You recently requested to reset your password for your A3CEND Learning account. Please click the button below to reset it.</p>
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 25px 0;">
          <tr>
            <td align="center">
              <table role="presentation" border="0" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="border-radius: 4px; background-color: #4f46e5;">
                    <a href="${resetLink}" target="_blank" style="display: inline-block; padding: 12px 24px; font-size: 16px; color: #ffffff; text-decoration: none; font-weight: bold;">Reset Password</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
        <p style="font-size: 16px; line-height: 1.5;">If the button doesn't work, copy and paste this link:</p>
        <p style="font-size: 14px; line-height: 1.4; word-break: break-all; background-color: #f5f5f5; padding: 10px;">${resetLink}</p>
        <p style="font-size: 16px; line-height: 1.5;">This link will expire in 24 hours. If you didn't request a password reset, please ignore this email.</p>
        <p style="font-size: 16px; line-height: 1.5;">Regards,<br />A3CEND Learning Team</p>
      </td>
    </tr>
    <tr>
      <td style="padding: 15px; background-color: #f5f5f5; text-align: center;">
        <p style="font-size: 13px; color: #666666; margin: 0;">© 2025 A3CEND Learning. All rights reserved.</p>
        <p style="font-size: 12px; color: #999999; text-align: center; margin-top: 10px;">
          This is an automated email from A3CEND Learning. Please do not reply to this message.
        </p>
      </td>
    </tr>
  </table>
</body>
</html>
  `,
});

// Template for welcome emails to new users
export const welcomeTemplate = (userName: string, loginLink: string) => ({
  subject: 'Welcome to A3CEND Learning Platform',
  html: `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 5px;">
      <div style="text-align: center; margin-bottom: 20px;">
        <img src="https://lh3.googleusercontent.com/pw/AP1GczP-ahdR0Q9C85hXU9Lb8V3MB5jE68GCdyaBZJweYfO8BtEHXmz_19914AXHUxU-4Ey3atLxwP9DpB3ZCVpBbAWzIuzK5Q2BHs4Cm8eCE-i2e4cBbTd5=w2400" alt="A3CEND Learning" style="max-width: 200px;">
      </div>
      <h2 style="color: #333; text-align: center;">Welcome to A3CEND Learning!</h2>
      <p>Hello ${userName},</p>
      <p>Thank you for joining A3CEND Learning Platform. We're excited to have you on board!</p>
      <p>Your account has been successfully created, and you can now access all our learning resources, courses, and features.</p>
      <div style="text-align: center; margin: 30px 0;">
        <a href="${loginLink}" style="background-color: #4f46e5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; font-weight: bold;">Log In Now</a>
      </div>
      <p>You can log in using the credentials you provided during registration.</p>
      <p>If you have any questions or need assistance, please don't hesitate to contact our support team.</p>
      <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #eaeaea;">
        <p style="font-size: 12px; color: #666; text-align: center;">
          This is an automated message from A3CEND Learning Platform. Please do not reply to this email.
        </p>
      </div>
    </div>
  `,
});

// Template for coach welcome emails
export const coachWelcomeTemplate = (coachName: string, loginLink: string) => ({
  subject: 'Welcome to A3CEND Learning Platform - Coach Account',
  html: `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 5px;">
      <div style="text-align: center; margin-bottom: 20px;">
        <img src="https://lh3.googleusercontent.com/pw/AP1GczP-ahdR0Q9C85hXU9Lb8V3MB5jE68GCdyaBZJweYfO8BtEHXmz_19914AXHUxU-4Ey3atLxwP9DpB3ZCVpBbAWzIuzK5Q2BHs4Cm8eCE-i2e4cBbTd5=w2400" alt="A3CEND Learning" style="max-width: 200px;">
      </div>
      <h2 style="color: #333; text-align: center;">Welcome to A3CEND Learning Coach Portal!</h2>
      <p>Hello ${coachName},</p>
      <p>Thank you for joining A3CEND Learning Platform as a coach. We're thrilled to have your expertise on our platform!</p>
      <p>Your coach account has been successfully created, and you can now access all our coaching tools, learner management, and other coaching features.</p>
      <div style="text-align: center; margin: 30px 0;">
        <a href="${loginLink}" style="background-color: #4f46e5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; font-weight: bold;">Log In Now</a>
      </div>
      <p>You can log in using the credentials you provided during registration.</p>
      <p>If you have any questions or need assistance with your coaching responsibilities, please don't hesitate to contact our support team.</p>
      <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #eaeaea;">
        <p style="font-size: 12px; color: #666; text-align: center;">
          This is an automated message from A3CEND Learning Platform. Please do not reply to this email.
        </p>
      </div>
    </div>
  `,
});

// Template for registration emails
// export const registrationTemplate = (userName: string, resetLink: string) => ({
//   subject: 'Welcome to A3CEND Learning Platform - Complete Your Registration',
//   html: `
//     <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 5px;">
//       <div style="text-align: center; margin-bottom: 20px;">
//         <img src="https://lh3.googleusercontent.com/pw/AP1GczP-ahdR0Q9C85hXU9Lb8V3MB5jE68GCdyaBZJweYfO8BtEHXmz_19914AXHUxU-4Ey3atLxwP9DpB3ZCVpBbAWzIuzK5Q2BHs4Cm8eCE-i2e4cBbTd5=w2400" alt="A3CEND Learning" style="max-width: 200px;">
//       </div>
//       <h2 style="color: #333; text-align: center;">Welcome to A3CEND Learning!</h2>
//       <p>Hello ${userName},</p>
//       <p>Thank you for registering with A3CEND Learning Platform. We're excited to have you join our community of learners and professionals.</p>
//       <p>To ensure the security of your account, please set up a secure password by clicking the button below:</p>
//       <div style="text-align: center; margin: 30px 0;">
//         <a href="${resetLink}" style="background-color: #4f46e5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; font-weight: bold;">Set Your Password</a>
//       </div>
//       <p>If the button above doesn't work, you can also copy and paste the following link into your browser:</p>
//       <p style="word-break: break-all; font-size: 14px;">${resetLink}</p>
//       <p>This link will expire in 24 hours for security reasons.</p>
//       <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #eaeaea;">
//         <p style="font-size: 12px; color: #666; text-align: center;">
//           If you did not register for an account, please ignore this email or contact support.
//         </p>
//       </div>
//     </div>
//   `,
// });
export const registrationTemplate = (userName: string, resetLink: string) => ({
  subject: 'Welcome to A3CEND Learning Platform - Complete Your Registration',
  html: `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 5px;">
      <div style="text-align: center; margin-bottom: 20px;">
        <img src="https://lh3.googleusercontent.com/pw/AP1GczP-ahdR0Q9C85hXU9Lb8V3MB5jE68GCdyaBZJweYfO8BtEHXmz_19914AXHUxU-4Ey3atLxwP9DpB3ZCVpBbAWzIuzK5Q2BHs4Cm8eCE-i2e4cBbTd5=w2400" alt="A3CEND Learning" style="max-width: 200px;">
      </div>
      <h2 style="color: #333; text-align: center;">Welcome to A3CEND Learning!</h2>
      <p>Hello ${userName},</p>
      <p>Thank you for registering with A3CEND Learning Platform. We're excited to have you join our community of learners and professionals.</p>
      
      <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #eaeaea;">
        <p style="font-size: 12px; color: #666; text-align: center;">
          If you did not register for an account, please ignore this email or contact support.
        </p>
      </div>
    </div>
  `,
});

// Template for 360 assessment respondent requests
export const respondentRequestTemplate = (assessmentLink: string) => ({
  subject: 'A3CEND Learning - 360 Assessment Request',
  html: `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 5px;">
      <div style="text-align: center; margin-bottom: 20px;">
        <img src="https://lh3.googleusercontent.com/pw/AP1GczP-ahdR0Q9C85hXU9Lb8V3MB5jE68GCdyaBZJweYfO8BtEHXmz_19914AXHUxU-4Ey3atLxwP9DpB3ZCVpBbAWzIuzK5Q2BHs4Cm8eCE-i2e4cBbTd5=w2400" alt="A3CEND Learning" style="max-width: 200px;">
      </div>
      <h2 style="color: #333; text-align: center;">360 Assessment Request</h2>
      <p>Hello,</p>
      <p>You have been invited to provide feedback as part of a 360-degree assessment on the A3CEND Learning Platform.</p>
      <p>Your feedback is invaluable to the professional development of your colleague. Please click the button below to complete the assessment:</p>
      <div style="text-align: center; margin: 30px 0;">
        <a href="${assessmentLink}" style="background-color: #4f46e5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; font-weight: bold;">Complete Assessment</a>
      </div>
      <p>If the button above doesn't work, you can also copy and paste the following link into your browser:</p>
      <p style="word-break: break-all; font-size: 14px;">${assessmentLink}</p>
      <p>Your responses will remain confidential and will be used solely for professional development purposes.</p>
      <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #eaeaea;">
        <p style="font-size: 12px; color: #666; text-align: center;">
          This is an automated message from A3CEND Learning Platform. Please do not reply to this email.
        </p>
      </div>
    </div>
  `,
});

// Template for coaching session notifications
export const coachingSessionTemplate = (session: any) => {
  const date = session.startTime ? new Date(session.startTime).toLocaleString() : 'To be determined';
  const location = session.location || 'Virtual Meeting';
  
  // Display a more user-friendly meeting link text instead of the raw URL
  const meetingLinkText = session.meetingLink && session.meetingLink.includes('/coaching/sessions/') 
    ? 'Join In-App Meeting' 
    : session.meetingLink || '';
  
  return {
    subject: `A3CEND Learning - Coaching Session: ${session.title || 'New Session'}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 5px;">
        <div style="text-align: center; margin-bottom: 20px;">
          <img src="https://lh3.googleusercontent.com/pw/AP1GczP-ahdR0Q9C85hXU9Lb8V3MB5jE68GCdyaBZJweYfO8BtEHXmz_19914AXHUxU-4Ey3atLxwP9DpB3ZCVpBbAWzIuzK5Q2BHs4Cm8eCE-i2e4cBbTd5=w2400" alt="A3CEND Learning" style="max-width: 200px;">
        </div>
        <h2 style="color: #333; text-align: center;">Coaching Session</h2>
        <p>Hello,</p>
        <p>You have a coaching session scheduled through the A3CEND Learning Platform.</p>
        
        <div style="background-color: #f9f9f9; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <p><strong>Session Details:</strong></p>
          <p><strong>Title:</strong> ${session.title || 'Coaching Session'}</p>
          <p><strong>Date & Time:</strong> ${date}</p>
          <p><strong>Location:</strong> ${location}</p>
          ${session.meetingLink ? `<p><strong>Meeting:</strong> <a href="${session.meetingLink}">${meetingLinkText}</a></p>` : ''}
          ${session.notes ? `<p><strong>Notes:</strong> ${session.notes}</p>` : ''}
        </div>
        
        ${session.meetingLink ? `
        <div style="text-align: center; margin: 30px 0;">
          <a href="${session.meetingLink}" style="background-color: #4f46e5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; font-weight: bold;">Join Meeting</a>
        </div>
        ` : ''}
        
        <p>If you need to reschedule or have any questions, please contact your coach or administrator.</p>
        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #eaeaea;">
          <p style="font-size: 12px; color: #666; text-align: center;">
            This is an automated message from A3CEND Learning Platform. Please do not reply to this email.
          </p>
        </div>
      </div>
    `,
  };
};
export const emailLayoutTemplate = (content:string)=>{
  return  `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 5px;">
      <div style="text-align: center; margin-bottom: 20px;">
        <img src="https://lh3.googleusercontent.com/pw/AP1GczP-ahdR0Q9C85hXU9Lb8V3MB5jE68GCdyaBZJweYfO8BtEHXmz_19914AXHUxU-4Ey3atLxwP9DpB3ZCVpBbAWzIuzK5Q2BHs4Cm8eCE-i2e4cBbTd5=w2400" alt="A3CEND Learning" style="max-width: 200px;">
      </div>
      ${content}
      <p>If you have any questions or need assistance, please don't hesitate to contact our support team.</p>
      <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #eaeaea;">
        <p style="font-size: 12px; color: #666; text-align: center;">
          This is an automated message from A3CEND Learning Platform. Please do not reply to this email.
        </p>
      </div>
    </div>
  `
}


// Export all templates as a single object
export const emailTemplates = {
  passwordReset: passwordResetTemplate,
  welcome: welcomeTemplate,
  coachWelcome: coachWelcomeTemplate,
  registration: registrationTemplate,
  respondentRequest: respondentRequestTemplate,
  coachingSession: coachingSessionTemplate,
  layoutTemplate: emailLayoutTemplate
};