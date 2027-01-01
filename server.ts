import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Trust reverse proxy headers in hosted environments
app.set('trust proxy', 1);

// Ephemeral signing key fallback if SESSION_SECRET is unset
const SIGNING_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface VerifiedTransaction {
  reference: string;
  orderNumber: string;
  amountKobo: number;
  currency: string;
  status: string;
  channel?: string;
  customerEmail: string;
  paidAt: string;
  verifiedAt: string;
  source: 'verify_api' | 'webhook';
  signatureToken: string;
}

const verifiedTransactions = new Map<string, VerifiedTransaction>();
const processedWebhookEvents = new Set<string>();

function signVerificationToken(reference: string, orderNumber: string, amountKobo: number): string {
  return crypto
    .createHmac('sha256', SIGNING_SECRET)
    .update(`${reference}:${orderNumber}:${amountKobo}`)
    .digest('hex');
}

function getPaystackSecret(): string {
  return (process.env.PAYSTACK_SECRET_KEY || '').trim();
}

function getPaystackWebhookSecret(): string {
  return (process.env.PAYSTACK_WEBHOOK_SECRET || process.env.PAYSTACK_SECRET_KEY || '').trim();
}

function getPaystackMode(): 'live' | 'test' | 'unconfigured' {
  const key = getPaystackSecret();
  if (!key) return 'unconfigured';
  if (key.startsWith('sk_live_')) return 'live';
  if (key.startsWith('sk_test_')) return 'test';
  return 'unconfigured';
}

function resolveAppBaseUrl(req: Request): string {
  const envUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (envUrl && /^https?:\/\//.test(envUrl)) {
    return envUrl;
  }
  const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'https';
  const host = (req.headers['x-forwarded-host'] as string) || req.headers.host || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

// Webhook endpoint MUST read raw body BEFORE express.json()
app.post(
  '/api/payments/paystack/webhook',
  express.raw({ type: 'application/json', limit: '1mb' }),
  (req: Request, res: Response) => {
    const secret = getPaystackWebhookSecret();
    if (!secret) {
      res.status(503).json({ error: 'Paystack webhook secret is not configured.' });
      return;
    }

    const signature = req.header('x-paystack-signature') || '';
    const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from('');
    const computed = crypto.createHmac('sha512', secret).update(rawBody).digest('hex');

    const sigBuf = Buffer.from(signature, 'utf8');
    const compBuf = Buffer.from(computed, 'utf8');
    if (sigBuf.length !== compBuf.length || !crypto.timingSafeEqual(sigBuf, compBuf)) {
      res.status(401).json({ error: 'Invalid webhook signature.' });
      return;
    }

    try {
      const event = JSON.parse(rawBody.toString('utf8')) as {
        event?: string;
        data?: {
          id?: number | string;
          reference?: string;
          status?: string;
          amount?: number;
          currency?: string;
          channel?: string;
          paid_at?: string;
          customer?: { email?: string };
          metadata?: { orderNumber?: string };
        };
      };

      const reference = event.data?.reference || '';
      const eventKey = `${event.event || 'unknown'}:${event.data?.id || ''}:${reference}`;
      if (processedWebhookEvents.has(eventKey)) {
        res.status(200).json({ received: true, duplicate: true });
        return;
      }
      processedWebhookEvents.add(eventKey);

      if (event.event === 'charge.success' && event.data?.status === 'success' && reference) {
        const orderNumber = event.data.metadata?.orderNumber || '';
        const amountKobo = Number(event.data.amount || 0);
        const currency = event.data.currency || 'NGN';
        verifiedTransactions.set(reference, {
          reference,
          orderNumber,
          amountKobo,
          currency,
          status: 'success',
          channel: event.data.channel,
          customerEmail: event.data.customer?.email || '',
          paidAt: event.data.paid_at || new Date().toISOString(),
          verifiedAt: new Date().toISOString(),
          source: 'webhook',
          signatureToken: signVerificationToken(reference, orderNumber, amountKobo),
        });
      }

      res.status(200).json({ received: true });
    } catch {
      res.status(400).json({ error: 'Malformed webhook payload.' });
    }
  },
);

// Standard JSON parsing for remaining API routes
app.use(express.json({ limit: '1mb' }));

// Security headers for non-framed API safety (avoid X-Frame-Options for AI Studio iframe preview)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'tj-herbs',
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/payments/config', (_req, res) => {
  const mode = getPaystackMode();
  res.json({
    paystackConfigured: mode !== 'unconfigured',
    mode,
    currency: 'NGN',
    whatsappDefault: (process.env.WHATSAPP_DEFAULT_NUMBER || '').trim(),
  });
});

