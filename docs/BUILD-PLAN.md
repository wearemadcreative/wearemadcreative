# madcreative — build plan

**Based on:** `madcreative-operating-manual.md` (last updated 07/12/2026). The manual is the master doc; this plan says how and in what order to build what it describes. If they disagree on *what* the service does, the manual wins. §9 lists the places where what's been built so far already differs from the manual, so the manual can be updated.

**Written:** 07/12/2026 · **Updated:** 18/12/2026 · **Owner:** Andrew

---

## 1. Where we are now (18/12/2026)

**Phases 0 and 1 are built.** What's left before Phase 1 is finished is getting three pilot customers onto it (§11).

| Built | Where it stands |
|---|---|
| Marketing site (this repo) | React + Vite, prerendered. Live on the test domain `madcreative.online` (`noindex`); `wearemadcreative.com` is still the old site on 20i until P0-2. "Client login" links to the portal on every page (P1-11). Has its own tests, run before each deploy |
| Client portal (`madcreative-platform`) | Live at `portal.madcreative.online`: sign-in by email link or passkey, Dashboard, Requests and chat, Preview and approve, Billing, Settings, and the admin view. Data processing agreement accepted in the portal before use. Audit log of approvals, deploys, payments, sign-ins and passkey changes |
| Email intake | `requests@in.madcreative.online`: emails from known people become requests in the same thread as chat |
| Agents | Assistant (Intake and planner) drafts replies and plans; the Builder makes content changes on a branch; QA screenshots and scores them; Comms drafts messages. **Andrew checks and sends every draft and preview** |
| Publishing | Approving a preview merges and deploys by plain code (no agent), then posts a release note |
| Stats | Uptime and HTTPS every 5 minutes; nightly Web Analytics pull; model cost per request and per customer |
| Payments | Stripe in **test mode**: Checkout, customer portal, webhooks; the allowance follows the billing period once paying. First test subscription made 18/12/2026. VAT off until registered |
| Customer-site template | `madcreative-site-template`, with the sample Harbour Street Bakery site and branch previews on `workers.dev` |
| Tests | About 300 unit tests and 60 browser tests (desktop and phone, with axe accessibility checks) run before every push; a live check after each deploy; a speed check on the production build |

The test customer is "madcreative Test Bakery", paying monthly on Growth in Stripe test mode.

## 2. Decisions

Agreed by Andrew on 07/12/2026.

| # | Decision | Agreed | Notes |
|---|---|---|---|
| D1 | Database (manual §11) | **Cloudflare D1** with Drizzle ORM | Move to Postgres (via Hyperdrive) only if reporting outgrows it |
| D2 | Email (manual §11) | **Cloudflare Email Service** to send, **Email Routing** to receive | Postmark is the fallback if delivery rates are poor |
| D3 | Portal domain (manual §11) | **`portal.madcreative.online`** for now | Moving `wearemadcreative.com` DNS (P0-2) no longer blocks the portal. When the portal goes live, `links.clientLogin` and the `/site-config.json` CORS rule in `public/_headers` change from `portal.wearemadcreative.com` to this address (P1-11) |
| D4 | Customer site hosting | **Cloudflare Workers with static assets**, as this site is | Manual §2.1, §2.3 and §7 say Pages and need updating |
| D5 | When a change is used | When the customer **accepts the scope**, before work starts | Given back if the request is dropped before a preview is ready |
| D6 | One-off build fee | **Decide later**, before Phase 3 self-serve onboarding | Pilot customers are set up by hand; Checkout covers the monthly plan only until then |
| D7 | Who can see previews | **Anyone with the link**: unguessable URL with `noindex`, opened from the portal or the email | No sign-in on the preview itself |
| D8 | Agent models | **Mixed by job**: Opus 5.5 for Orchestrator and Builder, Sonnet 5.5 for QA, Haiku 5.5 for Intake and Comms | Reviewed once the pilot's cost-per-change figures are in (P1-9) |
| D9 | When Stripe is connected | **Last in Phase 1**, once the service is shown to work with the pilots | Agreed 07/12/2026. Until then plans are set on each tenant by hand in the admin view, changes used are counted in the portal's own `usage` table, and pilots are not charged through the portal |

