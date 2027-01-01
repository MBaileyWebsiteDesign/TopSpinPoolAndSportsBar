// Builds the static Top Spin site into ../site. Run: SITE_URL=https://... node build/build.mjs
import { writeFileSync, readFileSync, mkdirSync, rmSync, existsSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
const OUT = new URL("../site/", import.meta.url);
const SITE = (process.env.SITE_URL || "").replace(/\/$/, "");
const LIVE = "https://www.topspinpoolandsportsbar.co.uk";
const BOOK_URL = "book.html";
// Cue Sense app: table booking (server/src/routes/tableBookings.js) and the website forms
// (server/src/routes/venueForms.js) both go here, production app. The site no longer uses Wix.
// Override with BOOKING_API=https://dev.poolmanager.cuesense.co.uk to test against the staging app.
const BOOKING_API = (process.env.BOOKING_API || "https://app.cuesense.co.uk").replace(/\/$/, "");
const EMAIL = "info@TopSpinPoolAndSportsBar.co.uk";
// Phone and WhatsApp (same number)
const PHONE = "07541 155449";
const TEL = "tel:+447541155449";
const WHATSAPP = "https://wa.me/447541155449";
const PHONE_LINKS = `<a href="${TEL}">${PHONE}</a> (call or <a href="${WHATSAPP}" rel="noopener">WhatsApp</a>)`;
const ADDRESS = "1st Floor, 88–90 Lodge Rd, Southampton SO14 6RF";
const MAPS = "https://www.google.com/maps/search/?api=1&query=Top+Spin+Pool+and+Sports+Bar+88-90+Lodge+Road+Southampton+SO14+6RF";
const SOCIAL = {
  facebook: "https://www.facebook.com/TopspinPoolandsports",
  instagram: "https://www.instagram.com/topspinsouthampton/",
  tiktok: "https://www.tiktok.com/@topspinsouthampton",
  youtube: "https://www.youtube.com/@TopSpinSouthampton",
};
const FB_GROUP = "https://www.facebook.com/groups/1084847893069131/";
const FB_DARTS_GROUP = "https://www.facebook.com/groups/2152226125673996/";
const LEAGUE_APP = "https://app.cuesense.co.uk";
const CUESENSE = "https://cuesense.co.uk";

const img = (id, w, h) => id.startsWith("img/") ? id : `https://static.wixstatic.com/media/${id}/v1/fill/w_${w},h_${h},al_c,q_80,enc_auto/${id.split("~")[0]}.jpg`;
const absImg = (id, w, h) => { const u = img(id, w, h); return u.startsWith("http") ? u : `${SITE || LIVE}/${u}`; };
const P = {
  hero: "d2bbc3_fa1c5dfd9a4d418d9ec89068ae58ca3f~mv2.jpeg",
  venue: "d2bbc3_b0c360d4f4614046baf4d22e99055a53~mv2.jpeg",
  tables: "d2bbc3_6d2bbadc5c61475aaacaffd3119069af~mv2.jpg",
  darts1: "d2bbc3_4134c8a99dce44b19d43d97ee8ca047c~mv2.jpg",
  darts2: "d2bbc3_278ea3df91e44e4a9b2eaaf7b909f3a5~mv2.jpg",
  darts3: "d2bbc3_7311cdb29b7c47168740106d1b07da78~mv2.jpg",
  tourn: "d2bbc3_262cdaa7faae4f2cbe6de79975c7f513~mv2.jpeg",
  league: "d2bbc3_f3a7f8fafd544455862e966af0886a71~mv2.jpeg",
  formats: "d2bbc3_e4ae7028ad3e43e6a909e1bf4f15ec33~mv2.jpeg",
  logo: "d2bbc3_44bda9c9a0a448f19a49310ddaca41e6~mv2.png",
  // Real event photos (26 Sep 2026), from the 5 Star selections
  dartsWall: "img/darts-wall.jpg", dartsPresentation: "img/darts-presentation.jpg", dartsThrow: "img/darts-throw.jpg", dartboard: "img/dartboard.jpg",
  ladiesGroup: "img/ladies-group.jpg", poolBreak: "img/pool-break.jpg", poolShot: "img/pool-shot.jpg", poolTable10: "img/pool-table-10.jpg", poolCrowd: "img/pool-crowd.jpg",
};
const LOGO = `https://static.wixstatic.com/media/${P.logo}/v1/fit/w_192,h_192,al_c,q_90/logo.png`;

const HOURS = [["Monday", "11:00", "00:00"], ["Tuesday", "11:00", "00:00"], ["Wednesday", "11:00", "00:00"], ["Thursday", "11:00", "00:00"], ["Friday", "11:00", "00:00"], ["Saturday", "11:00", "00:00"], ["Sunday", "11:00", "22:00"]];
const hoursTable = () => `<table class="hours"><caption class="sr-only">Opening hours</caption><tbody>${HOURS.map(([d, o, c]) => `<tr><th scope="row">${d}</th><td>${o} – ${c === "00:00" ? "midnight" : c}</td></tr>`).join("")}</tbody></table>`;

// Pages served without ".html" (nginx tries $uri.html): menus.html is linked and indexed as /menus.
const PRETTY = { "menus.html": "menus" };
const pathOf = (file) => (file === "index.html" ? "" : PRETTY[file] || file);
const prettyLinks = (html) => html.replace(/href="(menus\.html)(#[^"]*)?"/g, (m, f, h) => `href="${PRETTY[f]}${h || ""}"`);

// Version tag for CSS/JS links (content hash), so a deploy is picked up without a hard refresh.
const V = (f) => { try { return createHash("sha1").update(readFileSync(new URL(`../site/${f}`, import.meta.url))).digest("hex").slice(0, 8); } catch { return "1"; } };

const NAV = [
  ["pool.html", "Pool & Prices"], ["cue-care.html", "Cue Care"], ["darts.html", "Darts"], ["leagues.html", "Leagues & Tournaments"],
  ["menus.html", "Food & Drink"], ["events.html", "What's On"], ["live-sport.html", "Live Sport"], ["gallery.html", "Gallery"], ["contact.html", "Contact"],
];

const ICON = {
  calendar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><circle cx="12" cy="15" r="1.5" fill="currentColor"/></svg>`,
  cue: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 21 17 7"/><circle cx="19" cy="5" r="2.5"/></svg>`,
  dart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>`,
  trophy: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M8 4h8v5a4 4 0 0 1-8 0V4Z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8"/></svg>`,
  tv: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8"/></svg>`,
  food: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 11 12 3l9 8-9 10-9-10Z"/><circle cx="10" cy="10" r="1" fill="currentColor"/><circle cx="14" cy="13" r="1" fill="currentColor"/></svg>`,
  group: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20a6 6 0 0 1 12 0M15 20a4 4 0 0 1 6-3.4"/></svg>`,
  wrench: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.2L3 17.8V21h3.2l6.3-6.3a4 4 0 0 0 5.2-5.4l-2.6 2.6-2.4-.6-.6-2.4 2.6-2.6Z"/></svg>`,
};
const SOC_ICON = {
  facebook: `<svg viewBox="0 0 24 24"><path d="M14 9V7c0-.9.6-1 1-1h3V2h-4c-3.3 0-4 2.4-4 4v3H7v4h3v9h4v-9h3.4l.6-4H14Z"/></svg>`,
  instagram: `<svg viewBox="0 0 24 24"><path d="M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0 8.2a3.2 3.2 0 1 1 0-6.4 3.2 3.2 0 0 1 0 6.4ZM17.3 5.5a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4ZM12 2c-2.7 0-3 0-4.1.1C4.3 2.2 2.2 4.3 2.1 7.9 2 9 2 9.3 2 12s0 3 .1 4.1c.1 3.6 2.2 5.7 5.8 5.8 1.1.1 1.4.1 4.1.1s3 0 4.1-.1c3.6-.1 5.7-2.2 5.8-5.8.1-1.1.1-1.4.1-4.1s0-3-.1-4.1c-.1-3.6-2.2-5.7-5.8-5.8C15 2 14.7 2 12 2Z"/></svg>`,
  tiktok: `<svg viewBox="0 0 24 24"><path d="M16.6 2h-3.3v13.3a2.9 2.9 0 1 1-2-2.8V9.1a6.2 6.2 0 1 0 5.3 6.2V8.6a7.8 7.8 0 0 0 4.4 1.4V6.7a4.4 4.4 0 0 1-4.4-4.7Z"/></svg>`,
  youtube: `<svg viewBox="0 0 24 24"><path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8ZM9.8 15V9l5.8 3-5.8 3Z"/></svg>`,
};

