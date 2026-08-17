# SignalStack AI — Full-Stack AHA Innovations Portfolio Landing Page

A complete, dependency-light portfolio website for presenting ten AHA Innovations AI automation projects. It includes a responsive frontend, an Express backend, project APIs, inquiry validation, private local lead storage, an optional AHA webhook, rate limiting, security headers, SEO files, a privacy template, and automated API tests.

> **Status:** Working reference implementation. Replace the placeholder identity, contact details, booking URL, privacy text, and project claims before publishing it under your name.

---

## 1. What is included

### Frontend

- Conversion-focused one-page portfolio
- Responsive layout for desktop, tablet, and mobile
- Ten project cards loaded from the backend
- Filters for Revenue, Delivery, Retention, Operations, and Content
- Accessible project-detail dialog
- Four packaged service offers
- Four-stage implementation process
- Stakeholder positioning for Business, Coach, Client, and Agency
- FAQ section
- Project inquiry form
- Inquiry success state and configurable booking button
- Privacy-notice template
- Local SVG favicon and Open Graph image
- No external fonts, scripts, images, or CDNs

### Backend

- Node.js and Express
- `GET /api/projects` and individual project API
- Public branding configuration API
- Server-side inquiry validation
- Honeypot spam field
- In-memory per-IP inquiry rate limit
- Private JSON inquiry storage with serialized, atomic writes
- Optional forwarding to an AHA Innovations inbound webhook
- Helmet security headers and Content Security Policy
- Dynamic `robots.txt` and `sitemap.xml`
- Health endpoint for deployment monitoring
- Automated API tests using Node’s built-in test runner

---

## 2. Technology and architecture

```text
Browser
  ├── GET /                 → public/index.html
  ├── GET /styles.css       → responsive design system
  ├── GET /app.js           → project rendering, filters, dialog, form
  ├── GET /api/config       → brand name, owner, email, booking URL
  ├── GET /api/projects     → ten automation records
  └── POST /api/inquiries   → validation → private storage → optional AHA webhook

Express server
  ├── Helmet/CSP
  ├── JSON parser with 40 KB limit
  ├── Per-IP inquiry rate limit
  ├── Validation and normalization
  ├── Atomic JSON storage
  └── Static-file server
```

The browser never receives the stored inquiry file. There is intentionally no public endpoint for listing leads.

---

## 3. Project structure

```text
aha-automation-portfolio/
├── data/
│   ├── .gitkeep
│   └── projects.json          # Content for all ten systems
├── public/
│   ├── assets/
│   │   ├── favicon.svg
│   │   └── og-image.svg
│   ├── app.js                 # Frontend application logic
│   ├── index.html             # Landing page
│   ├── privacy.html           # Privacy template
│   └── styles.css             # Complete responsive styling
├── test/
│   └── api.test.js            # Health, project, validation, and storage tests
├── .env.example
├── .gitignore
├── lib.js                     # Validation and inquiry storage
├── package.json
├── README.md
└── server.js                  # Express app and APIs
```

After the first real inquiry, the backend creates `data/inquiries.json`. That file is excluded from Git.

---

## 4. Run locally

### Requirements

- Node.js 18.18 or newer
- npm

Check your versions:

```bash
node --version
npm --version
```

### Install and start

```bash
cd aha-automation-portfolio
cp .env.example .env
npm install
npm run dev
```

Open:

```text
http://localhost:3000
```

For a production-style start:

```bash
npm start
```

### Test the backend

```bash
npm test
```

The test suite verifies:

1. The health endpoint responds.
2. All ten projects are returned.
3. Unknown projects return 404.
4. Invalid inquiries produce field-level errors.
5. Valid inquiries are stored and return the configured booking URL.

---

## 5. Configure the site identity

Copy `.env.example` to `.env`, then edit:

```env
PORT=3000
NODE_ENV=development
SITE_URL=http://localhost:3000
SITE_NAME=SignalStack AI
OWNER_NAME=Your Name
CONTACT_EMAIL=hello@example.com
BOOKING_URL=https://cal.com/your-name/discovery
```

### Variables

