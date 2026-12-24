import { Request, Response } from 'express';
import { emailService } from '../services/emailService';

const field = (value: unknown, max: number, multiline = false): string => {
  if (typeof value !== 'string' || value.length > max || value.includes('\0')) return '';
  if (!multiline && /[\r\n]/.test(value)) return '';
  return value.trim();
};

export const supportController = {
  async sendSupportMessage(req: Request, res: Response) {
    try {
      const name = field(req.body?.name, 100);
      const email = field(req.body?.email, 254);
      const subject = field(req.body?.subject, 200);
      const message = field(req.body?.message, 3000, true);

      // Validate required fields
      if (!name || !subject || !message || !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email)) {
        return res.status(400).json({
          success: false,
          error: 'Name, email, subject, and message are required'
        });
      }

      // Send email using emailService
      const emailSent = await emailService.sendSupportMessage(
        { name, email },
        subject,
        message
      );

      if (!emailSent) {
        return res.status(500).json({
          success: false,
          error: 'Failed to send support message'
        });
      }

      res.status(200).json({
        success: true,
        message: 'Support message sent successfully'
      });
    } catch {
      console.error('Error sending support message');
      res.status(500).json({
        success: false,
        error: 'An error occurred while sending the message'
      });
    }
  }
};
