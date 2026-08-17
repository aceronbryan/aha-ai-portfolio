# How to Run the Portfolio Website with AHA Innovations

## Short answer

Do **not** try to upload `server.js` or the complete project into an AHA website page. The project is a Node.js/Express application, so it needs a Node-compatible web host such as Render, Railway, or a VPS.

The recommended setup is:

```text
Visitor
   ↓
Portfolio website on Render/Railway
   ↓ valid inquiry
Express API stores a backup
   ↓ webhook
AHA Innovations creates/updates the contact
   ↓
Pipeline + notifications + qualification workflow + calendar
```

AHA remains the CRM and automation system. The external host runs the website and its backend.

---

# Option comparison

| Option | Can use this project unchanged? | Backend form | AHA CRM connection | Recommendation |
|---|---:|---:|---:|---|
| External Node host + AHA webhook | Yes | Express | Inbound webhook | **Recommended** |
| Rebuild page in AHA Website/Funnel Builder | No; rebuild required | AHA native form | Native | Good for no-code users |
| Paste the current HTML into Custom Code | Only the visual shell | Current `/api` form will fail | Must replace form/API | Not recommended as a shortcut |
| iframe the externally hosted page in AHA | Technically possible in some contexts | Express | Webhook | Usually worse for SEO and usability |

AHA advertises websites, funnels, CRM, calendars, automated follow-ups, and workflow triggers/actions. Its current pricing page lists workflow triggers and actions from the Agency plan, so confirm that your account exposes the required trigger before integration.[1]

---

# Recommended method: external hosting connected to AHA

## Step 1 — Prepare the project

The project is in:

```text
aha-automation-portfolio/
```

From a terminal:

```bash
cd aha-automation-portfolio
cp .env.example .env
npm install
npm test
npm start
```

Confirm:

- `http://localhost:3000` opens the site.
- `http://localhost:3000/api/health` returns `ok: true`.
- All ten project cards load.
- A valid test form shows the success panel.

Do not commit `.env` or `data/inquiries.json`.

---

## Step 2 — Put the project in GitHub

1. Create an empty GitHub repository, for example:

   ```text
   aha-ai-portfolio
   ```

2. In the project directory, run:

   ```bash
   git init
   git add .
   git commit -m "Initial AHA automation portfolio"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/aha-ai-portfolio.git
   git push -u origin main
   ```

3. Open the repository in GitHub and confirm that:
   - `server.js` is present.
   - `public/` is present.
   - `data/projects.json` is present.
   - `.env` is **not** present.
   - `data/inquiries.json` is **not** present.

You can also upload the project files through GitHub’s browser interface, but do not upload `node_modules`.

---

## Step 3 — Deploy it on Render

Render is one straightforward choice. Railway or a VPS can use the same application settings.

1. Sign in to Render.
2. Select **New → Web Service**.
3. Connect the GitHub repository.
4. If the repository contains only this project, leave Root Directory blank. If it contains the project as a subfolder, set:

   ```text
   aha-automation-portfolio
   ```

5. Choose a current Node environment.
6. Set the build command:

   ```bash
   npm ci
   ```

7. Set the start command:

   ```bash
   npm start
   ```

8. Set the health-check path:

   ```text
   /api/health
   ```

9. Add environment variables:

   ```env
   NODE_ENV=production
   SITE_URL=https://YOUR-RENDER-DOMAIN.onrender.com
   SITE_NAME=Your Portfolio Brand
   OWNER_NAME=Your Name
   CONTACT_EMAIL=you@yourdomain.com
   BOOKING_URL=
   AHA_WEBHOOK_URL=
   ```

10. Deploy.
11. Open the generated Render URL.
12. Confirm `/api/health`, `/api/projects`, `/privacy.html`, `/robots.txt`, and `/sitemap.xml` work.

### Persistent lead storage

The app stores a local backup in `data/inquiries.json`. Many hosts use an ephemeral filesystem, so the file can disappear after a redeploy.

For persistent Render storage:

1. Add a persistent disk.
2. Mount it at a path such as:

   ```text
   /var/data/aha-portfolio
   ```

3. Add:

   ```env
   DATA_DIR=/var/data/aha-portfolio
   ```

If AHA will be your source of truth, the webhook record is the primary CRM copy. Persistent storage is still recommended as a delivery backup. For larger production use, replace JSON with a managed database.