const BUSINESS_LD = {
  "@context": "https://schema.org",
  "@type": ["BarOrPub", "SportsActivityLocation"],
  "@id": `${SITE || LIVE}/#business`,
  name: "Top Spin Pool and Sports Bar",
  alternateName: ["Top Spin Southampton", "TopSpin Southampton"],
  description: "Pool hall and sports bar in Southampton with English pool tables, Chinese pool tables, six free dartboards, live sport on big screens, food and drink, leagues and tournaments.",
  url: SITE || LIVE,
  logo: `https://static.wixstatic.com/media/${P.logo}`,
  image: [`https://static.wixstatic.com/media/${P.hero}`, `https://static.wixstatic.com/media/${P.venue}`],
  email: EMAIL,
  telephone: "+44 7541 155449",
  address: { "@type": "PostalAddress", streetAddress: "1st Floor, 88-90 Lodge Road", addressLocality: "Southampton", postalCode: "SO14 6RF", addressCountry: "GB" },
  geo: { "@type": "GeoCoordinates", latitude: 50.9193473, longitude: -1.3999192 },
  hasMap: MAPS,
  openingHoursSpecification: [
    { "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], opens: "11:00", closes: "23:59" },
    { "@type": "OpeningHoursSpecification", dayOfWeek: "Sunday", opens: "11:00", closes: "22:00" },
  ],
  servesCuisine: ["Pizza", "Burgers", "Bar food"],
  amenityFeature: ["Pool tables", "Chinese pool tables", "Dartboards", "Big screen sport", "Car park", "Dogs allowed", "Family friendly", "Smoking area", "Real ale", "Live music"].map((name) => ({ "@type": "LocationFeatureSpecification", name, value: true })),
  sameAs: Object.values(SOCIAL),
};

function page({ file, navFile, crumbParent, title, description, h1, eyebrow, lead, heroImg, body, ld = [], heroButtons = true, full = false }) {
  const canonical = SITE ? `${SITE}/${pathOf(file)}` : "";
  // Long labels get a short form for the compact full menu (1000-1240px, see style.css).
  const SHORT = { "Leagues & Tournaments": "Leagues" };
  const navLabel = (l) => SHORT[l] ? `<span class="nav-full">${l}</span><span class="nav-short" aria-hidden="true">${SHORT[l]}</span>` : l;
  const navHtml = NAV.map(([href, label]) => `<li><a href="${href}"${href === (navFile || file) ? ' aria-current="page"' : ""}>${navLabel(label)}</a></li>`).join("");
  const crumbItems = [["Home", SITE ? `${SITE}/` : undefined], ...(crumbParent ? [[crumbParent[0], SITE ? `${SITE}/${crumbParent[1]}` : undefined]] : []), [h1.replace(/<[^>]+>/g, ""), canonical || undefined]];
  const crumbs = file === "index.html" ? null : { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: crumbItems.map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) };
  const lds = [BUSINESS_LD, ...ld, crumbs].filter(Boolean).map((x) => `<script type="application/ld+json">${JSON.stringify(x)}</script>`).join("\n");
  const hero = `<section class="hero${full ? "" : " page-hero"}">
  <img src="${img(heroImg, 1800, 1000)}" alt="" fetchpriority="high">
  <div class="wrap">
    ${eyebrow ? `<p class="eyebrow">${eyebrow}</p>` : ""}
    <h1>${h1}</h1>
    ${lead ? `<p class="lead">${lead}</p>` : ""}
    ${heroButtons ? `<div class="btns"><a class="btn btn-primary" href="${BOOK_URL}">Book a table</a><a class="btn btn-ghost" href="pool.html">Prices &amp; membership</a></div>` : ""}
  </div>
</section>`;
  return `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
${canonical ? `<link rel="canonical" href="${canonical}">` : ""}
<meta name="theme-color" content="#0a0c0f">
${process.env.STAGING && process.env.STAGING !== "0" ? `<meta name="robots" content="noindex, nofollow">` : ""}
<meta property="og:type" content="website">
<meta property="og:site_name" content="Top Spin Pool and Sports Bar">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:image" content="${absImg(heroImg, 1200, 630)}">
${canonical ? `<meta property="og:url" content="${canonical}">` : ""}
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${LOGO}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=Barlow:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="css/style.css?v=${V("css/style.css")}">
${lds}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
  <nav class="nav wrap" aria-label="Main">
    <a class="brand" href="index.html" aria-label="Top Spin Pool and Sports Bar - home"><img src="${LOGO}" alt="Top Spin logo" width="44" height="44"><span>Top Spin<small>POOL &amp; SPORTS BAR</small></span></a>
    <button class="menu-toggle" aria-controls="menu" aria-expanded="false" aria-label="Menu">☰</button>
    <ul class="menu" id="menu">${navHtml}<li class="menu-book"><a href="${BOOK_URL}">Book a table</a></li></ul>
    <a class="btn btn-primary btn-book" href="${BOOK_URL}">Book</a>
  </nav>
</header>
<main id="main">
${hero}
${body}
</main>
<footer class="site-footer">
  <div class="wrap">
    <div class="foot">
      <div>
        <a class="brand" href="index.html"><img src="${LOGO}" alt="" width="44" height="44"><span>Top Spin<small>POOL &amp; SPORTS BAR</small></span></a>
        <p class="muted small" style="margin-top:14px">Pool, darts and live sport on the first floor at Lodge Road, Southampton.</p>
        <div class="social">${Object.entries(SOCIAL).map(([k, u]) => `<a href="${u}" aria-label="Top Spin on ${k[0].toUpperCase() + k.slice(1)}" rel="noopener">${SOC_ICON[k]}</a>`).join("")}</div>
      </div>
      <div>
        <h4>Visit</h4>
        <address style="font-style:normal" class="small">${ADDRESS}<br><a href="${MAPS}" rel="noopener">Get directions</a><br><a href="${TEL}">${PHONE}</a><br><a href="${WHATSAPP}" rel="noopener">WhatsApp us</a><br><a href="mailto:${EMAIL}">${EMAIL}</a></address>
      </div>
      <div>
        <h4>Opening hours</h4>
        <ul class="small"><li>Mon–Sat: 11:00 – midnight</li><li>Sunday: 11:00 – 22:00</li></ul>
      </div>
      <div>
        <h4>Explore</h4>
        <ul class="small">
          <li><a href="pool.html">Pool tables &amp; prices</a></li><li><a href="pool.html#offers">Special offers</a></li><li><a href="cue-care.html">Cue care</a></li><li><a href="groups.html">Groups &amp; team nights</a></li><li><a href="about.html">About &amp; facilities</a></li><li><a href="faq.html">FAQs</a></li><li><a href="${BOOK_URL}">Book a table</a></li>
        </ul>
      </div>
    </div>
    <div class="legal"><span>© <span id="yr">2026</span> Top Spin Pool and Sports Bar, Southampton.</span><span>Website by <a href="https://www.mbaileywebsitedesign.co.uk" rel="noopener">MBailey Website Design</a></span></div>
  </div>
</footer>
<nav class="mobile-bar" aria-label="Quick actions"><a href="${MAPS}" rel="noopener">Directions</a><a href="contact.html#contact-form">Enquire</a><a class="primary" href="${BOOK_URL}">Book</a></nav>
<script type="module" src="js/main.js?v=${V("js/main.js")}"></script>
${body.includes("data-form=") ? `<script type="module" src="js/forms.js?v=${V("js/forms.js")}"></script>` : ""}
${body.includes("data-booking") ? `<script type="module" src="js/booking.js?v=${V("js/booking.js")}"></script>` : ""}${body.includes("data-member-booking") ? `<script type="module" src="js/member-booking.js?v=${V("js/member-booking.js")}"></script>` : ""}${body.includes("data-menu ") ? `<script type="module" src="js/menu.js?v=${V("js/menu.js")}"></script>` : ""}
</body>
</html>`;
}

const card = (icon, title, text, href, more = "Find out more") => `<a class="card" href="${href}"><span class="icon">${ICON[icon]}</span><h3>${title}</h3><p>${text}</p><span class="more">${more}</span></a>`;
const newsletter = `<section class="block"><div class="wrap"><div class="cta">
  <div><p class="eyebrow">Newsletter</p><h2>Offers, events &amp; club news</h2><p class="muted">Be first to hear about tournaments, match nights and special table deals at Southampton's pool and sports bar.</p></div>
  <div class="inline-form" data-form="newsletter" data-api="${BOOKING_API}" id="newsletter"></div>
</div></div></section>`;
const strip = `<div class="strip"><div class="wrap">
  <div><strong>Find us</strong><span>${ADDRESS}</span></div>
  <div><strong>Opening hours</strong><span>Mon–Sat: 11:00 – midnight<br>Sunday: 11:00 – 22:00</span></div>
  <div><strong>Get in touch</strong><span><a href="${TEL}">${PHONE}</a><br><a href="${WHATSAPP}" rel="noopener">WhatsApp</a> · <a href="contact.html#contact-form">Send us a message</a></span></div>
</div></div>`;

const offersSection = (alt = false) => `<section class="block${alt ? " alt" : ""}" id="offers"><div class="wrap">
  <div class="section-head"><p class="eyebrow">Special offers</p><h2>Deals &amp; weekly offers</h2><p>Table deals, happy hour and student nights to make the most of your time at Top Spin. Ask the bar team to claim an offer.</p></div>
  <div class="offers">
    <div class="offer-card"><span class="offer-tag">Table deal</span><h3>2 hours on a standard table</h3><div class="offer-price">£18</div><p>Pay as you go for two hours on a standard table. Save £2 on two single hours.</p></div>
    <div class="offer-card"><span class="offer-tag">Table deal</span><h3>1 hour of pool &amp; a 4-pint pitcher</h3><div class="offer-price">£25</div><p>An hour on the table and a 4-pint pitcher for the group.</p></div>
    <div class="offer-card"><span class="offer-tag">Every Monday</span><h3>Happy hour, 4pm – 5pm</h3><div class="offer-price">50% off</div><p>Half price on all drinks every Monday between 4pm and 5pm.</p></div>
    <div class="offer-card"><span class="offer-tag">Every Wednesday</span><h3>Student special</h3><div class="offer-price">20% off</div><p>20% off food, drinks and pool every Wednesday. Valid student ID required.</p></div>
  </div>
</div></section>`;

const pages = [];

// ---------- HOME ----------
pages.push({
  file: "index.html", full: true, heroImg: P.hero,
  title: "Top Spin Pool and Sports Bar | Pool Hall & Sports Bar in Southampton",
  description: "Pool tables, Chinese pool, six free dartboards and live sport on big screens. Top Spin is a first-floor pool and sports bar on Lodge Road, Southampton SO14.",
  eyebrow: "Lodge Road · Southampton", h1: "Southampton's pool &amp; sports bar",
  lead: "Professional-grade pool tables, six free dartboards and live sport on the big screens — with food, drinks and a buzzing crowd on the first floor at Lodge Road.",
  body: `${strip}
<section class="block"><div class="wrap">
  <div class="section-head"><p class="eyebrow">What's on at Top Spin</p><h2>More than a pool hall</h2><p>From a casual frame with friends to ranked league nights, Top Spin turns the traditional local hall into a proper night out.</p></div>
  <div class="grid grid-4">
    ${card("cue", "Pool tables", "Standard tables from £10 an hour and match tables from £12. English pool, plus Chinese pool tables.", "pool.html", "See prices")}
    ${card("dart", "Free darts", "Six high-quality boards, free for everyone. Borrow a house set from the bar.", "darts.html")}
    ${card("trophy", "Leagues &amp; tournaments", "The Top Spin Singles League runs five divisions, from the Premier League to Division 5.", "leagues.html", "Join a league")}
    ${card("calendar", "What's on", "Weekly flyers, free comps, knockouts and grand finals. See what's coming up and enter.", "events.html", "See upcoming events")}
    ${card("tv", "Live sport", "Sky Sports, TNT Sports, football, rugby, cricket and racing on the big screens.", "live-sport.html")}
    ${card("food", "Food &amp; drink", "14-inch pizzas made for sharing, burgers, hot dogs and chips, plus real ale at the bar.", "menus.html", "View the menu")}
    ${card("group", "Groups &amp; team nights", "Block-book tables, host a team night or run your own mini-tournament.", "groups.html", "Plan your night")}
    ${card("wrench", "Cue care", "Full re-tips from £25 (£15 with your own tip), tip shaping and £2 ball cleaning.", "cue-care.html", "Book your cue in")}
  </div>
</div></section>
<section class="block alt"><div class="wrap split">
  <div class="photo"><img src="img/pool-closeup.jpg" alt="A player lining up a shot on a blue-cloth English pool table at Top Spin" loading="lazy"></div>
  <div>
    <p class="eyebrow">The venue</p><h2>Built for serious English pool</h2>
    <p>Top Spin Pool and Sports Bar is a destination for cue sports in Southampton. Elite tables meet a social, lounge-style scene, so it works just as well for league players as it does for a relaxed night with friends.</p>
    <ul class="ticks"><li>Pro-spec English pool tables and quality balls</li><li>Chinese pool tables</li><li>Friendly but competitive atmosphere</li><li>Food, drinks and table service during play</li></ul>
    <a class="btn btn-ghost" href="about.html">About &amp; facilities</a>
  </div>
</div></section>
<section class="block"><div class="wrap">
  <div class="section-head"><p class="eyebrow">Prices</p><h2>Pay as you go or join as a member</h2><p>Simple table prices. Payment is taken at the bar — just speak to a member of the team.</p></div>
  <div class="grid">
    <div class="card price-card"><h3>Standard table</h3><div class="price">£10<small>/ hour</small></div><p>Our standard tables, perfect for a casual game.</p></div>
    <div class="card price-card"><h3>Match table</h3><div class="price">£12<small>/ hour</small></div><p>Our match-spec tables.</p></div>
    <div class="card price-card"><h3>Monthly membership</h3><div class="price">£45</div><p>Valid for one month. Includes the Cue Sense app to track and improve your game.</p></div>
    <div class="card price-card feature"><span class="badge">Best value</span><h3>Yearly membership</h3><div class="price">£450</div><p>Valid for 12 months. Includes the Cue Sense app.</p></div>
  </div>
  <p style="margin-top:22px"><a href="pool.html">Full prices and membership details</a></p>
</div></section>
${offersSection(true)}
<section class="block"><div class="wrap split flip">
  <div class="photo"><img src="${img(P.dartsWall, 900, 700)}" alt="Players at the dartboards on the Top Spin World Darts Championship wall" loading="lazy"></div>
  <div>
    <p class="eyebrow">Darts at Top Spin</p><h2>Six boards. Free to play.</h2>
    <p>Line up your shot in our dedicated darts zone under the Top Spin World Darts Championship wall. Bring your own darts or borrow a house set from behind the bar.</p>
    <p>Top Spin is home to two darts teams, with league matches and practice nights on Mondays and Thursdays.</p>
    <a class="btn btn-ghost" href="darts.html">Darts at Top Spin</a>
  </div>
</div></section>
<section class="block alt"><div class="wrap split">
  <div>
    <p class="eyebrow">Compete</p><h2>Leagues, knockouts &amp; bragging rights</h2>
    <p>The Top Spin Singles League is our flagship open competition, with five divisions so every standard of player gets competitive frames. Weekly open tournaments, seasonal leagues, handicap nights and team specials are announced in our Facebook group.</p>
    <div class="btns"><a class="btn btn-primary" href="leagues.html">Leagues &amp; tournaments</a><a class="btn btn-ghost" href="${FB_GROUP}" rel="noopener">Upcoming events</a></div>
  </div>
  <div class="photo"><img src="${img(P.poolTable10, 900, 700)}" alt="A player cueing up on table 10 during a Top Spin tournament" loading="lazy"></div>
</div></section>
${newsletter}`,
  ld: [{ "@context": "https://schema.org", "@type": "WebSite", name: "Top Spin Pool and Sports Bar", url: SITE || LIVE }],
});

