import { supabase } from "../supabase.js";

const widget = document.querySelector(".spotlightWidget");
const deck = widget?.querySelector(".spotDeck");
const dotBox = widget?.querySelector(".spotDots");

let cards = [];
let dots = [];
let index = 0;
let startX = null;
let swiped = false;

// Fetch active products
async function loadProducts() {
  const { data, error } = await supabase
    .from("spotlight_products")
    .select("*")
    .eq("active", true);

  if (error) console.error("Supabase error:", error);
  return data ?? [];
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
  if (p.accent && CSS.supports("color", p.accent)) card.style.setProperty("--accent", p.accent);

  const head = el("div", "spotHead");
  if (p.logo_url) {
    const logo = el("img", "spotLogo");
    logo.src = p.logo_url;
    logo.alt = "";
    logo.draggable = false;
    head.append(logo);
  }
  head.append(el("h2", "spotName", p.name ?? ""));

  const chips = el("ul", "spotChips");
  const features = Array.isArray(p.features) ? p.features : [];
  chips.append(...features.map((f) => el("li", "", f)));

  const cta = el("a", "spotCta", p.cta_text ?? "Learn more");
  cta.href = p.cta_url ?? "#";
  cta.target = "_blank";
  cta.rel = "noopener";
  cta.draggable = false;

  card.append(head, el("h3", "spotTitle", p.title ?? ""), el("p", "spotDesc", p.description ?? ""), chips, cta);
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
  deck.addEventListener("click", (e) => {
    if (swiped) e.preventDefault();
    swiped = false;
  }, true);
}

async function initSpotlight() {
  if (!deck || !dotBox) return;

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