---

# Configure AHA Innovations

## Step 4 — Create the AHA custom fields

Open the correct business/subaccount.

Go to **Settings → Custom Fields** and create:

| Field | Suggested type | Website value |
|---|---|---|
| Portfolio Audience | Dropdown | Business, Coach, Agency, Consultant, Other |
| Automation Project | Dropdown or single-line text | Project slug/name |
| Portfolio Budget | Dropdown | Budget range |
| Portfolio Timeline | Dropdown | Timeline |
| Portfolio Inquiry | Long text | Visitor’s message |
| Portfolio Inquiry ID | Single-line text | Website-generated UUID |
| Portfolio Consent | Checkbox | True/false |
| Portfolio Inquiry Date | Date/time | Submission date |
| Lead Source | Dropdown/text | `portfolio-landing-page` |

Use dropdown values that match the website where practical. This improves reporting and prevents inconsistent spellings.

---

## Step 5 — Create the pipeline

Go to **Opportunities → Pipelines**.

Create:

```text
Portfolio Inquiries
```

Suggested stages:

1. New Inquiry
2. Contacted
3. Qualified
4. Discovery Booked
5. Proposal Sent
6. Won
7. Nurture
8. Closed — Not a Fit

Decide which AHA user owns new inquiries.

---

## Step 6 — Create the discovery calendar

1. Go to **Calendars → Calendar Settings**.
2. Create or open the Discovery Call calendar.
3. Set:
   - Assigned user
   - Availability
   - Duration
   - Buffer
   - Minimum notice
   - Maximum booking window
   - Confirmation message
   - Reschedule/cancel behavior
   - Connected Google or Outlook calendar
4. Open the calendar’s sharing options.
5. Copy the public scheduling link. Current HighLevel-style calendar documentation places calendar sharing and embed options under Calendar Settings → Share.[2]
6. Add the scheduling link to the host’s environment variables:

   ```env
   BOOKING_URL=https://YOUR-AHA-CALENDAR-LINK
   ```

7. Redeploy/restart the app.

After a successful inquiry, the site will show **Book a discovery call** using this AHA calendar link.

---

## Step 7 — Create the inbound-webhook workflow

1. Go to **Automation → Workflows**.
2. Click **Create Workflow → Start from Scratch**.
3. Name it:

   ```text
   WEB | Portfolio Inquiry Intake | v1
   ```

4. Click **Add Trigger**.
5. Select **Inbound Webhook**.
6. AHA will generate a unique webhook URL.
7. Copy the URL.

Inbound webhooks are designed to start a workflow from JSON sent by an external application. Current documentation says the trigger generates a unique URL and lets downstream actions map webhook values.[3]

### If Inbound Webhook is missing

- Confirm you are in the correct subaccount.
- Confirm your role has workflow permissions.
- Confirm your AHA plan includes advanced/premium workflow triggers and actions.
- Ask AHA support to enable the relevant trigger.
- Alternative: use an AHA native form or an approved connector such as Zapier.

The HighLevel-style documentation describes Inbound Webhook as a premium trigger and notes that premium executions can have usage rules, so confirm charges in your AHA account.[4]

---

## Step 8 — Connect the deployed website to the AHA webhook

In Render/Railway, add:

```env
AHA_WEBHOOK_URL=PASTE-THE-AHA-WEBHOOK-URL
```

The optional secret can be set only if your receiving setup checks it:

```env
AHA_WEBHOOK_SECRET=YOUR-OPTIONAL-SECRET
```

A generated AHA inbound URL may not validate a custom secret header by itself. The URL must still be treated as confidential.

Save the environment variables and redeploy.

---

## Step 9 — Send sample data to AHA

AHA needs a sample payload before its field picker can show the website data.

1. In AHA, leave the inbound trigger open in test/sample mode.
2. Open the deployed website.
3. Submit the inquiry form using a test contact.
4. Return to AHA.
5. Click **Test Trigger**, **Load Data**, or the equivalent option.
6. Select the sample request.
7. Save it as the mapping reference.

The payload looks like:

```json
{
  "event": "portfolio.inquiry.created",
  "data": {
    "id": "generated-uuid",
    "name": "Jane Santos",
    "firstName": "Jane",
    "lastName": "Santos",
    "email": "jane@example.com",
    "company": "Northstar Coaching",
    "audience": "Coach",
    "project": "client-onboarding-concierge",
    "budget": "$1,500–$3,000",
    "timeline": "Within 30 days",
    "message": "We need a consistent onboarding process for new coaching clients.",
    "consent": true,
    "createdAt": "2026-08-16T00:00:00.000Z",
    "source": "portfolio-landing-page"
  }
}
```

Use AHA’s dynamic-value picker rather than manually typing merge-field syntax whenever possible.

---

## Step 10 — Create or update the AHA contact

After saving the webhook trigger, add **Create/Update Contact**.

Map:

| AHA contact field | Inbound value |
|---|---|
| First Name | `data.firstName` |
| Last Name | `data.lastName` |
| Email | `data.email` |
| Company | `data.company` where supported |
| Portfolio Audience | `data.audience` |
| Automation Project | `data.project` |
| Portfolio Budget | `data.budget` |
| Portfolio Timeline | `data.timeline` |
| Portfolio Inquiry | `data.message` |
| Portfolio Inquiry ID | `data.id` |
| Portfolio Consent | `data.consent` |
| Portfolio Inquiry Date | `data.createdAt` |
| Lead Source | `data.source` |

Email is included in the payload, so AHA can use it to find/create the contact. Current inbound-webhook documentation recommends mapping email or phone in Create/Update Contact so contact-dependent workflow actions can run.[5]

---

## Step 11 — Add CRM actions

After Create/Update Contact, add:

1. **Add Contact Tag**

   ```text
   SRC-Portfolio-Website
   ```

2. Add a project-specific tag if desired, such as:

   ```text
   INTEREST-Client-Onboarding
   ```

3. **Create/Update Opportunity**
   - Pipeline: Portfolio Inquiries
   - Stage: New Inquiry
   - Status: Open
   - Name: Contact Name — Automation Project
   - Owner: Selected user

4. **Add Contact Note**
   - Include message, budget, timeline, and inquiry ID.

5. **Send Internal Notification**
   - Email/app notification to the owner.
   - Include contact, project, budget, timeline, message, and record link.

6. **Create Task**
   - Task: Review portfolio inquiry
   - Due: within your response-time target
   - Assign to the opportunity owner

### Duplicate protection

Use email as the contact identity. For opportunities, decide whether the workflow should:

- Update an existing open Portfolio Inquiry, or
- Create one opportunity per requested project.

A safe default is one open opportunity per contact/project combination. Test duplicate submissions before launch.

---

## Step 12 — Add project routing

Add an **If/Else** branch based on `Automation Project`.

Example:

```text
IF project = ai-lead-qualification-booking
    → Add tag INTEREST-Lead-Conversion
    → Assign sales automation specialist

ELSE IF project = client-onboarding-concierge
    → Add tag INTEREST-Onboarding
    → Assign coach systems specialist

ELSE IF project = support-triage-handoff
    → Add tag INTEREST-Support-AI
    → Assign operations specialist

ELSE
    → General portfolio inquiry queue
```

You do not need ten entirely separate intake workflows. Keep one intake workflow, then route to specialized nurture or follow-up workflows.

---

## Step 13 — Send an acknowledgement

Only send email/SMS if your consent basis and local requirements allow it.

Example email:

**Subject:** We received your automation inquiry

```text
Hi {{contact.first_name}},

Thanks for sharing your workflow goal. I received your inquiry about {{contact.automation_project}} and will review the process, tools, and desired outcome.

If you want to choose a discovery time now, use this link:
{{custom_values.discovery_calendar_url}}

— Your Name
```

Do not start aggressive nurture automatically. Keep the acknowledgement transactional and relevant to the inquiry.

---

## Step 14 — Publish and test the complete flow

Test these paths:

1. New email address
2. Existing email address
3. Each major project category
4. Missing company
5. Long inquiry text
6. Repeat submission
7. Form validation failure
8. Website rate limit
9. AHA webhook temporarily disabled
10. Booking-link click
11. Contact creation
12. Opportunity creation
13. Owner assignment
14. Internal notification
15. Consent/opt-out behavior

Success criteria:

- Website shows one successful submission.
- Local/private backup is written.
- AHA receives one webhook execution.
- AHA creates or updates the correct contact.
- Custom fields are mapped correctly.
- One expected opportunity is present.
- The owner receives the notification/task.
- The calendar link opens the correct AHA calendar.

