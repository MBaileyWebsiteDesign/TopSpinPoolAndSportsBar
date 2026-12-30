// Bar tables (members only) on book.html, and the Pool / Bar switch above the
// two booking cards. Members sign in with their Cue Sense app email and
// password; the Cue Sense booking API (server/src/routes/tableBookings.js,
// /api/public/table-booking/member) checks the details and the Top Spin
// membership, then gives this page a short-lived token that only works for bar
// booking on this website. The password is sent once to Cue Sense and never
// stored here. Bookings are saved to the member's Cue Sense account, so they
// show in My bookings in the app.
const root = document.querySelector("[data-member-booking]");
const pool = document.querySelector("[data-booking]");
const tabs = [...document.querySelectorAll("[data-book-tab]")];
const TOKEN_KEY = "ts-member-token";

function showTab(name, focus) {
  tabs.forEach((t) => {
    const on = t.dataset.bookTab === name;
    t.setAttribute("aria-selected", String(on));
    t.classList.toggle("on", on);
    t.tabIndex = on ? 0 : -1;
    if (on && focus) t.focus();
  });
  if (pool) pool.hidden = name !== "pool";
  if (root) root.hidden = name !== "bar";
}
tabs.forEach((t, i) => {
  t.addEventListener("click", () => { showTab(t.dataset.bookTab); history.replaceState(null, "", t.dataset.bookTab === "bar" ? "#bar" : location.pathname + location.search); });
  t.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
    next.click(); next.focus();
  });
});
// Someone managing a pool booking (?booking=…&token=…) stays on the pool tab.
const startTab = location.hash === "#bar" && !new URLSearchParams(location.search).get("booking") ? "bar" : "pool";
showTab(startTab);

if (root) init(root);