## 3. What gets built (repos)

| Repo | Contents | Deploys to |
|---|---|---|
| `wearemadcreative` (this one) | Marketing site | Worker, `wearemadcreative.com` |
| `madcreative-platform` (new) | One repo with npm workspaces: `portal` (React + Vite front end and its Worker API), `agents` (Agent SDK code and prompts), `shared` (DB schema, config types, `site-config.json` loader), `workers` (stats, uptime, email intake, queue consumers) | Portal Worker, cron Workers, D1, Queues, R2 for uploads |
| `madcreative-site-template` (new) | GitHub template repo every customer site starts from: React + Vite + prerender (taken from this repo), `brief.md`, `wrangler.jsonc`, Web Analytics snippet, a reusable workflow call into `madcreative-platform` | Copied per customer |
| `<customer>-site` (one per customer) | Created from the template at onboarding | Worker per customer on their own domain |

**Agent run, end to end (manual §2.1):** portal or inbound email → Cloudflare Queue → consumer Worker records the request and triggers a GitHub Actions `repository_dispatch` on the customer repo → the workflow runs the Agent SDK with only that repo checked out → Builder pushes a branch → Workers Builds produces the preview URL → QA runs (build, axe, screenshot diff, risk score) → result posted back to the portal API → Comms emails the customer → approval in the portal → plain code merges to `main` → Workers Builds deploys.

## 4. Phase 0 — Foundations (about 2–3 weeks)

Everything Phase 1 depends on. No customer-facing features.

**Progress (07/12/2026):** P0-1, P0-4, P0-5, P0-6 and P0-7 done; email sending is on (`EMAIL_MODE=send`, delivery to Microsoft 365 confirmed). Portal live at `portal.madcreative.online` (repo `madcreative-platform`); template at `madcreative-site-template` (a GitHub template repo) with the sample site on `harbour-street-bakery.wearemadcreative.workers.dev`. Page guides built (see §8). P0-8 done (`packages/guard` + `.github/workflows/agent-change.yml`): on 07/12/2026 a live run touching `.github/workflows/` was refused at the guard, and a content edit was pushed to its `mc/` branch. Tokens come from that App, minted per run and limited to one repo, instead of a hand-made fine-grained token per customer. P0-9 done: portal shell (sidebar, phone menu, page frame, nine page routes), axe clean at 375, 768 and 1280px. P0-3 done: a branch push gives a preview at `<branch>-<worker>.wearemadcreative.workers.dev` (e.g. `mc-<request id>-harbour-street-bakery…`), `noindex`. Wrangler runs the build itself (`build.command`) and the config has a `previews` block, because the dashboard runs `wrangler preview` (open beta) for non-main branches. Phase 0 complete; next is Phase 1.

| # | Task | Done when |
|---|---|---|
| P0-1 | Fix automatic builds: Cloudflare GitHub app has access to the repos; pushes to `main` build without a manual start | A push builds by itself |
| P0-2 | Move `wearemadcreative.com` DNS to Cloudflare (same steps as `madcreative.online`; copy mail records first). Not blocking: the portal starts on `portal.madcreative.online` (D3); needed before the marketing site goes live | Zone active, email still arriving, old site unchanged |
| P0-3 | Switch on preview URLs for branch builds. They need the `workers.dev` address enabled, which was switched off on 07/12/2026; the `noindex` rule already covers it | A branch push gives a working preview URL |
| P0-4 | Create `madcreative-platform` with D1, Queues, R2, Workers Builds, lint, typecheck and tests in CI | Empty portal deploys to `portal.madcreative.online` |
| P0-5 | DB schema (manual §7 tables) with a `tenant_id` on every row and one query helper that always filters by it; migrations | Schema migrates; a test proves one tenant can't read another's rows |
| P0-6 | Auth: email magic link + passkey (Better Auth on D1), 30-day trusted sessions, re-auth for billing and users, roles from manual §5.2, logged admin impersonation | Owner, team member and admin can each sign in |
| P0-7 | `madcreative-site-template` from this repo's build setup, with `brief.md` and a sample "Harbour Street Bakery" site | A new repo from the template builds and deploys |
| P0-8 | Agent sandbox: one reusable workflow, a fine-grained GitHub token per customer repo, path allow-list and maximum diff size checked in plain code after the agent runs | A test request that touches a forbidden path is refused |
| P0-9 | Shared portal shell: sidebar component and page frame from the canvas board "Component — portal sidebar", reading `site-config.json`. The page frame has a place for each page's "How this page works" button (§8) | Shell renders on mobile and desktop, axe clean |

