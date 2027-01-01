# Top Spin — new headless website (handoff)

Read this before editing the new Top Spin site in any chat. **Do not rebuild the site from scratch** — everything needed is here.

## Where things are

| What | Where |
|---|---|
| Live site (Fly.io) | https://www.topspinpoolandsportsbar.co.uk (Fly app `topspin-website`, also at https://topspin-website.fly.dev). Real domain and search indexing on since 1 Jan 2027 |
| Source (git) | https://github.com/MBaileyWebsiteDesign/TopSpinPoolAndSportsBar (a push to `main` deploys it) |
| Bookings + forms backend | Cue Sense app https://app.cuesense.co.uk: `server/src/routes/tableBookings.js`, `server/src/routes/venueForms.js` |
| Old headless Wix site (retired) | "Top Spin Pool & Sports Bar 2026", site ID `c1cccf19-2e40-4ad5-8146-eb4f051b39e6`, no longer used |
| Old live site (untouched) | https://www.topspinpoolandsportsbar.co.uk — Wix site ID `80f3f389-3377-4c7f-882e-05b689a5cde0` |
| Source files (this folder) | `Clients/Active/Client - Top Spin/Website/New Headless Site/` in OneDrive |
| Audit & recommendations doc | https://claude.ai/code/artifact/1584a31b-98ae-45fa-8b7e-58d430bb61fb |
| Real event photos | `Pictures/Working images/Top Spin Ladies and Darts/2026/2026-09-26/Processed/Final Cut/` |

## How the site is built

A static site (plain HTML/CSS/JS, no framework) served by nginx on Fly.io. **No Wix**: table booking and the three forms (enquiry, newsletter, cue care) go to the Cue Sense app, and entries show in Top Spin's Venue portal (Table booking card, Website messages card).

- `build/build.mjs`: **the source of truth.** Generates every page in `site/` (copy, prices, hours, FAQ, structured data, sitemap, robots.txt, llms.txt). Edit content here, not in the generated HTML. `BOOKING_API` is the Cue Sense app the booking page and forms talk to.
- `build/events.json`, `build/tv.json`, `build/gallery-ids.txt`: What's On events, Sky Sports Main Event listings, gallery photo IDs (lines 1-121 Ladies, 122-268 Highlights, 269-321 Darts).
- CSS/JS links carry `?v=<content hash>` (`V()` in build.mjs), so browsers load the new version straight after a deploy.
- Add to calendar: the build writes a .ics file in `site/cal/` for every TV guide fixture and every What's On event (`event-<date>-<title>.ics`), linked from an "Add to calendar" button. Events with a `start` time get a 4-hour entry and a 1-hour reminder; date-only events are all-day. New events added to `events.json` get their calendar file automatically.
- Leagues page "Competitions this month": built from `build/events.json` (competitions only: events with an entry fee or a competition-type tag/title), one box each (same card style as the format cards) with date, time, title, entry and Add to calendar. Rows for the next 45 days are written and the browser shows today to 30 days ahead, so the daily What's On Facebook pull keeps it up to date with no extra step.
- `site/css/style.css`, `site/js/main.js`, `site/js/booking.js` (book.html), `site/js/forms.js` (forms): hand-written, edit directly. `site/img/` holds real event photos.
- Photos: the 721 photo files that came from the old Wix media library (339 photos, some at two sizes; mostly the gallery) are stored on a 1 GB **Fly volume** `topspin_media` mounted at `/data` and served at `/media/` by nginx. `build/build.mjs` points every photo at `/media/<name>` and writes `build/media-manifest.txt` (name + original Wix URL); `deploy/media-sync.sh` runs when the machine starts and copies any missing file onto the volume, then writes `/media-status.json` (file count, disk use). Once every file is on the volume the site needs nothing from Wix. Because a volume belongs to one machine, the app runs a single machine (`--ha=false`).
  - Set up / repair: run the "Set up photo volume (Fly.io)" workflow (`.github/workflows/media-volume-setup.yml`).
  - Disk watch: "Photo disk check (Fly.io)" runs every Monday and opens a GitHub issue if the disk is 80% full or a photo is missing. To grow the disk: `fly volumes list -a topspin-website`, then `fly volumes extend <id> -s 2 -a topspin-website`.
  - New photos for the site: add them to `site/img/` (they ship with the site), not the volume. The volume only holds the photos copied from Wix.
