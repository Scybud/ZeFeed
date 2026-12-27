import { toggleHistoryView } from "./utils/toggle.js";
import { fetchHistories } from "./data/fetch.js";
import { initHistories } from "./render/renderHistory.js";
import { shuffleArray } from "./utils/shuffleData.js";
import { checkZeFeedAccess, showZeFeedBlocked } from "./age-gate.js";

window.addEventListener("DOMContentLoaded", async () => {
  // Age check before any content loads.
  const accessResult = await checkZeFeedAccess();
  if (accessResult !== "allowed") {
    showZeFeedBlocked(accessResult);
    return;
  }

  const { data, error } = await fetchHistories();

  if (error) {
    console.error(error);
  } else {
    const shuffledData = shuffleArray(data);

    initHistories(shuffledData);
  }

  toggleHistoryView();
});