// ---------- POOL ----------
pages.push({
  file: "pool.html", heroImg: P.tables,
  title: "Pool Tables & Prices in Southampton | Top Spin Pool and Sports Bar",
  description: "Pool table prices at Top Spin Southampton: standard tables £10/hour, match tables £12/hour, 2 hours for £18, monthly membership £45. English and Chinese pool tables.",
  eyebrow: "Pool tables", h1: "Pool tables &amp; prices",
  lead: "English pool on professional-grade tables, Chinese pool tables and match tables — pay as you go or become a member.",
  body: `<section class="block"><div class="wrap">
  <div class="section-head"><p class="eyebrow">Pay as you go</p><h2>Table prices</h2><p>Payment is taken at the bar.</p></div>
  <div class="grid">
    <div class="card price-card"><h3>Standard table</h3><div class="price">£10<small>/ 1 hour</small></div><p>Our standard tables, perfect for a casual game.</p></div>
    <div class="card price-card"><h3>Match table</h3><div class="price">£12<small>/ 1 hour</small></div><p>Match tables for serious practice and competitive frames.</p></div>
  </div>
</div></section>
${offersSection(true)}
<section class="block" id="membership"><div class="wrap">
  <div class="section-head"><p class="eyebrow">Membership</p><h2>Play more for less</h2><p>From casual play to ranking matches, membership is the best value if you're in regularly.</p></div>
  <div class="grid" style="max-width:760px">
    <div class="card price-card"><h3>Monthly</h3><div class="price">£45</div><p>Valid for one month.</p></div>
    <div class="card price-card feature"><span class="badge">Best value</span><h3>Yearly</h3><div class="price">£450</div><p>Valid for 12 months.</p></div>
  </div>
  <div class="card" style="max-width:760px;margin-top:18px"><span class="icon">${ICON.trophy}</span><h3>Includes the Cue Sense app</h3><p>Every membership gives you access to the Cue Sense app, where you can manage, monitor and improve your game.</p><div class="btns" style="margin-top:10px"><a class="btn btn-primary" href="${LEAGUE_APP}" rel="noopener">Open the Cue Sense app</a><a class="btn btn-ghost" href="${CUESENSE}" rel="noopener">About Cue Sense</a></div></div>
</div></section>
<section class="block alt"><div class="wrap split">
  <div>
    <p class="eyebrow">The tables</p><h2>English &amp; Chinese pool</h2>
    <p>Top Spin is built around English pool, with pro-spec tables and quality balls. We also have Chinese pool tables.</p>
    <ul class="ticks"><li>Standard tables and match tables</li><li>Chinese pool tables</li><li>Ball cleaning available at the bar for £2 a session</li></ul>
    <div class="btns"><a class="btn btn-primary" href="${BOOK_URL}">Book a table</a><a class="btn btn-ghost" href="cue-care.html">Cue care</a></div>
  </div>
  <div class="photo"><img src="${img(P.hero, 900, 700)}" alt="Blue-cloth pool tables at Top Spin Southampton" loading="lazy"></div>
</div></section>
${newsletter}`,
  ld: [{ "@context": "https://schema.org", "@type": "OfferCatalog", name: "Pool table prices", itemListElement: [
    ["Standard table, 1 hour", 10], ["Standard table, 2 hours", 18], ["Match table, 1 hour", 12], ["1 hour of pool and a 4-pint pitcher", 25], ["Monthly membership (includes Cue Sense app access)", 45], ["Yearly membership (includes Cue Sense app access)", 450],
  ].map(([name, price]) => ({ "@type": "Offer", name, price, priceCurrency: "GBP" })) }],
});

// ---------- DARTS ----------
pages.push({
  file: "darts.html", heroImg: P.darts2,
  title: "Free Darts in Southampton | Darts Boards & Teams at Top Spin",
  description: "Play darts for free at Top Spin, Southampton. Six quality dartboards, house darts to borrow, and two darts teams with league and practice nights on Mondays and Thursdays.",
  eyebrow: "Darts", h1: "Darts at Top Spin", heroButtons: false,
  lead: "Six high-quality dartboards, completely free to use and open to everyone.",
  body: `<section class="block"><div class="wrap split">
  <div>
    <p class="eyebrow">The darts zone</p><h2>Grab a drink, throw a few legs</h2>
    <p>Step into our dedicated darts zone and line up your shot under the glow of the Top Spin World Darts Championship wall. It's the perfect spot to grab a drink, throw a few legs and feel the buzz of real match-night energy.</p>
    <ul class="ticks"><li>Six high-quality boards, free to use</li><li>Bring your own darts, or borrow a house set from behind the bar</li><li>New to darts? Our team will help you get started</li></ul>
  </div>
  <div class="photo"><img src="${img(P.dartsWall, 900, 700)}" alt="Players at the dartboards on the Top Spin World Darts Championship wall" loading="lazy"></div>
</div></section>
<section class="block alt"><div class="wrap">
  <div class="section-head"><p class="eyebrow">Our boards</p><h2>Six boards, four spots</h2><p>Alongside the World Darts Championship wall, there's a second double-board oche and two single boards, so there's usually one free.</p></div>
  <div class="boards">
    <figure class="board-card wide"><img src="img/board-dual-2.jpg" alt="Players throwing at the two lit dartboards of the second double-board oche at Top Spin" loading="lazy"><figcaption><strong>Double board</strong><span>Two lit boards, a scoring screen and throw mats</span></figcaption></figure>
    <figure class="board-card"><img src="img/board-single-1.jpg" alt="A single Winmau dartboard with a lit surround at Top Spin" loading="lazy"><figcaption><strong>Single board</strong><span>Lit Winmau board</span></figcaption></figure>
    <figure class="board-card"><img src="img/board-single-2.jpg" alt="A single Winmau dartboard with an orange surround on a brick wall at Top Spin" loading="lazy"><figcaption><strong>Single board</strong><span>Winmau board on the brick wall</span></figcaption></figure>
  </div>
</div></section>
<section class="block"><div class="wrap split flip">
  <div>
    <p class="eyebrow">Darts teams</p><h2>Two teams play out of Top Spin</h2>
    <p>League matches and practice nights run on <strong>Mondays and Thursdays</strong>. Come and cheer them on, challenge your mates, or ask about joining if you're ready to take your darts more seriously.</p>
    <a class="btn btn-primary" href="contact.html">Ask about joining</a>
  </div>
  <div class="photo"><img src="${img(P.dartsPresentation, 900, 700)}" alt="Trophy and prize presentation at a Top Spin darts competition" loading="lazy"></div>
</div></section>`,
});

// ---------- LEAGUES ----------
pages.push({
  file: "leagues.html", heroImg: P.tourn,
  title: "Pool Leagues & Tournaments in Southampton | Top Spin",
  description: "Join the Top Spin Singles League (five divisions, Premier to Division 5), weekly open pool tournaments, seasonal leagues, handicap nights and team events in Southampton.",
  eyebrow: "Compete", h1: "Leagues &amp; tournaments", heroButtons: false,
  lead: "Compete, improve your game and join Southampton's most dedicated English pool community.",
  body: `<section class="block"><div class="wrap split">
  <div>
    <p class="eyebrow">In-house league</p><h2>Top Spin Singles League</h2>
    <p>The Singles League is our flagship open competition, with five divisions from the Premier League down to Division 5. Players of every standard — from seasoned pros to improving amateurs — compete against others at a similar level.</p>
    <p>Fixtures, tables and results are run through <a href="${CUESENSE}" rel="noopener">Cue Sense</a>. Top Spin members also get access to the Cue Sense app to manage, monitor and improve their game.</p>
    <div class="btns"><a class="btn btn-primary" href="${LEAGUE_APP}" rel="noopener">Singles League on Cue Sense</a></div>
  </div>
  <div class="photo"><img src="${img(P.poolBreak, 900, 700)}" alt="A player taking a shot during a Top Spin pool competition" loading="lazy"></div>
</div></section>
<section class="block alt"><div class="wrap">
  <div class="section-head"><p class="eyebrow">Formats</p><h2>Find the format that fits your game</h2><p>We run a mix of weekly, monthly and seasonal events. All tournaments are currently announced through our Facebook group.</p></div>
  <div class="grid">
    <div class="card"><span class="icon">${ICON.trophy}</span><h3>Weekly open tournaments</h3><p>Single-night knockouts open to all levels, drawn on the night, with cash prizes and bar tabs up for grabs.</p></div>
    <div class="card"><span class="icon">${ICON.cue}</span><h3>Seasonal leagues</h3><p>Structured leagues over several weeks. Earn points each match, climb the table and qualify for end-of-season finals.</p></div>
    <div class="card"><span class="icon">${ICON.group}</span><h3>Handicap &amp; beginners nights</h3><p>Newer to competitive play? Handicaps level the field so everyone has a real shot at winning.</p></div>
    <div class="card"><span class="icon">${ICON.dart}</span><h3>Specials &amp; team nights</h3><p>Doubles, team events and one-off specials with themed nights, added prize money and sponsor giveaways.</p></div>
  </div>
  <!--WEEK_COMPS-->
  <div class="btns" style="margin-top:28px"><a class="btn btn-primary" href="events.html">See more events</a></div>
</div></section>
<section class="block"><div class="wrap split flip">
  <div>
    <p class="eyebrow">Prizes &amp; rankings</p><h2>Serious enough to matter</h2>
    <ul class="ticks"><li>Cash and bar-tab prizes for winners and runners-up</li><li>Seasonal rankings and player stats</li><li>Trophies and special awards at finals nights</li><li>Selected tournaments with added prize money or sponsor prizes</li></ul>
    <p class="muted">Keep an eye on our Facebook group and social channels for announcements.</p>
  </div>
  <div class="photo"><img src="${img(P.poolShot, 900, 700)}" alt="A player cueing up at a busy Top Spin tournament" loading="lazy"></div>
</div></section>
<section class="block alt"><div class="wrap cta">
  <div><p class="eyebrow">Teams &amp; organisers</p><h2>Host your own event</h2><p class="muted">Part of a team, playing in a local league, or want to host your own event? We can block-book tables and set up custom formats and prize structures.</p></div>
  <div class="btns"><a class="btn btn-primary" href="groups.html">Team nights &amp; events</a></div>
</div></section>`,
});

