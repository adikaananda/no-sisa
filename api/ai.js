// Vercel Serverless Function: proxy ke Gemini agar kunci API tidak pernah sampai ke browser.
// Set environment variable GEMINI_API_KEY di dashboard Vercel (Project > Settings > Environment Variables).
// GET  /api/ai  -> { ok: true } bila kunci tersedia
// POST /api/ai  -> { model, body } diteruskan ke generateContent

const ALLOWED_MODELS = /^gemini-[\w.-]+$/;
const MAX_BODY = 60_000;

export default async function handler(req, res) {
  const key = process.env.GEMINI_API_KEY;
  if (req.method === "GET") {
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json({ ok: Boolean(key) });
  }
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (!key) return res.status(503).json({ error: "AI belum dikonfigurasi" });

  const { model, body } = req.body || {};
  if (!ALLOWED_MODELS.test(model || "")) return res.status(400).json({ error: "Model tidak valid" });
  const payload = JSON.stringify({ contents: body?.contents, generationConfig: body?.generationConfig });
  if (payload.length > MAX_BODY) return res.status(413).json({ error: "Permintaan terlalu besar" });

  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: payload,
    });
    const text = await r.text();
    res.status(r.status).setHeader("Content-Type", "application/json");
    return res.send(text);
  } catch {
    return res.status(502).json({ error: "Layanan AI tidak dapat dihubungi" });
  }
}
