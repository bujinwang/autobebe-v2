import Mailjet from 'node-mailjet';

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  replyTo?: { email: string; name?: string };
}

const PUBLIC_EMAIL = 'bert@autobebesys.com';

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

let mailjetClient: ReturnType<typeof Mailjet.apiConnect> | undefined;

const missingCredentials = new Error('Mailjet credentials are not configured');

const getMailjetClient = () => {
  const publicKey = process.env.MJ_APIKEY_PUBLIC;
  const privateKey = process.env.MJ_APIKEY_PRIVATE;
  if (!publicKey || !privateKey) {
    throw missingCredentials;
  }
  if (!mailjetClient) {
    mailjetClient = Mailjet.apiConnect(publicKey, privateKey);
  }
  return mailjetClient;
};

export const sendEmail = async (options: EmailOptions): Promise<boolean> => {
  try {
    const response = await getMailjetClient().post('send', { version: 'v3.1' }).request({
      Messages: [
        {
          From: {
            Email: PUBLIC_EMAIL,
            Name: 'Autobebe Systems'
          },
          To: [
            {
              Email: options.to,
              Name: options.to.split('@')[0]
            }
          ],
          ...(options.replyTo
            ? {
                ReplyTo: {
                  Email: options.replyTo.email,
                  Name: options.replyTo.name || options.replyTo.email
                }
              }
            : {}),
          Subject: options.subject,
          HTMLPart: options.html
        }
      ]
    });
    const message = (response as any)?.body?.Messages?.[0];
    if (message?.Status === 'success') return true;
    // A missing status is ambiguous. Do not retry automatically or report success.
    console.error('Mailjet did not confirm acceptance');
    return false;
  } catch (error) {
    // The SDK attaches auth, headers, message data and response bodies to errors.
    // Only report our own categories and a numeric HTTP status.
    const status = (error as { statusCode?: unknown } | null)?.statusCode;
    if (error === missingCredentials) console.error('Mailjet credentials are not configured');
    else if (typeof status === 'number' && Number.isInteger(status) && status >= 400 && status <= 599) {
      console.error('Mailjet HTTP error', status);
    } else console.error('Mailjet request failed');
    return false;
  }
};

// Helper methods for specific email types
async function sendRegistrationEmail(to: string, name: string, verificationToken: string): Promise<boolean> {
  const verificationUrl = `${process.env.FRONTEND_URL}/verify-email?token=${verificationToken}`;

  try {
    return await sendEmail({
      to,
      subject: 'Welcome to AutoBebe - Verify Your Email',
      html: `
        <h2>Welcome to AutoBebe!</h2>
        <p>Dear ${name},</p>
        <p>Thank you for registering with AutoBebe. Please verify your email by clicking the following link: ${verificationUrl}</p>
      `
    });
  } catch {
    console.error('Failed to send registration email');
    return false;
  }
}

async function sendPasswordResetEmail(to: string, name: string, resetToken: string): Promise<boolean> {
  const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;

  try {
    return await sendEmail({
      to,
      subject: 'AutoBebe System Support - Password Reset Request',
      html: `
        <h2>Password Reset Request</h2>
        <p>Dear ${name},</p>
        <p>You have requested to reset your password. Click the button below to reset it:</p>
        <a href="${resetUrl}" style="background-color: #4CAF50; color: white; padding: 14px 20px; text-decoration: none; border-radius: 4px;">
          Reset Password
        </a>
      `
    });
  } catch {
    console.error('Failed to send password reset email');
    return false;
  }
}

async function send2FACode(to: string, name: string, code: string): Promise<boolean> {
  try {
    return await sendEmail({
      to,
      subject: 'AutoBebe - Your 2FA Code',
      html: `
        <h2>Your 2FA Code</h2>
        <p>Dear ${name},</p>
        <p>Your 2FA code is:</p>
        <h1 style="color: #4CAF50; font-size: 32px; letter-spacing: 5px;">${code}</h1>
        <p>This code will expire in 5 minutes.</p>
        <p>If you didn't request this code, please ignore this email.</p>
      `
    });
  } catch {
    console.error('Failed to send 2FA code');
    return false;
  }
}

async function sendSupportMessage(from: { name: string; email: string }, subject: string, message: string): Promise<boolean> {
  try {
    return await sendEmail({
      to: PUBLIC_EMAIL,
      replyTo: { email: from.email, name: from.name },
      subject: `Support Request: ${subject}`,
      html: `
        <h2>New Support Message</h2>
        <div style="margin-bottom: 20px;">
          <strong>From:</strong> ${escapeHtml(from.name)} (${escapeHtml(from.email)})
        </div>
        <div style="margin-bottom: 20px;">
          <strong>Subject:</strong> ${escapeHtml(subject)}
        </div>
        <div style="margin-bottom: 20px;">
          <strong>Message:</strong><br>
          <p style="white-space: pre-wrap;">${escapeHtml(message)}</p>
        </div>
      `
    });
  } catch {
    console.error('Failed to send support message');
    return false;
  }
}

export const emailService = {
  sendRegistrationEmail,
  sendPasswordResetEmail,
  send2FACode,
  sendSupportMessage,
};