// ---------- FOOD ----------
// The menu comes from Cue Sense (Venue Summary page > Food, drink & offers, "Show on website" on).
// The build bakes the current feed into menus.html, and site/js/menu.js refreshes it in the
// browser, so changes show straight away. Cue Sense also triggers a redeploy when the menu
// changes (repository_dispatch "cuesense-menu-updated", see the deploy workflow) so the baked
// copy, structured data and llms.txt stay current. If the feed is off, empty or unreachable
// at build time, the hand-written menu below is used instead.
const VENUE_ID = "b7884d34-e6f4-4015-a149-1b5538cf5774";
const MENU_FEED = `${BOOKING_API}/api/website/venues/${VENUE_ID}/menu`;
const MR = await import("data:text/javascript;base64," + Buffer.from(readFileSync(new URL("../site/js/menu-render.js", import.meta.url))).toString("base64"));
const MENU = await (async () => {
  if (process.env.MENU_FEED === "off") return null;
  try {
    const res = await fetch(MENU_FEED, { signal: AbortSignal.timeout(10000), headers: { Accept: "application/json" } });
    if (!res.ok) { console.log(`menu feed: HTTP ${res.status}, using the hand-written menu`); return null; }
    const data = await res.json();
    if (!MR.hasMenu(data)) { console.log("menu feed: no items, using the hand-written menu"); return null; }
    console.log(`menu feed: ${data.items.length} items, ${data.offers.length} offers`);
    return data;
  } catch (e) {
    console.log(`menu feed: ${e.message}, using the hand-written menu`);
    return null;
  }
})();
// Illustration photos for menu items, matched on the item name (lower case, "&" as "and").
const MENU_PHOTOS = {
  "14 margherita": "d2bbc3_55b3b99e877c450a97bbdbe010db26db~mv2.jpg", "margherita pizza": "d2bbc3_55b3b99e877c450a97bbdbe010db26db~mv2.jpg", "margherita": "d2bbc3_55b3b99e877c450a97bbdbe010db26db~mv2.jpg",
  "14 vegetarian": "d2bbc3_5a3f1c6301a6454491da9318a575794a~mv2.jpg", "vegetarian pizza": "d2bbc3_5a3f1c6301a6454491da9318a575794a~mv2.jpg", "vegetarian": "d2bbc3_5a3f1c6301a6454491da9318a575794a~mv2.jpg",
  "14 pepperoni": "d2bbc3_60f6618cb7ac428f80e53b3929c2049e~mv2.jpg", "pepperoni pizza": "d2bbc3_60f6618cb7ac428f80e53b3929c2049e~mv2.jpg", "pepperoni": "d2bbc3_60f6618cb7ac428f80e53b3929c2049e~mv2.jpg",
  "14 meat feast": "d2bbc3_67af9f6dc53940d1b3afe13c7fb5e3ab~mv2.jpg", "meat feast pizza": "d2bbc3_67af9f6dc53940d1b3afe13c7fb5e3ab~mv2.jpg", "meat feast": "d2bbc3_67af9f6dc53940d1b3afe13c7fb5e3ab~mv2.jpg",
  "chicken burger": "d2bbc3_498f05a5ff3743caa3da9f5c866402b3~mv2.jpg", "cheeseburger": "d2bbc3_cd0c7b8798ec4d0f83e6aa349b57b4e7~mv2.jpg", "cheese burger": "d2bbc3_cd0c7b8798ec4d0f83e6aa349b57b4e7~mv2.jpg",
  "jumbo hot dog": "d2bbc3_9e915a36ba384de694fe8880a01af018~mv2.jpg", "hot dog": "d2bbc3_9e915a36ba384de694fe8880a01af018~mv2.jpg",
  "chicken and chips": "d2bbc3_ca8b8deec62f49d4a0cf139ce0c6ad90~mv2.jpg", "chips": "d2bbc3_74733e9f403a4fd68c01514aa22e8055~mv2.jpg", "cheesy chips": "d2bbc3_ff3ef977cf3f4087bbfa1a62d562f446~mv2.jpg", "cheesey chips": "d2bbc3_ff3ef977cf3f4087bbfa1a62d562f446~mv2.jpg",
};
// Our own menu photos: site/img/menu/<item name in lower case, words joined by "-">.jpg (or .png/.webp),
// e.g. "Bacon Bap and Tea or Coffee" -> bacon-bap-and-tea-or-coffee.jpg. These win over the old Wix photos.
// MENU_PHOTO_ALIASES points other spellings used in Cue Sense at the same photo.
const MENU_PHOTO_ALIASES = { "bacon bap and tea or coffe": "bacon bap and tea or coffee", "cheeseburger and chips": "cheese burger and chips" };
const menuPhotos = Object.fromEntries(Object.entries(MENU_PHOTOS).map(([k, id]) => [k, img(id, 168, 168)]));
for (const f of existsSync(new URL("img/menu/", OUT)) ? readdirSync(new URL("img/menu/", OUT)) : []) {
  const m = /^([a-z0-9-]+)\.(jpe?g|png|webp)$/.exec(f);
  if (m) menuPhotos[m[1].replace(/-/g, " ")] = `img/menu/${f}`;
}
for (const [from, to] of Object.entries(MENU_PHOTO_ALIASES)) if (menuPhotos[to] && !menuPhotos[from]) menuPhotos[from] = menuPhotos[to];
const menuNames = MENU ? [...new Set(MENU.items.filter((i) => i.kind === "food").map((i) => i.name))] : [];
const pizza = (name, mid) => `<div class="menu-item"><img src="${img(mid, 168, 168)}" alt="${name} pizza (illustration)" loading="lazy"><div><h3>14" ${name}</h3><p>Ideal for 2 people</p></div><span class="p">£12</span></div>`;
const textItem = (name, desc = "") => `<div class="menu-item no-img"><div><h3>${name}</h3>${desc ? `<p>${desc}</p>` : ""}</div><span class="p ask">Price at the bar</span></div>`;
const plate = (name, mid) => `<div class="menu-item"><img src="${img(mid, 168, 168)}" alt="${name} (illustration)" loading="lazy"><div><h3>${name}</h3></div><span class="p ask">Price at the bar</span></div>`;
const staticMenu = `<div class="menu-section"><h2>Pizzas</h2><div class="menu-items">
    ${pizza("Margherita", "d2bbc3_55b3b99e877c450a97bbdbe010db26db~mv2.jpg")}
    ${pizza("Vegetarian", "d2bbc3_5a3f1c6301a6454491da9318a575794a~mv2.jpg")}
    ${pizza("Pepperoni", "d2bbc3_60f6618cb7ac428f80e53b3929c2049e~mv2.jpg")}
    ${pizza("Meat Feast", "d2bbc3_67af9f6dc53940d1b3afe13c7fb5e3ab~mv2.jpg")}
  </div></div>
  <div class="menu-section"><h2>Burgers &amp; more</h2><div class="menu-items">
    ${plate("Chicken burger", "d2bbc3_498f05a5ff3743caa3da9f5c866402b3~mv2.jpg")}
    ${plate("Cheeseburger", "d2bbc3_cd0c7b8798ec4d0f83e6aa349b57b4e7~mv2.jpg")}
    ${plate("Jumbo hot dog", "d2bbc3_9e915a36ba384de694fe8880a01af018~mv2.jpg")}
    ${plate("Chicken and chips", "d2bbc3_ca8b8deec62f49d4a0cf139ce0c6ad90~mv2.jpg")}
    ${plate("Chips", "d2bbc3_74733e9f403a4fd68c01514aa22e8055~mv2.jpg")}
    ${plate("Cheesy chips", "d2bbc3_ff3ef977cf3f4087bbfa1a62d562f446~mv2.jpg")}
    ${textItem("Chicken burger &amp; chips")}
    ${textItem("Cheeseburger &amp; chips")}
  </div></div>
  <div class="menu-section"><h2>Sausage baps</h2><div class="menu-items">
    ${textItem("Sausage bap &amp; a tea or coffee", "A sausage bap served with a hot drink")}
  </div></div>`;
const staticMenuLd = { "@context": "https://schema.org", "@type": "Menu", name: "Top Spin bar menu", hasMenuSection: [
  { "@type": "MenuSection", name: "Pizzas", hasMenuItem: ["Margherita", "Vegetarian", "Pepperoni", "Meat Feast"].map((n) => ({ "@type": "MenuItem", name: `14" ${n}`, description: "Ideal for 2 people", offers: { "@type": "Offer", price: 12, priceCurrency: "GBP" } })) },
  { "@type": "MenuSection", name: "Burgers & more", hasMenuItem: ["Chicken burger", "Cheeseburger", "Jumbo hot dog", "Chicken and chips", "Chips", "Cheesy chips", "Chicken burger and chips", "Cheeseburger and chips"].map((n) => ({ "@type": "MenuItem", name: n })) },
  { "@type": "MenuSection", name: "Sausage baps", hasMenuItem: ["Sausage bap and a tea or coffee"].map((n) => ({ "@type": "MenuItem", name: n })) },
] };
const menuDescription = (() => {
  if (!MENU) return "The Top Spin bar menu: 14-inch pizzas for £12 (ideal for 2), chicken burgers, cheeseburgers, jumbo hot dogs and chips, plus real ale. Food served during opening hours.";
  let list = "";
  for (const n of menuNames.length ? menuNames : MENU.items.map((i) => i.name)) { const next = list ? `${list}, ${n}` : n; if (next.length > 90) break; list = next; }
  return `The Top Spin bar menu with live prices: ${list}${list ? ", " : ""}plus real ale and drinks deals. Food served during opening hours.`;
})();
pages.push({
  file: "menus.html", heroImg: P.venue,
  title: "Food & Drink | Bar Menu & Prices at Top Spin Southampton",
  description: menuDescription,
  eyebrow: "Bar menu", h1: "Food &amp; drink", heroButtons: false,
  lead: "Fuel for the frames. Bar food and drinks served to your table.",
  body: `<section class="block"><div class="wrap">
  <div data-menu data-menu-feed="${MENU_FEED}" aria-live="polite">${MENU ? MR.renderMenu(MENU, menuPhotos) : staticMenu}</div>
  <p class="muted small" data-menu-updated${MENU ? "" : " hidden"}>${MENU ? MR.updatedText(MENU) : ""}</p>
  <p class="muted small">Images are for illustration purposes only. Due to leagues or special occasions, food may finish an hour early.</p>
  <script type="application/json" id="menu-photos">${JSON.stringify(menuPhotos)}</script>
</div></section>
<section class="block alt"><div class="wrap split">
  <div>
    <p class="eyebrow">At the bar</p><h2>Drinks deals</h2>
    <p>A full bar including real ale. Make it a night with our pool-and-pitcher deal: <strong>1 hour of pool and a 4-pint pitcher for £25</strong>.</p>
    <p><strong>Monday happy hour:</strong> 50% off all drinks, 4pm – 5pm.<br><strong>Wednesday student special:</strong> 20% off food, drinks and pool (valid student ID required). <a href="pool.html#offers">See all offers</a>.</p>
    <h3 style="margin-top:28px">Food serving times</h3>
    ${hoursTable()}
  </div>
  <div class="photo"><img src="${img(P.league, 900, 700)}" alt="A player lining up a shot at Top Spin" loading="lazy"></div>
</div></section>`,
  ld: [MENU ? MR.menuLd(MENU) : staticMenuLd],
});