## 5. Phase 1 — Pilot (about 6–8 weeks; manual §8)

Three pilot customers. **Andrew approves every change before the customer sees it.** Exit: 3 pilots using it weekly.

**Progress (07/12/2026):** P1-10 part 1 done: admin view to add and edit customers and their people (welcome email, support sign-in, audit log). Its approval queue is added with P1-7. P1-6 built: Requests and chat page (request list with status filters, chat per request, file uploads to R2, "Talk to a person", plan with "Yes, go ahead" that takes changes from the month's allowance, cancel gives them back). Until the agents arrive (P1-3), Andrew replies, sends each plan and moves requests along from the admin view; customers are emailed when there's a reply or a plan, and admins when a request needs them. The chat checks for replies every 15 seconds; streaming comes with the Orchestrator. Emailed requests will show in the same thread once P1-2 is built. Live 07/12/2026. P1-2 built: customers email `requests@in.madcreative.online` (a subdomain, so madcreative.online's existing mail is untouched); the sender must have a portal account and pass Cloudflare's DMARC/DKIM/SPF check, otherwise the email is refused at delivery. Emails become requests in the same list and thread as chat; replies to the portal's emails go to `requests+<request id>@…` and join that request's thread. No queue yet: the Worker records the request directly, and the queue that starts the agents comes with P1-3. Email Routing for `in.madcreative.online` set up and live 08/12/2026 (a test email from an unknown address was refused as designed). P1-3 part 1 built (08/12/2026): the assistant. Chat and email now feed one queue; for a request still being planned, the Orchestrator (plain code) has Intake (Haiku 5.5) choose to plan it, ask a question or hand it to a person, and the planner (Opus 5.5) writes the steps and counts the changes. Every result is a **draft** that Andrew checks, edits and sends from the admin view (the approval gate, on for everything); every model call is logged with its tokens and cost for P1-9. Off in production until the Anthropic API key is added (`AGENT_MODE`). Part 2: the Builder (Agent SDK in `agent-change.yml`, started by plain code when a plan is accepted, reporting the preview back to the portal) and Comms (sends the preview, chases approval). Assistant live 09/12/2026. P1-3 part 2 built (09/12/2026): accepting a plan starts the **Builder** (plain code queues it; the portal starts `agent-change.yml` through a second GitHub App that can only run that workflow). The Builder (Opus 5.5, Agent SDK) edits only `content/`, with no shell, web or push token, runs the site's checks, and finishes with a summary or "needs a person". The guard checks and pushes `mc/<8 characters>`, Workers Builds deploys the preview, and the workflow waits for it (`/_version.txt`) and reports each step to the portal (signed). **Comms** then drafts the preview message; Andrew checks it in the admin view (Build panel, Open the preview, Send the preview) and sending it asks the customer to approve. A build that needs a person or fails goes to the top of the admin list, with Try again. Off in production until the second GitHub App and secrets are set (`BUILD_MODE`). Comms chasing approval and release notes come with P1-7; customer attachments aren't passed to the Builder yet. First real Builder run 09/12/2026: the Christmas-hours request on the test bakery, made in about 3 minutes for $0.10, content only, preview sent and awaiting approval. P1-4 built (09/12/2026): the **QA reviewer** (`packages/qa`, plain code) runs in `agent-change.yml` after the guard. It builds the site before and after the change, photographs every page at 375, 768 and 1440px, measures how much each changed (pixel diff), checks accessibility with axe, and scores the risk low, medium or high with plain-English reasons (code changed, a page disappeared, new accessibility problems, large or site-wide changes, nothing changed, the site grew by over 25%). The screenshots go to R2 and show in the admin view's Build panel (before, after, changes in red); the risk is in the preview draft's reason, the staff alert and the admin list. P1-7 reuses the screenshots for the customer's before/after view. P1-7 built (09/12/2026): **Preview and approve** (portal page 4). The customer sees each changed page at Desktop, Tablet and Mobile size (the QA screenshots, as customer sites refuse to be framed, plus "Open full preview"), a before-and-after slider, the Builder's plain-English summary, and **Approve and publish** or **Request changes**; only the owner or a team member allowed to approve can approve. Approving runs `agent-publish.yml` (plain code, no agent): it merges exactly the approved commit into the site's `main`, builds and tests the result, pushes and waits for the live site to serve it; then the request is Live, Comms posts a release note in the chat and the customer is emailed. A failure goes to the top of the admin list with "Try publishing again". Request changes withdraws the preview link and starts a new build on the same branch, telling the Builder what to adjust; the new preview goes through Andrew again. Approval links expire after 14 days: a daily cron reminds the customer after 3 days and 3 days before expiry, and on expiry tells the chat and staff ("Renew approval link" in the admin view). The admin list's **Approvals** filter is the approval queue for Andrew (previews to check, waiting for the customer, going live). Not done: aligning pages in the diff picture when content shifts down (staff-only picture; the customer sees before/after, not the diff). P1-5 built (09/12/2026): the **Dashboard** (portal page 1), from one API call: anything waiting for the customer (a preview to approve, then a plan to check) pinned at the top with a button straight to it; the live site's address and the last change published; visitors over the last 7 full UK days with the change on the week before; this month's allowance (left, used, reset date); requests in progress, waiting ones first; and "Request a change". Up/down and SSL show as "will show here soon" and visitors as "Not connected yet" until P1-9 adds the 5-minute checks and the nightly stats pull. P1-9 built (10/12/2026): **basic stats**, plain code on the portal Worker's cron. Every 5 minutes each live site is checked over HTTPS (an error, a timeout or a bad certificate fails); two failures in a row mark it down and email staff, and staff are emailed again when it's back. Each day's checks give its uptime. Nightly, the last 3 full UK days are pulled from Cloudflare Web Analytics (GraphQL Analytics API, by each site's site tag) into `stats_daily`: visits, page views, top pages, referrers, countries, devices, load time and Core Web Vitals. The Dashboard now shows up or down, HTTPS working and 7-day uptime, and the visitor figures. Staff see each request's model cost and, per customer, this month's cost and cost per published change. SSL is checked as "HTTPS works": a Worker can't read a certificate's expiry and Cloudflare renews them. Web Analytics has no unique visitors, so visitors are visits. Needs a Cloudflare API token with Account Analytics: Read (`CF_ANALYTICS_TOKEN`) and each site's Web Analytics site tag entered in the admin view. Stats confirmed working 17/12/2026 on the test bakery (2 visits, 13 page views, load time and Web Vitals); the site tag is not the beacon token. P1-8 built (17/12/2026): **Billing** (portal page 6), Phase 1 version, for the account owner: the plan with every plan to compare (prices from `site-config.json`), this UK month's allowance (in the plan, top-ups, used, over, when it starts again) and the requests that used it, the top-up pack and pay-as-you-go prices, the last 12 months, and "payments aren't taken through the portal yet". Changing plan and top-ups are by email for now: in the admin view, changing a customer's plan gives this month the new allowance straight away, and **Add top-up** adds changes to this month (logged with a note). Team members are told the owner handles billing. Viewing doesn't ask for a fresh sign-in as nothing can be paid or changed there yet; P1-1's Stripe actions will. P1-11 done 17/12/2026: "Client login" on the marketing site links to `https://portal.madcreative.online/` on every page (desktop header and phone menu), and the `/site-config.json` CORS rule allows that origin. The marketing site now has tests (`npm test`, on the built `dist/`: Client login on every page, CORS origin matching it, `site-config.json` matching the portal's copy, noindex on test addresses), and its Wrangler build runs `npm run check`, so a failing check stops the deploy. P1-12 built 17/12/2026:
- **Data processing agreement:** customers' owners accept it in the portal before anyone can use it, and email requests bounce until they do. It's versioned and logged. The wording is a plain-English draft against UK GDPR Art. 28 and needs Andrew's (or a solicitor's) review before pilots.
- **Audit log:** covers every approval and every deploy step (started, published, failed, retried).
- **WCAG 2.2 AA:** axe checks every screen at desktop and phone widths.
- **Speed:** the Dashboard is ready in about 1.5 s on "slow 4G" with a 4× slower CPU, on the production build (`npm run e2e:perf`).
- **OWASP Top 10:** an independent review found 10 issues; 9 are fixed with tests (see the madcreative-platform README, "Launch checks"). Open:
  - Agent-made changes are still built and tested in the same workflow job that later holds the customer-repo write token and the callback secret. The Builder can now only write data files, and the guard refuses tests and code, so nothing it writes should run. Splitting the job is the full fix, but it needs a paid Builder run to verify.
  - ~~Sign-ins and passkey changes aren't audited yet.~~ Done 18/12/2026: every customer sign-in (method and IP address) and every passkey added, renamed or removed is in the audit log. Staff ones go to the Worker's logs, as the audit log is per customer.
  - Question for Andrew: should a team member who can't approve be able to "Request changes" on a preview? They can today, and it starts a new Builder run.

