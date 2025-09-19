import db from '../services/db/index.js';

async function getMailer(){
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST) return null;
  let nodemailer;
  try {
    nodemailer = (await import('nodemailer')).default;
  } catch (e) {
    return null; // Not installed; caller should handle gracefully
  }
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT || 587),
    secure: false,
    auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined
  });
}

export function createEmailReminder(req, res){
  try {
    const { userId, address, title, message, runAtISO } = req.body || {};
    if (!userId || !address || !runAtISO) return res.status(400).json({ error: 'userId, address, runAtISO required' });
    const info = db.prepare('INSERT INTO reminders (user_id, channel, address, title, message, run_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(Number(userId), 'email', String(address), title || null, message || null, new Date(runAtISO).toISOString());
    return res.json({ ok: true, id: info.lastInsertRowid });
  } catch (e) {
    return res.status(500).json({ error: 'Failed to create email reminder' });
  }
}

export function createWhatsAppReminder(req, res){
  try {
    const { userId, address, title, message, runAtISO } = req.body || {};
    if (!userId || !address || !runAtISO) return res.status(400).json({ error: 'userId, address, runAtISO required' });
    const info = db.prepare('INSERT INTO reminders (user_id, channel, address, title, message, run_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(Number(userId), 'whatsapp', String(address), title || null, message || null, new Date(runAtISO).toISOString());
    return res.json({ ok: true, id: info.lastInsertRowid });
  } catch (e) {
    return res.status(500).json({ error: 'Failed to create WhatsApp reminder' });
  }
}

export async function dispatchDueReminders(){
  const nowIso = new Date().toISOString();
  const due = db.prepare('SELECT * FROM reminders WHERE sent_at IS NULL AND run_at <= ? ORDER BY run_at ASC LIMIT 20').all(nowIso);
  if (!due.length) return;
  const mailer = await getMailer();
  const FROM = process.env.FROM_EMAIL || 'no-reply@ska.local';
  const twilioSid = process.env.TWILIO_ACCOUNT_SID;
  const twilioAuth = process.env.TWILIO_AUTH_TOKEN;
  const twilioFrom = process.env.TWILIO_WHATSAPP_FROM; // e.g., whatsapp:+1...
  let twilioClient = null;
  if (twilioSid && twilioAuth) {
    const tw = await import('twilio');
    twilioClient = tw.default(twilioSid, twilioAuth);
  }
  for (const r of due) {
    try {
      if (r.channel === 'email') {
        if (!mailer) throw new Error('SMTP not configured');
        await mailer.sendMail({ from: FROM, to: r.address, subject: r.title || 'Reminder', text: r.message || 'Upcoming task' });
      } else if (r.channel === 'whatsapp') {
        if (!twilioClient || !twilioFrom) throw new Error('Twilio not configured');
        await twilioClient.messages.create({ from: twilioFrom, to: `whatsapp:${r.address.replace(/^whatsapp:/,'')}`, body: r.message || r.title || 'Reminder' });
      }
      db.prepare('UPDATE reminders SET sent_at = ? , error = NULL WHERE id = ?').run(new Date().toISOString(), r.id);
    } catch (e) {
      db.prepare('UPDATE reminders SET error = ? WHERE id = ?').run(String(e.message || e), r.id);
    }
  }
}
