# SEO growth plan

Built from Google Search Console data for the 28 days to 17 Dec 2026: 14 clicks, 5,440 impressions, 0.3% CTR, average position 25.3, 207 queries, 41 pages with impressions. The site is indexed and being shown; the gap is ranking and click-through, plus a thin top of funnel.

## 1. Keyword map (one primary theme per URL)

| Cluster | Example queries (impressions / 28d) | Target URL | Type | Status |
|---|---|---|---|---|
| React Native consulting | "react native consulting services" 293, "react native consultant" 284, "react native consulting" 248, "react native consultancy" 235, "react-native consulting" 181, "react native consultants" 138 | `/react-native-consulting/` | Service page (commercial) | **New** |
| Consulting, informational | same family plus "hire react native consultant" | `/blog/react-native-consulting-services` | Blog (supports the service page, links to it) | Exists, now links to service page |
| App cost calculator / estimate | "app development cost calculator" 121, "app cost estimator" 79, "mobile app cost calculator" 73, "app cost calculator" 56, "estimate app cost" 38 | `/app-cost-calculator/` | Tool | Exists |
| Cost estimate (guides) | "android app development cost estimate" 163, "android app development cost" 36, "app development cost india" 13 | `/blog/android-app-development-cost`, `/blog/app-development-cost-india`, `/blog/app-cost-estimator` | Blog | Exist |
| Budget / cost breakdown | "mobile app development budget template", "mobile app development cost breakdown excel" | `/app-budget-template/` (magnet), `/blog/mobile-app-development-cost-breakdown` | Lead magnet + blog | **New** |
| Security / audit checklist | "mobile app security checklist" 51, "android app security checklist" 22, "mobile app audit checklist" 18, pentest checklist variants | `/blog/mobile-app-security-checklist`, `/app-audit-checklist/` | Blog + lead magnet | Blog exists; magnet **new** |
| Audit / rescue | "we paid an offshore team... who can take the codebase over", "mobile application security audit" | `/blog/react-native-app-audit-rescue-or-rewrite`, `/react-native-consulting/` | Blog + service | **New** |
| KMP vs React Native | "kotlin multiplatform vs react native" 94, "kmp vs react native" 27, "react native vs kotlin" 12 | `/blog/kotlin-multiplatform-vs-react-native` | Blog | Exists |
| Monetisation | "software monetization models" 48, "app monetization models" 26 | `/blog/app-monetization-models` | Blog | Exists |
| Payment gateways (India) | Razorpay vs PayU vs Cashfree variants | `/blog/woocommerce-payment-gateway-india` | Blog | Exists |
| Brand | "soni consultancy services llp", "soni consultants" | Home / About | Brand | See off-page tasks |

Rule: do not point two URLs at the same primary query. The consulting blog post and the consulting service page target different intent (read vs hire), and the post links to the page.

## 2. What was built

- **Service page** `/react-native-consulting/`: audit, rescue, architecture, upgrades, release help, FAQ with schema.
- **Lead magnets** (gated, instant download, delivered through the existing lead endpoint with `kind: guide`):
  - `/app-audit-checklist/`: 47-point PDF (`public/assets/mobile-app-audit-checklist.pdf`).
  - `/app-budget-template/`: Excel / Google Sheets template (`public/assets/app-budget-template.xlsx`).
  - Existing: `/app-scoping-guide/`, `/app-cost-calculator/`, `/cloud-cost-calculator/`, `/devops-maturity-assessment/`.
- **Blog**: rescue-or-rewrite audit guide; cost breakdown with template.
- **Internal links**: footer on every page links the consulting page and both new magnets; related posts link to the magnets and the service page.
- **Technical**: RSS feed, `favicon.ico`, shorter titles and descriptions on case studies and several posts, unique title for `/work/store-ops/`.

## 3. Tracking (already in the code)

