import { formatTimeAgo } from "../utils/time.js";

export function createAIRail(news) {
  const rail = document.createElement("section");
  rail.classList.add("aiNewsRail");

  rail.innerHTML = `
    <div class="railTop">
      <h2>Trending in AI</h2>
      <div class="railControls">
        <button class="railBtn prevBtn">
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
  <path d="M15 6L9 12L15 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
</button>
        <button class="railBtn nextBtn">
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
  <path d="M9 6L15 12L9 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
</svg></button>
      </div>
    </div>
    <div class="railTrack"></div>
  `;

  const track = rail.querySelector(".railTrack");

  news.forEach((item) => {
    const card = document.createElement("article");
    card.classList.add("railCard");

    card.innerHTML = `
      <div class="summaryTop">
        <span class="source">${item.source}</span>
        <span class="dot">•</span>
        <span class="time">${formatTimeAgo(item.published_at)}</span>
      </div>

      <h3 class="headline">${item.title}</h3>

      <p class="summary">${item.summary?.slice(0, 120) || "No summary available."}</p>

      <a href="${item.url}" class="sourceUrl" target="_blank" rel="noopener">
        Read on ${item.source} <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
  <path d="M9 6L15 12L9 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
      </a>
    `;

    track.appendChild(card);
  });

  const scrollAmount = 400;

  rail.querySelector(".prevBtn").addEventListener("click", () => {
    track.scrollBy({ left: -scrollAmount, behavior: "smooth" });
  });

  rail.querySelector(".nextBtn").addEventListener("click", () => {
    track.scrollBy({ left: scrollAmount, behavior: "smooth" });
  });

  return rail;
}