- `Dockerfile`, `fly.toml`, `deploy/nginx.conf`, `.github/workflows/deploy-topspin-website.yml`: hosting.

Build locally: `SITE_URL=https://www.topspinpoolandsportsbar.co.uk STAGING=0 node build/build.mjs` (Node 22+). `STAGING=1` adds a `noindex` tag (hides the site from search engines); never use it on the live site. The deploy workflows default to the real domain and `STAGING=0`.

## How to deploy a change

Commit to `main` of the TopSpinPoolAndSportsBar repo and push. GitHub Actions builds the Docker image on Fly and deploys the app `topspin-website`.

One-time setup (needs Matt's Fly login):
1. `fly apps create topspin-website`
2. `fly tokens create deploy -a topspin-website`, then add it as repository secret `TOPSPIN_WEBSITE_FLY_TOKEN`, then re-run the workflow.
3. Cue Sense, Venue portal, Top Spin, Table booking card: add `https://topspin-website.fly.dev` (and later the real domain) to the venue website addresses.

Real domain later: `fly certs add www.topspinpoolandsportsbar.co.uk -a topspin-website`, point DNS at Fly, set repository variables `TOPSPIN_SITE_URL` (the domain) and `TOPSPIN_STAGING=0`, add the website address in Cue Sense, (the 301 redirects from the old Wix page addresses are already in `deploy/nginx.conf`).

## Forms and booking (Cue Sense)

| Form | Kind | Used on |
|---|---|---|
| Enquiry | `enquiry` | Contact, Groups |
| Newsletter | `newsletter` | Home, Pool, What's On |
| Cue care request | `cuecare` | Cue Care |

Book a table (book.html) has two tabs: **Pool tables** (anyone, `site/js/booking.js`, guest booking) and **Bar tables** (members only, `site/js/member-booking.js`; `book.html#bar` opens it). Bar tables need the member to sign in with their Cue Sense app email and password; Cue Sense checks the Top Spin membership and shows "incorrect details", "membership expired" or "no membership" as needed, then books into their Cue Sense account. Bar tables are set up in Cue Sense: Tables card (Bar tables count) and the Table booking card (tick them as bookable, name, price, Members only). It only works once Top Spin is on Cue Sense table booking, not Wix.

Fields are defined in `site/js/forms.js` and checked again in `server/src/routes/venueForms.js` (change both). The Cue Sense app only accepts entries and bookings from the website addresses listed on the venue's Table booking card.

## Pages

Home (logo link, not in the menu), Pool & Prices, Cue Care, Darts, Leagues & Tournaments, Food & Drink (/menus, file menus.html), What's On, Live Sport, Groups, Cue Care, About, FAQ, Gallery (+ 4 album pages: British Heart Foundation Charity Darts Fundraiser, Ladies Tournament, Darts Tournament, Highlights), Contact, 404.

## Decisions made so far (keep these)

- The new site does not use Wix at all (hosting, forms, booking).
- Food & Drink lives at /menus (same address as the old site); /food-drink.html redirects there. Cue Care is in the top menu.
- Food & Drink menu comes from Cue Sense (5 Dec 2026). Top Spin manage items, prices, stock and offers on the Cue Sense Venue Summary page (Venue Managers / Overall Admins), with "Show on website" switched on. Feed: `https://app.cuesense.co.uk/api/website/venues/b7884d34-e6f4-4015-a149-1b5538cf5774/menu` (JSON, CORS open, no-store, never includes stock counts).
  - `site/js/menu-render.js` turns the feed into HTML (offer cards, then Food / Drinks / More grouped by section; Sold out / Low stock / Offer badges; offer price shown against the item). Shared by the build and the browser.
  - `build/build.mjs` bakes the feed into menus.html at deploy time (plus schema.org Menu, the menus sitemap lastmod and the llms.txt menu line). If the feed is off, empty or unreachable, the old hand-written menu (`staticMenu`) is used. `MENU_FEED=off` forces the hand-written menu.
  - `site/js/menu.js` re-reads the feed when the page opens, when the tab is shown again and every 2 minutes, so changes show without a deploy.
  - Cue Sense also sends a GitHub `repository_dispatch` (`cuesense-menu-updated`) after a menu change, which redeploys the site so the baked copy stays current for search engines (deploy workflow).
  - Item photos are matched by name in `MENU_PHOTOS` (build.mjs); items with no match show as text cards.
- Top menu has no Home item (the logo links home). Full menu from 1000px wide (compact between 1000 and 1240px, "Leagues & Tournaments" shown as "Leagues"); menu button below 1000px.
- Responsive check (3 Nov 2026): all pages at phone 390px, tablet 768px, tablet landscape 1024px, laptop 1366px and desktop 1920px - no sideways scrolling; fixed logo/menu overlap on wide screens, 44px mobile bottom-bar buttons, home heading fitting 320px phones, small labels raised to 12-13px. Re-check after big layout changes.
- Six free dartboards (not two). Darts page shows the World Darts Championship wall plus a "Six boards, four spots" section: second double board, two single boards.
- No shuffleboard anywhere.
- Opening hours: Mon–Sat 11:00–midnight, Sunday 11:00–22:00, on separate lines.
- "Get in touch" and the mobile "Enquire" button go to the contact form (`contact.html#contact-form`), not an email link.
- Offers (`offersSection()` in build.mjs, Home and Pool & Prices `#offers`): 2 hours on a standard table £18; 1 hour of pool + 4-pint pitcher £25; Monday happy hour 50% off all drinks 4pm-5pm; Wednesday student special 20% off food, drinks and pool (valid student ID). Happy hour and student special also on Food & Drink and in the FAQ. Menu also has chicken burger & chips, cheeseburger & chips and sausage bap & a tea or coffee (price at the bar; no prices supplied). Added 30 Nov 2026.
- No "not currently taking online payments" note on Home or Pool & Prices (removed 30 Nov 2026 at the client's request); the FAQ still says payment is at the bar.
- Membership (£45/month, £450/year, raised from £40/£400 on 30 Nov 2026) includes access to the Cue Sense app (https://app.cuesense.co.uk; site https://cuesense.co.uk) to manage, monitor and improve your game.
- Page header images: Darts, Groups and What's On use the original header images (owner preferred them). Real event photos are used further down the pages.
- Home "Built for serious English pool" section uses `img/pool-closeup.jpg` (not the same photo as the hero).
- Gallery: each album has its own page. New albums (from Jan 2027) are one entry in `build/albums.json` (slug, name, cover, blurb, title; newest first) plus photos in `site/img/gallery/<slug>/` (max 1600px, sRGB, metadata stripped) and same-named thumbnails (max 480px) in its `t/` folder. The three albums from the old site still use `build/gallery-ids.txt`; album filter buttons wrap into a 2×2 grid on phones.
- Table booking (3 Nov): "Book" buttons go to `book.html`, which runs `site/js/booking.js` against the Cue Sense booking API (`BOOKING_API` in build.mjs, the production Cue Sense app https://app.cuesense.co.uk). Anyone can book from the website (name, email, phone); members can also book in the app. Tables: Table 13, Match Tables 1–3, Chinese 8 Ball, with prices; 5-minute changeover; customers move/cancel via the link in their confirmation email (book.html?booking=…&token=…), no cut-off. The API only answers requests from website addresses listed in the venue's booking settings in the Cue Sense Venue portal. Server code: repo MBaileyWebsiteDesign/Cue-Sense-League-Management, server/src/routes/tableBookings.js. Decisions: https://claude.ai/artifact/EyWndoVBACKsXc7vCHrqur
- Phone and WhatsApp (30 Dec 2026): 07541 155449 (`PHONE`, `TEL`, `WHATSAPP` in build.mjs). Shown in the footer, home info strip, Contact page, FAQ, Groups and Book pages, structured data (`telephone`), llms.txt and every calendar file.
- No online payments yet; prices say "pay at the bar".

## Still open

- Burger/hot dog/chips prices, drinks list and membership perks (not on the old site).
- More events from the two Facebook flyer groups — needs a logged-in Facebook session to read (only one public post visible: Sun 25 Oct D & E straight knockout, reg 11:00, games 12:00, races to 7).
- Real food/bar photos to replace the illustrative menu images.
- Moving to the real domain: see "Real domain later" above (redirects are ready in deploy/nginx.conf); resubmit the sitemap.
