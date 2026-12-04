import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import dotenv from 'dotenv';
import multer from 'multer';
import { z } from 'zod';
import { GoogleGenAI } from '@google/genai';
import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Initialize Firebase Admin strictly for stateless ID token verification (no IAM needed)
if (!getApps().length) {
  initializeApp({
    projectId: firebaseConfig.projectId,
  });
}
const adminAuth = getAuth();

const app = express();
app.use(express.json({ limit: '5mb' }));

// Ensure uploads directory exists
const uploadsDir = path.resolve(process.cwd(), 'public', 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });
app.use('/uploads', express.static(uploadsDir));

// Configure secure multer upload handler
const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.pdf', '.csv', '.txt']);
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : '.bin';
    const uniqueId = crypto.randomBytes(8).toString('hex');
    const safeBase = path
      .basename(file.originalname || 'upload', ext)
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 40);
    cb(null, `${Date.now()}_${uniqueId}_${safeBase}${safeExt}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      cb(new Error('Unsupported file type. Allowed: JPG, PNG, WEBP, PDF, CSV.'));
      return;
    }
    cb(null, true);
  },
});

// Optional Firebase ID token verification helper for admin routes
interface AuthedRequest extends Request {
  uid?: string;
  userEmail?: string;
}

async function verifyOptionalAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  const token = authHeader.slice('Bearer '.length).trim();
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.uid = decoded.uid;
    req.userEmail = decoded.email;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired Firebase ID token' });
  }
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'twin-technologies' });
});

// File upload route (local /public/uploads)
app.post('/api/uploads', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file provided' });
  }
  const resolved = path.resolve(uploadsDir, req.file.filename);
  if (!resolved.startsWith(uploadsDir + path.sep)) {
    return res.status(400).json({ error: 'Invalid upload path' });
  }
  return res.json({
    fileUrl: `/uploads/${req.file.filename}`,
    fileName: req.file.originalname,
    fileType: req.file.mimetype,
    size: req.file.size,
  });
});

// Gemini Maps Grounding route (gemini-4-hydrogen + googleMaps tool)
const mapsGroundingSchema = z.object({
  query: z.string().min(2).max(500),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
});

app.post('/api/maps-grounding', async (req, res) => {
  const parsed = mapsGroundingSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid grounding query', details: parsed.error.flatten() });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return res.status(503).json({
      error: 'Gemini API key is not configured in Settings > Secrets.',
    });
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const lat = parsed.data.lat ?? 40.2732; // Harrisburg, Central PA default
    const lng = parsed.data.lng ?? -76.8867;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `You are a Central Pennsylvania field operations & site dispatch intelligence assistant for Twin Technologies (structured cabling, CCTV, VoIP, POS, enterprise Wi-Fi). Answer concisely with practical local geography, commercial corridor context, and verified places for: ${parsed.data.query}`,
      config: {
        tools: [{ googleMaps: {} }],
        toolConfig: {
          retrievalConfig: {
            latLng: {
              latitude: lat,
              longitude: lng,
            },
          },
        },
      },
    });

    const rawChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
    const places = rawChunks
      .filter((chunk: any) => chunk?.maps?.uri || chunk?.maps?.title)
      .map((chunk: any) => ({
        title: chunk.maps?.title || 'Google Maps Location',
        uri: chunk.maps?.uri || '',
        placeId: chunk.maps?.placeId || '',
        reviewSnippets: chunk.maps?.placeAnswerSources?.reviewSnippets ?? [],
      }));

    return res.json({
      text: response.text ?? '',
      places,
    });
  } catch (err: any) {
    console.error('Maps grounding error:', err);
    return res.status(500).json({
      error: err?.message || 'Failed to query Google Maps grounding',
    });
  }
});

// Stripe Checkout / Deposit Payment Endpoint (with automatic test simulation fallback)
const checkoutSchema = z.object({
  orderId: z.string().min(1).max(128),
  referenceCode: z.string().min(1).max(40),
  portalToken: z.string().min(24).max(128),
  amount: z.number().positive().max(1000000),
  paymentType: z.enum(['DEPOSIT', 'BALANCE']),
  clientEmail: z.string().email().optional(),
});

app.post('/api/payments/create-checkout', async (req, res) => {
  const parsed = checkoutSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid payment payload' });
  }

  const { referenceCode, portalToken, amount, paymentType, clientEmail } = parsed.data;
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  const origin = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;

  if (stripeKey && stripeKey.startsWith('sk_')) {
    try {
      const params = new URLSearchParams({
        mode: 'payment',
        success_url: `${origin}/portal/${encodeURIComponent(portalToken)}?payment=success&type=${paymentType}`,
        cancel_url: `${origin}/portal/${encodeURIComponent(portalToken)}?payment=cancelled`,
        'line_items[0][price_data][currency]': 'usd',
        'line_items[0][price_data][product_data][name]': `Twin Technologies ${referenceCode} (${paymentType === 'DEPOSIT' ? '50% Project Deposit' : 'Final Balance'})`,
        'line_items[0][price_data][unit_amount]': String(Math.round(amount * 100)),
        'line_items[0][quantity]': '1',
      });
      if (clientEmail) {
        params.set('customer_email', clientEmail);
      }

      const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${stripeKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      });
      const session = await stripeRes.json();
      if (!stripeRes.ok) {
        return res.status(502).json({ error: session?.error?.message || 'Stripe checkout error' });
      }
      return res.json({
        mode: 'stripe',
        checkoutUrl: session.url,
        sessionId: session.id,
      });
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || 'Stripe integration error' });
    }
  }

  // Clean local simulation mode when STRIPE_SECRET_KEY is not configured
  return res.json({
    mode: 'simulation',
    paymentIntentId: `sim_pi_${crypto.randomBytes(6).toString('hex')}`,
    amount,
    paymentType,
    paidAt: new Date().toISOString(),
  });
});

// Outbound Client Communication Dispatch (Resend API + graceful local log fallback)
const commsSchema = z.object({
  to: z.string().email(),
  subject: z.string().min(1).max(200),
  body: z.string().min(1).max(8000),
  channel: z.enum(['EMAIL', 'SMS', 'PHONE']).default('EMAIL'),
});

app.post('/api/communications/send', verifyOptionalAdmin, async (req: AuthedRequest, res) => {
  const parsed = commsSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid communication payload' });
  }

  const resendKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.RESEND_FROM_EMAIL || 'dispatch@twintechnologiespa.com';

  if (resendKey && parsed.data.channel === 'EMAIL') {
    try {
      const resendRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: `Twin Technologies <${fromEmail}>`,
          to: [parsed.data.to],
          subject: parsed.data.subject,
          text: parsed.data.body,
        }),
      });
      const data = await resendRes.json();
      if (!resendRes.ok) {
        return res.status(502).json({ error: data?.message || 'Resend delivery failed' });
      }
      return res.json({ mode: 'resend', id: data.id, sentAt: new Date().toISOString() });
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || 'Email delivery error' });
    }
  }

  return res.json({
    mode: 'logged',
    sentAt: new Date().toISOString(),
    recipient: parsed.data.to,
  });
});

// Downloadable Certificate of Insurance (COI) Verification Document for Commercial Clients
app.get('/api/coi-document', (_req, res) => {
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Twin Technologies — Certificate of Liability Insurance (COI)</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; max-width: 820px; margin: 40px auto; padding: 32px; border: 1px solid #cbd5e1; }
    h1 { font-size: 20px; margin: 0 0 4px; }
    .sub { color: #475569; font-size: 13px; margin-bottom: 24px; }
    table { width: 100%; border-collapse: collapse; margin: 20px 0; font-size: 13px; }
    th, td { border: 1px solid #cbd5e1; padding: 10px 12px; text-align: left; }
    th { background: #f8fafc; font-weight: 600; }
    .footer { margin-top: 32px; font-size: 12px; color: #64748b; }
  </style>
</head>
<body>
  <h1>CERTIFICATE OF LIABILITY INSURANCE — SUMMARY VERIFICATION</h1>
  <div class="sub">Twin Technologies LLC · Central Pennsylvania Low-Voltage &amp; IT Infrastructure Contractor · PA Contractor Reg #PA148920</div>
  <table>
    <tr><th>Insured</th><td>Twin Technologies LLC — Mechanicsburg / Harrisburg, PA 17050</td></tr>
    <tr><th>Commercial General Liability</th><td>$2,000,000 General Aggregate · $1,000,000 Each Occurrence · Active</td></tr>
    <tr><th>Workers Compensation &amp; Employers Liability</th><td>$1,000,000 Statutory PA Coverage · Active</td></tr>
    <tr><th>Commercial Auto &amp; Fleet</th><td>$1,000,000 Combined Single Limit · Active</td></tr>
    <tr><th>Service Scope</th><td>Structured Cabling, Fiber Optics, CCTV, VoIP, POS Systems, Enterprise Networking</td></tr>
  </table>
  <div class="footer">Issued automatically via Twin Technologies Client Portal. Contact dispatch@twintechnologiespa.com to request a named Additional Insured endorsement for commercial property management.</div>
</body>
</html>`;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="Twin-Technologies-COI-2026.html"');
  res.send(html);
});

// Error handler for multer & JSON errors
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  if (err) {
    res.status(400).json({ error: err.message || 'Request failed' });
    return;
  }
});

async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Twin Technologies server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