The site already sends the GA4 key events `generate_lead`, `book_call` and `calculator_complete`, plus `guide_download`, `form_start` and `form_submit` (see `lib/analytics.ts`). Events only fire on the production hostname and after analytics consent. GA4 showed 0 key events because there is almost no traffic yet, not because tracking is missing. To do in the GA4 admin:

1. Confirm `generate_lead`, `book_call` and `calculator_complete` are marked as key events (Admin, Events).
2. Mark `guide_download` as a key event as well, so lead-magnet downloads count as conversions.
3. Link Search Console to GA4 (Admin, Product links) to see queries next to conversions.
4. Check consent mode in DebugView on the live site once, since consent gating can suppress events.

## 4. Publishing cadence (next 90 days)

Two posts a month, each targeting one query cluster, each linking to a service page and a magnet.

| Month | Post | Target query theme | Link to |
|---|---|---|---|
| 1 | React Native developer rates by region (India, UK, USA, Dubai) | "react native developer cost", "hourly rate" | `/hire/`, regional pages |
| 1 | App development cost in the UK / USA / UAE | "app development cost uk", "app cost calculator uk" | regional pages, calculator |
| 2 | React Native app performance: a practical audit guide | "react native performance", "slow react native app" | consulting page, audit checklist |
| 2 | Mobile app testing checklist (2026) | "mobile app testing checklist" | audit checklist |
| 3 | Expo vs bare React Native: how to choose | "expo vs react native cli" | consulting page |
| 3 | How to hire a React Native consultant: questions to ask | "hire react native consultant" | consulting page |

Write each from real project experience. Add original numbers, screenshots or code, because generic posts will not outrank established sites.

## 5. Refresh existing high-impression pages

- `/blog/react-native-consulting-services` (1,892 impressions, 0 clicks): the title and description were shortened; add a short comparison table and a "what it costs" section, then re-submit in Search Console.
- `/app-cost-calculator/` (645 impressions): add a visible example result and a FAQ block above the fold.
- `/blog/mobile-app-security-checklist` (541 impressions): now links to the PDF checklist.
- Re-check positions in 4 weeks. If CTR stays under 1% at positions 8 to 15, rewrite titles again.

## 6. Off-page tasks (manual, owner)

These cannot be done from the repo and are usually what moves a page 3 site up:

1. **Google Business Profile** for Soni Consultancy Services (service-area business) with services, photos and the website link. Brand queries such as "soni consultancy services llp" show people looking for you.
2. **Directories and review sites** where you already have clients: GoodFirms (you have a 5.0 review), Clutch, DesignRush, Upwork agency profile, LinkedIn company page. Keep name, address and website identical everywhere.
3. **Backlinks you can earn**: publish the audit checklist and budget template on Product Hunt / Indie Hackers / relevant subreddits (follow each community's rules), guest posts on React Native and startup publications, and data-led posts others will cite.
4. **Medium and LinkedIn**: republish summaries of new posts with a canonical link back to the site.
5. Ask satisfied clients for a link from their site or a public case study (the NDA case studies can carry a "built by" link if the client agrees).

## 7. Measuring

Review monthly in Search Console (28-day, queries and pages): impressions and average position for each cluster in section 1, CTR for pages at positions 1 to 10, and clicks on the new URLs. In GA4 watch `generate_lead` and `guide_download` by landing page. Expect SEO to take months; a realistic early signal is rising impressions and positions moving from page 3 toward page 1 for the consulting and cost clusters, not an immediate click jump.

## 8. Open items

- `/work/store-ops/` and `/work/retail-ops/` appear to describe the same product; if so, merge them with a 301 redirect, or add real content to `store-ops`. Confirm with the owner.
- The mixed trailing-slash scheme (pages with `/`, posts without) is intentional for live-URL parity; changing it needs redirects for about 46 indexed URLs.
- Regenerate the PDF/XLSX if you change the checklist or template content (sources were generated outside the repo).
