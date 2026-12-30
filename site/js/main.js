// Menu toggle
const toggle = document.querySelector(".menu-toggle");
const menu = document.getElementById("menu");
if (toggle && menu) {
  toggle.addEventListener("click", () => {
    const open = menu.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = open ? "✕" : "☰";
  });
}
// Gallery: progressive load + lightbox
const gal = document.querySelector("[data-gallery]");
if (gal) {
  const ids = JSON.parse(document.getElementById("gallery-data").textContent);
  // Each entry is [thumbnail URL, full-size URL] (see build.mjs).
  const src = (pair, w) => (w > 600 ? pair[1] : pair[0]);
  let shown = 0;
  const step = 36;
  const more = document.querySelector("[data-more]");
  const add = () => {
    ids.slice(shown, shown + step).forEach((id, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.i = String(shown + i);
      b.setAttribute("aria-label", `Open photo ${shown + i + 1} of ${ids.length}`);
      const img = document.createElement("img");
      img.loading = "lazy"; img.decoding = "async"; img.alt = `${gal.dataset.album || "Top Spin"} photo ${shown + i + 1} of ${ids.length}, Top Spin Southampton`;
      img.src = src(id, 480);
      b.append(img); gal.append(b);
    });
    shown = Math.min(ids.length, shown + step);
    if (more) more.hidden = shown >= ids.length;
  };
  add();
  more?.addEventListener("click", add);
  const lb = document.querySelector(".lightbox");
  const lbImg = lb.querySelector("img");
  let cur = 0;
  const show = (i) => { cur = (i + ids.length) % ids.length; lbImg.src = src(ids[cur], 1600); lbImg.alt = `${gal.dataset.album || "Top Spin"} photo ${cur + 1}`; const c = lb.querySelector(".lb-count"); if (c) c.textContent = `${cur + 1} / ${ids.length}`; };
  gal.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; show(Number(b.dataset.i)); lb.classList.add("open"); lb.querySelector(".lb-close").focus(); });
  lb.querySelector(".lb-close").onclick = () => lb.classList.remove("open");
  lb.querySelector(".lb-prev").onclick = () => show(cur - 1);
  lb.querySelector(".lb-next").onclick = () => show(cur + 1);
  document.addEventListener("keydown", (e) => {
    if (!lb.classList.contains("open")) return;
    if (e.key === "Escape") lb.classList.remove("open");
    if (e.key === "ArrowLeft") show(cur - 1);
    if (e.key === "ArrowRight") show(cur + 1);
  });
}
// Events: hide anything before today (UK time)
const evWrap = document.querySelector("[data-events]");
if (evWrap) {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/London" });
  let left = 0;
  evWrap.querySelectorAll("[data-date]").forEach((c) => { if (c.dataset.date < today) c.remove(); else left++; });
  if (!left) document.querySelector("[data-no-events]")?.removeAttribute("hidden");
}
// Leagues page: competitions in the next month = today to 30 days ahead (UK time)
const comps = document.querySelector("[data-comps]");
if (comps) {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/London" });
  const end = new Date(`${today}T12:00:00Z`); end.setUTCDate(end.getUTCDate() + 30);
  const last = end.toISOString().slice(0, 10);
  let shown = 0;
  comps.querySelectorAll(".comp-card").forEach((r) => { const on = r.dataset.date >= today && r.dataset.date <= last; r.hidden = !on; if (on) shown++; });
  comps.querySelector("[data-no-comps]").hidden = shown > 0;
}
// TV guide: hide finished games (start + 2.5h) and empty days, label today/tomorrow, filters
const tvWrap = document.querySelector("[data-tv]");
if (tvWrap) {
  const nowUK = new Date(new Date().toLocaleString("en-US", { timeZone: "Europe/London" }));
  const today = nowUK.toLocaleDateString("en-CA");
  const tmr = new Date(nowUK); tmr.setDate(tmr.getDate() + 1); const tomorrow = tmr.toLocaleDateString("en-CA");
  tvWrap.querySelectorAll(".tv-item").forEach((li) => {
    const [h, m] = li.dataset.time.split(":").map(Number);
    const end = new Date(nowUK); end.setHours(h, m + 150, 0, 0);
    if (li.dataset.date < today || (li.dataset.date === today && end < nowUK)) li.remove();
  });
  const dayLinks = document.querySelectorAll("[data-day-link]");
  const tidy = () => {
    let any = false;
    tvWrap.querySelectorAll(".tv-day").forEach((d) => {
      const shown = [...d.querySelectorAll(".tv-item")].some((li) => !li.hidden);
      d.hidden = !shown; any = any || shown;
      dayLinks.forEach((a) => { if (a.dataset.dayLink === d.dataset.day) a.hidden = !shown; });
    });
    document.querySelector("[data-tv-empty]")?.toggleAttribute("hidden", any);
  };
  tvWrap.querySelectorAll(".tv-day").forEach((d) => {
    if (!d.querySelector(".tv-item")) { dayLinks.forEach((a) => { if (a.dataset.dayLink === d.dataset.day) a.remove(); }); return d.remove(); }
    const h = d.querySelector("h3");
    if (d.dataset.day === today) h.textContent = "Today · " + h.textContent;
    else if (d.dataset.day === tomorrow) h.textContent = "Tomorrow · " + h.textContent;
  });
  dayLinks.forEach((a) => { if (a.dataset.dayLink === today) a.classList.add("is-today"); });
  const btns = document.querySelectorAll("[data-filter]");
  btns.forEach((b) => b.addEventListener("click", () => {
    btns.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    const f = b.dataset.filter;
    tvWrap.querySelectorAll(".tv-item").forEach((li) => { li.hidden = !(f === "all" || (f === "featured" ? li.hasAttribute("data-featured") : li.dataset.bc === f)); });
    tidy();
  }));
  tidy();
  if (!tvWrap.querySelector(".tv-day")) document.querySelector("[data-tv-tools]")?.setAttribute("hidden", "");
}