// ---------- LIVE SPORT ----------
// ---------- TV GUIDE (Sky Sports + TNT Sports, next two weeks; build/tv.json is refreshed weekly) ----------
const TV = JSON.parse(readFileSync(new URL("./tv.json", import.meta.url), "utf8"));
const TV_TODAY = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/London" });
const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const tvItems = TV.items.filter((i) => i.date >= TV_TODAY).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
const tvDays = (() => { const by = new Map(); for (const it of tvItems) { if (!by.has(it.date)) by.set(it.date, []); by.get(it.date).push(it); } return [...by.entries()]; })();
const tvDate = (d, o) => new Date(d + "T12:00:00Z").toLocaleDateString("en-GB", { ...o, timeZone: "UTC" });
// UK offset for a given local date/time (GMT in winter, BST in summer), for schema.org startDate
const ukOffset = (d, t) => { const guess = new Date(`${d}T${t}:00Z`); const local = new Date(guess.toLocaleString("en-US", { timeZone: "Europe/London" })); const utc = new Date(guess.toLocaleString("en-US", { timeZone: "UTC" })); const h = Math.round((local - utc) / 36e5); return `${h >= 0 ? "+" : "-"}${String(Math.abs(h)).padStart(2, "0")}:00`; };
const tvSlug = (b) => (/tnt/i.test(b) ? "tnt" : "sky");
// ---------- Calendar files (.ics) for each TV guide fixture: site/cal/<date>-<title>.ics ----------
const calFile = (i) => `${i.date}-${i.start.replace(":", "")}-${i.title.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-").slice(0, 60)}.ics`;
const CAL_MINUTES = { Football: 120, Rugby: 120, Darts: 240, Cricket: 480, Boxing: 240 };
const icsDate = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const icsEsc = (t) => String(t).replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const icsFold = (line) => { const out = []; let cur = "", bytes = 0; for (const ch of line) { const b = Buffer.byteLength(ch); if (bytes + b > (out.length ? 74 : 75)) { out.push(cur); cur = ""; bytes = 0; } cur += ch; bytes += b; } out.push(cur); return out.join("\r\n "); };
const calEvent = (i) => {
  const base = SITE || LIVE;
  const startUtc = new Date(`${i.date}T${i.start}:00${ukOffset(i.date, i.start)}`);
  const endUtc = new Date(startUtc.getTime() + (CAL_MINUTES[i.sport] || 150) * 60000);
  const when = `${tvDate(i.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}, ${i.start} (UK time)`;
  const startWord = /football|rugby/i.test(i.sport) ? "Kick-off" : "Starts";
  const summary = `Top Spin Pool and Sports Bar - ${i.title}`;
  const text = [
    `${i.title}`,
    `${i.competition} · ${i.sport}`,
    ``,
    `${startWord}: ${when}`,
    `Channel: ${i.channel}`,
    ``,
    `Watch it live on the big screens at Top Spin Pool and Sports Bar. We show both Sky Sports and TNT Sports on our two large TVs: one in the bar area and one in the pool area.`,
    ``,
    `Make a night of it:`,
    `- 14" pizzas made for sharing`,
    `- 1 hour of pool and a 4-pint pitcher for £25`,
    `- Six free dartboards`,
    `- Book a table: ${base}/book.html`,
    ``,
    `Top Spin Pool and Sports Bar`,
    `${ADDRESS}`,
    `Directions: ${MAPS}`,
    `Open Monday to Saturday 11:00 to midnight, Sunday 11:00 to 22:00`,
    `Phone or WhatsApp: ${PHONE} (${WHATSAPP})`,
    `Email: ${EMAIL}`,
    ``,
    `Broadcasters sometimes move games, so check with the bar before you travel. Full TV guide: ${base}/live-sport.html`,
  ].join("\n");
  const html = `<p><b>${esc(i.title)}</b><br>${esc(i.competition)} · ${esc(i.sport)}</p><p><b>${startWord}:</b> ${esc(when)}<br><b>Channel:</b> ${esc(i.channel)}</p><p>Watch it live on the big screens at Top Spin Pool and Sports Bar. We show both Sky Sports and TNT Sports on our two large TVs: one in the bar area and one in the pool area.</p><p><b>Make a night of it</b></p><ul><li>14&quot; pizzas made for sharing</li><li>1 hour of pool and a 4-pint pitcher for £25</li><li>Six free dartboards</li><li><a href="${base}/book.html">Book a table</a></li></ul><p><b>Top Spin Pool and Sports Bar</b><br>${esc(ADDRESS)}<br><a href="${MAPS}">Get directions</a><br>Open Monday to Saturday 11:00 to midnight, Sunday 11:00 to 22:00<br><a href="${TEL}">${PHONE}</a> (call or <a href="${WHATSAPP}">WhatsApp</a>)<br><a href="mailto:${EMAIL}">${EMAIL}</a></p><p>Broadcasters sometimes move games, so check with the bar before you travel. <a href="${base}/live-sport.html">Full TV guide</a></p>`;
  const uid = createHash("sha1").update(`${i.date}|${i.start}|${i.title}`).digest("hex").slice(0, 20);
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Top Spin Pool and Sports Bar//TV guide//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "BEGIN:VEVENT", `UID:${uid}@topspinpoolandsportsbar.co.uk`, `DTSTAMP:${icsDate(new Date())}`, `DTSTART:${icsDate(startUtc)}`, `DTEND:${icsDate(endUtc)}`,
    `SUMMARY:${icsEsc(summary)}`, `DESCRIPTION:${icsEsc(text)}`, `X-ALT-DESC;FMTTYPE=text/html:${icsEsc(html)}`,
    `LOCATION:${icsEsc(`Top Spin Pool and Sports Bar, ${ADDRESS}`)}`, "GEO:50.9193473;-1.3999192", `URL:${base}/live-sport.html#day-${i.date}`,
    `CATEGORIES:${icsEsc(i.sport)}`, "STATUS:CONFIRMED", "TRANSP:TRANSPARENT",
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${icsEsc(`${i.title} starts in 30 minutes at Top Spin`)}`, "TRIGGER:-PT30M", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR"].map(icsFold).join("\r\n") + "\r\n";
};
const tvSection = () => `<section class="block" id="tv-guide"><div class="wrap">
  <div class="section-head"><p class="eyebrow">TV guide</p><h2>Live sport at Top Spin: the next two weeks</h2><p>Football and more on Sky Sports and TNT Sports, live on our big screens in Southampton. All times are UK time. Can't see your game? <a href="contact.html#contact-form">Ask us to put it on</a>.</p></div>
  <div class="tv-tools" data-tv-tools ${tvDays.length ? "" : "hidden"}>
    <div class="tv-filter" role="group" aria-label="Filter the TV guide">
      <button type="button" class="tv-btn" aria-pressed="true" data-filter="all">All</button>
      <button type="button" class="tv-btn" aria-pressed="false" data-filter="sky">Sky Sports</button>
      <button type="button" class="tv-btn" aria-pressed="false" data-filter="tnt">TNT Sports</button>
      <button type="button" class="tv-btn" aria-pressed="false" data-filter="featured">Big games</button>
    </div>
    <nav class="tv-dates" aria-label="Jump to a day">${tvDays.map(([d]) => `<a href="#day-${d}" data-day-link="${d}"><small>${tvDate(d, { weekday: "short" })}</small><strong>${tvDate(d, { day: "numeric" })}</strong><small>${tvDate(d, { month: "short" })}</small></a>`).join("")}</nav>
  </div>
  <div class="tv" data-tv>${tvDays.map(([d, items]) => `<section class="tv-day" id="day-${d}" data-day="${d}" aria-labelledby="h-${d}">
    <h3 id="h-${d}">${tvDate(d, { weekday: "long", day: "numeric", month: "long" })}</h3>
    <ul>${items.map((i) => `<li class="tv-item${i.featured ? " is-featured" : ""}" data-date="${i.date}" data-time="${i.start}" data-bc="${tvSlug(i.broadcaster)}"${i.featured ? " data-featured" : ""}>
      <time class="tv-time" datetime="${i.date}T${i.start}">${i.start}</time>
      <span class="tv-what"><strong>${esc(i.title)}</strong><small>${esc(i.competition)}${i.featured ? ` · <em>Big game</em>` : ""}</small><a class="tv-cal" href="cal/${calFile(i)}" download="${calFile(i)}" type="text/calendar" aria-label="Add ${esc(i.title)} on ${tvDate(i.date, { weekday: "long", day: "numeric", month: "long" })} at ${i.start} to your calendar">Add to calendar</a></span>
      <span class="tv-ch tv-ch-${tvSlug(i.broadcaster)}">${esc(i.channel)}</span>
    </li>`).join("")}</ul>
  </section>`).join("")}</div>
  <p class="muted" data-tv-empty ${tvDays.length ? "hidden" : ""}>The TV guide for the next fortnight is being updated. In the meantime, <a href="contact.html#contact-form">ask us</a> whether your game is on.</p>
  <p class="muted small" style="margin-top:18px">Listings checked against ${TV.sources.map((s) => `<a href="${s.url}" rel="noopener">${s.name}</a>`).join(" and ")}, last updated ${tvDate(TV.updated, { day: "numeric", month: "long", year: "numeric" })}. Broadcasters sometimes move games, so check with the bar before you travel for a specific fixture.</p>
</div></section>`;
const TV_PLACE = { "@type": "Place", name: "Top Spin Pool and Sports Bar", address: { "@type": "PostalAddress", streetAddress: "1st Floor, 88-90 Lodge Road", addressLocality: "Southampton", postalCode: "SO14 6RF", addressCountry: "GB" } };
const tvLd = tvItems.length ? [{ "@context": "https://schema.org", "@type": "ItemList", name: "Live sport on TV at Top Spin Pool and Sports Bar, Southampton", itemListOrder: "https://schema.org/ItemListOrderAscending", numberOfItems: tvItems.length,
  itemListElement: tvItems.map((i, n) => ({ "@type": "ListItem", position: n + 1, item: {
    "@type": "Event", name: `${i.title} live at Top Spin, Southampton`,
    description: `${i.title} (${i.competition}) shown live on ${i.channel} on the big screens at Top Spin Pool and Sports Bar, Lodge Road, Southampton.`,
    startDate: `${i.date}T${i.start}:00${ukOffset(i.date, i.start)}`,
    eventStatus: "https://schema.org/EventScheduled", eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: TV_PLACE, organizer: { "@type": "Organization", name: "Top Spin Pool and Sports Bar", url: SITE || LIVE },
    superEvent: { "@type": "SportsEvent", name: i.title, sport: i.sport, startDate: `${i.date}T${i.start}:00${ukOffset(i.date, i.start)}` },
    url: `${SITE || LIVE}/live-sport.html#day-${i.date}`,
  } })) }] : [];

pages.push({
  file: "live-sport.html", heroImg: P.hero,
  title: "Live Sport in Southampton: Sky Sports & TNT Sports TV Guide | Top Spin",
  description: "Where to watch football in Southampton: Sky Sports and TNT Sports on two big screens at Top Spin, Lodge Road. Two-week TV guide of live games, plus food, drinks and pool.",
  eyebrow: "Sky Sports &amp; TNT Sports", h1: "Two big screens, every big game", heroButtons: false,
  lead: "We show both Sky Sports and TNT Sports on our two large TVs: one in the bar area and one in the pool area, so you can watch the game with a drink or between frames.",
  ld: tvLd,
  body: `<section class="block flush-top flush-bottom"><div class="wrap">
  <div class="grid">
    <div class="card"><span class="icon">${ICON.tv}</span><h3>Bar area screen</h3><p>Settle in at the bar with food and a drink and watch the match on the big screen.</p></div>
    <div class="card"><span class="icon">${ICON.tv}</span><h3>Pool area screen</h3><p>Keep one eye on the score while you play. The second big screen faces the pool tables.</p></div>
    <div class="card"><span class="icon">${ICON.group}</span><h3>Want a particular game?</h3><p>If you want a particular game, sport or fixture, just let us know. <a href="contact.html#contact-form">Send us a message</a> or ask at the bar.</p></div>
  </div>
</div></section>
${tvSection()}
<section class="block alt"><div class="wrap">
  <div class="section-head"><p class="eyebrow">On the screens</p><h2>What we show</h2></div>
  <ul class="chips"><li>Sky Sports</li><li>TNT Sports</li><li>Premier League</li><li>Champions League</li><li>Darts</li><li>Rugby</li><li>Cricket</li><li>Racing Channel</li><li>Terrestrial TV</li></ul>
  <p class="muted" style="margin-top:22px">Want a particular game, sport or fixture? Just let us know: <a href="contact.html#contact-form">drop us a message</a>, or ask on <a href="${SOCIAL.facebook}" rel="noopener">Facebook</a> or <a href="${SOCIAL.instagram}" rel="noopener">Instagram</a>.</p>
</div></section>
<section class="block"><div class="wrap split">
  <div class="photo"><img src="${img(P.venue, 900, 700)}" alt="Scoreboard and pints on the rail at Top Spin" loading="lazy"></div>
  <div>
    <p class="eyebrow">Make a night of it</p><h2>Match, food, frames</h2>
    <ul class="ticks"><li>14" pizzas made for sharing</li><li>1 hour of pool and a 4-pint pitcher for £25</li><li>Six free dartboards</li><li>Groups welcome — <a href="groups.html">plan a team night</a></li></ul>
    <a class="btn btn-primary" href="${BOOK_URL}">Book a table</a>
  </div>
</div></section>`,
});

// ---------- GROUPS ----------
pages.push({
  file: "groups.html", heroImg: P.formats,
  title: "Group Bookings, Team Nights & Private Events | Top Spin Southampton",
  description: "Plan a group night out, team night or mini-tournament at Top Spin in Southampton. Block-book pool tables, add food and pitchers, and set custom formats and prizes.",
  eyebrow: "Groups &amp; events", h1: "Team nights &amp; group bookings", heroButtons: false,
  lead: "Get your team, league side, mates or colleagues around the tables. Tell us what you're planning and we'll help set it up.",
  body: `<section class="block"><div class="wrap split">
  <div>
    <p class="eyebrow">What we can do</p><h2>Your night, your format</h2>
    <ul class="ticks"><li>Block-book tables for your group</li><li>Host your own team night or mini-tournament</li><li>Custom formats and prize structures</li><li>14" pizzas (ideal for 2) and 4-pint pitchers for the table</li><li>Free darts and live sport on the big screens</li></ul>
    <p class="muted">Send us a few details — your preferred date, roughly how many people and what you have in mind — and the team will come back to you.</p>
    <p>Rather talk it through? Call ${PHONE_LINKS}.</p>
  </div>
  <div class="form-card"><h3>Send an enquiry</h3><div data-form="enquiry" data-api="${BOOKING_API}" id="groups-form"></div></div>
</div></section>`,
});