| Variable | Purpose | Required |
|---|---|---:|
| `PORT` | HTTP port | No; defaults to `3000` |
| `NODE_ENV` | Use `production` after deployment | No |
| `SITE_URL` | Canonical public origin for the sitemap | Yes in production |
| `SITE_NAME` | Brand name shown throughout the landing page | Recommended |
| `OWNER_NAME` | Name shown in the contact section | Recommended |
| `CONTACT_EMAIL` | Public contact email | Yes in production |
| `BOOKING_URL` | Calendar link shown after a successful inquiry | Recommended |
| `AHA_WEBHOOK_URL` | Optional inbound workflow URL | No |
| `AHA_WEBHOOK_SECRET` | Optional secret sent as `x-webhook-secret` | No |
| `DATA_DIR` | Custom directory for inquiry storage | Recommended on hosted persistent disks |

Restart the server after changing environment variables.

### Also replace static metadata

Environment variables update visible text after JavaScript loads, but search/social metadata is static. Before launch, edit these in `public/index.html`:

- `<title>`
- Meta description
- Open Graph title and description
- Twitter/Open Graph image if desired

Also edit:

- `public/assets/og-image.svg`
- `public/privacy.html`
- Any example wording that does not match your actual service

---

## 6. Customize the ten project records

All project content lives in:

```text
data/projects.json
```

Each object contains:

```json
{
  "number": "01",
  "slug": "ai-lead-qualification-booking",
  "name": "AI Lead Qualification & Booking",
  "category": "Revenue",
  "difficulty": "Intermediate",
  "summary": "...",
  "outcome": "...",
  "bestFor": ["Coaches", "Consultants"],
  "workflow": ["Trigger", "Action", "Outcome"],
  "deliverables": ["..."],
  "aiRole": "...",
  "safeguards": ["..."],
  "kpis": ["..."],
  "stakeholderValue": {
    "Business": "...",
    "Coach": "...",
    "Client": "...",
    "Agency": "..."
  }
}
```

Rules:

1. Keep every `slug` unique.
2. Use one of the existing category names if you want the filter to work without code changes.
3. Keep project content factual.
4. Label demonstrations as demos. Do not imply real client results unless you have evidence and permission.
5. Restart the server after editing JSON.
6. Run `npm test` after changes.

To add an eleventh project, add an object and update the “10” counts and page copy in `index.html`.

---

## 7. How the inquiry form works

The form asks for:

- Name
- Email
- Company/brand
- Audience type
- Project
- Budget
- Timeline
- Desired improvement
- Contact consent

### Browser-side validation

`public/app.js` checks obvious missing or invalid values for fast feedback.

### Server-side validation

`lib.js` validates again because browser validation can be bypassed. The server:

- Normalizes whitespace
- Limits every field length
- Validates email format
- Allows only defined audience, budget, and timeline values
- Confirms that the project exists
- Requires a meaningful message
- Requires consent
- Rejects a filled honeypot field

### Storage

A valid inquiry is stored as a record similar to:

```json
{
  "id": "generated-uuid",
  "name": "Jane Santos",
  "email": "jane@example.com",
  "company": "Northstar Coaching",
  "audience": "Coach",
  "project": "client-onboarding-concierge",
  "budget": "$1,500–$3,000",
  "timeline": "Within 30 days",
  "message": "We need...",
  "consent": true,
  "createdAt": "2026-08-16T00:00:00.000Z",
  "source": "portfolio-landing-page",
  "userAgent": "..."
}
```

View local inquiries from the server terminal:

```bash
cat data/inquiries.json
```

Do not place this file in `public/`, commit it to Git, or expose it through an API.

---

## 8. Connect the form to AHA Innovations

The site works without AHA: inquiries are stored locally. To connect it, use an inbound webhook workflow if that capability is available on your AHA plan.

### A. Create the receiving workflow in AHA

The exact wording may vary by account.

1. Open the correct AHA business/subaccount.
2. Go to **Automation → Workflows**.
3. Create a workflow named:

   ```text
   WEB | Portfolio Inquiry Intake | v1
   ```

