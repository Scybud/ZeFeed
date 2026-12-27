import { checkZeFeedAccess, checkZeFeedPromotions } from "../age-gate.js";

// Spotlight products live in the Scybud project, one source of truth.
const SCYBUD_SUPABASE_URL = "https://bujgkxwnskdewpaxmupa.supabase.co";
const SCYBUD_PUBLISHABLE_KEY = "sb_publishable_YZV23zdfvsUwkx2GZVLCPA_Wd3ifzEb";

const widget = document.querySelector(".spotlightWidget");
const deck = widget?.querySelector(".spotDeck");
const dotBox = widget?.querySelector(".spotDots");

let cards = [];
let dots = [];
let index = 0;
let startX = null;
let swiped = false;

// Fetch active products from the Scybud project, priority first
async function loadProducts() {
  if (SCYBUD_PUBLISHABLE_KEY === "PASTE_SCYBUD_PUBLISHABLE_KEY") {
    console.error(
      "Spotlight: paste the Scybud publishable key in spotlight.js",
    );
    return [];
  }
  const columns =
    "name,logo_url,title,description,cta_text,cta_url,features,priority,accent";
  const url = `${SCYBUD_SUPABASE_URL}/rest/v1/first_party_products?active=eq.true&order=priority.asc.nullslast,created_at.asc&select=${columns}`;
  try {
    const res = await fetch(url, {
      headers: {
        apikey: SCYBUD_PUBLISHABLE_KEY,
        Authorization: `Bearer ${SCYBUD_PUBLISHABLE_KEY}`,
      },
    });
    if (!res.ok) {
      console.error("Spotlight fetch failed:", res.status);
      return [];
    }
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error("Spotlight fetch failed:", error);
    return [];
  }
}

// Create an element with a class and text
function el(tag, className, text = "") {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

// Build one product card
function createCard(p) {
  const card = el("article", "spotCard");
  if (p.accent && CSS.supports("color", p.accent))
    card.style.setProperty("--accent", p.accent);

  const head = el("div", "spotHead");
  if (p.logo_url) {
    const logo = el("img", "spotLogo");
    if (/^https:\/\//.test(p.logo_url)) logo.src = p.logo_url;
    logo.alt = "";
    logo.draggable = false;
    head.append(logo);
  }
  head.append(el("h2", "spotName", p.name ?? ""));

  const chips = el("ul", "spotChips");
  const features = Array.isArray(p.features) ? p.features : [];
  const labels = features
    .map((f) => (typeof f === "string" ? f : (f?.label ?? f?.name ?? "")))
    .filter(Boolean);
  chips.append(...labels.map((f) => el("li", "", f)));

  const cta = el("a", "spotCta", p.cta_text ?? "Learn more");
  cta.href = /^https:\/\//.test(p.cta_url ?? "") ? p.cta_url : "#";
  cta.target = "_blank";
  cta.rel = "noopener";
  cta.draggable = false;

  card.append(
    head,
    el("h3", "spotTitle", p.title ?? ""),
    el("p", "spotDesc", p.description ?? ""),
    chips,
    cta,
  );
  return card;
}

// Move cards to their place in the deck
function show(next) {
  const previous = cards[index];
  index = (next + cards.length) % cards.length;

  cards.forEach((card, n) => {
    const pos = (n - index + cards.length) % cards.length;
    card.dataset.pos = Math.min(pos, 3);
    card.inert = pos !== 0;
    card.classList.toggle("out", card === previous && pos !== 0);
    if (dots[n]) dots[n].ariaCurrent = pos === 0;
  });
}

// Rotation, swipe and click handling
function bindEvents() {
  deck.addEventListener("animationend", (e) => {
    if (e.animationName === "spotFill") show(index + 1);
    if (e.animationName === "spotOut") e.target.classList.remove("out");
  });

  deck.addEventListener("pointerdown", (e) => {
    startX = e.clientX;
    swiped = false;
  });
  deck.addEventListener("pointercancel", () => (startX = null));
  deck.addEventListener("pointerup", (e) => {
    const moved = startX === null ? 0 : e.clientX - startX;
    startX = null;
    if (Math.abs(moved) <= 50 || cards.length < 2) return;
    swiped = true;
    show(index + (moved < 0 ? 1 : -1));
  });

  // Stop a swipe from opening the link
  deck.addEventListener(
    "click",
    (e) => {
      if (swiped) e.preventDefault();
      swiped = false;
    },
    true,
  );
}

async function initSpotlight() {
  if (!deck || !dotBox) return;
  if ((await checkZeFeedAccess()) !== "allowed") return;
  if (!(await checkZeFeedPromotions())) return;

  const products = await loadProducts();
  if (!products.length) return;

  cards = products.map(createCard);
  deck.append(...cards);

  if (cards.length > 1) {
    dots = products.map((p, n) => {
      const dot = el("button", "spotDot");
      dot.type = "button";
      dot.ariaLabel = `Show ${p.name}`;
      dot.onclick = () => show(n);
      return dot;
    });
    dotBox.append(...dots);
    deck.classList.add("rotates");
  }

  bindEvents();
  widget.hidden = false;
  show(0);
}

initSpotlight();