// ---------- CUE CARE ----------
pages.push({
  file: "cue-care.html", heroImg: P.league,
  title: "Cue Re-tipping & Pool Ball Cleaning in Southampton | Top Spin",
  description: "Professional cue re-tipping (£25, or £15 with your own tip), tip shaping and pool ball cleaning (£2 a session) at Top Spin Pool and Sports Bar, Southampton.",
  eyebrow: "Services", h1: "Pro care for your gear", heroButtons: false,
  lead: "In-house cue maintenance and ball cleaning, so your equipment performs at its peak every time you play.",
  body: `<section class="block"><div class="wrap">
  <div class="grid">
    <div class="card price-card"><span class="icon">${ICON.wrench}</span><h3>Full re-tip</h3><div class="price">£25</div><p>Precision tip replacement using high-quality leathers for optimal contact and control.</p></div>
    <div class="card price-card"><span class="icon">${ICON.wrench}</span><h3>Re-tip, your tip</h3><div class="price">£15</div><p>If you provide the tip, fitting is £15.</p></div>
    <div class="card"><span class="icon">${ICON.cue}</span><h3>Tip shaping</h3><p>Tailored shaping to match your playing style — the right dome and a burnished finish for consistent performance. Ask at the bar for the price.</p></div>
    <div class="card price-card"><span class="icon">${ICON.dart}</span><h3>Ball cleaning</h3><div class="price">£2<small>/ session</small></div><p>Professional-grade cleaning for a consistent roll and trajectory. Ask at the bar.</p></div>
  </div>
</div></section>
<section class="block alt"><div class="wrap split">
  <div>
    <p class="eyebrow">How it works</p><h2>Request a cue care slot</h2>
    <ol class="ticks" style="list-style:none"><li>Request a slot with the form.</li><li>We confirm your slot by email.</li><li>Drop your cue with the staff behind the bar.</li><li>We let you know when it's ready to collect.</li></ol>
  </div>
  <div class="form-card"><div data-form="cuecare" data-api="${BOOKING_API}" id="cue-form"></div></div>
</div></section>`,
  ld: [{ "@context": "https://schema.org", "@type": "OfferCatalog", name: "Cue care services", itemListElement: [["Full cue re-tip", 25], ["Cue re-tip using customer's own tip", 15], ["Pool ball cleaning, per session", 2]].map(([name, price]) => ({ "@type": "Offer", name, price, priceCurrency: "GBP" })) }],
});

// ---------- ABOUT ----------
pages.push({
  file: "about.html", heroImg: P.tables,
  title: "About Top Spin | Pool Hall Facilities on Lodge Road, Southampton",
  description: "About Top Spin Pool and Sports Bar, Southampton: pool and Chinese pool tables, dartboards, big-screen sport, food, real ale, car park, dogs allowed and family friendly.",
  eyebrow: "About us", h1: "About Top Spin", heroButtons: false,
  lead: "Professional-grade tables meet a relaxed lounge atmosphere at Southampton's destination for cue sports.",
  body: `<section class="block"><div class="wrap split">
  <div>
    <h2>Our story</h2>
    <p>Top Spin Pool and Sports Bar was founded to raise the bar for Southampton's cue sports scene. We provide a great environment for serious competitors and social players alike, with quality in everything from the tables to the drinks.</p>
    <p>You'll find us on the first floor at 88–90 Lodge Road, with easy access from Lodge Road.</p>
  </div>
  <div class="photo"><img src="${img(P.hero, 900, 700)}" alt="The pool hall at Top Spin" loading="lazy"></div>
</div></section>
<section class="block alt"><div class="wrap">
  <div class="section-head"><h2>Facilities</h2></div>
  <ul class="chips"><li>Pool tables</li><li>Chinese pool tables</li><li>Dartboards</li><li>Food</li><li>Real ale</li><li>Big screen sport</li><li>Live music</li><li>Car park</li><li>Dogs allowed</li><li>Family friendly</li><li>Smoking area</li></ul>
</div></section>
<section class="block"><div class="wrap split">
  <div><h2>Opening times</h2>${hoursTable()}<p class="muted small" style="margin-top:12px">Food is served during opening hours. Due to leagues or special occasions, food may finish an hour early.</p></div>
  <div><h2>Find us</h2><p>${ADDRESS}</p><div class="map"><iframe title="Map showing Top Spin on Lodge Road, Southampton" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=50.9193473,-1.3999192&z=16&output=embed"></iframe></div></div>
</div></section>`,
});

// ---------- FAQ ----------
const FAQ = [
  ["Where is Top Spin?", `We're on the first floor at 88–90 Lodge Road, Southampton SO14 6RF. <a href="${MAPS}" rel="noopener">Get directions</a>.`],
  ["What are your opening hours?", "Monday to Saturday 11:00 until midnight, and Sunday 11:00 to 22:00."],
  ["How much does a pool table cost?", "Standard tables are £10 an hour (or £18 for 2 hours) and match tables are £12 an hour. We also offer 1 hour of pool with a 4-pint pitcher for £25."],
  ["Do you have Chinese pool tables?", "Yes. Alongside our English pool tables we have Chinese pool tables."],
  ["Do you have any drinks deals or student discounts?", "Yes. Every Monday from 4pm to 5pm it's happy hour with 50% off all drinks, and every Wednesday students get 20% off food, drinks and pool with valid student ID."],
  ["How much is membership?", "Membership is £45 a month or £450 for 12 months. Payments are currently taken at the bar, so please speak to a member of the team."],
  ["What do members get?", `Membership gives you access to the <a href="${LEAGUE_APP}" rel="noopener">Cue Sense app</a> to manage, monitor and improve your game. Find out more at <a href="${CUESENSE}" rel="noopener">cuesense.co.uk</a>.`],
  ["Can I pay online?", "Not at the moment. Please visit us and pay at the bar."],
  ["Is darts free?", "Yes. Our six dartboards are free to use and open to everyone. Bring your own darts or borrow a house set from behind the bar."],
  ["How do I join a pool league?", `The Top Spin Singles League has five divisions, from the Premier League to Division 5, and runs on <a href="${LEAGUE_APP}" rel="noopener">Cue Sense</a>. For our darts teams, ask at the bar or <a href="contact.html">send us a message</a>.`],
  ["Where are tournaments announced?", `All our tournaments are currently run through our <a href="${FB_GROUP}" rel="noopener">Facebook group</a>.`],
  ["Do you show live sport?", `Yes. We show both Sky Sports and TNT Sports on two large TVs, one in the bar area and one in the pool area. If you want a particular game, sport or fixture, just let us know. See the <a href="live-sport.html#tv-guide">TV guide for the next two weeks</a>.`],
  ["Do you serve food?", "Yes. 14\" pizzas (£12, ideal for 2), burgers, jumbo hot dogs, chicken and chips, chips, and a sausage bap with a tea or coffee. Food may finish an hour early on league nights or special occasions."],
  ["Can I book for a group or team night?", `Yes. We can block-book tables and help with custom formats and prizes. <a href="groups.html">Send a group enquiry</a>.`],
  ["Do you re-tip cues?", `Yes. A full re-tip is £25, or £15 if you supply the tip. We also do tip shaping and ball cleaning (£2 a session). <a href="cue-care.html">Request a slot</a>.`],
  ["Is there parking?", "Yes, there's a car park."],
  ["Are dogs allowed?", "Yes, dogs are allowed."],
  ["Are you family friendly?", "Yes, Top Spin is family friendly."],
  ["What's your phone number?", `Call us on <a href="${TEL}">${PHONE}</a>, or message the same number on <a href="${WHATSAPP}" rel="noopener">WhatsApp</a>. You can also email <a href="mailto:${EMAIL}">${EMAIL}</a> or use our <a href="contact.html">contact form</a>.`],
];
pages.push({
  file: "faq.html", heroImg: P.tables,
  title: "FAQs | Top Spin Pool and Sports Bar, Southampton",
  description: "Answers about Top Spin Southampton: opening hours, pool table prices, Chinese pool, free darts, membership, leagues, live sport, food, parking and group bookings.",
  eyebrow: "Help", h1: "Frequently asked questions", heroButtons: false,
  body: `<section class="block"><div class="wrap"><div class="faq">${FAQ.map(([q, a], i) => `<details${i === 0 ? " open" : ""}><summary>${q}</summary><p>${a}</p></details>`).join("")}</div>
  <p style="margin-top:28px">Can't find your answer? <a href="contact.html">Get in touch</a>.</p></div></section>`,
  ld: [{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a.replace(/<[^>]+>/g, "") } })) }],
});

// ---------- GALLERY ----------
// Newer albums come from build/albums.json, newest first: photos in site/img/gallery/<slug>/
// (up to 1600px) with same-named thumbnails (up to 480px) in its t/ folder. To add an album,
// add the two sets of photos and one entry to albums.json; nothing here needs changing.
const NEW_ALBUMS = JSON.parse(readFileSync(new URL("./albums.json", import.meta.url), "utf8")).map((a) => {
  const dir = `img/gallery/${a.slug}/`;
  const files = readdirSync(new URL(dir, OUT)).filter((f) => /\.jpe?g$/i.test(f)).sort();
  const noThumb = files.filter((f) => !existsSync(new URL(`${dir}t/${f}`, OUT)));
  if (!files.length || noThumb.length || !files.includes(a.cover)) throw new Error(`Album ${a.slug}: no photos, missing cover, or missing thumbnails (${noThumb.join(", ")})`);
  // Cover first, then the rest in file name order.
  return { ...a, ids: [a.cover, ...files.filter((f) => f !== a.cover)].map((f) => dir + f) };
});
// The three albums from the old site (photos on the Fly volume).
const GAL = readFileSync(new URL("./gallery-ids.txt", import.meta.url), "utf8").split(/\s+/).filter(Boolean);
const ALBUMS = [
  ...NEW_ALBUMS,
  { slug: "ladies-tournament", name: "Ladies Tournament", ids: GAL.slice(0, 121),
    blurb: "Photos from the Ladies' Pool Competition at Top Spin, held on 26 September 2026.",
    title: "Ladies Pool Tournament Photos | Top Spin Southampton" },
  { slug: "darts-tournament", name: "Darts Tournament", ids: GAL.slice(268),
    blurb: "Photos from the darts event at Top Spin on 26 September 2026.",
    title: "Darts Tournament Photos | Top Spin Southampton" },
  { slug: "highlights", name: "Highlights", ids: GAL.slice(121, 268),
    blurb: "A selection of photos from Top Spin's tournaments and social play.",
    title: "Highlights: Tournaments & Social Play | Top Spin Southampton" },
];
const isLocal = (id) => id.startsWith("img/");
const small = (id) => id.replace(/([^/]+)$/, "t/$1");
const PHOTO_COUNT = ALBUMS.reduce((n, a) => n + a.ids.length, 0);
const thumb = (id, w, h) => isLocal(id) ? (w > 480 ? id : small(id)) : `https://static.wixstatic.com/media/${id}/v1/fill/w_${w},h_${h},al_c,q_75,enc_auto/${id}`;
const albumTabs = (active) => `<nav class="album-tabs" aria-label="Albums"><a href="gallery.html"${active ? "" : ' aria-current="page"'}>All albums</a>${ALBUMS.map((a) => `<a href="gallery-${a.slug}.html"${a.slug === active ? ' aria-current="page"' : ""}>${a.name} <span>${a.ids.length}</span></a>`).join("")}</nav>`;
const lightbox = `<div class="lightbox" role="dialog" aria-modal="true" aria-label="Photo viewer"><img alt=""><p class="lb-count" aria-live="polite"></p><button class="lb-close" aria-label="Close">✕</button><button class="lb-prev" aria-label="Previous photo">‹</button><button class="lb-next" aria-label="Next photo">›</button></div>`;
pages.push({
  file: "gallery.html", heroImg: P.league,
  title: "Gallery | Photos from Top Spin Pool and Sports Bar, Southampton",
  description: `Photo albums from Top Spin Southampton: the British Heart Foundation charity darts fundraiser, the Ladies Tournament, the Darts Tournament and highlights from social play. ${PHOTO_COUNT} photos.`,
  eyebrow: "Gallery", h1: "Top Spin in pictures", heroButtons: false,
  lead: `${PHOTO_COUNT} photos across ${ALBUMS.length} albums. Pick one to browse.`,
  body: `<section class="block"><div class="wrap">
  ${albumTabs(null)}
  <div class="albums">${ALBUMS.map((a) => `<a class="album" href="gallery-${a.slug}.html">
    <div class="album-cover"><img src="${thumb(a.ids[0], 900, 640)}" alt="" loading="lazy"><div class="album-strip">${a.ids.slice(1, 4).map((id) => `<img src="${thumb(id, 300, 220)}" alt="" loading="lazy">`).join("")}</div></div>
    <div class="album-meta"><h2>${a.name}</h2><p>${a.blurb}</p><span class="album-count">${a.ids.length} photos</span></div>
  </a>`).join("")}</div>
</div></section>`,
  ld: [{ "@context": "https://schema.org", "@type": "CollectionPage", name: "Top Spin photo gallery", hasPart: ALBUMS.map((a) => ({ "@type": "ImageGallery", name: a.name, url: `${SITE || LIVE}/gallery-${a.slug}.html` })) }],
});
for (const a of ALBUMS) pages.push({
  file: `gallery-${a.slug}.html`, navFile: "gallery.html", heroImg: P.league,
  title: a.title, description: `${a.blurb} ${a.ids.length} photos from Top Spin Pool and Sports Bar, Lodge Road, Southampton.`,
  eyebrow: "Gallery", h1: a.name, heroButtons: false, lead: a.blurb,
  crumbParent: ["Gallery", "gallery.html"],
  body: `<section class="block"><div class="wrap">
  ${albumTabs(a.slug)}
  <div class="gallery" data-gallery data-album="${a.name}"></div>
  <div class="load-more"><button class="btn btn-ghost" type="button" data-more>Load more photos</button></div>
  <noscript><p>Turn on JavaScript to view the photos.</p></noscript>
</div></section>
${lightbox}
<script type="application/json" id="gallery-data">${JSON.stringify(a.ids.map((id) => isLocal(id) ? [small(id), id] : [`https://static.wixstatic.com/media/${id}/v1/fit/w_480,h_480,q_80,enc_auto/${id}`, `https://static.wixstatic.com/media/${id}/v1/fit/w_1600,h_1600,q_80,enc_auto/${id}`]))}</script>`,
  ld: [{ "@context": "https://schema.org", "@type": "ImageGallery", name: `${a.name} — Top Spin Pool and Sports Bar`, description: a.blurb, numberOfItems: a.ids.length, image: a.ids.slice(0, 12).map((id) => isLocal(id) ? `${SITE || LIVE}/${id}` : `https://static.wixstatic.com/media/${id}`) }],
});

