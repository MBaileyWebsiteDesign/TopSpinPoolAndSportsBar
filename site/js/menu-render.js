// Renders the Cue Sense menu feed into the Food & Drink page (/menus).
// Shared by build/build.mjs (bakes the menu into menus.html at deploy time, so
// search engines and no-JS visitors see it) and site/js/menu.js (refreshes it in
// the browser, so price, sold-out and offer changes show without a redeploy).
// No DOM or Node APIs here: plain functions that return strings.
//
// Feed: GET https://app.cuesense.co.uk/api/website/venues/<venueId>/menu
// { venueName, currency, generatedAt, offers: [{ id, title, description, price, endDate, items: [{ id, name, price, status }] }],
//   items: [{ id, name, kind: food|drink|other, section, description, price, offerPrice, status: available|low|sold_out }] }
// Prices are whole pence. Items arrive sorted by kind, section, name.

export const KIND_LABEL = { food: "Food", drink: "Drinks", other: "More" };
const KINDS = ["food", "drink", "other"];

export const esc = (t) => String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const money = (p) => (p == null ? "" : `£${(p / 100).toFixed(2)}`);
const key = (name) => String(name || "").toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, " ").trim();
const ukDay = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

// True when the feed has something to show.
export const hasMenu = (data) => !!(data && Array.isArray(data.items) && data.items.length);

// photos: { "<item name, lower case>": "<image URL>" } - illustration photos for known items.
function itemHtml(i, photos) {
  const photo = photos[key(i.name)];
  const soldOut = i.status === "sold_out";
  const deal = i.offerPrice != null && i.offerPrice < i.price;
  const badge = soldOut ? `<span class="menu-badge out">Sold out</span>` : i.status === "low" ? `<span class="menu-badge low">Low stock</span>` : deal ? `<span class="menu-badge deal">Offer</span>` : "";
  const price = deal
    ? `<span class="p"><s class="was">${money(i.price)}</s>${money(i.offerPrice)}</span>`
    : `<span class="p">${money(i.price)}</span>`;
  return `<div class="menu-item${photo ? "" : " no-img"}${soldOut ? " sold-out" : ""}">${photo ? `<img src="${esc(photo)}" alt="${esc(i.name)} (illustration)" loading="lazy" width="84" height="84">` : ""}<div><h3>${esc(i.name)}</h3>${i.description ? `<p>${esc(i.description)}</p>` : ""}${badge}</div>${price}</div>`;
}

// Live offers as cards (same look as the offers on Home and Pool & Prices).
export function renderOffers(data) {
  const offers = (data && data.offers) || [];
  if (!offers.length) return "";
  return `<div class="menu-section menu-offers"><p class="eyebrow">On offer now</p><h2>Food &amp; drink offers</h2><div class="offers">${offers.map((o) => {
    const names = (o.items || []).map((i) => esc(i.name) + (i.status === "sold_out" ? " (sold out)" : "")).join(", ");
    return `<div class="offer-card"><span class="offer-tag">${o.endDate ? `Until ${esc(ukDay(o.endDate))}` : "Offer"}</span><h3>${esc(o.title)}</h3>${o.price != null ? `<div class="offer-price">${money(o.price)}</div>` : ""}${o.description ? `<p>${esc(o.description)}</p>` : ""}${names ? `<p class="small muted">${names}</p>` : ""}</div>`;
  }).join("")}</div></div>`;
}

// Items grouped by kind (Food, Drinks, More) then section. A blank section is
// shown under the kind's own name.
export function renderItems(data, photos = {}) {
  const items = (data && data.items) || [];
  let html = "";
  for (const kind of KINDS) {
    const ofKind = items.filter((i) => i.kind === kind);
    if (!ofKind.length) continue;
    const sections = [];
    for (const i of ofKind) {
      const name = (i.section || "").trim() || KIND_LABEL[kind];
      let s = sections.find((x) => x.name.toLowerCase() === name.toLowerCase());
      if (!s) sections.push((s = { name, items: [] }));
      s.items.push(i);
    }
    sections.forEach((s, n) => {
      const eyebrow = n === 0 && (sections.length > 1 || s.name !== KIND_LABEL[kind]) ? `<p class="eyebrow">${KIND_LABEL[kind]}</p>` : "";
      html += `<div class="menu-section">${eyebrow}<h2>${esc(s.name)}</h2><div class="menu-items">${s.items.map((i) => itemHtml(i, photos)).join("")}</div></div>`;
    });
  }
  return html;
}

export const renderMenu = (data, photos) => renderOffers(data) + renderItems(data, photos);

export function updatedText(data, now = Date.now()) {
  const t = new Date(data.generatedAt || now);
  const time = t.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" });
  const day = t.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Europe/London" });
  const today = new Date(now).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Europe/London" });
  return `Prices and availability live from the bar, updated ${day === today ? "today" : day} at ${time}.`;
}

// schema.org Menu for the page's structured data.
export function menuLd(data) {
  const sections = new Map();
  for (const i of data.items) {
    const name = (i.section || "").trim() || KIND_LABEL[i.kind] || "Menu";
    if (!sections.has(name)) sections.set(name, []);
    sections.get(name).push({
      "@type": "MenuItem", name: i.name, ...(i.description ? { description: i.description } : {}),
      offers: { "@type": "Offer", price: ((i.offerPrice != null && i.offerPrice < i.price ? i.offerPrice : i.price) / 100).toFixed(2), priceCurrency: data.currency || "GBP", availability: i.status === "sold_out" ? "https://schema.org/SoldOut" : i.status === "low" ? "https://schema.org/LimitedAvailability" : "https://schema.org/InStock" },
    });
  }
  return { "@context": "https://schema.org", "@type": "Menu", name: "Top Spin bar menu", hasMenuSection: [...sections].map(([name, hasMenuItem]) => ({ "@type": "MenuSection", name, hasMenuItem })) };
}
