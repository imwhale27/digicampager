import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

let db = null;
let initError = null;

try {
  if (!getApps().length && process.env.FIREBASE_SERVICE_ACCOUNT) {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT.trim();
    const serviceAccount = JSON.parse(raw);

    // Fix escaped newlines in private_key if pasted from certain editors/dashboards
    if (serviceAccount.private_key) {
      serviceAccount.private_key = serviceAccount.private_key.replace(/\\n/g, '\n');
    }

    initializeApp({
      credential: cert(serviceAccount),
    });
  }
  if (getApps().length) {
    db = getFirestore();
  }
} catch (err) {
  initError = err.message;
  console.error('Firebase Admin init error:', err);
}

const appId = process.env.APP_ID || 'default-app-id';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    console.error('Missing TELEGRAM_BOT_TOKEN');
    return res.status(500).json({ error: 'Missing TELEGRAM_BOT_TOKEN' });
  }

  const sendMessage = async (chatId, text) => {
    const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML' }),
    });
    return r.json();
  };

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});

    // 1. Incoming webhook when a guest taps Start in Telegram
    if (body.message?.chat) {
      const chatId = body.message.chat.id;
      const text = (body.message.text || '').trim();

      if (text.startsWith('/start TICKET_')) {
        const ticketId = text.replace('/start ', '').trim();
        const ticketNum = ticketId.replace('TICKET_', '');

        if (db) {
          const ref = db.doc(`artifacts/${appId}/public/data/queue/${ticketId}`);
          await ref.set(
            { telegramChatId: String(chatId), telegramLinked: true },
            { merge: true }
          );
        } else {
          console.error('Firestore db not initialized:', initError);
        }

        await sendMessage(
          chatId,
          `✅ <b>Digicam Pager Linked!</b>\n\nYou are connected for Ticket <b>#${ticketNum.padStart(3, '0')}</b>. We will buzz you here when it is your turn!`
        );
      } else if (text.startsWith('/start')) {
        await sendMessage(
          chatId,
          '📸 Scan the QR code at the Digicam Booth to get a ticket first, then tap "Link Telegram Alerts".'
        );
      }
      return res.status(200).json({ ok: true });
    }

    // 2. Outgoing alert triggered by Staff Booth
    if (body.chatId && body.message) {
      const result = await sendMessage(body.chatId, body.message);
      return res.status(200).json(result);
    }

    return res.status(400).json({ error: 'Invalid payload' });
  } catch (err) {
    console.error('Telegram API error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
}
