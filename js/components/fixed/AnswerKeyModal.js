/**
 * Play2Learn Platform — Fixed Component: AnswerKeyModal
 * Dynamically generates the Teacher Answer Key from any loaded asset's quests.
 */

(function () {
  function renderQuestAnswers(quest, esc) {
    const d = quest.data;
    switch (quest.type) {
      case "flashcards": {
        const cards = Array.isArray(d) ? d : [];
        return `
          <div class="answer-section">
            <h4>${esc(quest.icon)} ${esc(quest.title)} (${cards.length} words)</h4>
            <ol>
              ${cards
                .map(
                  (c) =>
                    `<li><strong>${esc(c.word)}</strong> ${c.ipa ? `<span style="color:var(--muted);">${esc(c.ipa)}</span>` : ""} — ${esc(c.enDef)}</li>`
                )
                .join("")}
            </ol>
          </div>
        `;
      }

      case "definition_match": {
        const items = Array.isArray(d) ? d : [];
        return `
          <div class="answer-section">
            <h4>${esc(quest.icon)} ${esc(quest.title)}</h4>
            <ol>
              ${items
                .map(
                  (item) =>
                    `<li><strong>${esc(item.answer)}</strong>${item.isExample ? " (example)" : ""} — <span style="color:var(--muted);">${esc(item.clue)}</span></li>`
                )
                .join("")}
            </ol>
          </div>
        `;
      }

      case "bug_hunter": {
        const items = Array.isArray(d) ? d : [];
        return `
          <div class="answer-section">
            <h4>${esc(quest.icon)} ${esc(quest.title)}</h4>
            <ol>
              ${items
                .map((item) => {
                  if (!item.hasMistake) return `<li><strong>✓ Correct</strong></li>`;
                  return `<li><s>${esc(item.wrongWord)}</s> → <strong>${esc(item.correctWord)}</strong>${item.isExample ? " (example)" : ""}</li>`;
                })
                .join("")}
            </ol>
          </div>
        `;
      }

      case "cloze_passage": {
        const blanks = (d && Array.isArray(d.segments) ? d.segments : []).filter(
          (s) => s && s.blankId !== undefined
        );
        const extra = (d && Array.isArray(d.extraWords) && d.extraWords.length)
          ? ` (Extra words: ${d.extraWords.map(esc).join(", ")})`
          : "";
        return `
          <div class="answer-section">
            <h4>${esc(quest.icon)} ${esc(quest.title)}${extra}</h4>
            <ol>
              ${blanks
                .map(
                  (b) =>
                    `<li><strong>${esc(b.capitalize ? b.answer.charAt(0).toUpperCase() + b.answer.slice(1) : b.answer)}</strong>${b.isExample ? " (example)" : ""}</li>`
                )
                .join("")}
            </ol>
          </div>
        `;
      }

      case "sentence_scramble": {
        const items = Array.isArray(d) ? d : [];
        return `
          <div class="answer-section">
            <h4>${esc(quest.icon)} ${esc(quest.title)}</h4>
            <ol>
              ${items
                .map(
                  (item) =>
                    `<li><strong>${esc(item.displaySentence)}</strong>${item.isExample ? " (example)" : ""}</li>`
                )
                .join("")}
            </ol>
          </div>
        `;
      }

      case "category_sort": {
        const buckets = (d && Array.isArray(d.buckets) ? d.buckets : []);
        const words = (d && Array.isArray(d.words) ? d.words : []);
        return `
          <div class="answer-section">
            <h4>${esc(quest.icon)} ${esc(quest.title)}</h4>
            <ol>
              ${buckets
                .map((b) => {
                  const matched = words.filter((w) => w.bucket === b.id);
                  const wordList = matched
                    .map((w) =>
                      Array.isArray(w.parts) && w.parts.length === 3
                        ? `${esc(w.parts[0])}<u>${esc(w.parts[1])}</u>${esc(w.parts[2])}`
                        : esc(w.word)
                    )
                    .join(", ");
                  return `<li><strong>${esc(b.ipa || b.label || b.id)}</strong>: ${wordList || "—"}</li>`;
                })
                .join("")}
            </ol>
          </div>
        `;
      }

      case "dialogue": {
        const blanks = [];
        (d && Array.isArray(d.lines) ? d.lines : []).forEach((line) => {
          (line.segments || []).forEach((seg) => {
            if (seg && seg.blankId !== undefined) blanks.push(seg);
          });
        });
        return `
          <div class="answer-section">
            <h4>${esc(quest.icon)} ${esc(quest.title)}</h4>
            <ol>
              ${blanks
                .map(
                  (b) =>
                    `<li><strong>${esc(b.answer)}</strong>${b.isExample ? " (example)" : ""}</li>`
                )
                .join("")}
            </ol>
          </div>
        `;
      }

      case "boss_blitz": {
        if (d && Array.isArray(d.items) && d.items.length > 0) {
          return `
            <div class="answer-section">
              <h4>${esc(quest.icon)} ${esc(quest.title)}</h4>
              <ol>
                ${d.items
                  .map((item) => `<li>${esc(item.prompt)} → <strong>${esc(item.answer)}</strong></li>`)
                  .join("")}
              </ol>
            </div>
          `;
        }
        return `
          <div class="answer-section">
            <h4>${esc(quest.icon)} ${esc(quest.title)}</h4>
            <p style="margin:0;color:var(--ink-soft);font-size:0.9rem;">
              Auto-generated mixed showdown pulling questions from the other activities in this lesson.
            </p>
          </div>
        `;
      }

      default:
        return "";
    }
  }

  window.P2L_ANSWER_KEY = {
    render(ctx) {
      const { esc } = window.P2L_UTILS;
      const { asset } = ctx;
      return `
        <div class="modal-backdrop" data-action="close-modal-backdrop">
          <div class="modal-card" role="dialog" aria-modal="true" aria-label="Teacher Answer Key">
            <div class="modal-head">
              <h3>🔑 Answer Key — ${esc(asset.meta.title)}</h3>
              <button class="btn btn-ghost btn-sm" data-action="close-modal">Close ✕</button>
            </div>
            ${asset.quests.map((q) => renderQuestAnswers(q, esc)).join("")}
          </div>
        </div>
      `;
    }
  };
})();
