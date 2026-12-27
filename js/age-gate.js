// ZeFeed copy. Age gate for ZeFeed access and analytics.
import { supabase } from "./supabase.js";
const ZEFEED_AGE_ENDPOINT =
  "https://bujgkxwnskdewpaxmupa.supabase.co/functions/v1/age-consent";
const ZEFEED_AGE_BAND_KEY = "scybud_age_band";
const ZEFEED_AGE_PENDING_KEY = "zefeed_age_consent_pending";

function zefeedAgeStyles() {
  if (document.getElementById("zefeedAgeStyles")) return;
  const style = document.createElement("style");
  style.id = "zefeedAgeStyles";
  style.textContent = `
    .zefeed-age-overlay{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;padding:1rem;background:rgb(0 0 0 / 0.55)}
    .zefeed-age-overlay.blocked{background:#000;align-items:start;overflow-y:auto}
    .zefeed-safe{width:min(42rem,100%);margin:2rem auto;display:grid;gap:1rem}
    .zefeed-safe-card{padding:1.5rem;border-radius:var(--radius-lg,16px);background:var(--card-bg,#111);border:1px solid var(--border-primary,#333);color:var(--text-primary,#fff)}
    .zefeed-safe-card h2,.zefeed-safe-card h3{margin:0 0 var(--space-sm,8px)}
    .zefeed-safe-card p{color:var(--muted,#aaa)}
    .zefeed-safe-meta{font-size:0.85rem;color:var(--primary,#358cff)}
    .zefeed-safe-products{display:grid;gap:0.5rem;margin-top:1rem}
    .zefeed-safe-products a{display:block;padding:0.75rem 1rem;border:1px solid var(--border-primary,#333);border-radius:var(--radius-md,12px);color:inherit;text-decoration:none}
    .zefeed-safe-products a:hover{border-color:var(--primary,#358cff)}
    .zefeed-safe-products span{display:block;color:var(--muted,#aaa);font-size:0.9rem}
    .zefeed-age-card{width:min(26rem,100%);padding:1.5rem;border-radius:var(--radius-lg,16px);background:var(--card-bg,#111);border:1px solid var(--border-primary,#333);color:var(--text-primary,#fff);font:inherit}
    .zefeed-age-card h2{margin:0 0 var(--space-sm,8px)}
    .zefeed-age-card p{color:var(--muted,#aaa)}
    .zefeed-age-card input{width:100%;box-sizing:border-box;padding:0.75rem 1rem;margin-bottom:0.5rem;border:1px solid var(--border-primary,#333);border-radius:var(--radius-md,12px);background:transparent;color:inherit;font:inherit}
    .zefeed-age-options{display:grid;gap:0.5rem;margin-top:1rem}
    .zefeed-age-options button{padding:0.75rem 1rem;border:1px solid var(--border-primary,#333);border-radius:var(--radius-md,12px);background:transparent;color:inherit;font:inherit;cursor:pointer}
    .zefeed-age-options button:hover{border-color:var(--primary,#358cff)}`;
  document.head.appendChild(style);
}

export function zefeedAgeBand() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(ZEFEED_AGE_BAND_KEY) || "null",
    );
    if (!saved || !saved.band) return null;
    const days = (Date.now() - saved.at) / 86400000;
    if (saved.band === "under_13" && days > 30) return null;
    if ((saved.band === "13_15" || saved.band === "16_17") && days > 365)
      return null;
    return saved.band;
  } catch {
    return null;
  }
}

function zefeedSaveBand(band) {
  localStorage.setItem(
    ZEFEED_AGE_BAND_KEY,
    JSON.stringify({ band, at: Date.now() }),
  );
}

function zefeedAskBand(purpose) {
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "zefeed-age-overlay";
    zefeedAgeStyles();
    overlay.innerHTML = `
      <div class="zefeed-age-card" role="dialog" aria-modal="true" aria-label="Your age">
        <h2>How old are you?</h2>
        <p>${purpose === "access" ? "ZeFeed is not directed at children. We ask before you use it." : "We ask before turning on analytics. ZeFeed works without it."}</p>
        <div class="zefeed-age-options">
          <button type="button" data-band="under_13">Under 13</button>
          <button type="button" data-band="13_15">13 to 15</button>
          <button type="button" data-band="16_17">16 or 17</button>
          <button type="button" data-band="18_plus">18 or older</button>
        </div>
      </div>`;
    overlay.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-band]");
      if (!btn) return;
      zefeedSaveBand(btn.dataset.band);
      overlay.remove();
      resolve(btn.dataset.band);
    });
    document.body.appendChild(overlay);
  });
}

