const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_AUDIENCES = new Set(['Business', 'Coach', 'Agency', 'Consultant', 'Other']);
const ALLOWED_BUDGETS = new Set(['Under $500', '$500–$1,500', '$1,500–$3,000', '$3,000+', 'Not sure']);
const ALLOWED_TIMELINES = new Set(['ASAP', 'Within 30 days', '1–3 months', 'Just exploring']);

function cleanText(value, maxLength = 500) {
  return String(value ?? '')
    .replace(/\0/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

function validateInquiry(body = {}) {
  const inquiry = {
    name: cleanText(body.name, 100),
    email: cleanText(body.email, 180).toLowerCase(),
    company: cleanText(body.company, 140),
    audience: cleanText(body.audience, 40),
    project: cleanText(body.project, 160),
    budget: cleanText(body.budget, 40),
    timeline: cleanText(body.timeline, 40),
    message: cleanText(body.message, 1500),
    consent: body.consent === true || body.consent === 'true' || body.consent === 'on',
    website: cleanText(body.website, 200)
  };

  const errors = {};
  if (inquiry.website) errors.form = 'Unable to submit this request.';
  if (inquiry.name.length < 2) errors.name = 'Enter your name.';
  if (!EMAIL_PATTERN.test(inquiry.email)) errors.email = 'Enter a valid email address.';
  if (!ALLOWED_AUDIENCES.has(inquiry.audience)) errors.audience = 'Select who this project is for.';
  if (!inquiry.project) errors.project = 'Select a project.';
  if (!ALLOWED_BUDGETS.has(inquiry.budget)) errors.budget = 'Select a budget range.';
  if (!ALLOWED_TIMELINES.has(inquiry.timeline)) errors.timeline = 'Select a timeline.';
  if (inquiry.message.length < 20) errors.message = 'Tell us a little more (at least 20 characters).';
  if (!inquiry.consent) errors.consent = 'Consent is required before submitting.';

  return { inquiry, errors, valid: Object.keys(errors).length === 0 };
}

let writeQueue = Promise.resolve();

function getDataFile() {
  const directory = process.env.DATA_DIR || path.join(__dirname, 'data');
  return { directory, file: path.join(directory, 'inquiries.json') };
}

async function readJsonArray(file) {
  try {
    const text = await fs.readFile(file, 'utf8');
    const parsed = JSON.parse(text);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

function saveInquiry(inquiry, requestMeta = {}) {
  const operation = async () => {
    const { directory, file } = getDataFile();
    await fs.mkdir(directory, { recursive: true });
    const existing = await readJsonArray(file);
    const record = {
      id: crypto.randomUUID(),
      ...inquiry,
      consent: Boolean(inquiry.consent),
      createdAt: new Date().toISOString(),
      source: 'portfolio-landing-page',
      userAgent: cleanText(requestMeta.userAgent, 300)
    };
    existing.push(record);
    const temporary = `${file}.${process.pid}.tmp`;
    await fs.writeFile(temporary, `${JSON.stringify(existing, null, 2)}\n`, { mode: 0o600 });
    await fs.rename(temporary, file);
    return record;
  };

  const result = writeQueue.then(operation, operation);
  writeQueue = result.catch(() => undefined);
  return result;
}

module.exports = { cleanText, validateInquiry, saveInquiry };
