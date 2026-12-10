/**
 * Play2Learn Platform — Shared Utilities
 */

(function () {
  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function norm(str) {
    return String(str || "")
      .trim()
      .toLowerCase()
      .replace(/[’‘`]/g, "'")
      .replace(/\s+/g, " ");
  }

  function shuffle(arr) {
    const copy = (arr || []).slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function capitalizeFirst(str) {
    return str ? str.charAt(0).toUpperCase() + str.slice(1) : str;
  }

  function starsHTML(count) {
    let out = "";
    for (let i = 1; i <= 3; i++) out += i <= count ? "⭐" : "☆";
    return out;
  }

  function computeStars(correct, total) {
    if (total <= 0) return 3;
    const ratio = correct / total;
    if (ratio >= 0.9) return 3;
    if (ratio >= 0.65) return 2;
    if (ratio > 0) return 1;
    return 0;
  }

  function letterPatternHint(word) {
    return String(word || "")
      .split(" ")
      .map((part) => part[0] + " " + "_ ".repeat(Math.max(0, part.length - 1)).trim())
      .join("   /   ");
  }

  function renderStepDots(total, currentIdx, results) {
    return `
      <div class="step-dots" aria-label="Question progress">
        ${Array.from({ length: total })
          .map((_, i) => {
            let cls = "";
            if (i < results.length) cls = results[i] ? "done-ok" : "done-err";
            else if (i === currentIdx) cls = "current";
            return `<span class="step-dot ${cls}"></span>`;
          })
          .join("")}
      </div>
    `;
  }

  function renderSummary({ title, correct, total, stars, replayStage, nextStage, nextLabel, extraNote, ctx }) {
    const ART = window.P2L_ART;
    const teamSummary =
      ctx && ctx.state.playMode === "team"
        ? `<p style="font-size:1.06rem;color:var(--ink);">
            Live Race Score: <strong style="color:var(--team-a);">${esc(ctx.state.teams.a.name)}: ${ctx.state.teams.a.score}</strong>
            — <strong style="color:var(--team-b);">${esc(ctx.state.teams.b.name)}: ${ctx.state.teams.b.score}</strong>
          </p>`
        : "";

    return `
      <section class="stage-shell">
        <div class="summary-card">
          <div style="display:flex;justify-content:center;gap:16px;margin-bottom:10px;">
            ${
              ctx && ctx.state.playMode === "team"
                ? `${ART.tiger("happy", 64)}${ART.dragon("happy", 64)}`
                : ART.owl("happy", 68)
            }
          </div>
          <h3>${esc(title)}</h3>
          <div class="summary-stars">${starsHTML(stars)}</div>
          <p>
            You scored <strong>${correct} / ${total}</strong> correct!
            ${extraNote ? `<br>${esc(extraNote)}` : ""}
          </p>
          ${teamSummary}
          <div class="summary-actions">
            <button class="btn btn-ghost" data-action="open-stage" data-stage="${esc(replayStage)}">↺ Replay Quest</button>
            ${
              ctx && ctx.state.playMode === "team"
                ? `<button class="btn btn-coral" data-action="open-victory">🏆 Crown Winner</button>`
                : ""
            }
            <button class="btn btn-primary" data-action="${nextStage === "home" ? "go-home" : "open-stage"}" data-stage="${esc(nextStage)}">
              ${esc(nextLabel)}
            </button>
          </div>
        </div>
      </section>
    `;
  }

  function getNextQuestInfo(quest, asset) {
    const quests = (asset && asset.quests) || [];
    const idx = quests.findIndex((q) => q.id === quest.id);
    if (idx >= 0 && idx + 1 < quests.length) {
      const nq = quests[idx + 1];
      return { nextStage: nq.id, nextLabel: `Next: ${nq.short || nq.title} →` };
    }
    return { nextStage: "home", nextLabel: "Back to Lesson Map 🏠" };
  }

  window.P2L_UTILS = {
    esc,
    norm,
    shuffle,
    pickRandom,
    capitalizeFirst,
    starsHTML,
    computeStars,
    letterPatternHint,
    renderStepDots,
    renderSummary,
    getNextQuestInfo
  };
})();
