const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');

let server;
let origin;
let dataDirectory;

before(async () => {
  dataDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'aha-portfolio-'));
  process.env.DATA_DIR = dataDirectory;
  process.env.BOOKING_URL = 'https://example.com/book';
  const app = require('../server');
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve);
  });
  origin = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await fs.rm(dataDirectory, { recursive: true, force: true });
});

test('health endpoint is ready', async () => {
  const response = await fetch(`${origin}/api/health`);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.ok, true);
});

test('project endpoint returns all ten systems', async () => {
  const response = await fetch(`${origin}/api/projects`);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.projects.length, 10);
  assert.equal(body.projects[0].slug, 'ai-lead-qualification-booking');
});

test('unknown project returns 404', async () => {
  const response = await fetch(`${origin}/api/projects/not-a-project`);
  assert.equal(response.status, 404);
});

test('invalid inquiry returns field errors', async () => {
  const response = await fetch(`${origin}/api/inquiries`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: 'A', email: 'bad' })
  });
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.equal(body.ok, false);
  assert.ok(body.errors.name);
  assert.ok(body.errors.email);
});

test('valid inquiry is stored and returns booking link', async () => {
  const inquiry = {
    name: 'Jane Test',
    email: 'jane@example.com',
    company: 'Test Company',
    audience: 'Coach',
    project: 'client-onboarding-concierge',
    budget: '$1,500–$3,000',
    timeline: 'Within 30 days',
    message: 'We need a consistent onboarding process for new coaching clients.',
    consent: true,
    website: ''
  };
  const response = await fetch(`${origin}/api/inquiries`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(inquiry)
  });
  assert.equal(response.status, 201);
  const body = await response.json();
  assert.equal(body.ok, true);
  assert.equal(body.bookingUrl, 'https://example.com/book');

  const saved = JSON.parse(await fs.readFile(path.join(dataDirectory, 'inquiries.json'), 'utf8'));
  assert.equal(saved.length, 1);
  assert.equal(saved[0].email, inquiry.email);
  assert.equal(saved[0].source, 'portfolio-landing-page');
});
