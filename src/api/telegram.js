// api/telegram.js
export default async function handler(req, res) {
  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    return res.status(500).json({ error: 'Missing TELEGRAM_BOT_TOKEN in Vercel environment variables' });
  }

  const TELEGRAM_API = `https://api.telegram.org/bot${token}`;

  // Helper function to send a message via Telegram
  const sendMessage = async (chatId, text) => {
    const response = await fetch(`${TELEGRAM_API}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'HTML',
      }),
    });
    return response.json();
  };

  try {
    const body = req.body || {};

    // 1. Incoming webhook from Telegram (Guest taps "Start" in the bot)
    if (body.message && body.message.chat) {
      const chatId = body.message.chat.id;
      const text = (body.message.text || '').trim();

      if (text.startsWith('/start')) {
        const parts = text.split(' ');
        const payload = parts[1]; // e.g., "TICKET_42"

        if (payload) {
          const ticketLabel = payload.replace('TICKET_', '#');
          await sendMessage(
            chatId,
            `<b>Digicam Pager Linked!</b>\n\nYou're connected for Ticket <b>${ticketLabel}</b>. Keep this chat muted or unmuted—I'll buzz you right here when it's your turn to grab a camera.`
          );
        } else {
          await sendMessage(
            chatId,
            `<b>Welcome to Digicam Pager!</b>\n\nScan the QR code at the booth to grab a queue number first, then tap "Link Telegram Alerts" to connect your ticket here.`
          );
        }
      }

      // Always return 200 OK to Telegram so it doesn't keep retrying the webhook
      return res.status(200).json({ ok: true });
    }

    // 2. Outgoing alert triggered by your Staff Booth dashboard
    if (body.chatId && body.message) {
      const result = await sendMessage(body.chatId, body.message);
      return res.status(200).json(result);
    }

    return res.status(400).json({ error: 'Invalid request payload' });
  } catch (error) {
    console.error('Telegram API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
