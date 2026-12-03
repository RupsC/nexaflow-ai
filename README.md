# NexaFlow AI — marketing website

A production-quality, single-page marketing site for **NexaFlow AI**, a fictional AI
software company selling an agentic workflow platform to enterprise operations teams.

Everything is static: plain HTML, CSS and JavaScript with **no build step, no
dependencies and no third-party requests** (no Google Fonts, no analytics, no CDNs).
Netlify can serve the folder exactly as it is.

---

## What the site is

| Section | Content |
| --- | --- |
| Navigation | Sticky, blurred header with anchor links (Features, How it works, Pricing, Customers, FAQ, Contact), a "Book a demo" CTA and an accessible mobile burger menu. |
| Hero | Positioning headline, supporting copy, two CTAs, trust bullets, and a CSS/SVG "run console" visual with a queued agent run, sparkline and floating metric cards. |
| Features | Six capability cards (process capture, model routing, connectors, evals & guardrails, human approvals, run traces). |
| How it works | Three steps plus a metrics band. |
| Pricing | Three tiers (Starter / Growth / Scale). Growth is highlighted as "Most popular". A working monthly ↔ annual toggle changes every price and the billing note; annual is labelled as 20% cheaper. |
| Customers | Three testimonials with invented names, roles and companies. |
| FAQ | Six questions in a real accordion (`aria-expanded`, `aria-controls`, one panel open at a time, arrow/Home/End keys). |
| Contact | Name, email, subject and message with inline validation, a live character counter and a success state. |
| Footer | Brand block, three link columns, fictional-content note and copyright. |

The product story is consistent throughout: describe a workflow in plain English,
NexaFlow routes each step to the right model, runs it in your systems with approvals
and guardrails, and shows a full trace of every run.

---

## Project structure

```
.
├── index.html               # the whole page: landmarks, sections, inline SVG icon sprite
├── styles.css               # design tokens, layout, components, responsive + reduced-motion rules
├── validation.js            # contact-form rules + form wiring (exposes window.NexaFlowValidation)
├── app.js                   # header/mobile nav, active nav link, reveal-on-scroll, pricing toggle, FAQ accordion
├── scroll-fix.js            # makes in-page nav links land on the right section (loaded after app.js)
├── assets/
│   ├── logo.svg             # wordmark mark used in the header
│   └── favicon.svg          # favicon / social mark
├── tests/
│   ├── validation.test.js   # Node unit tests for every form rule
│   ├── nav-behaviour.test.js # Node static/structure checks for in-page navigation
│   ├── hand-click-check.js  # optional: drives a real Chromium and records where each link lands
│   └── browser-check.html   # 55 in-browser checks: sections, links, accordion, toggle, form, 1440/768/390 layouts
└── README.md
```

No generated files, no bundler output, nothing to git-ignore.

---

## Run it locally

Any static file server works. From the repository root:

```bash
# Python (already installed on macOS/Linux)
python3 -m http.server 8080
# then open http://localhost:8080
```

or

```bash
npx serve .          # Node
php -S localhost:8080
```

Opening `index.html` directly from the file system also works, but serving it is
preferred so that relative paths and the browser checks behave like production.

### Build

**There is no build step.** No `npm install`, no compile output. Edit the files and reload.

### Tests

```bash
# 1. Unit tests for the validation rules (Node 18+, no dependencies)
node --test tests/

# 2. Navigation checks — anchors in the markup match real section ids (Node 18+)
node tests/nav-behaviour.test.js

# 3. Browser checks — with the site served on :8080, open:
http://localhost:8080/tests/browser-check.html
```

The browser page loads the real site in an iframe and prints a PASS/FAIL list, setting
the document title to `PASS 55` or `FAIL n`. It checks:

- one `h1`, header/nav/main/footer landmarks, all six sections render
- every in-page link resolves to a real element (no dead anchors)
- FAQ opens, closes, closes its sibling, and supports ArrowDown
- the monthly ↔ annual toggle really changes the prices and restores them
- empty submit → four inline errors, error summary, focus on the first invalid field
- bad email (`priya@northwind`) and short message rejected with readable messages
- fixing a field clears its error; counter stays in sync
- valid submit → personalised success state; "send another" resets cleanly
- 1440 px, 768 px and 390 px: no horizontal overflow, correct column counts,
  burger menu replaces the inline nav, opens (class + `aria-expanded`) and closes on Escape,
  form fields and all four inline errors stay inside the viewport

You can also use `chromium --headless=new --virtual-time-budget=20000 --dump-dom
http://localhost:8080/tests/browser-check.html` in CI to read the result from the DOM.

---

## Deploy to Netlify

Nothing is deployed from this repository — deployment is handled separately.

**Option A — drag and drop (quickest, no Git):**
1. Netlify dashboard → **Add new site** → **Deploy manually**.
2. Drag the **folder** containing `index.html` (not the parent folder) onto the drop zone.
3. Netlify serves the folder as-is. Build command: *(none)*. Publish directory: `.`

**Option B — Git-based (recommended):**
1. Push the repository to GitHub (default branch `main`).
2. Netlify → **Add new site** → **Import an existing project** → GitHub → pick the repo.
3. Settings: **Build command** empty, **Publish directory** `.` (or `/`), framework preset *None*.
4. Deploy. Each push to `main` then produces a production deploy; pushes to other
   branches and pull requests get their own **deploy previews** automatically.

**Deploy previews / draft deploys instead of publishing to production:**