P1-1 built 17/12/2026: **monthly payments through Stripe** (test mode). The account owner chooses **Set up monthly payments** on Billing, pays on Stripe Checkout and comes back to a confirmation; **Manage payments and invoices** then opens Stripe's customer portal (card, invoices, cancelling). Both need a recent sign-in and aren't available in a support session; staff send owners to `/billing`. While paying, the plan follows Stripe (staff can't change it by hand in the admin view), the allowance runs over the **billing period** instead of the calendar month, and Billing shows the next payment, a failed payment or the end date. Customers not on Stripe carry on as before (D9). Stripe's webhooks are signature-checked and applied once, and admins are emailed about failed payments and ended subscriptions. Prices are found by a lookup key per plan in `site-config.json` (`npm run stripe:setup` creates them). VAT is off (`STRIPE_TAX`) until madcreative registers. Tests never call Stripe. Before taking payments: create the prices, the webhook endpoint and the customer-portal settings in Stripe, and store the two secrets (steps in the madcreative-platform README, "Monthly payments through Stripe").

**Accounts moved (09/12/2026):** madcreative now has its own accounts, separate from Clearwater Tech. GitHub: organisation `wearemadcreative` holds `madcreative-platform`, `madcreative-site-template` and `wearemadcreative` (the 2023 WordPress theme that had that name is archived as `wordpress-theme-2023`), and owns the "madcreative agent" GitHub App (installed on selected repos only). Cloudflare: account `madcreative` (Workers Paid, needed to email unverified addresses) holds the `madcreative.online` zone (nameservers `anuj`/`cortney`, set at 20i), the `wearemadcreative.workers.dev` subdomain, the portal, marketing site and sample site Workers, D1 `madcreative-portal`, R2 `madcreative-uploads`, the `madcreative-agent-jobs` queue, Email Sending and Email Routing (`in.` subdomain, subaddressing on, rule `requests@in…` → portal). Every `wrangler.jsonc` sets `account_id`, so nothing deploys to Clearwater. Customer site repos are created in the organisation, and their Workers in the madcreative account.

**⚠ Renew the Anthropic API keys before 08/01/2027.** Both are personal keys (linked to Andrew) that expire on 08/01/2027: `madcreative-production` (the portal's assistant: `npx wrangler secret put ANTHROPIC_API_KEY` in `apps/portal`) and `madcreative builder` (the Builder: `gh secret set ANTHROPIC_API_KEY -R wearemadcreative/madcreative-platform`). If they lapse, the assistant stops drafting and builds fail (people can still reply and change sites by hand). Better long term: workspace keys in a madcreative workspace with a spend limit, separate from Clearwater's Default workspace.

**Build order (D9: Stripe last):** P1-10 admin view (tenants and users are set up by hand) → P1-6 Requests and chat → P1-2 email intake → P1-3 agents → P1-4 QA → P1-7 Preview and approve → P1-5 Dashboard → P1-9 stats → P1-8 Billing (without Stripe) → P1-11 and P1-12 → P1-1 Stripe.

| # | Task | Notes |
|---|---|---|
| P1-1 | Stripe: products for the three plans, Checkout, subscriptions, webhooks into the portal (signature-checked, idempotent), Stripe Tax for UK VAT | **Built last (D9).** Prices read from `site-config.json`; Stripe price IDs stored next to them |
| P1-2 | Email intake: Email Routing → email Worker → verify sender against `users` → queue | Treat every email as untrusted input (manual §2.4) |
| P1-3 | Orchestrator + Intake & triage + Builder + Comms agents, each with only the MCP tools it needs | Andrew-approval gate on for everything |
| P1-4 | QA reviewer: build, axe, Playwright screenshots at 375/768/1440 with a visual diff, risk score | Re-use the QA scripts from this repo's build |
| P1-5 | Portal page 1 **Dashboard** | Health, last deploy, requests in flight with waiting preview pinned, allowance, "Request a change" |
| P1-6 | Portal page 3 **Requests and chat** (chat, uploads to R2, request list, emailed requests in the same thread, "Talk to a person") | Chat streams from the Orchestrator |
| P1-7 | Portal page 4 **Preview and approve** (device views, before/after slider, plain-English summary, approve or request changes; 14-day approval links) | Approve → merge → deploy is plain code, never an agent |
| P1-8 | Portal page 6 **Billing**, Phase 1 version: plan, allowance and changes used from the portal's own records | The Stripe Customer Portal link is added with P1-1; top-ups come in Phase 2 |
| P1-9 | Basic stats: Web Analytics `siteTag` per site, nightly pull into `stats_daily`, uptime and SSL check every 5 minutes; cost per site and per change logged | Feeds the Dashboard snapshot |
| P1-10 | Admin view (minimal): create and edit tenants (name, plan, repo, site address) and their users, and the approval queue for Andrew | Built first: with no Checkout, this is how pilots are set up. Full admin view is Phase 3 |
| P1-11 | Turn on "Client login" on the marketing site (`clientLoginEnabled: true`), pointing at `portal.madcreative.online`; update the CORS rule in `public/_headers` to match | Only when the first pilot is live |
| P1-12 | Launch checks: OWASP top 10 review, WCAG 2.2 AA, Dashboard under 2 s on 4G, GDPR DPA in sign-up, audit log on every approval and deploy | Gate for inviting pilots |

## 6. Phase 2 — Retention (about 6–8 weeks)

Exit: 70% or more of customers logging in monthly.

| # | Task |
|---|---|
| P2-1 | Portal chat becomes the main channel; email stays as a fallback |
| P2-2 | Plan tiers enforced; top-up pack (one-off Stripe price); pay-as-you-go overage through Stripe Billing Meters; failed-payment banner pauses changes but keeps the site live |
| P2-3 | Customers approve content changes themselves; the risk score decides what still goes to Andrew |
| P2-4 | Page 2 **Site stats** in full: ranges, comparison, top pages/referrers/countries/devices, Core Web Vitals, threats (Pro only), CSV and PDF export, table alternative for every chart |
| P2-5 | Monthly report on the 1st, written by the assistant, emailed as a link |
| P2-6 | Page 5 **Change history** with rollback (creates a new request) |
| P2-7 | Page 7 **Brand and brief**, saving a version per edit, written back to `brief.md` in the customer repo |
| P2-8 | Page 8 **Account and settings** and Page 9 **Help** (both need little new back end) |

**Progress (18/12/2026):** Brought forward at Andrew's request. **Staff menu:** staff now get their own menu (Overview, Customers, Requests, Site stats, Billing, Help) instead of the customer pages: Overview shows what needs staff across every customer and the headline numbers, Site stats lists every site's status, Billing lists every customer's plan and payments. **P2-4 built:** Site stats in full: 7, 30 or 90 days against the days before, visitors chart with a table alternative, top pages, referrers, countries and devices, Core Web Vitals rated with Google's thresholds, spreadsheet download, print or save as PDF. Not done: threats blocked (Pro), which needs the customer's domain on our Cloudflare account. **P2-7 built:** Brand and brief: about the business, who it's for, tone of voice, what every page should get across, no-go areas, logo, colours, heading style and notes. The owner and approvers edit it; every save is a new version, and an earlier one can be looked at and brought back. Each save is written to `brief.md` in the site repo (`brief-sync.yml`, plain code) for the Builder; the assistant reads the latest version. Changing the brand here doesn't restyle the site; that's a change request. **Staff-led onboarding, staff side built:** Customers → New customer makes the account and its owner (nothing emailed yet). The customer's page then walks staff through setting up the site: **Create the site** runs `site-setup.yml` (plain code) to make the private repo from the template, its own Web Analytics, the names and brief, and the first deploy of its Worker, filling in the repo, Worker and site tag as it goes; staff then add the repo to the agent's and Cloudflare's GitHub Apps and connect Workers Builds (by hand, ticked off), and **Send the invitation**. Needs, once, from Andrew: a "madcreative setup" GitHub App (Administration and Contents write, on all repos) and a Cloudflare API token (Workers Scripts: Edit, Account Settings: Edit) as Actions secrets; see the platform README. **Customer side built:** while their site is being set up, the owner's Dashboard shows "Getting your site ready": accept the agreement, fill in the brief, add a logo and photos (new Photos section on Brand and brief, up to 30), then **Ask for your first draft**. That's an ordinary request with the logo and photos attached, which staff plan, build and check as usual; staff see the customer's progress on the setup panel. Not done: self-serve sign-up (Phase 3). **First drafts by the Builder (21/12/2026):** the first test showed the Builder treats a whole first draft as "new brand", which needs a person. AGENTS.md (template and existing sites) now allows the first draft as content work: name, colours and fonts from the brief, every page rewritten in its tone with the existing sections, no invented facts (the sample business's details come out), sample photos only where they fit. The portal tells the Builder when a request is the first draft, and the plan form starts with specific first-draft steps. Staff can now send a new plan for a request the Builder handed back (or that failed): the earlier plan's changes go back to the allowance and the customer accepts the new one before the Builder starts again. Tested end to end on a test customer: the Builder made the first draft (about $0.28), QA, preview, approval and publish all worked. **Then (21/12/2026):** QA knows a first draft is meant to change every page; the Builder now gets the customer's photos and logo (downloaded signed, resized without location data into content/images, unused ones removed); and publishing the first draft makes the customer Active on its own. A photo test showed the assistant planning what the site can't show (a caption under a photo); the Builder rightly stopped. Now the assistant is told the site's building blocks and plans only with them (anything else goes to a person as code work), and the template has optional captions on photo-and-text sections and gallery photos.

## 7. Phase 3 — Scale (about 6–8 weeks)

Exit: a new customer goes live without Andrew's involvement.

| # | Task |
|---|---|
| P3-1 | Page 10 **Onboarding**: plan and Checkout, brief questionnaire, uploads, domain connection, first draft built by the Onboarding agent, review, then Dashboard |
| P3-2 | Team roles and invitations; owner chooses who can approve |
| P3-3 | Monthly insight on the Site stats page with "request this change" |
| P3-4 | Admin view across all tenants; margin dashboard (revenue against agent and hosting cost per site) |
| P3-5 | Closure with buy-out (tiers from `site-config.json`), data export, site taken offline or handed over |
| P3-6 | Ops monitor agent: weekly report on uptime, SSL, form failures and cost per site |

## 8. Running through every phase

- **Page guides (Andrew, 07/12/2026):** every portal page where the customer can do something has a short step-by-step guide that opens on their first visit and points at each action, plus a "How this page works" button to replay it at any time. Use `usePageGuide()` in `apps/portal/src/guides.tsx`. "Seen" is stored per user (`user_guides`), so it isn't repeated on another device; admin support sessions never open guides or mark them seen. A page isn't done until its guide is written and checked on a phone. Applies to every portal page in Phases 1–3, including Onboarding.

- **Tenant isolation:** every query goes through the tenant-scoped helper (P0-5); a test suite tries cross-tenant access on each API route.
- **Agent safety:** emails, chat and uploads are untrusted; agents never hold Stripe write access, merge rights or deploy rights; every agent action goes in `audit_log`.
- **Testing (Andrew, 07/12/2026):** every portal function and action is covered by automated tests Claude runs itself before calling anything done. Browser tests (`npm run e2e` in `madcreative-platform`, Playwright plus axe) drive the real portal at desktop and phone widths as each role, through the real email sign-in; API and rules tests run in Vitest; `npm run e2e:live` checks the live portal after each deploy; CI runs both on every push. A page or flow isn't done until its browser test is written. Also: unit tests for billing and usage maths; Stripe webhooks tested with locally signed events (never calling Stripe), and the browser tests use a stand-in for Stripe (`STRIPE_MODE=fake`); a fixed set of sample requests replayed against the agents before each prompt change.
- **Config:** prices, allowances and policy wording only ever come from `site-config.json`. A test fails if a price appears hard-coded in a screen.
- **UK English**, DD/MM/YYYY, GBP including VAT; no phone number anywhere.

## 9. Where the build already differs from the manual

| Manual says | Actually | Suggested manual update |
|---|---|---|
| Hosting on Cloudflare **Pages** (§2.1 step 7, §2.3, §7) | This site runs on **Workers with static assets**; customer sites should match (D4) | Replace "Pages" with "Workers" |
| Preview URLs (§2.1 step 4) | Live on `workers.dev` (switched on, set in each `wrangler.jsonc`), one per branch | Note that previews live on `workers.dev` with `noindex` |
| Stats: Pages has no uptime figure (§6) | Still true on Workers; the 5-minute cron check stands | Change "Pages" to "Workers" |
| No mention of in-portal help beyond the Help page (§5.3) | Every portal page with actions has a first-visit guide and a "How this page works" button (§8) | Add to §5.3 "All pages" |
| Portal domain open (§11) | Agreed: `portal.madcreative.online` for now (D3) | Close the question; note the move to `portal.wearemadcreative.com` later |
| D1 / Postgres and email provider open (§11) | Agreed: D1 and Cloudflare Email (D1, D2) | Close both questions |

## 10. Risks

| Risk | Mitigation |
|---|---|
| Agent makes a wrong or unsafe change | Andrew approves everything in Phase 1; path and size limits in plain code; preview and QA before any customer sees it; rollback in Phase 2 |
| Prompt injection through email or chat | Sender verified; content passed to agents as data; agents have no tools outside the one repo |
| Agent cost per change higher than the price allows | Cost logged per run from P1-9; model mix (D8) tuned before Phase 2 pricing is enforced |
| Customer domains not on our Cloudflare account | Request, bandwidth and threat stats only work for zones we hold (manual §6); onboarding offers to move DNS, otherwise those stats are hidden |
| Timeline | Estimates assume one developer working with Claude Code; each phase ends with its exit criteria, not a date |

## 11. Next steps (18/12/2026)

**To finish Phase 1 (exit: 3 pilots using the portal weekly):**

1. **Andrew:** review the data processing agreement's wording (or have a solicitor do it). Owners accept it before using the portal.
2. **Andrew:** decide whether a team member who can't approve may still "Request changes" on a preview (each one starts a paid Builder run).
3. Split the workflow job so agent-made changes are checked without the publish token nearby. Needs one paid Builder run to confirm.
4. Set up the three pilots in the admin view: the customer and their people, a site repo from the template, and each site's Web Analytics site tag.
5. When pilots start paying: switch Stripe to live mode (`npm run stripe:setup -- --live`, the live webhook endpoint and customer-portal settings, then the two secrets). Until then, test mode.
6. **Renew the Anthropic API keys before 08/01/2027.**

**Any time before the marketing site launches:** P0-2 (move `wearemadcreative.com` DNS to Cloudflare); then the site moves to `wearemadcreative.com` and, later, the portal to `portal.wearemadcreative.com` (D3).

**Also:** update the operating manual with the decisions in §2 and the differences in §9.

**Then Phase 2 (§6),** starting with P2-1 (chat as the main channel) and P2-2 (plan limits, top-ups and pay-as-you-go through Stripe).