4. Select an **Inbound Webhook** trigger or the equivalent webhook receiver.
5. Copy the generated webhook URL.
6. Add workflow actions:
   - Find or create contact by email
   - Map contact name, email, company, and audience
   - Add tag `SRC-Portfolio-Website`
   - Add tag based on project interest
   - Create an opportunity in **New Lead**
   - Save budget, timeline, and message to fields/notes
   - Assign the correct owner
   - Send an internal notification
   - Start the correct qualification or follow-up workflow
7. Add duplicate protection so repeated submissions update one active opportunity instead of creating several.
8. Keep the workflow in Draft while testing.

### B. Configure the application

Add the URL to `.env`:

```env
AHA_WEBHOOK_URL=https://your-aha-webhook-url.example
AHA_WEBHOOK_SECRET=use-a-long-random-value-if-your-receiver-validates-it
```

Restart the server.

### C. Payload sent to AHA

```json
{
  "event": "portfolio.inquiry.created",
  "data": {
    "id": "uuid",
    "name": "Jane Santos",
    "firstName": "Jane",
    "lastName": "Santos",
    "email": "jane@example.com",
    "company": "Northstar Coaching",
    "audience": "Coach",
    "project": "client-onboarding-concierge",
    "budget": "$1,500–$3,000",
    "timeline": "Within 30 days",
    "message": "We need...",
    "consent": true,
    "createdAt": "ISO date",
    "source": "portfolio-landing-page"
  }
}
```

### D. Map fields

Recommended AHA fields:

| Website field | AHA destination |
|---|---|
| `data.firstName` | Contact first name |
| `data.lastName` | Contact last name |
| `data.email` | Contact email |
| `data.company` | Company/brand custom field |
| `data.audience` | Client type custom field |
| `data.project` | Automation interest custom field |
| `data.budget` | Budget range custom field |
| `data.timeline` | Purchase timeline custom field |
| `data.message` | Inquiry details or contact note |
| `data.consent` | Consent flag/source record |
| `data.createdAt` | Inquiry date |
| `data.source` | Lead source |

### E. Test the connection

1. Use a dedicated test contact.
2. Submit the website form.
3. Confirm the browser shows success.
4. Confirm `data/inquiries.json` contains the record.
5. Confirm the AHA workflow execution log received the payload.
6. Confirm the contact and opportunity were created once.
7. Confirm field mapping.
8. Confirm the internal notification reaches the correct user.
9. Test a duplicate email.
10. Test opt-out and invalid-data paths before publishing.

The webhook is deliberately non-blocking: a temporary AHA webhook failure does not erase the locally stored inquiry or make the visitor resubmit. Server logs show delivery errors so an operator can reconcile them.

---

## 9. API reference

### `GET /api/health`

Response:

```json
{ "ok": true, "service": "aha-ai-automation-portfolio" }
```

Use this as a hosting health-check path.

### `GET /api/config`

Returns only public configuration:

```json
{
  "siteName": "SignalStack AI",
  "ownerName": "Your Name",
  "contactEmail": "hello@example.com",
  "bookingUrl": "https://...",
  "siteUrl": "https://..."
}
```

Secrets are never returned.

### `GET /api/projects`

Returns:

```json
{ "projects": [ ...10 project objects... ] }
```

### `GET /api/projects/:slug`

Returns one project or 404.

### `POST /api/inquiries`

Content type:

```text
application/json
```

Success: HTTP 201

```json
{
  "ok": true,
  "id": "uuid",
  "message": "Thanks, Jane. Your project inquiry is in.",
  "bookingUrl": "https://..."
}
```

Validation failure: HTTP 400 with field errors.

Rate limit: five inquiry attempts per IP within 15 minutes. This is a lightweight in-memory control. For a multi-instance production deployment, replace it with a shared Redis-backed rate limiter.

---

## 10. Security and privacy

Already included:

- No `X-Powered-By` header
- Helmet security headers
- Content Security Policy
- No external scripts, styles, fonts, or images
- 40 KB request limit
- Server-side validation and length limits
- Honeypot spam check
- Per-IP form rate limit
- Private lead file permissions where supported
- Atomic inquiry-file writes
- No public lead-list endpoint
- Optional fixed webhook destination from server environment