Only then publish the AHA workflow.

---

# Add a custom domain

A clean setup is:

```text
www.yourdomain.com        → Main AHA website, if used
portfolio.yourdomain.com  → This Node portfolio on Render/Railway
```

At your DNS provider:

1. Add the CNAME or A/ALIAS records required by the host.
2. Add the same custom domain in Render/Railway.
3. Wait for SSL issuance.
4. Change:

   ```env
   SITE_URL=https://portfolio.yourdomain.com
   ```

5. Redeploy.
6. Check `/robots.txt` and `/sitemap.xml` use the custom domain.
7. Add a navigation button from the AHA site to the portfolio.

Do not point the same hostname to both AHA and Render.

---

# Optional: add AHA chat to the external site

AHA-style chat widgets can be installed on external sites using embed code.[6]

However, this application uses a strict Content Security Policy. A third-party widget script will be blocked until its exact script, connection, frame, and image origins are added to Helmet’s CSP in `server.js`.

Safe process:

1. Create the widget in AHA.
2. Copy the exact embed code.
3. Identify every external domain used by the widget.
4. Add only those domains to the CSP directives.
5. Add the embed script before `</body>`.
6. Test desktop/mobile chat, consent, conversation routing, and page performance.

Do not disable the entire CSP just to make a widget work.

---

# Alternative: rebuild the landing page natively in AHA

Choose this if you do not want an external host.

## What changes

- Recreate the design in **Sites → Websites** or **Sites → Funnels**.
- Use an AHA native form.
- Use an AHA form-submission workflow instead of `/api/inquiries`.
- Use an AHA calendar element or link.
- Store contacts directly in AHA.
- Move project content into page sections or embedded static JavaScript.

## Native AHA steps

1. Go to **Sites → Websites/Funnels**.
2. Create a blank page.
3. Rebuild the hero, project grid, packages, process, FAQ, and contact sections with native rows/columns.
4. Use global colors and typography.
5. Create an AHA form containing the same fields.
6. Place the form in the contact section.
7. Create a workflow triggered by **Form Submitted**.
8. Update fields, create opportunity, assign owner, notify the team, and acknowledge the contact.
9. Add the AHA calendar element or scheduling link.
10. Connect the domain and publish.

AHA-style builders support custom code elements for embedded content, but pasting this project’s current `index.html` is not enough because `app.js` expects the Express endpoints `/api/projects`, `/api/config`, and `/api/inquiries`.[6]

### Why the native route takes more work

The existing site dynamically loads project data and submits to an Express API. AHA’s page builder can display HTML/CSS/JavaScript, but it does not replace the backend contract. To go native, the project data must be embedded and the form must be replaced with an AHA form.

---

# Which route should you choose?

Choose **external hosting + webhook** when you want:

- The finished design with minimal rebuilding
- Full control over code and SEO
- Server-side validation
- Private backup storage
- A custom API
- Future database or integration extensions

Choose **native AHA rebuild** when you want:

- No external Node host
- A fully no-code editing experience
- Native form and calendar elements
- All lead data to enter AHA directly
- Easier cloning within AHA

For this exact project, **external hosting + AHA webhook is the fastest and cleanest option**.

---

# Sources

1. [AHA Innovations — platform features and plans](https://www.aha-innovations.com/)
2. [HighLevel Support — Embedding calendars using HTML](https://help.gohighlevel.com/support/solutions/articles/48000982201-embedding-highlevel-calendars-using-html-code)
3. [HighLevel Support — Workflow Trigger: Inbound Webhook](https://help.gohighlevel.com/support/solutions/articles/155000003147-workflow-trigger-inbound-webhook)
4. [HighLevel Support — Inbound Webhook Premium Trigger](https://help.gohighlevel.com/support/solutions/articles/48001237383-how-to-use-the-inbound-webhook-workflow-premium-trigger)
5. [HighLevel Support — How to Use Webhooks](https://help.gohighlevel.com/support/solutions/articles/155000001183-how-to-use-webhooks-in-highlevel-zapier-)
6. [HighLevel Support — Embedded Live Chat Widget and Custom Code](https://help.gohighlevel.com/support/solutions/articles/155000007601-how-to-create-an-embedded-live-chat-widget)
