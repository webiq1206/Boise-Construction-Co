# Claude Code Project Instructions

## Instant estimator (`/instant-estimate`)

Owner decision, 13 November 2026: the family's central estimator is the primary
pricing call to action on this site.

* There is ONE estimator. It runs on p5homeco.com and is framed here:
  `components/estimator/EstimatorFrame.tsx` loads
  `https://p5homeco.com/estimator/embed?brand=construction&project=<id>`.
  Pricing, questions, property lookup, QuickBooks, lead delivery and attribution
  all happen there. Never copy estimator logic, pricing, questions or QuickBooks
  code into this repository. This site only frames it.
* `EstimatorFrame.tsx` is identical across the family sites. Do not edit it
  here; site differences are props. It stays in `components/estimator/`
  (the shared chrome in `components/family/` forbids the parent URL).
* `components/estimator/EstimatorAnalytics.tsx` forwards the estimator's events
  to this site's analytics. A lead conversion (GA4 `generate_lead`, Google Ads
  lead, Meta Lead, labelled `instant_estimator`) fires on `estimator_completed`
  only, once per page view. Never on another event.
* Central CTA: `lib/familyBrand.ts` `cta` (header, menu, bottom bar: "Instant
  estimate", `/instant-estimate`) and `shared/ctaCopy.ts` (`CTA_PRIMARY`, "Get
  an instant estimate"). Destinations and the service to project mapping are in
  `shared/instantEstimate.ts`. Projects for this brand: `custom-home`,
  `addition`, `garage-shop`, `adu`. ADU projects for the family run through
  this site, so the ADU page links `?project=adu`.
* A service with no estimator project (`home-plans-design`, `lot-evaluation`,
  `shop-homes-barndominiums`) keeps "Request a quote" to `/estimate`. Never send
  a visitor to an estimator that cannot price their project.
* Lead generation stays: the `/estimate` quote request form (the path to a
  person), `/estimate/scope` (the shared document estimator), the consultation
  forms, the chat assistant and uploads. None of them computes a price here:
  this site's own estimators were retired on 29 November 2026 (see "Local
  estimators retired").
* **The homepage planning range explorer is retired** (owner, 21 November
  2026: one source of prices). `components/PlanningRangeExplorer.tsx` ran this
  site's own engine and showed figures that differed from the instant
  estimator, so the homepage shows `HomeInstantEstimateProjects` in its place
  (the dark band after "Already own a lot?"): a heading, one sentence, one
  button per project the estimator prices for this brand
  (`INSTANT_ESTIMATE_PROJECTS` and `INSTANT_ESTIMATE_PROJECT_LABELS` in
  `shared/instantEstimate.ts`) to `/instant-estimate?project=<id>`, and
  "Request a quote" and the phone beside them. No figure. The explorer stays
  in the repository, unmounted; do not mount it again. The block keeps a
  zero-size `#calculator` anchor for links from outside the site (ads with
  prefill, GBP posts); every link on the site goes to `/instant-estimate`
  (with `?project=` where the page has one). `scripts/verify-homepage-responsive.cjs`
  (the homepage responsive workflow) checks the block instead of the slider.
* Guards: `tests/instant-estimate.test.ts` and
  `tests/home-instant-estimate-block.test.ts` (renders the homepage block;
  both in `npm run verify:instant-estimate`, in prebuild).

Wording (this is advertising, accuracy matters):

* Allowed: "instant estimate", "instant preliminary estimate", "preliminary
  price range", "in minutes", "free", "any time, day or night", "no
  appointment", "no waiting for a callback", "on your own schedule", "before
  you talk to a contractor", "no obligation".
* Not allowed: calling it a quote, bid, final price, firm price or guaranteed
  price; any promise about how fast a person replies; "no contact information
  required" (the estimator asks for name, email and phone before it shows the
  range); a specific number of minutes or seconds; em dashes; "near me";
  invented numbers, counts, reviews or statistics.
* `scripts/verify-response-language.ts` enforces the quote, bid, final price
  and stated-minutes rules, and still enforces every reply-time, bonded, one
  contract or invoice and financing rule.

## Local estimators retired (owner, 29 November 2026)

Owner: "Absolutely nothing can use the old original estimators." The only
prices this site can produce come from the instant estimator framed at
`/instant-estimate` (it runs on p5homeco.com) and the shared document estimator
in `lib/p5`, both priced from the released P5 cost book. Published copy quotes
`shared/content/p5PublishedFigures.json`, which is the instant estimator's own
output.