const initializeSchema = z.object({
  orderNumber: z.string().regex(/^[A-Z0-9\-]{6,40}$/),
  email: z.string().email().max(200),
  amountNaira: z.number().finite().positive().max(500000000),
  customerName: z.string().min(2).max(160),
  callbackPath: z.string().max(160).optional(),
  items: z
    .array(
      z.object({
        productId: z.string().max(128),
        name: z.string().max(180),
        sizeName: z.string().max(80).optional(),
        quantity: z.number().int().positive().max(500),
        unitPrice: z.number().nonnegative().max(100000000),
      }),
    )
    .min(1)
    .max(50),
});

app.post('/api/payments/paystack/initialize', async (req: Request, res: Response) => {
  const secret = getPaystackSecret();
  if (!secret || getPaystackMode() === 'unconfigured') {
    res.status(503).json({
      configured: false,
      error:
        'Paystack is not configured on the server yet. Please set PAYSTACK_SECRET_KEY in environment secrets, or complete this order via WhatsApp Enquiry / Bank Transfer.',
    });
    return;
  }

  const parsed = initializeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid payment initialization details.', details: parsed.error.flatten() });
    return;
  }

  const { orderNumber, email, amountNaira, customerName, callbackPath, items } = parsed.data;
  const amountKobo = Math.round(amountNaira * 100);
  const reference = `TJH-${orderNumber}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

  const safeCallbackPath =
    callbackPath && callbackPath.startsWith('/') && !callbackPath.startsWith('//')
      ? callbackPath
      : '/order-confirmation';
  const callbackUrl = `${resolveAppBaseUrl(req)}${safeCallbackPath}?order=${encodeURIComponent(orderNumber)}&reference=${encodeURIComponent(reference)}`;

  try {
    const paystackRes = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secret}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        amount: amountKobo,
        currency: 'NGN',
        reference,
        callback_url: callbackUrl,
        metadata: {
          orderNumber,
          customerName,
          itemCount: items.reduce((sum, i) => sum + i.quantity, 0),
          custom_fields: [
            { display_name: 'Order Number', variable_name: 'order_number', value: orderNumber },
            { display_name: 'Customer', variable_name: 'customer_name', value: customerName },
          ],
        },
      }),
    });

    const data = (await paystackRes.json()) as {
      status?: boolean;
      message?: string;
      data?: { authorization_url?: string; access_code?: string; reference?: string };
    };

    if (!paystackRes.ok || !data.status || !data.data?.authorization_url) {
      res.status(502).json({
        error: data.message || 'Unable to initialize Paystack transaction. Please try again.',
      });
      return;
    }

    res.json({
      configured: true,
      authorizationUrl: data.data.authorization_url,
      accessCode: data.data.access_code,
      reference: data.data.reference || reference,
      amountKobo,
    });
  } catch {
    res.status(502).json({ error: 'Network error communicating with Paystack.' });
  }
});

const verifySchema = z.object({
  reference: z.string().regex(/^[A-Za-z0-9_\-]{6,120}$/),
  orderNumber: z.string().regex(/^[A-Z0-9\-]{6,40}$/),
  expectedAmountNaira: z.number().finite().positive().max(500000000).optional(),
});

app.post('/api/payments/paystack/verify', async (req: Request, res: Response) => {
  const secret = getPaystackSecret();
  if (!secret || getPaystackMode() === 'unconfigured') {
    res.status(503).json({
      configured: false,
      verified: false,
      error: 'Paystack verification is unavailable until PAYSTACK_SECRET_KEY is configured.',
    });
    return;
  }

  const parsed = verifySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ verified: false, error: 'Invalid verification request.' });
    return;
  }

  const { reference, orderNumber, expectedAmountNaira } = parsed.data;

  // Return cached idempotent verification if already confirmed via webhook or prior API verify
  const cached = verifiedTransactions.get(reference);
  if (cached && cached.status === 'success') {
    if (expectedAmountNaira !== undefined && cached.amountKobo < Math.round(expectedAmountNaira * 100)) {
      res.status(400).json({ verified: false, error: 'Verified payment amount is lower than order total.' });
      return;
    }
    res.json({ verified: true, transaction: cached });
    return;
  }

  try {
    const paystackRes = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${secret}`,
        },
      },
    );

    const payload = (await paystackRes.json()) as {
      status?: boolean;
      message?: string;
      data?: {
        status?: string;
        reference?: string;
        amount?: number;
        currency?: string;
        channel?: string;
        paid_at?: string;
        customer?: { email?: string };
        metadata?: { orderNumber?: string };
      };
    };

    if (!paystackRes.ok || !payload.status || !payload.data) {
      res.status(400).json({
        verified: false,
        error: payload.message || 'Paystack could not verify this transaction reference.',
      });
      return;
    }

    const tx = payload.data;
    if (tx.status !== 'success') {
      res.status(400).json({
        verified: false,
        status: tx.status || 'failed',
        error: `Payment status is "${tx.status || 'unsuccessful'}".`,
      });
      return;
    }

    if ((tx.currency || '').toUpperCase() !== 'NGN') {
      res.status(400).json({ verified: false, error: 'Unexpected payment currency.' });
      return;
    }

    const amountKobo = Number(tx.amount || 0);
    if (expectedAmountNaira !== undefined && amountKobo < Math.round(expectedAmountNaira * 100)) {
      res.status(400).json({ verified: false, error: 'Verified amount does not cover the order total.' });
      return;
    }

    const txOrderNumber = tx.metadata?.orderNumber || orderNumber;
    const record: VerifiedTransaction = {
      reference: tx.reference || reference,
      orderNumber: txOrderNumber,
      amountKobo,
      currency: 'NGN',
      status: 'success',
      channel: tx.channel,
      customerEmail: tx.customer?.email || '',
      paidAt: tx.paid_at || new Date().toISOString(),
      verifiedAt: new Date().toISOString(),
      source: 'verify_api',
      signatureToken: signVerificationToken(tx.reference || reference, txOrderNumber, amountKobo),
    };

    verifiedTransactions.set(record.reference, record);
    res.json({ verified: true, transaction: record });
  } catch {
    res.status(502).json({ verified: false, error: 'Could not reach Paystack verification service.' });
  }
});