function zefeedAskGuardian(purpose) {
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "zefeed-age-overlay";
    zefeedAgeStyles();
    overlay.innerHTML = `
      <div class="zefeed-age-card" role="dialog" aria-modal="true" aria-label="Parent or guardian consent">
        <h2>Parent or guardian consent</h2>
        <p>${purpose === "access" ? "A parent or guardian must agree before you use ZeFeed." : "Analytics stays off until a parent or guardian agrees."} Enter your email and theirs, and we will send them a confirmation link.</p>
        <input type="email" id="zefeedAgeSubjectEmail" placeholder="Your email" autocomplete="email">
        <input type="email" id="zefeedAgeGuardianEmail" placeholder="Parent or guardian email" autocomplete="email">
        <div class="zefeed-age-options">
          <button type="button" id="zefeedAgeSend">Send confirmation email</button>
          <button type="button" id="zefeedAgeCancel">Keep them off</button>
        </div>
      </div>`;
    const close = (value) => {
      overlay.remove();
      resolve(value);
    };
    overlay.querySelector("#zefeedAgeSend").addEventListener("click", () => {
      close({
        subject: overlay.querySelector("#zefeedAgeSubjectEmail").value.trim(),
        guardian: overlay.querySelector("#zefeedAgeGuardianEmail").value.trim(),
      });
    });
    overlay.querySelector("#zefeedAgeCancel").textContent =
      purpose === "access" ? "Cancel" : "Keep them off";
    overlay
      .querySelector("#zefeedAgeCancel")
      .addEventListener("click", () => close(null));
    document.body.appendChild(overlay);
    overlay.querySelector("#zefeedAgeSubjectEmail").focus();
  });
}

