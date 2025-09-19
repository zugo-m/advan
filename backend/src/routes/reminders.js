import { Router } from 'express';
import { createEmailReminder, createWhatsAppReminder, dispatchDueReminders } from '../controllers/remindersController.js';

export const router = Router();

router.post('/reminders/email', createEmailReminder);
router.post('/reminders/whatsapp', createWhatsAppReminder);

// Optional manual trigger (useful for testing)
router.post('/reminders/dispatch', async (req, res) => {
  try {
    await dispatchDueReminders();
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: 'Dispatch failed' });
  }
});