Before production:

1. Set `NODE_ENV=production`.
2. Use HTTPS through your hosting provider.
3. Set a real `SITE_URL`.
4. Replace the privacy template with a notice reviewed for your business and jurisdictions.
5. Document data retention and deletion.
6. Restrict server and AHA user access.
7. Use a protected persistent disk or production database.
8. Back up inquiry records securely.
9. Avoid collecting unnecessary sensitive information.
10. Add CAPTCHA or a managed anti-abuse service if spam becomes material.
11. Add centralized logging and alerting.
12. If you run multiple server instances, replace JSON storage and in-memory rate limiting with shared infrastructure.

### Important JSON-storage limitation

Local JSON is appropriate for a portfolio demo, low-volume single-instance site, or development. It is not ideal for high-volume, serverless, multi-instance, or regulated deployments. For those environments, use PostgreSQL, MySQL, or another managed database and retain the same validation/API contract.

---

## 11. Accessibility

The page includes:

- Semantic headings and sections
- Skip link
- Keyboard-operable project cards
- Native `<dialog>` focus behavior
- Dialog Escape and backdrop closing
- Form labels and live status text
- Field-level error messages
- Visible focus styles
- Reduced-motion support
- Adequate touch targets
- No information conveyed only by animation

Manual checks before launch:

1. Navigate the entire page with Tab and Shift+Tab.
2. Open and close every project with keyboard controls.
3. Submit an empty form and confirm focus moves to the first error.
4. Test at 200% browser zoom.
5. Test with a screen reader.
6. Validate color contrast after changing brand colors.
7. Check phone widths from 320 px upward.

---

## 12. SEO and social sharing

Included:

- Descriptive title and meta description
- Open Graph/Twitter metadata
- Local social-sharing image
- Semantic content structure
- Dynamic `robots.txt`
- Dynamic `sitemap.xml`
- Fast local assets with no third-party render blocking

Before launch:

1. Set `SITE_URL` to the HTTPS production origin.
2. Replace metadata and Open Graph artwork.
3. Verify `/robots.txt` and `/sitemap.xml`.
4. Submit the sitemap to relevant webmaster tools.
5. Add a canonical URL if the same site can be reached through multiple domains.
6. Compress or rasterize the OG image if a platform does not preview SVG.
7. Add analytics only after updating the privacy notice and consent behavior as required.

---

## 13. Deploy to Render with persistent storage

A typical deployment:

1. Put this project in a Git repository.
2. Create a new **Web Service** in Render.
3. Select the repository.
4. If this folder is inside a larger repository, set the root directory to:

   ```text
   aha-automation-portfolio
   ```

5. Build command:

   ```bash
   npm ci
   ```

6. Start command:

   ```bash
   npm start
   ```

7. Add environment variables:

   ```env
   NODE_ENV=production
   SITE_URL=https://your-domain.example
   SITE_NAME=Your Brand
   OWNER_NAME=Your Name
   CONTACT_EMAIL=you@your-domain.example
   BOOKING_URL=https://your-calendar.example
   AHA_WEBHOOK_URL=https://your-webhook.example
   ```

8. Add a persistent disk and mount it, for example, at:

   ```text
   /var/data/aha-portfolio
   ```

9. Add:

   ```env
   DATA_DIR=/var/data/aha-portfolio
   ```

10. Set the health-check path:

    ```text
    /api/health
    ```

11. Deploy and test the checklist in Section 15.
12. Connect your custom domain and verify HTTPS.

If your hosting plan does not support a persistent disk, use a database instead of local JSON. Ephemeral filesystem data can disappear during redeploys or restarts.

---

## 14. Other deployment options

### Railway

- Create a service from the repository.
- Use `npm ci` and `npm start`.
- Add the environment variables.
- Add a persistent volume and set `DATA_DIR` to its mount path.
- Set `/api/health` as the health check if available.

### VPS