async function zefeedAgePost(body) {
  try {
    const res = await fetch(ZEFEED_AGE_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return await res.json();
  } catch {
    return { error: "Network error." };
  }
}

function zefeedValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// Only the consent id is stored, never an email.
function zefeedPending() {
  try {
    const pending = JSON.parse(
      localStorage.getItem(ZEFEED_AGE_PENDING_KEY) || "null",
    );
    if (!pending || !pending.id) {
      if (pending) localStorage.removeItem(ZEFEED_AGE_PENDING_KEY);
      return null;
    }
    const clean = pending.confirmed
      ? { id: pending.id, confirmed: true }
      : { id: pending.id };
    if (pending.email)
      localStorage.setItem(ZEFEED_AGE_PENDING_KEY, JSON.stringify(clean));
    return clean;
  } catch {
    return null;
  }
}

// Call before using ZeFeed or loading analytics.
// Returns "allowed", "blocked", "waiting", "cancelled", "invalid", "same" or "failed".
export async function checkZeFeedAge(purpose = "analytics") {
  const band = zefeedAgeBand();
  if (band === "16_17" || band === "18_plus") return "allowed";
  if (band === "under_13") return "blocked";

  const pending = zefeedPending();
  if (pending) {
    const data = await zefeedAgePost({ action: "status", id: pending.id });
    if (data.status === "confirmed") {
      localStorage.setItem(
        ZEFEED_AGE_PENDING_KEY,
        JSON.stringify({ id: pending.id, confirmed: true }),
      );
      return "allowed";
    }
    if (data.status === "pending") return "waiting";
    if (data.error) return "failed";
    localStorage.removeItem(ZEFEED_AGE_PENDING_KEY);
  }

  const askedBand = band || (await zefeedAskBand(purpose));
  if (askedBand === "under_13") return "blocked";
  if (askedBand === "16_17" || askedBand === "18_plus") return "allowed";

  const answer = await zefeedAskGuardian(purpose);
  if (!answer) return "cancelled";
  if (!zefeedValidEmail(answer.subject) || !zefeedValidEmail(answer.guardian))
    return "invalid";
  if (answer.guardian.toLowerCase() === answer.subject.toLowerCase())
    return "same";

  const data = await zefeedAgePost({
    action: "request",
    product: "zefeed",
    purpose,
    ageBand: askedBand,
    subjectEmail: answer.subject,
    guardianEmail: answer.guardian,
  });
  if (!data.id) return "failed";
  localStorage.setItem(ZEFEED_AGE_PENDING_KEY, JSON.stringify({ id: data.id }));
  return "waiting";
}

// No prompt. Only a known under 16 without guardian consent is hidden.
export async function checkZeFeedPromotions() {
  const band = zefeedAgeBand();
  if (band === "under_13") return false;
  if (band !== "13_15") return true;
  const pending = zefeedPending();
  if (!pending) return false;
  const data = await zefeedAgePost({ action: "status", id: pending.id });
  if (data.status !== "confirmed") return false;
  localStorage.setItem(
    ZEFEED_AGE_PENDING_KEY,
    JSON.stringify({ id: pending.id, confirmed: true }),
  );
  return true;
}

// Whole feed gate. Under 13 blocked, 13 to 15 guardian first, 16 plus open.
// Shared promise, so every script waits on the same single age ask.
let zefeedAccessPromise = null;
export function checkZeFeedAccess() {
  zefeedAccessPromise ??= checkZeFeedAge("access");
  return zefeedAccessPromise;
}

// Products a younger user may use with a parent or guardian, no account.
const ZEFEED_SAFE_PRODUCTS = [
  {
    name: "InkHue",
    note: "Handwritten notebooks on this device, no account needed",
    url: "https://inkhue.loghue.com",
  },
  {
    name: "ScyLearn",
    note: "Learn how the web and code work",
    url: "https://learn.scybud.com",
  },
  {
    name: "DakAt",
    note: "Dark mode for websites, settings stay in the browser",
    url: "https://dakat.scybud.com",
  },
];

// Opaque safe page so the feed behind it cannot be read.
export async function showZeFeedBlocked(result) {
  if (document.getElementById("zefeedAgeBlocked")) return;
  const overlay = document.createElement("div");
  overlay.id = "zefeedAgeBlocked";
  overlay.className = "zefeed-age-overlay blocked";
  zefeedAgeStyles();
  const waiting = result === "waiting";
  overlay.innerHTML = `
    <div class="zefeed-safe">
      <div class="zefeed-safe-card" role="dialog" aria-modal="true" aria-label="Age check">
        <h2>${result === "blocked" ? "ZeFeed is not for under 13" : waiting ? "Waiting for parent or guardian" : "Parent or guardian consent needed"}</h2>
        <p>${
          result === "blocked"
            ? "ZeFeed news is not directed at children. You can read tech history below and use these Scybud products with a parent or guardian."
            : waiting
              ? "We sent a confirmation link to your parent or guardian. After they confirm, reload this page and the feed opens. Until then, tech history and these products are open."
              : "ZeFeed can only be used under 16 with parent or guardian consent. Until then, tech history and these products are open."
        }</p>
        ${result === "blocked" ? "" : '<div class="zefeed-age-options"><button type="button" id="zefeedAgeRetry">Try again</button></div>'}
      </div>
      <div class="zefeed-safe-card">
        <p class="zefeed-safe-meta" id="zefeedHistoryMeta">Tech history</p>
        <h3 id="zefeedHistoryTitle">Loading</h3>
        <p id="zefeedHistoryFact"></p>
        <div class="zefeed-age-options"><button type="button" id="zefeedHistoryNext">Next history</button></div>
      </div>
      <div class="zefeed-safe-card">
        <h3>Scybud products for you</h3>
        <p>Use these with a parent or guardian. No account needed.</p>
        <div class="zefeed-safe-products" id="zefeedSafeProducts"></div>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  overlay
    .querySelector("#zefeedAgeRetry")
    ?.addEventListener("click", () => location.reload());

  const productBox = overlay.querySelector("#zefeedSafeProducts");
  for (const product of ZEFEED_SAFE_PRODUCTS) {
    const link = document.createElement("a");
    link.href = product.url;
    link.textContent = product.name;
    const note = document.createElement("span");
    note.textContent = product.note;
    link.appendChild(note);
    productBox.appendChild(link);
  }

  const title = overlay.querySelector("#zefeedHistoryTitle");
  const fact = overlay.querySelector("#zefeedHistoryFact");
  const meta = overlay.querySelector("#zefeedHistoryMeta");
  const { data, error } = await supabase
    .from("tech_history_cards")
    .select("title, fact, category, year")
    .limit(50);
  const histories = !error && Array.isArray(data) ? data : [];
  if (!histories.length) {
    title.textContent = "No tech history right now";
    return;
  }
  let index = Math.floor(Math.random() * histories.length);
  const showHistory = () => {
    const item = histories[index];
    title.textContent = item.title ?? "";
    fact.textContent = item.fact ?? "";
    meta.textContent =
      [item.category, item.year].filter(Boolean).join(" · ") || "Tech history";
  };
  showHistory();
  overlay.querySelector("#zefeedHistoryNext").addEventListener("click", () => {
    index = (index + 1) % histories.length;
    showHistory();
  });
}
