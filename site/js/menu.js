// Food & Drink page (/menus): keeps the menu live from Cue Sense.
// The page already has the menu as it was at the last deploy (baked in by
// build/build.mjs). This script fetches the current feed when the page opens,
// again when the visitor comes back to the tab, and every 2 minutes while the
// tab is visible, and redraws the menu if it changed. If the feed can't be
// reached, is switched off, or is empty, the baked menu stays as it is.
import { renderMenu, hasMenu, updatedText } from "./menu-render.js";

const box = document.querySelector("[data-menu]");
if (box) {
  const url = box.dataset.menuFeed;
  const note = document.querySelector("[data-menu-updated]");
  const photosEl = document.getElementById("menu-photos");
  const photos = photosEl ? JSON.parse(photosEl.textContent) : {};
  let last = "";
  let busy = false;

  const refresh = async () => {
    if (busy || document.visibilityState === "hidden") return;
    busy = true;
    try {
      const res = await fetch(url, { cache: "no-store", headers: { Accept: "application/json" } });
      if (!res.ok) return;
      const data = await res.json();
      if (!hasMenu(data)) return;
      const sig = JSON.stringify({ items: data.items, offers: data.offers });
      if (sig !== last) {
        box.innerHTML = renderMenu(data, photos);
        last = sig;
      }
      if (note) { note.textContent = updatedText(data); note.hidden = false; }
    } catch {
      // Network or parse error: keep what's on the page.
    } finally {
      busy = false;
    }
  };

  refresh();
  document.addEventListener("visibilitychange", refresh);
  setInterval(refresh, 120000);
}