// ---------- BOOK A TABLE ----------
// Booking runs on Cue Sense (members in the app, everyone else here). No online payment - pay at the bar.
// Two tabs: Pool tables (anyone, js/booking.js) and Bar tables (members only: sign in
// with the Cue Sense app account, js/member-booking.js). #bar opens the bar tab.
pages.push({
  file: "book.html", heroImg: P.tables,
  title: "Book a Pool Table or Bar Table | Top Spin Pool and Sports Bar, Southampton",
  description: "Book a pool table at Top Spin, Lodge Road, Southampton: Table 13, Match Tables 1-3 or the Chinese 8 Ball table. Members can also book a bar table. Pay at the bar.",
  eyebrow: "Book a table", h1: "Book a table", heroButtons: false,
  lead: "Book a pool table online, or, if you're a member, one of our bar tables. There's nothing to pay online — you pay at the bar on the day.",
  body: `<section class="block"><div class="wrap split" style="align-items:start">
  <div>
  <div class="bk-tabs" role="tablist" aria-label="What would you like to book?"><button type="button" role="tab" id="tab-pool" aria-controls="panel-pool" aria-selected="true" class="on" data-book-tab="pool">Pool tables</button><button type="button" role="tab" id="tab-bar" aria-controls="panel-bar" aria-selected="false" tabindex="-1" data-book-tab="bar">Bar tables <span class="bk-badge">Members</span></button></div>
  <div id="panel-pool" role="tabpanel" aria-labelledby="tab-pool" data-booking data-api="${BOOKING_API}" aria-live="polite"><div class="bk-card"><p class="muted">Loading available tables…</p><noscript><p>Online booking needs JavaScript. Please <a href="contact.html#contact-form">send us a message</a> instead.</p></noscript></div></div>
  <div id="panel-bar" role="tabpanel" aria-labelledby="tab-bar" data-member-booking data-api="${BOOKING_API}" aria-live="polite" hidden><div class="bk-card"><p class="muted">Loading…</p></div></div>
  </div>
  <div>
    <h2 style="font-size:2rem">Good to know</h2>
    <ul class="ticks"><li>Pay at the bar — no card details online</li><li>Pool tables: anyone can book here. We email your confirmation, with a link to move or cancel</li><li>Bar tables: members only. Sign in with your <a href="${LEAGUE_APP}" rel="noopener">Cue Sense app</a> account</li><li>Members can also book in the <a href="${LEAGUE_APP}" rel="noopener">Cue Sense app</a></li><li>Booking for a group or team night? <a href="groups.html">Send a group enquiry</a></li><li>Questions about a booking? Call ${PHONE_LINKS}</li></ul>
    <p><a href="pool.html">See all table prices and offers</a></p>
    ${hoursTable()}
  </div>
</div></section>`,
});

// ---------- CONTACT ----------
pages.push({
  file: "contact.html", heroImg: P.venue,
  title: "Contact & Directions | Top Spin Pool and Sports Bar, Southampton",
  description: "Contact Top Spin Pool and Sports Bar: 1st Floor, 88-90 Lodge Rd, Southampton SO14 6RF. Email info@TopSpinPoolAndSportsBar.co.uk or send an enquiry online.",
  eyebrow: "Contact", h1: "Get in touch", heroButtons: false,
  lead: "Questions, group bookings, leagues or membership — send us a message and the team will get back to you.",
  body: `<section class="block"><div class="wrap split" style="align-items:start">
  <div class="form-card"><h2 style="font-size:2rem">Send a message</h2><div data-form="enquiry" data-api="${BOOKING_API}" id="contact-form"></div></div>
  <div>
    <h2 style="font-size:2rem">Visit us</h2>
    <p>${ADDRESS}<br><a href="${MAPS}" rel="noopener">Get directions</a></p>
    <p><strong>Phone:</strong> <a href="${TEL}">${PHONE}</a><br><strong>WhatsApp:</strong> <a href="${WHATSAPP}" rel="noopener">Message us on WhatsApp</a><br><strong>Email:</strong> <a href="mailto:${EMAIL}">${EMAIL}</a></p>
    ${hoursTable()}
    <div class="map" style="margin-top:24px"><iframe title="Map showing Top Spin on Lodge Road, Southampton" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=50.9193473,-1.3999192&z=16&output=embed"></iframe></div>
  </div>
</div></section>`,
});