- Install Node.js LTS.
- Clone the repository.
- Run `npm ci --omit=dev`.
- Create a restricted service user.
- Store `.env` outside public web roots.
- Run with systemd or another process manager.
- Put Nginx/Caddy in front for HTTPS and proxying.
- Back up `DATA_DIR`.

### Serverless platforms

Do not rely on `data/inquiries.json` because the filesystem may be read-only or ephemeral. Replace `saveInquiry()` with a managed database or forward synchronously to a reliable API/queue.

---

## 15. Full launch checklist

### Brand and content

- [ ] Replace SignalStack AI and Your Name
- [ ] Replace `hello@example.com`
- [ ] Add the correct booking link
- [ ] Rewrite the privacy notice
- [ ] Update metadata and OG image
- [ ] Confirm every project statement is accurate
- [ ] Label demos, pilots, and live results correctly
- [ ] Remove services you do not actually offer

### Functional

- [ ] Homepage loads without console errors
- [ ] All ten project cards render
- [ ] Every category filter works
- [ ] Every project dialog opens and closes
- [ ] Query links such as `/?project=ai-lead-qualification-booking` work
- [ ] Package links preselect the correct project
- [ ] Form validation works on client and server
- [ ] Valid inquiry creates one private record
- [ ] Success panel displays
- [ ] Booking link goes to the intended calendar
- [ ] AHA receives and maps the webhook correctly
- [ ] Duplicate contact behavior is correct
- [ ] Health endpoint responds
- [ ] Privacy page loads

### Responsive and browser

- [ ] Chrome/Edge desktop
- [ ] Safari desktop and iPhone
- [ ] Android Chrome
- [ ] 320 px, 375 px, 768 px, 1024 px, and wide desktop
- [ ] Keyboard-only navigation
- [ ] Reduced-motion setting
- [ ] 200% zoom

### Security and operations

- [ ] HTTPS active
- [ ] `.env` is not committed
- [ ] Inquiry data is not publicly accessible
- [ ] Persistent storage/database configured
- [ ] Backups configured
- [ ] Access controls documented
- [ ] Webhook errors monitored
- [ ] Data retention schedule defined
- [ ] Test contacts removed before launch
- [ ] `npm test` passes

---

## 16. Troubleshooting

### Projects stay on “Loading automation systems”

- Confirm the server is running, not just `index.html` opened as a file.
- Open `/api/projects` directly.
- Check that `data/projects.json` is valid JSON.
- Review the browser console and server logs.

### Form returns 400

- Inspect the JSON response for field errors.
- Confirm the project value matches a current slug.
- Confirm consent is `true`.
- Keep the message at least 20 characters.

### Booking button does not appear

Set a nonempty `BOOKING_URL` and restart the server.

### Inquiry succeeds but AHA is empty

- Verify `AHA_WEBHOOK_URL`.
- Check server logs for timeout or non-2xx status.
- Inspect AHA workflow execution logs.
- Confirm the receiving workflow is published.
- Confirm JSON paths begin with `data.`.

### Inquiries disappear after deployment

Your host is using an ephemeral filesystem. Add a persistent disk with `DATA_DIR` or move storage to a managed database.

### Styles load locally but not behind a host

- Confirm the app is served from the domain root.
- Check CSP errors in the browser console.
- Do not inject unapproved inline scripts or remote fonts without updating security policy.

---

## 17. Recommended portfolio presentation

For each automation, add evidence as it becomes available:

1. A redacted AHA workflow screenshot
2. A process map
3. The AI prompt and guardrails
4. A test matrix
5. Baseline and post-launch KPIs
6. A 60–120 second walkthrough
7. A clear label: Demo, Internal, Pilot, or Live Client

Do not publish contact data, webhook URLs, private prompts, API keys, phone numbers, confidential client details, or unverified performance claims.

---

## 18. Commands summary

```bash
# Install
npm install

# Development
npm run dev

# Production
npm start

# Tests
npm test

# Health check
curl http://localhost:3000/api/health

# View project API
curl http://localhost:3000/api/projects
```

The application is ready when the homepage renders all ten projects, `npm test` passes, a valid form submission creates a private inquiry record, and the optional AHA workflow receives the mapped test payload exactly once.