* This site's own engines stay in the repository, verified by their scripts,
  and are reachable from nothing the site serves: `shared/estimateEngine.ts`,
  `shared/estimatePayload.ts`, `shared/costCatalog.ts`, `shared/costs/`,
  `shared/p5PlanningSellRates.ts`, `shared/plans/millwork/pricing.ts`,
  `shared/plans/applyToEstimate.ts`, `shared/plans/estimateAudit.ts`,
  `shared/re10/extraction.ts` and `shared/re10/mergeChunks.ts`. The callers
  that showed or sent a local price are kept unmounted:
  `components/PlanningRangeExplorer.tsx`,
  `components/estimate/EstimateResultPanel.tsx`,
  `components/estimate/StickyEstimateBar.tsx` and everything under
  `server/services/retired/` (the range emails, the lead estimate record, the
  RE-10 email, the RE-10 reader, the unit cost overrides).
* A request carries no price. `/api/consultation` drops an `estimate` an old
  page still posts (the schema has no such field), recomputes nothing, and
  sends P5 no `estimate`, no range line in `team_notes` and no
  `team_internal_notes`; the bridge has no such inputs. This site's own team
  email and the customer confirmation show no range and no "Internal
  breakdown". The request is still saved, both emails still go, the lead
  dashboard forward and the P5 bridge still post, and uploads still work. A
  request no longer makes a QuickBooks estimate; the instant estimator makes
  its own.
* The request form (`components/QuoteRequestWizard.tsx`) attaches no range and
  clears a `brc_estimate` an older page left in the tab.
* Routes that priced locally answer 410 with "This calculator has moved to the
  instant estimate." (`lib/retiredCalculator.ts`): `/api/admin/pricing`,
  `/api/admin/estimate-accuracy`, `/api/pricing/unit-costs`, and every
  `/api/plans/job/*` and `/api/plans/upload/*` route. The routes the shared
  code already retired (`estimate-lead`, `re10/*`, `plans/analyze`, `quotes/*`)
  are unchanged. `/admin/pricing` is a notice linking to p5homeco.com/scopes.
* The chat assistant has no pricing tool and imports no engine. Its three older
  tool names answer with the shared continuation (pinned by the shared
  `tests/p5-legacy-entrypoints.test.ts`); it points to `/instant-estimate` for
  a price range and to `/estimate` for a request to a person.
* Never mount, import or re-enable one of these from `app/`, `components/`,
  `server/`, `lib/` or `hooks/`. Guard: `tests/local-estimators-retired.test.ts`
  (`npm run verify:local-estimators-retired`, in prebuild) walks every import
  from every served file, through `shared/` too, and fails on any path that
  ends in an engine or a retired caller, naming the chain. It also runs the
  retired routes and checks the bridge body.

## Published prices come from the instant estimator (owner, 21 November 2026)

Owner: "We should always base everything off of the engine as long as you're
getting the actual numbers from the engine/cost book. I do not want to mislead
people." Every new home, addition, ADU and garage or shop price on a public
page (service and city pages, guides, posts, FAQs and their FAQPage data, the
homepage FAQ, GBP copy, the budget worksheet) is the P5 instant estimator's
preliminary customer range for stated inputs.

* `scripts/pricing/p5-published-figures.mts` (`npm run pricing:p5-figures`,
  needs p5-home-co beside this repository or `P5_HOME_CO_DIR`) runs
  `priceEstimate()` then `customerEstimate()` with brand `construction`, the
  seed cost book, every finish tier and only answers a visitor can give
  (`flows.ts`; plans `none`, the default, unless a case says complete plans),
  and writes `shared/content/p5PublishedFigures.json` with the inputs, the
  rules version, each range, per square foot of living space, and the notes
  under the range. The site never imports p5-home-co; the JSON is committed.