app.get('/api/payments/status/:reference', (req: Request, res: Response) => {
  const reference = req.params.reference || '';
  if (!/^[A-Za-z0-9_\-]{6,120}$/.test(reference)) {
    res.status(400).json({ found: false });
    return;
  }
  const tx = verifiedTransactions.get(reference);
  if (!tx) {
    res.json({ found: false });
    return;
  }
  res.json({
    found: true,
    verified: tx.status === 'success',
    reference: tx.reference,
    orderNumber: tx.orderNumber,
    amountNaira: tx.amountKobo / 100,
    currency: tx.currency,
    channel: tx.channel,
    paidAt: tx.paidAt,
    verifiedAt: tx.verifiedAt,
    source: tx.source,
  });
});

// SEO: robots.txt & sitemap.xml
app.get('/robots.txt', (req, res) => {
  const baseUrl = resolveAppBaseUrl(req);
  res.type('text/plain').send(
    [
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin',
      'Disallow: /account',
      'Disallow: /checkout',
      `Sitemap: ${baseUrl}/sitemap.xml`,
    ].join('\n'),
  );
});

app.get('/sitemap.xml', (req, res) => {
  const baseUrl = resolveAppBaseUrl(req);
  const paths = [
    '/',
    '/shop',
    '/category/herbal-medicine',
    '/category/beauty-skincare',
    '/category/perfumes-fragrances',
    '/offers',
    '/about',
    '/contact',
    '/track-order',
    '/faq',
    '/privacy-policy',
    '/terms',
    '/shipping-policy',
    '/returns-policy',
  ];
  const today = new Date().toISOString().split('T')[0];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths
  .map(
    (p) => `  <url>
    <loc>${baseUrl}${p}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${p === '/' || p === '/shop' ? 'daily' : 'weekly'}</changefreq>
    <priority>${p === '/' ? '1.0' : p === '/shop' ? '0.9' : '0.7'}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>`;
  res.type('application/xml').send(xml);
});

async function startServer() {
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TJ Herbs server running on http://localhost:${PORT} (${isProd ? 'production' : 'development'})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start TJ Herbs server:', err);
  process.exit(1);
});
