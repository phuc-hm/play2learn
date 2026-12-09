/**
 * Play2Learn Platform — Custom Quest: Flashcards ("flashcards")
 */

(function () {
  window.P2L_QUESTS = window.P2L_QUESTS || {};

  window.P2L_QUESTS.flashcards = {
    init() {
      return { filter: "all", flipped: {} };
    },

    render(quest, ss, ctx) {
      const { esc, capitalizeFirst, getNextQuestInfo } = window.P2L_UTILS;
      const { state, asset } = ctx;
      const cards = Array.isArray(quest.data) ? quest.data : [];

      const categories = [];
      const counts = {};
      cards.forEach((c) => {
        if (c.category) {
          counts[c.category] = (counts[c.category] || 0) + 1;
          if (!categories.includes(c.category)) categories.push(c.category);
        }
      });

      const list = cards.filter((c) => ss.filter === "all" || c.category === ss.filter);
      const nextInfo = getNextQuestInfo(quest, asset);

      return `
        <section class="stage-shell">
          <div class="stage-topbar">
            <div class="stage-title-group">
              <span class="stage-icon">${esc(quest.icon)}</span>
              <div>
                <h2>${esc(quest.title)}</h2>
                <p>${esc(quest.desc || "Click any card to flip between word, pronunciation, definition, and example sentence.")}</p>
              </div>
            </div>
            <button class="btn btn-primary btn-sm" data-action="${nextInfo.nextStage === "home" ? "go-home" : "open-stage"}" data-stage="${esc(nextInfo.nextStage)}">
              ${esc(nextInfo.nextLabel)}
            </button>
          </div>

          ${
            categories.length > 1
              ? `
              <div class="filter-row">
                <button class="btn btn-sm ${ss.filter === "all" ? "btn-primary" : "btn-ghost"}" data-action="fc-filter" data-filter="all">
                  All Words (${cards.length})
                </button>
                ${categories
                  .map(
                    (cat) => `
                  <button class="btn btn-sm ${ss.filter === cat ? "btn-primary" : "btn-ghost"}" data-action="fc-filter" data-filter="${esc(cat)}">
                    ${esc(capitalizeFirst(cat))} (${counts[cat]})
                  </button>
                `
                  )
                  .join("")}
              </div>
            `
              : ""
          }

          <div class="flashcard-grid">
            ${list
              .map((card, idx) => {
                const cardId = card.id || card.word || String(idx);
                const isFlipped = Boolean(ss.flipped[cardId]);
                const isLearned = state.learnedCards.includes(cardId);
                return `
                  <div class="flashcard ${isFlipped ? "flipped" : ""}" data-action="fc-flip" data-id="${esc(cardId)}">
                    <div class="flashcard-inner">
                      <div class="flashcard-face front">
                        ${isLearned ? `<span class="fc-learned-badge">✓ Mastered</span>` : ""}
                        <div class="fc-emoji">${esc(card.icon || "📘")}</div>
                        <div>
                          <div class="fc-word">${esc(card.word)}</div>
                          ${card.ipa ? `<div class="fc-ipa">${esc(card.ipa)}</div>` : ""}
                        </div>
                        <div style="display:flex;gap:8px;align-items:center;">
                          <button class="speak-btn" data-action="speak" data-text="${esc(card.word)}">🔊 Listen</button>
                          <span style="font-size:0.78rem;color:var(--muted);font-weight:700;">Click to flip</span>
                        </div>
                      </div>
                      <div class="flashcard-face back">
                        <div class="fc-def">${esc(card.enDef)}</div>
                        ${card.example ? `<div class="fc-example">"${esc(card.example)}"</div>` : ""}
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                          ${
                            card.example
                              ? `<button class="speak-btn" style="padding:5px 10px;font-size:0.8rem;" data-action="speak" data-text="${esc(card.example)}">🔊 Example</button>`
                              : `<span></span>`
                          }
                          <button class="btn btn-sm ${isLearned ? "btn-primary" : "btn-ghost"}" style="white-space:nowrap;padding:5px 10px;font-size:0.8rem;" data-action="fc-learn" data-id="${esc(cardId)}">
                            ${isLearned ? "✓ Mastered" : "+ Master"}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                `;
              })
              .join("")}
          </div>
        </section>
      `;
    },

    handleAction(action, target, quest, ss, ctx) {
      const { state } = ctx;
      switch (action) {
        case "fc-filter":
          window.SoundFX.click();
          ss.filter = target.dataset.filter;
          ctx.render();
          return true;
        case "fc-flip":
          window.SoundFX.click();
          ss.flipped[target.dataset.id] = !ss.flipped[target.dataset.id];
          ctx.render();
          return true;
        case "fc-learn": {
          window.SoundFX.click();
          const id = target.dataset.id;
          const idx = state.learnedCards.indexOf(id);
          if (idx >= 0) state.learnedCards.splice(idx, 1);
          else state.learnedCards.push(id);
          ctx.persist();
          ctx.render();
          return true;
        }
        default:
          return false;
      }
    }
  };
})();