* Copy states the inputs ("a 2,400 square foot home with an attached 2-car
  garage"), the finish, "preliminary", "instant estimate" and November 2026,
  and says what the range includes in the estimator's own words: design,
  engineered plans and permit fees included, the land excluded; site work
  beyond a typical lot and utility connection fees not yet determined. Use the
  full band; never narrow it.
* The estimator has no semi-custom, build-on-your-lot or high-performance
  option: those pages quote the new home figure for a stated size and say so.
  Design and engineering are quoted as the difference between no plans and
  complete plans at a stated size.
* No figure for what no engine prices: site work, wells and septic, lot
  evaluations, design-only work, foothills premiums. Keep the topic and point
  to the lot evaluation or the request form.
* Shop homes follow the same rule (21 November 2026). The estimator has no
  shop home project, so shop home copy quotes its two parts separately, each
  with its inputs and date: the house as a new home with no garage
  (`home-1600-no-garage`: design, engineered plans and permit fees included,
  land excluded) and the shop as a detached garage or shop
  (`garage-shop-1200`: design drawings and permit fees included; the cost book
  has no engineering item for it, so engineering is "not yet determined",
  never claimed). Never add the two into one figure (the test fails on any
  sum): a shop home is priced from a line-item budget after a lot
  walkthrough, and its page keeps "Request a quote". `planningFrom` and the
  GBP price say "Priced after a lot walkthrough". This site's line-item engine
  figures ($385,000 to $520,000, $465,000 to $630,000, "from $330,000", the
  "$55 to $60" shop shell) are retired from copy and have no allowlist; the
  engine no longer prices anything the site serves (29 November 2026), and
  `scripts/verify-new-construction.ts` and `tests/social-and-shop-price.test.ts`
  hold its numbers steady and keep them out of copy.
* City permit fees and valuation brackets are third-party figures, the only
  entries on the test's allowlist; a home, addition, ADU, garage, shop or shop
  home price never is.
* Guard: `tests/p5-published-figures.test.ts` (`npm run
  verify:published-prices`, in prebuild). When the cost book changes, re-run
  the script and fix the copy until the test passes.

## One team email per request (owner decision, 17 November 2026)

A request form submission used to put two emails in the shared family inbox:
this site's own team email and the "New lead" email p5homeco.com sends when the
request is forwarded to its intake. The P5 email is the one that stays. This
site's team email is the FALLBACK.

* `server/services/p5IntakeBridge.ts` posts `team_alert: "confirm"` and
  `team_notes`, waits up to 30 seconds, and returns
  `{ forwarded, alert }`. `alert` is `sent`, `failed`, `none` or `unknown`
  (anything that is not exactly one of the first three, an HTTP error, a thrown
  fetch, a timeout). It never throws. It sends no `team_internal_notes` and no
  `estimate`: this site prices nothing of its own (29 November 2026).
* `server/services/siteTeamEmail.ts` decides. `isSharedFamilyInbox()` is the
  one test for the shared mailbox (`hello@` at p5homeco.com, boisecabinet.co,
  boiseconstruction.co, boiseremodeling.co, boisehandyman.co, boiseadu.co, any
  letter case). `sendSiteTeamEmail()` waits for the bridge result: only `sent`
  leaves the shared inbox to P5, and any OTHER admin recipient still gets this
  site's email. Everything else, and a request that was never forwarded, sends
  it to every recipient as before. A lead must never end with zero team emails:
  when in doubt, send.
* Where it runs: Step 1 in `app/api/consultation/route.ts` (request, callback), Step 2 in
  `server/services/consultationDetails.ts` and `consultationDetailsDelivery.ts`
  ("Details added"). The team email waits for the bridge inside `after()`.
  The visitor response, the local save, the lead dashboard forward and the
  customer's confirmation never wait on the bridge. Both responses report the
  team email as `deferred: true`.
* `server/services/consultationTeamNotes.ts` builds `team_notes`
  (`buildConsultationTeamNotes`, `buildDetailsTeamNotes`; "From the website"
  in the P5 email): the lead dashboard link, the county parcel record and how
  the visitor found the site. A "New lead" email is copied into HubSpot by P5's
  inbox sync, so never a cost, margin, markup, profit, contingency or overhead
  number; `fitTeamNotes()` leaves out any line naming one, and P5 withholds
  such lines too. At most 40 lines of 300 characters. No planning range, no
  `team_internal_notes` and no `estimate` are built: those came from this
  site's own engine, retired on 29 November 2026. Do not repeat fields the
  bridge already sends.
* Other team emails do not go through this bridge and are unchanged: the estimator recovery and callback notices
  (`estimatorSessions.ts`). The shared document estimator in `lib/p5` also
  emails the team itself, and its leads reach P5 by their own path, with
  `team_alert: "site"` so P5 sends no second email: see "The document
  estimator's leads go to P5".
* Guards: `npm run verify:p5-intake` (in prebuild):
  `tests/p5-one-team-email.test.ts`, `tests/p5-intake-bridge.test.ts`,
  `tests/p5-consultation-details.test.ts`. Tests use a fake fetch; never call
  the live intake.

## The document estimator's leads go to P5 (owner decisions, 13, 17 and 18 November 2026)

Every project request and every estimate the shared document estimator
(`lib/p5`, `/estimate/scope`) takes on this site becomes a P5 lead and a
HubSpot deal, and a priced estimate becomes a QuickBooks customer with an
UNSENT estimate, with ONE team email. P5 creates all of it; this site only
posts to P5's public lead intake (`https://p5homeco.com/api/leads/intake`).
The contract belongs to p5homeco.com (`docs/lead-intake-contract.md` there).

* The switch is the site's existing setting, `P5_CRM_DELIVERY=on`, already set
  in production (owner, 18 November 2026). There is no second switch: with the
  code live, both paths below are active. Off means nothing is posted.
* Project request (unpriced, "Send project request"): the `crm` channel in
  `lib/p5/intakeDeliveryRuntime.ts` (brand-owned) is the shared
  `p5LeadIntakeTransport()`. It posts form `p5-project-request`, the brand of
  the PRIMARY TEAM the request was routed to (an addition is "Boise
  Construction Co", a kitchen taken here is "Boise Remodeling Co"), the
  request's lead key as `external_id`, and `team_alert: "site"` because this
  site's own `team` channel has already emailed the team. Never a price.
  Without the variable the channel reports `crm-disabled`. Only requests saved
  since 18 November 2026 are sent (`PROJECT_REQUEST_LEADS_SINCE`);
  `P5_REQUEST_LEADS_SINCE` (an ISO moment) brings older ones in on purpose.
* Published estimate (staff price the request and publish): `syncCrm()` in
  `lib/p5/deliveryAdapter.ts` (brand-owned) calls the shared
  `forwardEstimateToP5()` with `brand: "Boise Construction Co"`. It posts form
  `p5-estimator`, `team_alert: "site"`, `request_external_id` (the lead key of
  the request it answers, so request and estimate are ONE lead) and `estimate`
  of kind `document`: the range the customer was shown, the contract price,
  and one line per priced line. CUSTOMER AMOUNTS ONLY: never a cost, margin,
  markup, profit, contingency or overhead figure. It throws a short error when
  P5 refuses, so the outbox marks the job for review. The forwarder is loaded
  with `await import()`, never a static import: the shared
  `tests/p5-intake-reply-to.test.ts` runs the adapter in a VM with a fixed
  dependency list.
* The old lead dashboard (`LEAD_DASHBOARD_API_URL`, `brand.crmUrl`) is no
  longer called for a published estimate. The request form's own forward in
  `server/services/leadDashboardForward.ts` is a different path and is
  unchanged. The canonical review receiver (`canonicalReviewTransport.ts`) is
  not used and stays gated; do not activate it.
* A synthetic QA record is never posted. A repeat is safe: P5 keeps one lead
  per brand and `external_id`.
* Shared files, edited in p5-home-co only and hash-checked here
  (`lib/p5/shared-manifest.json`): `lib/p5/p5LeadIntake.ts`,
  `lib/p5/documentEstimateFigures.ts`, `lib/p5/manualReview.ts`,
  `lib/p5/submitEndpoint.ts` (the last two stamp the record's `projectId`),
  `tests/p5-lead-intake.test.ts`. `lib/p5/intakeCrmValidation.ts` is
  brand-owned: its check is the transport's own `projectRequestHold()`.
* Guards: `tests/p5-intake-local-crm.test.ts` (brand-owned: this site's runtime
  and adapter) and `tests/p5-lead-intake.test.ts` (shared builders). Both use
  a fake fetch; never post a test to the live intake.

## Scope and one total for customers (owner decision, 16 November 2026)

Every customer-facing estimate shows the full scope of work and ONE price (the
range, or a firm total) for the whole project: no line item, unit, category,
division, room, building or allowance price. This covers the framed instant
estimator (enforced on p5homeco.com) and this site's copy of the shared
document estimator (`lib/p5`: `/estimate/scope`, staff-published estimates,
the customer email, PDF and saved links). `customerPresentation()` in
`lib/p5/customerProjection.ts` is the one customer boundary; edit it in
p5-home-co and apply the same change here, then update
`lib/p5/shared-manifest.json`. Internal records, team emails, the
administrative PDF, the admin page, the CRM payload and QuickBooks keep every
price.

## Publishing to Replit: never approve a DROP

Replit's Republish compares the development database with production and
proposes a migration for the difference. A development database that is behind
makes Replit offer to `DROP TABLE` live tables. On 13 November 2026 this nearly
deleted a real customer estimate on p5homeco.com: the code was pulled and
published without the step below.

Every time, in this order, in the Replit workspace:

1. Pull the latest `main` into the workspace. Redeploy ships the workspace, not GitHub.
2. Run `npm run db:push` against the DEVELOPMENT database, so it matches the drizzle schema in shared/schema.ts.
3. Republish, and read the database step before approving. Approve only "no
   changes" or `CREATE` and `ADD COLUMN` lines you expect.
4. If it shows `DROP` or anything destructive, cancel and stop. Do not publish.

This applies whoever does the pull: a person, Replit's assistant or Claude.
Never run a schema command against the live database. The same checklist is in
`replit.md`, which Replit's assistant reads.

## Interior page refinement (owner approval, 19 November 2026)

Service, city and area landing pages, blog articles and guides were refined to
the homepage standard, matching boise-remodeling-co. Styles live in
`app/interior-refinement.css` (imported last in `app/layout.tsx`); the homepage
layout is untouched.

* Landing template (`components/seo/LandingPageTemplate.tsx`): a fact row under
  the hero (`.lx-facts`, wording already used elsewhere on the page), benefits
  two across on phones, process steps that swipe on phones, and questions as
  native `<details>` so every answer stays in the HTML.
* The page ends with ONE onward-links block, "Keep exploring"
  (`components/seo/RelatedLinks.tsx`): places and services as photo cards (a
  swipe row on phones, balanced rows from tablet up) that keep their full
  anchor text for search, guides and articles as one list with thumbnails, and
  no link shown twice. Do not stack separate link lists under it again.
  `.lx-cell` stays `position: relative`: without it the hidden anchor text
  escapes the swipe row and widens the page on phones.
* Phones keep copy before the photograph in the landing hero (the earlier
  hero budget decision); do not put the image first.
* Articles and guides: quiet header and date line, one "On this page" row on
  phones, downloads and the guide note after the article, one estimate prompt
  at the end on phones, related pages with their photographs. On desktop the
  reading column and the sticky rail fill the container.
* `.guide-section-details[open] .guide-section-summary > span` keeps the child
  combinator: without it the rule hid the last two words of every article
  heading (`.m-keep`).
* City page photographs: `SERVICE_ROTATION` in `shared/cityServiceImages.ts`
  was widened with photographs from the owner's Photo Dump (Drive, "2026-11
  Instant estimate and website photos") so the nine city pages of a service
  show nine pictures where the service has that many, and ADU city pages no
  longer share one photograph. A new file needs a description in
  `shared/imageAlts.ts`.
* Image alt text is local. Every content image's alt is "<work> in <city>,
  Idaho: <what the picture shows>", built by `localAlt()` in
  `shared/localAlt.ts`. `contentImageAlt()` and `getBlogImageAlt()` apply it; a
  page passes its own service and city, a post's topic tags supply them
  otherwise, and Boise is the default place. `imageDescription()` returns the
  plain description. Owner direction: no qualifier ("idea", "concept",
  "representative", "inspiration") in or beside an image description. Brand
  lockups in the shared header and footer keep an empty alt because their link
  carries the company name. Guard: `tests/local-alt.test.ts`.
* Index cards are compact rows on phones (19 November 2026). Blog, guide, area
  and service index cards carry `lx-blog-card` (photo `lx-blog-photo`, body
  `lx-blog-body`) and collapse at 700px and under to a thumbnail beside the
  title. A guide card has no whole-card link, so its "Read guide" link
  (`lx-guide-link`, named by `aria-label`) is stretched over the row. The
  seven area cards sit in `ed-cards-3`, which balances them 2+2+3; do not put
  them back in a plain three-column grid, which leaves one card alone.
* Stand-alone text links on interior pages are at least 44px tall below 1024px
  (`app/interior-refinement.css`). A link inside a sentence is exempt. Never
  apply the rule to a link that wraps a whole card.

## A replaced photograph gets a new URL (19 November 2026)

The image optimizer answers with `Cache-Control: public, max-age=31536000`
in production (`minimumCacheTTL` in `next.config.js`) and keys its disk cache
by the image URL. A photograph replaced under the same file name keeps its URL,
so returning visitors could keep seeing the old picture for up to a year.

* `components/VersionedImage.tsx` wraps `next/image` and adds
  `?v=<content hash>` to every replaced file (`lib/imageVersion.ts`). Import it
  instead of `next/image`; `tests/image-versions.test.ts` fails on a direct
  import outside `components/family`.
* The list is `shared/generated/imageVersions.ts`, written by
  `npm run images:versions` (`scripts/build-image-versions.mjs`), seeded with
  the 60 images replaced since 1 November 2026. `shared/generated/imageHashes.json`
  remembers every file's content; a file that later differs joins the list and
  stays on it. Run the script after adding or replacing an image. A file never
  replaced keeps its plain URL.
* Page URLs, sitemaps, structured data, alt text (`shared/imageAlts.ts`) and
  picture identity keep the plain path. The version exists only where the
  image is handed to `next/image`.
* `images.localPatterns` is `[{ pathname: '/**' }]` with no `search`, which
  allows the query string; Next 15 warns without it and Next 16 refuses.
  Never set a custom `images.loader`: it turns the `/_next/image` route off.
* The shared `components/family/HeroPhoto.tsx` imports `next/image` directly
  and is not edited here; nothing in this site calls it. The approved homepage
  photographs under `public/family` are plain `<img>` tags, which are not
  cached this way; they are in the list all the same.
* Guard: `npm run verify:image-versions` (in prebuild).

## Every-page sweep (19 November 2026)

Every public route was captured at 390, 768 and 1440 and read. What changed:

* **No photograph twice on a landing page.** `LandingPageTemplate` keeps a set
  of pictures shown: the breather is left out when it would repeat the hero,
  the process panel takes the first picture not yet shown (a long-form figure
  gives its picture up to it), and a figure that repeats one is left out. The
  set goes to `RelatedLinks` as `pageImages`; a card whose own picture is taken
  uses its city's area photograph when that is free (`cardImage()`), and a
  "Guides and planning" row whose picture is taken uses the next free general
  planning picture (`READING_FALLBACK_IMAGES`: new-home photographs only, never
  an ADU, addition or shop picture). The hub's featured project and local proof
  photographs count as shown. Pictures are compared by `pictureKey()`
  (`shared/pictureKey.ts`), the file name without folder, size or version,
  because the same photograph is served from more than one folder.
* **Articles and indexes.** "Related resources" under a post or guide drops a
  card whose picture is the page's hero or an inline figure, or an earlier
  card's. The blog index and topic pages pick a hero no card below shows
  (`freePicture()`). The guides list under "Keep exploring" holds six, four or
  fewer than four links, so its rows are full.
* **Card rows are balanced.** `balancedColumns()` in `RelatedLinks.tsx` picks
  the column count that divides the cards or leaves the fullest last row (up to
  five on desktop, four on tablets), so no row ends with one card.
* **Odd `.ed-cards-3` counts on tablets** end on a row of three (7 = 2+2+3), in
  `app/interior-refinement.css`. Odd `.ed-rule-list` link lists give the last
  link the whole row.
* **About and warranty questions are tap-to-open** (`lx-faq`, native `details`
  sharing one `name`, first open), like the landing pages.
* **Contact**: call and text sit side by side with one "Save our contact"; the
  city links end on a full row at every width.
* **Homepage hydration**: the planning slider wrapper carries
  `data-clarity-mask="True"` in the markup, the value the masking script sets
  before hydration. Any server-rendered range, checkbox or radio input needs
  the same attribute on its parent.
* Tags on posts and guides are shown once each.
* **Lone cards and odd lists.** "Keep exploring" moves a single service or
  nearby-city card into the guides list, which holds six, four or fewer than
  four links. A two-column link list or tablet document contents ends on a
  full row.
* **Document pages put the contents above the text below 1024px** (privacy,
  terms, site map, permit flow), two columns of links on tablets.
* **Sentence case for generated labels.** `anchorCase()` (`lib/anchorCase.ts`)
  rewrites a title-case link label from the link manifest, a page title list
  or the site map ("Design-Build in Boise" becomes "Design-build in Boise").
  Places, communities and acronyms keep their capitals; a label already in
  sentence case is untouched. The 404 and subcontractor pages were reworded by
  hand.

## SEO audit fixes (owner, 20 November 2026)

* **Service area is nine cities**: Boise, Meridian, Nampa, Eagle, Kuna,
  Caldwell, Star, Middleton and Garden City (`SERVICE_AREA_SLUGS` in
  `shared/contentData.ts`, owner answer round 2). The footer, `areaServed`,
  `/areas` ("Nine cities"), `/about` and llms.txt all read that list.
  `GBP_SERVICE_AREAS` is this site's own profile draft and stays the earlier
  seven. Each `/areas/<city>` page has a "Nearby areas" card row
  (`NEARBY_CITY_SLUGS`).
* **City-service FAQ questions** use a noun per service
  (`SERVICE_FAQ_NOUNS`, `cityServiceCostQuestion()`): "How much does a
  detached ADU cost in Boise?". The FAQPage JSON-LD reads the same list.
* **Parent profiles**: Facebook `https://www.facebook.com/p5homeco`,
  Instagram `https://www.instagram.com/p5_home_co` and the P5 Google Maps
  profile sit on the parent Organization's `sameAs` (`P5_SOCIAL`), never on
  this brand's node. The homepage shows the two Google
  reviews of P5 Home Co under the instant estimate band, labelled as the
  parent's (owner, 10 December 2026: the review carousel goes on every family
  site; this replaces the 20 November choice to quote none). Verbatim from
  `shared/googleReviews.ts`, in `components/ReviewsCarousel.tsx` (the same file
  as p5homeco.com): one continuous row of same-size cards, a card opens the
  whole review, it stops on hover, focus, an open review or Pause, and does not
  move with reduced motion. `EstimatePromptBand` keeps its "Reviews of our
  parent company, P5 Home Co, on Google" link. Never add a rating, count or review markup.
* **Author**: articles and guides show "By Nick Perkins, founder of P5 Home
  Co" (`shared/authors.ts`), linking p5homeco.com/about, and the Article
  schema names him as a Person with the company as publisher.
* **Bonds**: say you can ask any contractor for proof of registration and
  general liability insurance and have the right, at your own expense, to
  require a surety bond (Idaho Code 45-525). Never imply the company is
  bonded.
* **Accent eyebrows** on light grounds are charcoal words beside an ochre
  rule (end of `app/interior-refinement.css`).
* **Homepage hero on phones**: the poster has 768 and 1280 pixel copies
  (`components/approved/heroPoster.ts`). The owner's video still autoplays
  at every width, as the homepage hero checks require: deferring it to the
  first interaction on phones was tried and reverted (it failed the
  autoplay, reduced-motion, data-saver and failed-media checks).
* ADU and addition handoffs link `boiseremodeling.co/services/adu` and
  `/services/room-addition` (`getScopeSplitSection()`); the empty
  treasure-valley-locations hub redirects permanently to `/areas`
  (`EMPTY_HUB_DESTINATIONS`).

## One approved pricing release (owner, 28 November 2026)

The shared estimator (`lib/p5`) prices from ONE approved release of the cost
book and the bid rules, published by an administrator on p5homeco.com
(`/admin/pricing` there). This site never holds its own copy of the rules.

* `lib/p5/pricingReleaseClient.ts` fetches the active release from
  `https://p5homeco.com/api/pricing/release` with
  `Authorization: Bearer <P5_PRICING_RELEASE_TOKEN>`, checks its schema, its
  digest and that it still holds every catalog code this build uses, and
  keeps it for a minute. A release that fails any check never moves a price:
  the last verified release stays in use, and before that the catalog
  compiled into the build (`P5-BID-2026-11-25`). Without the token the site
  prices from the compiled catalog. `P5_PRICING_RELEASE=off` forces that.
* Pricing code reads the release in scope, never a constant: `activeBook()`,
  `activeBookRow()`, `activeBookVersion()` (`priceBook.ts`),
  `releasedJobPolicies()`, `releasedRushFloors()`, `fixedBookCharge()`,
  `releasedVisitMinimum()` (`netPricingPolicy.ts`). `completeSubmission`,
  staff actions and queued pricing jobs run inside `withSitePricing()`, so one
  request uses one release and a queued job finishes under the version it
  started with. A new pricing entry point must do the same.
* The thirteen files are shared: edit them in p5-home-co only. They were
  copied on their own (`pricingRelease` in `lib/p5/shared-manifest.json`), not
  by a full sync.
* Not covered: this site's own planning engines in `shared/` still compute
  their ranges locally and take only their floor from the shared policy. The
  list and what each needs is in p5-home-co
  `docs/p5-pricing-release-cutover.md`.

## Estimator setup screens (owner, 4 December 2026)

`/admin/p5-estimators` is the shared estimator setup page from p5-home-co, as
an app screen: tabs (Costs, Hours, Requests, Estimates, More), a saved
estimate as its own view with three steps, and the costs of an estimate edited
line by line (`components/P5CostEditor.tsx`) instead of as raw text.

* Shared, edit in p5-home-co only: `app/admin/p5-estimators/page.tsx`,
  `components/P5OverheadReview.tsx`, `components/ProjectServiceDefaultsEditor.tsx`,
  `components/P5CostEditor.tsx`, `tests/p5-cost-editor.test.ts`,
  `scripts/p5-admin-pricing-browser.mjs`. They were copied on their own
  (`adminAppScreens` in `lib/p5/shared-manifest.json`), not by a full sync.
* Brand-owned: `app/admin/p5-estimators/layout.tsx` wraps the page in
  `admin-body p5-admin-app` and loads `app-screens.css`. That stylesheet is
  WRITTEN by `node scripts/p5-admin-app-css.mjs <this repo>` in p5-home-co
  (its admin app blocks, plus the colours this site does not define). Never
  edit it here; run the script again when the app blocks change there. Every
  rule is scoped to that wrapper, so no other page on this site changes.
* The cost fields keep `data-clarity-mask="true"`.

## Shared estimator files stay in step with p5-home-co (owner, 5 December 2026)

Owner: "All of them have to be in sync ... Everything has to run off the P5 cost book." This overrides every older note in this file that says shared files "were copied on their own, not by a full sync".

* The shared estimator (`lib/p5`, the `P5*` components, `app/api/p5-estimator`, `app/admin/p5-estimators/page.tsx`, the `tests/p5-*` and `scripts/p5-*` files named in `lib/p5/shared-manifest.json`) is published from p5-home-co with a FULL sync: `node scripts/p5-sync.mjs --all` there. Never edit one of those files here, and never copy a few on their own.
* A shared change in p5-home-co is not finished until this site has the same files, is merged and is republished. From p5-home-co, `node scripts/p5-sync.mjs --all --dry` must print "0 copied" for this site.
* Two files here are this site's own and must follow a shared change by hand, because the shared code calls them: `lib/p5/intakeDeliveryRuntime.ts` (exports `processIntakeDeliveries(limit, options)` and `deliverSavedIntake()`) and `lib/googleAdsConversion.ts` (`trackGoogleAdsLeadConversion(context, key, { accepted })`: a project request counts as a lead only when it was accepted). `npx tsc --noEmit -p .` shows what is missing after a sync.
* A project request named "[QA]" is delivered like any other (team email, P5 lead, HubSpot deal, the marker kept on the name) so a test can be found and deleted. Only the customer confirmation to `@example.invalid` is skipped.
* Every price this site can show comes from the P5 cost book: the instant estimator framed from p5homeco.com, and the shared document estimator on the release fetched from p5homeco.com. Nothing else here computes a price.

## Cabinetry is priced from ProCraft Cabinetry (owner, 5 December 2026)

Owner: "ProCraft Cabinetry will be our standard pricing source for all cabinetry-related products across every estimate, quote, and bid." Permanent, on every P5 brand and tool. The full rule is in p5-home-co `CLAUDE.md`; this is what applies here.

* Cabinetry product (kitchen cabinets, vanities, built-ins, laundry, mudroom, office, pantry and storage cabinetry, accessories, hardware, trim, fillers and panels) is priced from a ProCraft dealer quote by SKU, with freight, tax, assembly, delivery and installation, under the existing pricing and margin rules. A ProCraft quote beats a cost book allowance, a past estimate, an industry average and a price per foot. A product ProCraft does not carry is flagged for another source; never guess its cost.
* Until a job has a ProCraft quote, its cabinetry is priced from the released P5 cost book and the team is told so (price and flag). On this site that is the shared `lib/p5/cabinetSource.ts` and the internal checks of the document estimator (`buildAdminSummary()`); the instant estimator says it in its team email from p5homeco.com. No price changes and nothing is withheld.
* SKUs, dealer costs and the supplier's name are internal. They never reach a customer view, email, PDF or saved link.
* This site computes no cabinet price of its own and must not start. Nothing here logs in to the ProCraft portal.
* Guard: the shared `tests/p5-cabinet-source.test.ts`.