// ---------- EVENTS ----------
// Each event comes from a post in one of the two Top Spin flyer groups on Facebook.
// date = YYYY-MM-DD (event day); past events are hidden in the browser automatically.
const TODAY = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/London" });
const EVENTS = JSON.parse(readFileSync(new URL("./events.json", import.meta.url), "utf8")).filter((e) => e.date >= TODAY).sort((a, b) => a.date.localeCompare(b.date));
const fmtDate = (d) => new Date(d + "T12:00:00Z").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Europe/London" });
const evTime = (e) => e.start ? new Date(e.start).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" }) : "";
const evPart = (d, o) => new Date(d + "T12:00:00Z").toLocaleDateString("en-GB", { ...o, timeZone: "Europe/London" });
const eventCard = (e) => `<article class="event-card${e.tag === "Grand final" ? " final" : ""}" data-date="${e.date}">
  <div class="event-date" aria-hidden="true"><span class="dow">${evPart(e.date, { weekday: "short" })}</span><span class="day">${evPart(e.date, { day: "numeric" })}</span><span class="mon">${evPart(e.date, { month: "short" })}</span></div>
  <div class="event-body">
    <p class="event-tag">${e.tag || "Event"}</p>
    <h3>${e.title}</h3>
    <p class="sr-only">${fmtDate(e.date)}</p>
    <ul class="event-facts">${evTime(e) ? `<li><span>Start</span>${evTime(e)}</li>` : ""}${e.entry ? `<li><span>Entry</span>${e.entry}</li>` : ""}</ul>
    <p class="event-lead">${e.details[0]}</p>
    ${e.details.length > 1 ? `<ul class="event-more">${e.details.slice(1).map((d) => `<li>${d}</li>`).join("")}</ul>` : ""}
    <div class="event-actions">
      <a class="btn btn-primary event-cta" href="${e.source}" rel="noopener">${e.entry ? "Enter on Facebook" : "Details on Facebook"}</a>
      <a class="btn btn-ghost event-cal" href="cal/${evCalFile(e)}" download="${evCalFile(e)}" type="text/calendar" aria-label="Add ${plain(e.title).replace(/"/g, "&quot;")} on ${fmtDate(e.date)} to your calendar">Add to calendar</a>
    </div>
  </div>
</article>`;
// ---------- Calendar files (.ics) for each What's On event: site/cal/event-<date>-<title>.ics ----------
// Events with a start time get a timed entry (finish time isn't posted, so it's set 4 hours later
// and the description says so); events with only a date are all-day entries.
const plain = (t) => String(t).replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&rsquo;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&pound;/g, "£").replace(/&nbsp;/g, " ");
const evSlug = (t) => plain(t).toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-").slice(0, 60);
const evCalFile = (e) => `event-${e.date}-${evSlug(e.title)}.ics`;
const EVENT_MINUTES = 240;
const evCalEvent = (e) => {
  const base = SITE || LIVE;
  const title = plain(e.title);
  const timed = !!e.start;
  const startUtc = timed ? new Date(e.start) : null;
  const when = `${fmtDate(e.date)}${timed ? `, ${evTime(e)} (UK time)` : ""}`;
  const fbWord = e.entry ? "Enter on Facebook" : "Details on Facebook";
  const text = [
    title,
    ...(e.tag ? [plain(e.tag)] : []),
    ``,
    `When: ${when}`,
    ...(timed ? [`Finish time not posted - this calendar entry allows 4 hours.`] : []),
    ...(e.entry ? [`Entry: ${plain(e.entry)}`] : []),
    ``,
    ...e.details.map(plain),
    ``,
    `${fbWord}: ${e.source}`,
    ``,
    `Top Spin Pool and Sports Bar`,
    `${ADDRESS}`,
    `Directions: ${MAPS}`,
    `Book a table: ${base}/book.html`,
    `Phone or WhatsApp: ${PHONE} (${WHATSAPP})`,
    `Email: ${EMAIL}`,
    ``,
    `Details can change, so check the Facebook post before you travel. All events: ${base}/events.html`,
  ].join("\n");
  const html = `<p><b>${esc(title)}</b>${e.tag ? `<br>${esc(plain(e.tag))}` : ""}</p><p><b>When:</b> ${esc(when)}${timed ? `<br><i>Finish time not posted - this calendar entry allows 4 hours.</i>` : ""}${e.entry ? `<br><b>Entry:</b> ${esc(plain(e.entry))}` : ""}</p>${e.details.map((d) => `<p>${esc(plain(d))}</p>`).join("")}<p><a href="${e.source}">${fbWord}</a></p><p><b>Top Spin Pool and Sports Bar</b><br>${esc(ADDRESS)}<br><a href="${MAPS}">Get directions</a><br><a href="${base}/book.html">Book a table</a><br><a href="${TEL}">${PHONE}</a> (call or <a href="${WHATSAPP}">WhatsApp</a>)<br><a href="mailto:${EMAIL}">${EMAIL}</a></p><p>Details can change, so check the Facebook post before you travel. <a href="${base}/events.html">All events</a></p>`;
  const uid = createHash("sha1").update(`event|${e.date}|${title}`).digest("hex").slice(0, 20);
  const nextDay = new Date(`${e.date}T12:00:00Z`); nextDay.setUTCDate(nextDay.getUTCDate() + 1);
  const dates = timed
    ? [`DTSTART:${icsDate(startUtc)}`, `DTEND:${icsDate(new Date(startUtc.getTime() + EVENT_MINUTES * 60000))}`]
    : [`DTSTART;VALUE=DATE:${e.date.replace(/-/g, "")}`, `DTEND;VALUE=DATE:${nextDay.toISOString().slice(0, 10).replace(/-/g, "")}`];
  const alarm = timed
    ? ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${icsEsc(`${title} starts in 1 hour at Top Spin`)}`, "TRIGGER:-PT1H", "END:VALARM"]
    : ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${icsEsc(`${title} is today at Top Spin`)}`, "TRIGGER:PT9H", "END:VALARM"];
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Top Spin Pool and Sports Bar//What's On//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "BEGIN:VEVENT", `UID:${uid}@topspinpoolandsportsbar.co.uk`, `DTSTAMP:${icsDate(new Date())}`, ...dates,
    `SUMMARY:${icsEsc(`Top Spin - ${title}`)}`, `DESCRIPTION:${icsEsc(text)}`, `X-ALT-DESC;FMTTYPE=text/html:${icsEsc(html)}`,
    `LOCATION:${icsEsc(`Top Spin Pool and Sports Bar, ${ADDRESS}`)}`, "GEO:50.9193473;-1.3999192", `URL:${base}/events.html`,
    `CATEGORIES:${icsEsc(plain(e.tag || "Event"))}`, "STATUS:CONFIRMED", timed ? "TRANSP:OPAQUE" : "TRANSP:TRANSPARENT",
    ...alarm, "END:VEVENT", "END:VCALENDAR"].map(icsFold).join("\r\n") + "\r\n";
};
pages.push({
  file: "events.html", heroImg: P.tourn,
  title: "What's On | Pool & Darts Competitions at Top Spin Southampton",
  description: "Upcoming pool knockouts, leagues, darts competitions and events at Top Spin Pool and Sports Bar, Lodge Road, Southampton.",
  eyebrow: "What's on", h1: "Upcoming events", heroButtons: false,
  lead: "Competitions and events at Top Spin, as posted in our Facebook flyer groups.",
  body: `<section class="block"><div class="wrap">
  <div class="events-list" data-events>${EVENTS.map(eventCard).join("")}</div>
  <p class="muted" data-no-events ${EVENTS.length ? "hidden" : ""}>No upcoming events are listed right now. New competitions are posted in our Facebook groups first.</p>
  <div class="btns" style="margin-top:28px"><a class="btn btn-primary" href="${FB_GROUP}" rel="noopener">Pool flyer group</a><a class="btn btn-ghost" href="${FB_DARTS_GROUP}" rel="noopener">Darts flyer group</a></div>
</div></section>
${newsletter}`,
  ld: EVENTS.map((e) => ({ "@context": "https://schema.org", "@type": "SportsEvent", name: e.title, startDate: e.start || e.date, eventStatus: "https://schema.org/EventScheduled", eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode", description: e.details.join(" ").replace(/<[^>]+>/g, ""), location: { "@type": "Place", name: "Top Spin Pool and Sports Bar", address: { "@type": "PostalAddress", streetAddress: "1st Floor, 88-90 Lodge Road", addressLocality: "Southampton", postalCode: "SO14 6RF", addressCountry: "GB" } }, organizer: { "@type": "Organization", name: "Top Spin Pool and Sports Bar", url: SITE || LIVE }, url: e.source })),
});

// ---------- 404 ----------
pages.push({
  file: "404.html", heroImg: P.tables, title: "Page not found | Top Spin", description: "That page could not be found.",
  h1: "Missed the pocket", lead: "That page doesn't exist. Head back to the homepage.", heroButtons: false,
  body: `<section class="block"><div class="wrap"><a class="btn btn-primary" href="index.html">Back to home</a></div></section>`,
});

// Images: the site loads nothing from Wix. Every photo that came from the old Wix media
// library is stored on the Fly volume (mounted at /data, served at /media by nginx). The
// build rewrites each static.wixstatic.com URL to /media/<name> and lists name + source URL
// in build/media-manifest.txt; deploy/media-sync.sh copies any file the volume doesn't have
// yet when the machine starts. Once every file is on the volume, Wix is no longer needed.
const mediaName = (u) => {
  const last = u.split("/").pop().split("?")[0];
  const ext = (/\.(png|jpe?g|webp|gif|svg)$/i.exec(last) || [".jpg"])[0].toLowerCase();
  return createHash("sha1").update(u).digest("hex").slice(0, 20) + ext;
};
const media = new Map();
const localise = (html) => html.replace(/https:\/\/static\.wixstatic\.com\/media\/[^"'\s)<>\\]+/g, (u) => {
  const name = mediaName(u);
  media.set(name, u);
  return `${SITE || LIVE}/media/${name}`;
});
// Competitions in the next month (Leagues page): built from build/events.json, so the daily What's On
// Facebook pull keeps it up to date. Rows for the next 45 days are written; the browser shows
// only today to 30 days ahead (main.js), so it stays right between builds.
const isComp = (e) => !!e.entry || /comp|handicap|knock|flyer|final|tournament|league|match|doubles|singles|open|ladies|darts/i.test(`${e.tag || ""} ${plain(e.title)}`);
const addDays = (d, n) => { const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const weekComps = () => {
  const end = addDays(TODAY, 44);
  const shown = addDays(TODAY, 30);
  const list = EVENTS.filter((e) => e.date <= end && isComp(e));
  // Icon: dartboard for darts, people for doubles/team/ladies, trophy for everything else.
  const compIcon = (e) => { const t = `${e.tag || ""} ${plain(e.title)}`; return /dart/i.test(t) ? ICON.dart : /doubles|team|pairs|ladies/i.test(t) ? ICON.group : ICON.trophy; };
  const row = (e) => `<div class="card comp-card" data-date="${e.date}"${e.date > shown ? " hidden" : ""}>
      <span class="icon">${compIcon(e)}</span>
      <p class="comp-when"><strong>${evPart(e.date, { weekday: "short" })} ${evPart(e.date, { day: "numeric" })} ${evPart(e.date, { month: "short" })}</strong>${evTime(e) ? ` · ${evTime(e)}` : ""}</p>
      <h3><a href="events.html">${e.title}</a></h3>
      ${e.entry ? `<p>Entry <span class="comp-entry">${e.entry}</span></p>` : ""}
      <a class="comp-cal" href="cal/${evCalFile(e)}" download="${evCalFile(e)}" type="text/calendar" aria-label="Add ${plain(e.title).replace(/"/g, "&quot;")} on ${fmtDate(e.date)} to your calendar">Add to calendar</a>
    </div>`;
  const none = !list.some((e) => e.date <= shown);
  return `<div class="week-comps" data-comps>
    <h2>Competitions this month</h2>
    <div class="grid comp-grid">${list.map(row).join("")}</div>
    <p class="muted" data-no-comps${none ? "" : " hidden"}>No competitions listed for the next month yet. <a href="events.html">See everything coming up</a>.</p>
  </div>`;
};
for (const p of pages) writeFileSync(new URL(p.file, OUT), prettyLinks(localise(page(p).replace("<!--WEEK_COMPS-->", weekComps()))));
writeFileSync(new URL("./media-manifest.txt", import.meta.url), [...media].sort().map(([name, url]) => `${name} ${url}`).join("\n") + "\n");
console.log(`${media.size} photos served from the Fly volume (/media)`);

// calendar files for the TV guide and the What's On events
rmSync(new URL("cal/", OUT), { recursive: true, force: true });
mkdirSync(new URL("cal/", OUT), { recursive: true });
for (const i of tvItems) writeFileSync(new URL(`cal/${calFile(i)}`, OUT), calEvent(i));
for (const e of EVENTS) writeFileSync(new URL(`cal/${evCalFile(e)}`, OUT), evCalEvent(e));
// robots, sitemap, llms.txt
const base = SITE || LIVE;
writeFileSync(new URL("robots.txt", OUT), `User-agent: *\nAllow: /\n\nUser-agent: GPTBot\nAllow: /\nUser-agent: OAI-SearchBot\nAllow: /\nUser-agent: ChatGPT-User\nAllow: /\nUser-agent: ClaudeBot\nAllow: /\nUser-agent: Claude-SearchBot\nAllow: /\nUser-agent: PerplexityBot\nAllow: /\nUser-agent: Google-Extended\nAllow: /\n\nSitemap: ${base}/sitemap.xml\n`);
writeFileSync(new URL("sitemap.xml", OUT), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.filter((p) => p.file !== "404.html").map((p) => `<url><loc>${base}/${pathOf(p.file)}</loc><lastmod>${p.file === "live-sport.html" ? TV.updated : p.file === "menus.html" && MENU ? MENU.generatedAt.slice(0, 10) : "2026-10-13"}</lastmod></url>`).join("\n")}\n</urlset>\n`);
writeFileSync(new URL("llms.txt", OUT), `# Top Spin Pool and Sports Bar

> Pool hall and sports bar on the first floor at 88-90 Lodge Road, Southampton SO14 6RF, UK. English pool tables, Chinese pool tables, six free dartboards, live sport on big screens (Sky Sports, TNT Sports), food and drink, pool leagues and tournaments.

## Key facts
- Address: 1st Floor, 88-90 Lodge Rd, Southampton SO14 6RF
- Email: ${EMAIL}
- Phone: ${PHONE} (+44 7541 155449), also on WhatsApp: ${WHATSAPP}
- Opening hours: Monday-Saturday 11:00-00:00; Sunday 11:00-22:00
- Table prices: standard table £10/hour (£18 for 2 hours); match table £12/hour; 1 hour of pool + 4-pint pitcher £25
- Offers: Monday happy hour 50% off all drinks 4pm-5pm; Wednesday student special 20% off food, drinks and pool (valid student ID required)
- Membership: £45/month or £450/year (payment at the bar; no online payments yet). Membership includes access to the Cue Sense app (${LEAGUE_APP}) to manage, monitor and improve your game; more at ${CUESENSE}
- Darts: six boards, free to use; house darts available; two darts teams play Mondays and Thursdays
- Leagues: Top Spin Singles League, five divisions (Premier League to Division 5), run on Cue Sense (${LEAGUE_APP})
- Tournaments: announced in the Top Spin Facebook group (${FB_GROUP})
- Cue care: full re-tip £25 (£15 with own tip), tip shaping, ball cleaning £2 per session
${MENU ? `- Menu (live from the bar, ${MENU.generatedAt.slice(0, 10)}; current prices at ${base}/menus): ${MENU.items.map((i) => `${i.name} ${MR.money(i.offerPrice != null && i.offerPrice < i.price ? i.offerPrice : i.price)}${i.status === "sold_out" ? " (sold out)" : ""}`).join(", ")}` : `- Food: 14" pizzas £12 (Margherita, Vegetarian, Pepperoni, Meat Feast), burgers (also with chips), jumbo hot dog, chicken and chips, chips, cheesy chips, sausage bap with tea or coffee`}
- Facilities: car park, dogs allowed, family friendly, smoking area, real ale, live music

## Pages
${pages.filter((p) => p.file !== "404.html").map((p) => `- [${p.title.split(" | ")[0]}](${base}/${pathOf(p.file)}): ${p.description}`).join("\n")}

## Live sport on TV at Top Spin (Sky Sports and TNT Sports, next two weeks)
Two large TVs, one in the bar area and one in the pool area. Customers can ask for a particular game, sport or fixture. Full guide: ${base}/live-sport.html#tv-guide (updated ${TV.updated})
${tvItems.map((i) => `- ${tvDate(i.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })} ${i.start}: ${i.title} (${i.competition}), ${i.channel}`).join("\n")}

## Social
${Object.entries(SOCIAL).map(([k, u]) => `- ${k}: ${u}`).join("\n")}
`);
console.log("built", pages.length, "pages for", base);