function init(root) {
  const API = root.dataset.api.replace(/\/$/, "") + "/api/public/table-booking/member";
  const st = { token: load(), info: null, table: "", day: "", time: "", blocks: 2, avail: null, busy: false };

  function load() { try { return sessionStorage.getItem(TOKEN_KEY) || ""; } catch { return ""; } }
  function save(t) { try { if (t) sessionStorage.setItem(TOKEN_KEY, t); else sessionStorage.removeItem(TOKEN_KEY); } catch { /* private mode */ } }

  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const dayShort = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
  const dayLong = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  const dateLong = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const len = (m) => { const h = Math.floor(m / 60), r = m % 60; return h === 0 ? `${r} min` : r === 0 ? `${h} hr` : `${h} hr ${r} min`; };
  const addMin = (hm, m) => { const [h, mi] = hm.split(":").map(Number); const t = h * 60 + mi + m; return t >= 1440 ? "24:00" : `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`; };

  async function call(path, opts = {}) {
    const headers = { "Content-Type": "application/json", ...(st.token ? { "X-Member-Token": st.token } : {}) };
    let r;
    try { r = await fetch(API + path, { ...opts, headers }); } catch { throw Object.assign(new Error("We couldn't reach the booking system. Please check your connection and try again."), { status: 0 }); }
    const body = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(body.error || "Something went wrong. Please try again."), { status: r.status });
    return body;
  }

  const card = (html) => { root.innerHTML = `<div class="bk-card">${html}</div>`; };
  const intro = `<div class="bk-members"><span class="bk-badge">Members only</span><p>Bar tables are for Top Spin members. Sign in with your <a href="https://app.cuesense.co.uk" rel="noopener">Cue Sense app</a> account to see free times and book.</p></div>`;

  // ---------- start ----------
  async function start() {
    card(`<p class="muted">Loading…</p>`);
    if (st.token) {
      try { st.info = await call(""); return pick(); } catch (e) {
        if (e.status !== 401 && e.status !== 403) return unavailable();
        signOutLocal();
      }
    }
    // Check this website can use member booking (it can't while Top Spin is on Wix).
    try { await call(""); } catch (e) { if (e.status !== 401) return unavailable(); }
    showLogin();
  }

  function unavailable() {
    card(`${intro}<h2>Bar table booking isn't open online yet</h2>
      <p>Please ask at the bar, or <a href="contact.html#contact-form">send us a message</a>.</p>`);
  }

  // ---------- sign in ----------
  function showLogin(msg, email = "") {
    card(`${intro}
      <form class="site-form bk-login" novalidate>
        <h2 class="bk-step">Member sign in</h2>
        <p class="bk-error bk-alert" data-err role="alert" ${msg ? "" : "hidden"}>${esc(msg || "")}</p>
        <div class="field"><label for="mb-email">Email</label><input id="mb-email" name="email" type="email" autocomplete="username" required maxlength="200" value="${esc(email)}"></div>
        <div class="field"><label for="mb-pass">Password</label><input id="mb-pass" name="password" type="password" autocomplete="current-password" required maxlength="200"></div>
        <div class="actions bk-login-actions"><button class="btn btn-primary" type="submit">Sign in</button><a href="https://app.cuesense.co.uk/forgot-password" rel="noopener">Forgot password?</a></div>
        <p class="muted bk-small">Use the same email and password as the Cue Sense app. Not a member? <a href="pool.html">Join from £45 a month</a></p>
      </form>`);
    const form = root.querySelector("form");
    const err = root.querySelector("[data-err]");
    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      if (st.busy) return;
      const email = form.email.value.trim();
      const password = form.password.value;
      if (!email || !password) { err.hidden = false; err.textContent = "Please enter your email and password."; return; }
      st.busy = true;
      const btn = form.querySelector("button[type=submit]");
      btn.disabled = true; btn.textContent = "Signing in…";
      try {
        st.token = "";
        const r = await call("/login", { method: "POST", body: JSON.stringify({ email, password }) });
        st.busy = false;
        if (!r.ok) return r.membership && r.membership.status === "expired" ? showExpired(r) : showNoMembership(r);
        st.token = r.token; save(r.token);
        st.info = await call("");
        pick();
      } catch (e) {
        st.busy = false;
        showLogin(e.message, email);
        root.querySelector(e.status === 401 ? "#mb-pass" : "#mb-email")?.focus();
      }
    });
  }

  function showExpired(r) {
    const name = r.member && r.member.firstName ? `Hi ${esc(r.member.firstName)}, your` : "Your";
    const when = r.membership.renewalDate ? ` ended on <strong>${esc(dateLong(r.membership.renewalDate))}</strong>` : " has ended";
    card(`<div role="alert">
      <h2 class="bk-warn-title">Your membership has expired</h2>
      <p>${name} Top Spin membership${when}, so you can't book bar tables at the moment.</p>
      <p class="muted">Renew at the bar or in the Cue Sense app (£45 a month or £450 a year) and you can book straight away. Anyone can still book a pool table.</p>
      <div class="btns"><a class="btn btn-primary" href="https://app.cuesense.co.uk" rel="noopener">Renew membership</a><button type="button" class="btn btn-ghost" data-act="pool">Book a pool table</button><button type="button" class="bk-link" data-act="out">Sign out</button></div>
    </div>`);
    bindCommon();
  }

  function showNoMembership(r) {
    card(`<div role="alert">
      <h2 class="bk-warn-title">No Top Spin membership on this account</h2>
      <p>${esc(r.message || "Your Cue Sense account doesn't have a Top Spin membership.")}</p>
      <p class="muted">Membership is £45 a month or £450 a year. Anyone can still book a pool table.</p>
      <div class="btns"><a class="btn btn-primary" href="pool.html">About membership</a><button type="button" class="btn btn-ghost" data-act="pool">Book a pool table</button><button type="button" class="bk-link" data-act="out">Sign out</button></div>
    </div>`);
    bindCommon();
  }

  function bindCommon() {
    root.querySelector('[data-act="pool"]')?.addEventListener("click", () => { showTab("pool"); pool?.scrollIntoView({ behavior: "smooth", block: "start" }); });
    root.querySelectorAll('[data-act="out"]').forEach((b) => b.addEventListener("click", signOut));
  }

  function signOutLocal() { st.token = ""; st.info = null; save(""); }
  async function signOut() {
    if (st.token) call("/logout", { method: "POST" }).catch(() => {});
    signOutLocal();
    showLogin();
  }
  // A 401 or 403 from a booking call means the website sign-in ended or the membership stopped.
  function lostSession(e) {
    if (e.status === 401) { signOutLocal(); showLogin("Your sign-in has timed out. Please sign in again."); return true; }
    if (e.status === 403 && /membership/i.test(e.message)) { signOutLocal(); showLogin(e.message); return true; }
    return false;
  }

  // ---------- book ----------
  const barTables = () => (st.info ? st.info.tables.filter((t) => t.membersOnly) : []);
  function pick() {
    const list = barTables();
    st.table = list.some((t) => t.key === st.table) ? st.table : (list.length === 1 ? list[0].key : (list[0] ? list[0].key : ""));
    st.day = st.info.days.includes(st.day) ? st.day : st.info.days[0] || "";
    st.time = "";
    render();
  }
  const memberBar = () => {
    const m = st.info.member || {};
    const until = st.info.membership && st.info.membership.renewalDate ? ` · Membership active until ${esc(dateLong(st.info.membership.renewalDate))}` : "";
    return `<div class="bk-signed"><span>Signed in as <strong>${esc(m.email || m.firstName || "member")}</strong>${until}</span><button type="button" class="bk-link" data-act="out">Sign out</button></div>`;
  };

  async function loadAvail() {
    st.avail = null;
    if (!st.table || !st.day) return;
    try {
      st.avail = await call(`/availability?table=${encodeURIComponent(st.table)}&day=${encodeURIComponent(st.day)}`);
    } catch (e) {
      if (lostSession(e)) throw e;
      st.avail = { error: e.message, slots: [] };
    }
  }
  async function render() {
    try { await loadAvail(); } catch { return; }
    draw();
  }

  function draw() {
    const i = st.info;
    const list = barTables();
    if (list.length === 0) {
      card(`${memberBar()}<h2>No bar tables to book yet</h2><p>Please ask at the bar.</p>`);
      bindCommon();
      return;
    }
    const slot = st.avail && st.time ? st.avail.slots.find((s) => s.time === st.time) : null;
    // Lengths go up in the venue's step: 30 minutes, or 1 hour when it books by the hour.
    const per = st.info && st.info.lengthStepMinutes === 60 ? 2 : 1;
    if (slot) { const c = Math.min(st.blocks, slot.maxBlocks); st.blocks = Math.max(per, c - (c % per)); }
    const ready = slot && slot.maxBlocks > 0;
    const tbl = list.find((t) => t.key === st.table);
    card(`${memberBar()}
      <h2 class="bk-step">1. Choose your bar table</h2>
      <div class="bk-tables">${list.map((t) => `<button type="button" class="bk-table${t.key === st.table ? " on" : ""}" data-table="${esc(t.key)}" aria-pressed="${t.key === st.table}"><strong>${esc(t.label)}</strong>${t.price ? `<span>${esc(t.price)}</span>` : ""}</button>`).join("")}</div>
      ${st.table ? `<h2 class="bk-step">2. Choose a day</h2>
      ${i.days.length ? `<div class="bk-chips">${i.days.map((d) => `<button type="button" class="bk-chip${d === st.day ? " on" : ""}" data-day="${d}" aria-pressed="${d === st.day}">${esc(dayShort(d))}</button>`).join("")}</div>` : `<p class="muted">There are no days you can book right now.</p>`}` : ""}
      ${st.table && st.day ? `<h2 class="bk-step">3. Start time</h2>
      ${!st.avail ? `<p class="muted">Loading times…</p>` : st.avail.error ? `<p class="bk-error">${esc(st.avail.error)}</p>` : st.avail.closed ? `<p class="muted">We're not taking bookings on this day.</p>` : `
      <div class="bk-chips">${st.avail.slots.map((s) => `<button type="button" class="bk-chip${s.time === st.time ? " on" : ""}" data-time="${s.time}" ${s.maxBlocks === 0 ? "disabled" : ""} aria-pressed="${s.time === st.time}">${s.time}</button>`).join("")}</div>
      <p class="muted bk-small">Greyed-out times are taken or have passed. Bookable ${esc(st.avail.open)}–${esc(st.avail.close)}${i.bufferMinutes ? `, with a ${i.bufferMinutes} minute changeover between bookings` : ""}.</p>`}` : ""}
      ${ready ? `<h2 class="bk-step">4. How long</h2>
      <div class="bk-stepper"><button type="button" data-len="-${per}" aria-label="Shorter" ${st.blocks <= per ? "disabled" : ""}>−</button><strong>${esc(len(st.blocks * 30))}</strong><button type="button" data-len="${per}" aria-label="Longer" ${st.blocks + per > slot.maxBlocks ? "disabled" : ""}>+</button></div>
      <div class="bk-sum"><strong>${esc(tbl ? tbl.label : "")}</strong> · ${esc(dayLong(st.day))} · ${st.time}–${addMin(st.time, st.blocks * 30)}${tbl && tbl.price ? `<br><span class="muted">${esc(tbl.price)}</span>` : ""}</div>
      <p class="bk-error" data-err hidden></p>
      <div class="btns"><button type="button" class="btn btn-primary" data-act="book">Book bar table</button></div>
      <p class="muted bk-small">Your booking is saved to your Cue Sense account. It shows in My bookings in the app, where you can move or cancel it.</p>` : ""}
      ${i.payNote ? `<p class="bk-pay">${esc(i.payNote)}</p>` : ""}
      ${i.policy ? `<details class="bk-policy"><summary>Booking policy</summary><p>${esc(i.policy).replace(/\n/g, "<br>")}</p></details>` : ""}`);
    bind();
  }

  function bind() {
    bindCommon();
    root.querySelectorAll("[data-table]").forEach((b) => b.addEventListener("click", () => { st.table = b.dataset.table; st.time = ""; render(); }));
    root.querySelectorAll("[data-day]").forEach((b) => b.addEventListener("click", () => { st.day = b.dataset.day; st.time = ""; render(); }));
    root.querySelectorAll("[data-time]").forEach((b) => b.addEventListener("click", () => { st.time = b.dataset.time; draw(); }));
    root.querySelectorAll("[data-len]").forEach((b) => b.addEventListener("click", () => { st.blocks += Number(b.dataset.len); draw(); }));
    root.querySelector('[data-act="book"]')?.addEventListener("click", async (ev) => {
      const btn = ev.currentTarget;
      const err = root.querySelector("[data-err]");
      if (st.busy) return;
      st.busy = true; btn.disabled = true; btn.textContent = "Booking…";
      try {
        const r = await call("/bookings", { method: "POST", body: JSON.stringify({ table: st.table, start: `${st.day}T${st.time}`, minutes: st.blocks * 30 }) });
        st.busy = false;
        confirmed(r.booking);
      } catch (e) {
        st.busy = false;
        if (lostSession(e)) return;
        if (e.status === 409) { const msg = e.message; await render(); const e2 = root.querySelector("[data-err]"); if (e2) { e2.hidden = false; e2.textContent = msg; } else { const p = document.createElement("p"); p.className = "bk-error"; p.textContent = msg; root.querySelector(".bk-card")?.appendChild(p); } return; }
        btn.disabled = false; btn.textContent = "Book bar table";
        err.hidden = false; err.textContent = e.message;
      }
    });
  }

  function confirmed(b) {
    const m = st.info.member || {};
    card(`<p class="bk-ok">You're booked in.${m.email ? ` A confirmation email is on its way to ${esc(m.email)}.` : ""}</p>
      <h2>Booking confirmed</h2>
      <dl class="bk-summary">
        <div><dt>Table</dt><dd>${esc(b.table)}</dd></div>
        <div><dt>When</dt><dd>${esc(dayLong(b.day))}, ${esc(b.startTime)}–${esc(b.endTime)} (${esc(len(b.minutes))})</dd></div>
        ${b.price ? `<div><dt>Price</dt><dd>${esc(b.price)}</dd></div>` : ""}
      </dl>
      <p class="muted">It's also in My bookings in the <a href="https://app.cuesense.co.uk" rel="noopener">Cue Sense app</a>, where you can move or cancel it.</p>
      <div class="btns"><button type="button" class="btn btn-ghost" data-act="again">Book another bar table</button><button type="button" class="bk-link" data-act="out">Sign out</button></div>`);
    bindCommon();
    root.querySelector('[data-act="again"]')?.addEventListener("click", async () => {
      try { st.info = await call(""); pick(); } catch (e) { if (!lostSession(e)) unavailable(); }
    });
    root.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  start();
}
