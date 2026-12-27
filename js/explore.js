import { fetchArticles } from "./data/fetch.js";
import { renderNewsArticles } from "./render/renderArticles.js";
import { buildFeedBlocks } from "./render/feedBlocks.js";
import { checkZeFeedAccess, showZeFeedBlocked } from "./age-gate.js";

window.addEventListener("DOMContentLoaded", async () => {
  // Age check before any content loads.
  const accessResult = await checkZeFeedAccess();
  if (accessResult !== "allowed") {
    showZeFeedBlocked(accessResult);
    return;
  }

  const { data: articles } = await fetchArticles();
  renderNewsArticles(articles);
});