- *From a pull request:* open the PR against `main`; Netlify comments with a
  `deploy-preview-<n>--<site>.netlify.app` URL. Nothing reaches the live site.
- *From a branch:* use a branch that is **not** the production branch (or set
  Site settings → Build & deploy → Branches → *Branch deploys: Deploy only these branches*),
  then block the preview with **Deploy Preview password protection**
  (Site settings → Access control) while the client reviews.
- *From the CLI without publishing:* `npx netlify-cli deploy --dir . --alias draft`
  creates a shareable draft URL. Add `--prod` only when you actually intend to publish.
- To stop an accidental production publish, Site settings → Build & deploy →
  *Deploy contexts* → set production to a branch that is never pushed to automatically.

### Custom domain / headers (optional)

Add a `_headers` file at the repo root if you later want caching or security headers
(e.g. `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`). Not included,
because the default behaviour is fine for a marketing page.

---

## Accessibility notes

- Semantic landmarks (`header`, `nav` with an accessible name, `main`, `footer`), one `h1`,
  sections with `aria-labelledby`.
- Visible focus rings everywhere (`:focus-visible`, 2 px light-cyan outline; inputs also get
  a focus halo), a "Skip to content" link, and focus moved to the success panel after submit.
- Form fields have real `<label>` elements, `aria-describedby` pointing at their error text,
  `aria-invalid` on failure, and a `role="status"` error summary.
- FAQ and mobile nav are buttons with correct `aria-expanded` / `aria-controls`; Escape closes
  the mobile menu.
- Text meets AA contrast against the dark surfaces; colour is never the only signal
  (errors have text and an icon).
- `prefers-reduced-motion` disables floating cards, sparkline drawing, reveal animations and
  smooth scrolling.

## Performance notes

- Zero images: the hero console, sparkline, icons and logo are inline SVG/CSS, so the page
  ships in a few tens of KB and has no layout-shifting assets.
- No web fonts — system font stack (`Inter` if present on the device, then Segoe UI / system-ui).
- One stylesheet, two small scripts, no third-party requests, no tracking.

---

## Fictional content

This is a **demo site for a fictional company**. All of the following are invented and do
not describe any real business, product or person:

- **NexaFlow AI** itself, and every product name on the page: *Agent Studio*, *Model Router*,
  *Guardrails & evals*, *240+ connectors*, *Run observability* and *Enterprise controls*
- every name in the trust strip ("Trusted by operations teams at"): **Northwind**,
  **Lumen Health**, **Tidewater**, **Halcyon Retail**, **Bluepeak** and **Orbis Freight**
- all three testimonials, including names, roles, companies, quotes and the figures attached to
  them: **Priya Raghunathan** (VP Operations, Northwind Logistics — "82% less handling time"),
  **Marcus Feld** (Head of Revenue Operations, Lumen Health — "46% lower inference spend") and
  **Sofia Almeida** (Director of Platform Engineering, Tidewater Financial — "60 workflows live").
  Note the testimonial companies are longer versions of three trust-strip names (Northwind
  Logistics, Lumen Health, Tidewater Financial); all six strip names are invented too.
- every statistic: 4.1M agent runs a month, 38% less cycle time, 99.98% uptime, 11 days median
  time to first live workflow (metrics band); −38% cycle time and 99.6% approval accuracy (hero
  cards); $0.04 per run and 214 documents (hero console); 4.8/5 from 300+ verified reviews,
  60+ workflow templates and 240+ connectors quoted elsewhere on the page
- pricing amounts (USD per month, per workspace): Starter **$39** monthly / **$31** annual
  (billed yearly at $372, "save $96"), Growth **$149** / **$119** ($1,428, "save $360"), Scale
  **$549** / **$439** ($5,268, "save $1,320"), plus the "save 20%" annual claim, the metering
  rules and the run allowances on each plan
- compliance, security and support promises: SOC 2 Type II, ISO 27001, GDPR readiness, SAML SSO,
  SCIM provisioning, 90-day run traces, and the 99.99% uptime SLA with one-hour named support
- the customer numbers on the page (three people and a spreadsheet replaced by one agent, three
  flagged mismatches, 214 invoices read in the hero example, four business units, six weeks for
  security sign-off) and the fictional case-study and quote wording throughout

There are **no awards or review ratings claimed anywhere except the invented "4.8/5 from 300+
verified reviews" line**, and no real logos, trademarks or customer marks are used anywhere: the
wordmark and favicon are original SVGs in `assets/`.

Replace all of it with verified facts before this is used for anything real.
There are no third-party trademarks in the repository; the logo is an original SVG.

---

## Known limitations

- **The contact form has no backend.** A valid submit only shows a confirmation panel and
  hides the form; nothing is sent, stored or emailed. To make it real, either point the form
  at a serverless function (Netlify Forms: add `data-netlify="true"` and a `name` to the
  `<form>`, then Netlify records submissions) or POST the values to your own endpoint after
  client-side validation passes — validation lives in `validation.js` and is reusable.
- Prices/plan data are hard-coded in `index.html` (`data-monthly` / `data-annual` attributes);
  there is no CMS.
- The pricing CTAs only prefill the contact form subject; there is no checkout or billing flow.
- Blog, careers, privacy policy, terms and cookie pages are not built — the footer links to
  in-page sections or the contact form so no dead links exist.
- Tested in Chromium (headless and desktop) at 1440 / 768 / 390 px. Safari and Firefox were
  not available on the build machine; CSS avoids anything unsupported there (standard
  grid/flex/clamp, `mask-image` is decorative only).
