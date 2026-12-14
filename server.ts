import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '2mb' }));

const uploadsDir = path.resolve(__dirname, 'public', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir));

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Product Photo Upload Endpoint for Vendors
app.post('/api/uploads/product-image', (req, res) => {
  try {
    const { dataUrl } = req.body || {};
    if (typeof dataUrl !== 'string') {
      return res.status(400).json({ error: 'Invalid image payload.' });
    }
    const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      return res.status(400).json({ error: 'Supported image formats: PNG, JPG, WEBP.' });
    }
    const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > 1024 * 1024) {
      return res.status(413).json({ error: 'Image size must be under 1 MB.' });
    }
    const filename = `prod_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
    fs.writeFileSync(path.join(uploadsDir, filename), buffer);
    return res.json({ imageUrl: `/uploads/${filename}` });
  } catch (err) {
    console.error('Upload error:', err);
    return res.status(500).json({ error: 'Failed to save uploaded product image.' });
  }
});

// 1. AI Gift Concierge for Syrian Diaspora
app.post('/api/ai/gift-concierge', async (req, res) => {
  try {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
      });
    }

    const {
      recipientRelation = 'Mother',
      occasion = 'Family Celebration',
      governorate = 'Damascus',
      budgetUsd = 75,
      currency = 'USD',
      lang = 'ar',
      notes = '',
    } = req.body || {};

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `You are the luxury Syrian gifting concierge for SYRIANA CADEAU (operated by Syriana Trading - Qatar).
Recommend thoughtful gifts from these categories ONLY: [flowers, cakes, chocolate_sweets, perfumes, watches_jewelry, varied_gifts, accessories, mens, womens, kids, lingerie, shoes, restaurants, cafes, supermarket, mobiles, mobile_accessories, laptops_tablets, homeware, appliances, beauty_care, pharmacy_wellness, baby_gifts].
User request:
- Recipient: ${String(recipientRelation).slice(0, 80)}
- Occasion: ${String(occasion).slice(0, 80)}
- Syrian Governorate: ${String(governorate).slice(0, 60)}
- Budget: $${Number(budgetUsd) || 75} USD (viewing in ${String(currency).slice(0, 10)})
- Extra notes: ${String(notes).slice(0, 250)}
- Preferred output language: ${lang === 'en' ? 'English' : 'Arabic'}

Provide culturally authentic Syrian gifting advice, 3 recommended gift ideas mapped to the exact category IDs above, a recommended wrapping tier (standard, royal_velvet, or damascene_wood), and 2 heartfelt gift card messages (one Arabic, one English).`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            recommendedWrapping: { type: Type.STRING },
            recommendations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  categoryId: { type: Type.STRING },
                  reason: { type: Type.STRING },
                  estimatedUsd: { type: Type.NUMBER },
                },
                required: ['title', 'categoryId', 'reason', 'estimatedUsd'],
              },
            },
            cardMessageAr: { type: Type.STRING },
            cardMessageEn: { type: Type.STRING },
          },
          required: ['summary', 'recommendedWrapping', 'recommendations', 'cardMessageAr', 'cardMessageEn'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    return res.json(parsed);
  } catch (err) {
    console.error('AI Gift Concierge error:', err);
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to generate AI gift recommendations',
    });
  }
});

// 2. AI Gift Card Message Writer (Checkout)
app.post('/api/ai/gift-card-writer', async (req, res) => {
  try {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'Gemini API key is not configured on the server.',
      });
    }

    const { recipientName = '', occasion = 'Special Occasion', tone = 'warm', lang = 'ar' } = req.body || {};
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Write a refined, deeply heartfelt gift card message (max 45 words) for a gift delivered inside Syria from a loved one living abroad via SYRIANA CADEAU.
Recipient name: ${String(recipientName).slice(0, 80) || 'Beloved family'}
Occasion: ${String(occasion).slice(0, 80)}
Tone: ${String(tone).slice(0, 40)}
Language: ${lang === 'en' ? 'English' : 'Arabic'}
Output ONLY the message text with no quotation marks or preambles.`,
    });

    return res.json({ message: (response.text ?? '').trim() });
  } catch (err) {
    console.error('AI Gift Card error:', err);
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to write gift card message',
    });
  }
});

// 3. AI Operations & Accounting Analyst (Admin & Staff)
app.post('/api/ai/admin-insights', async (req, res) => {
  try {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'Gemini API key is not configured on the server.',
      });
    }

    const { metrics = {}, lang = 'ar', role = 'super_admin' } = req.body || {};
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `You are the Operations & Financial Intelligence Analyst for SYRIANA CADEAU (Syriana Trading - Qatar).
Role: ${String(role).slice(0, 30)}
Language: ${lang === 'en' ? 'English' : 'Arabic'}
Operational Snapshot JSON: ${JSON.stringify(metrics).slice(0, 3500)}

Provide a concise executive briefing covering:
1) Revenue, commission & settlement health (if super_admin) or governorate dispatch velocity (if staff).
2) Quality & complaint resolution priority.
3) 3 concrete operational next actions.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            headline: { type: Type.STRING },
            briefing: { type: Type.STRING },
            actionItems: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ['headline', 'briefing', 'actionItems'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    return res.json(parsed);
  } catch (err) {
    console.error('AI Admin Insights error:', err);
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to generate AI operational insights',
    });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const args = process.argv.slice(2);
  let port = Number(process.env.PORT) || 3000;
  for (let i = 0; i < args.length; i++) {
    if ((args[i] === '--port' || args[i] === '-p') && args[i + 1]) {
      const p = Number(args[i + 1]);
      if (!isNaN(p)) port = p;
    }
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`SYRIANA CADEAU server running on http://0.0.0.0:${port}`);
  });
}

void startServer();
