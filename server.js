require('dotenv').config();

const express = require('express');
const helmet = require('helmet');
const path = require('node:path');
const projects = require('./data/projects.json');
const { validateInquiry, saveInquiry } = require('./lib');

const app = express();
const isProduction = process.env.NODE_ENV === 'production';

if (isProduction) app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'"],
        imgSrc: ["'self'", 'data:'],
        fontSrc: ["'self'"],
        connectSrc: ["'self'"],
        frameAncestors: ["'none'"],
        formAction: ["'self'"],
        baseUri: ["'self'"],
        objectSrc: ["'none'"],
        upgradeInsecureRequests: isProduction ? [] : null
      }
    },
    crossOriginEmbedderPolicy: false
  })
);

app.use(express.json({ limit: '40kb', type: 'application/json' }));
app.use(express.urlencoded({ extended: false, limit: '40kb' }));

const rateBuckets = new Map();
const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT = 5;

function inquiryRateLimit(req, res, next) {
  const now = Date.now();
  const key = req.ip || req.socket.remoteAddress || 'unknown';
  const recent = (rateBuckets.get(key) || []).filter((time) => now - time < RATE_WINDOW_MS);

  if (recent.length >= RATE_LIMIT) {
    const retryAfter = Math.ceil((RATE_WINDOW_MS - (now - recent[0])) / 1000);
    res.set('Retry-After', String(retryAfter));
    return res.status(429).json({
      ok: false,
      message: 'Too many requests. Please wait a few minutes and try again.'
    });
  }

  recent.push(now);
  rateBuckets.set(key, recent);
  next();
}

function publicConfig() {
  return {
    siteName: process.env.SITE_NAME || 'SignalStack AI',
    ownerName: process.env.OWNER_NAME || 'Your Name',
    contactEmail: process.env.CONTACT_EMAIL || 'hello@example.com',
    bookingUrl: process.env.BOOKING_URL || '',
    siteUrl: process.env.SITE_URL || 'http://localhost:3000'
  };
}

app.get('/api/health', (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ ok: true, service: 'aha-ai-automation-portfolio' });
});

app.get('/api/config', (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json(publicConfig());
});

app.get('/api/projects', (_req, res) => {
  res.set('Cache-Control', 'public, max-age=300');
  res.json({ projects });
});

app.get('/api/projects/:slug', (req, res) => {
  const project = projects.find((item) => item.slug === req.params.slug);
  if (!project) return res.status(404).json({ ok: false, message: 'Project not found.' });
  res.set('Cache-Control', 'public, max-age=300');
  return res.json({ project });
});

async function forwardToAha(record) {
  const url = process.env.AHA_WEBHOOK_URL;
  if (!url) return;

  const nameParts = record.name.trim().split(/\s+/);
  const firstName = nameParts.shift() || record.name;
  const lastName = nameParts.join(' ');
  const {
    userAgent: _userAgent,
    website: _honeypot,
    ...safeRecord
  } = record;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(process.env.AHA_WEBHOOK_SECRET
          ? { 'x-webhook-secret': process.env.AHA_WEBHOOK_SECRET }
          : {})
      },
      body: JSON.stringify({
        event: 'portfolio.inquiry.created',
        data: {
          ...safeRecord,
          firstName,
          lastName
        }
      }),
      signal: controller.signal
    });
    if (!response.ok) console.error(`AHA webhook responded with ${response.status}`);
  } catch (error) {
    console.error(`AHA webhook delivery failed: ${error.message}`);
  } finally {
    clearTimeout(timeout);
  }
}

app.post('/api/inquiries', inquiryRateLimit, async (req, res, next) => {
  try {
    const { inquiry, errors, valid } = validateInquiry(req.body);
    const projectExists = projects.some(
      (project) => project.slug === inquiry.project || project.name === inquiry.project
    );
    if (!projectExists) errors.project = 'Select a valid project.';

    if (!valid || Object.keys(errors).length > 0) {
      return res.status(400).json({
        ok: false,
        message: 'Please review the highlighted fields.',
        errors
      });
    }

    const record = await saveInquiry(inquiry, {
      userAgent: req.get('user-agent')
    });

    void forwardToAha(record);

    const config = publicConfig();
    return res.status(201).json({
      ok: true,
      id: record.id,
      message: `Thanks, ${record.name.split(' ')[0]}. Your project inquiry is in.`,
      bookingUrl: config.bookingUrl
    });
  } catch (error) {
    return next(error);
  }
});

app.get('/robots.txt', (_req, res) => {
  const { siteUrl } = publicConfig();
  res.type('text/plain').send(`User-agent: *\nAllow: /\nSitemap: ${siteUrl.replace(/\/$/, '')}/sitemap.xml\n`);
});

app.get('/sitemap.xml', (_req, res) => {
  const { siteUrl } = publicConfig();
  const origin = siteUrl.replace(/\/$/, '');
  res
    .type('application/xml')
    .send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${origin}/</loc></url>\n</urlset>\n`);
});

const publicDirectory = path.join(__dirname, 'public');
app.use(
  express.static(publicDirectory, {
    maxAge: isProduction ? '1d' : 0,
    etag: true,
    extensions: ['html']
  })
);

app.use('/api', (_req, res) => {
  res.status(404).json({ ok: false, message: 'API route not found.' });
});

app.use((error, _req, res, _next) => {
  console.error(error);
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ ok: false, message: 'Request is too large.' });
  }
  return res.status(500).json({
    ok: false,
    message: 'Something went wrong. Please try again or use the contact email.'
  });
});

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`AHA automation portfolio running at http://0.0.0.0:${port}`);
  });
}

module.exports = app;
