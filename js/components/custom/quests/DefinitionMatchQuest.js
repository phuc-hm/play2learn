/**
 * Play2Learn Platform — Custom Quest: Definition Match ("definition_match")
 */

(function () {
  window.P2L_QUESTS = window.P2L_QUESTS || {};

  function getAccepted(item) {
    if (Array.isArray(item.accepted) && item.accepted.length) return item.accepted;
    return [item.answer];
  }

  function submitChoice(val, quest, ss, ctx) {
    if (ss.answered) return;
    const { norm } = window.P2L_UTILS;
    const items = quest.data;
    const q = items[ss.index];
    const ok = getAccepted(q).map(norm).includes(norm(val));

    ss.answered = true;
    ss.lastCorrect = ok;
    ss.selectedChoice = val;
    ss.results.push(ok);
    if (ok) {
      ctx.awardPoints(10, true);
      window.SoundFX.speak(q.answer, { rate: 0.94 });
    } else {
      ctx.recordMiss(true);
    }
    ctx.render();
  }

  function advance(quest, ss, ctx) {
    const items = quest.data;
    window.SoundFX.click();
    if (ss.index + 1 < items.length) {
      ss.index += 1;
      ss.answered = false;
      ss.lastCorrect = null;
      ss.selectedChoice = null;
      ss.typedValue = "";
      ss.showHint = false;
    } else {
      ss.finished = true;
      ss.earnedStars = ctx.recordStageComplete(
        quest.id,
        ss.results.filter(Boolean).length,
        items.length
      );
    }
    ctx.render();
  }

  window.P2L_QUESTS.definition_match = {
    init(quest) {
      const { shuffle } = window.P2L_UTILS;
      const items = Array.isArray(quest.data) ? quest.data : [];
      return {
        index: 0,
        results: [],
        answered: false,
        lastCorrect: null,
        selectedChoice: null,
        typedValue: "",
        showHint: false,
        typingMode: false,
        shuffledOptions: items.map((q) => shuffle(q.options || [])),
        finished: false,
        earnedStars: 0
      };
    },

    render(quest, ss, ctx) {
      const { esc, norm, letterPatternHint, renderStepDots, renderSummary, getNextQuestInfo } =
        window.P2L_UTILS;
      const items = quest.data;

      if (ss.finished) {
        const nextInfo = getNextQuestInfo(quest, ctx.asset);
        return renderSummary({
          title: `${quest.title} Complete!`,
          correct: ss.results.filter(Boolean).length,
          total: items.length,
          stars: ss.earnedStars,
          replayStage: quest.id,
          nextStage: nextInfo.nextStage,
          nextLabel: nextInfo.nextLabel,
          ctx
        });
      }

      const q = items[ss.index];
      const choices = ss.shuffledOptions[ss.index] || [];
      const letters = ["A", "B", "C", "D", "E", "F"];

      return `
        <section class="stage-shell">
          <div class="stage-topbar">
            <div class="stage-title-group">
              <span class="stage-icon">${esc(quest.icon)}</span>
              <div>
                <h2>${esc(quest.title)}</h2>
                <p>${esc(quest.desc || "Read the clues and choose or type the matching term.")}</p>
              </div>
            </div>
            <span class="stage-badge">Item ${ss.index + 1} / ${items.length}</span>
          </div>

          ${renderStepDots(items.length, ss.index, ss.results)}

          <div class="question-box">
            <div class="question-meta">
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                <span class="q-badge">${esc(q.icon || "❓")} Clue #${q.id || ss.index + 1}</span>
                ${q.isExample ? `<span class="q-badge example">✨ Example (${esc(q.answer)})</span>` : ""}
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button class="speak-btn" data-action="speak" data-text="${esc(q.clue)}">🔊 Listen</button>
                ${!ss.answered ? `<button class="btn btn-ghost btn-sm" data-action="dm-hint">💡 Hint</button>` : ""}
                ${
                  !ss.answered
                    ? `<button class="btn btn-ghost btn-sm" data-action="dm-toggle-typing">
                        ${ss.typingMode ? "🎯 Multiple Choice" : "⌨️ Type Answer"}
                      </button>`
                    : ""
                }
              </div>
            </div>

            <div class="clue-text">"${esc(q.clue)}"</div>

            ${
              ss.showHint
                ? `<div class="hint-box">💡 ${q.hint ? `Hint: ${esc(q.hint)} · ` : ""}Letters: <code>${esc(letterPatternHint(q.answer))}</code></div>`
                : ""
            }
          </div>

          ${
            !ss.typingMode
              ? `
              <div class="choice-grid">
                ${choices
                  .map((opt, idx) => {
                    let cls = "";
                    if (ss.answered) {
                      if (norm(opt) === norm(q.answer)) cls = "correct";
                      else if (ss.selectedChoice === opt) cls = "wrong";
                    }
                    return `
                      <button class="choice-btn ${cls}" data-action="dm-choose" data-val="${esc(opt)}" ${ss.answered ? "disabled" : ""}>
                        <span style="display:flex;align-items:center;gap:10px;">
                          <span class="choice-letter">${letters[idx] || idx + 1}</span>
                          <span>${esc(opt)}</span>
                        </span>
                        <span style="display:flex;align-items:center;gap:6px;">
                          ${!ss.answered && idx < 4 ? `<kbd>${idx + 1}</kbd>` : ""}
                          ${ss.answered && norm(opt) === norm(q.answer) ? "✓" : ""}
                        </span>
                      </button>
                    `;
                  })
                  .join("")}
              </div>
            `
              : `
              <form class="typing-row" data-form="dm-type">
                <input
                  type="text"
                  class="text-input"
                  id="dm-input"
                  placeholder="Type the matching word or phrase..."
                  value="${esc(ss.typedValue)}"
                  autocomplete="off"
                  ${ss.answered ? "disabled" : ""}
                />
                <button type="submit" class="btn btn-primary" ${ss.answered ? "disabled" : ""}>Check ✓</button>
              </form>
            `
          }

          ${
            ss.answered
              ? `
              <div class="feedback-banner ${ss.lastCorrect ? "ok" : "err"}">
                <div class="feedback-text">
                  <strong>${ss.lastCorrect ? "🎉 Spot on! Great job!" : `💡 Correct answer: "${esc(q.answer)}"`}</strong>
                  <span>${esc(q.clue)} → <strong>${esc(q.answer)}</strong></span>
                </div>
                <div style="display:flex;gap:8px;align-items:center;">
                  <button class="speak-btn" data-action="speak" data-text="${esc(q.answer)}">🔊 ${esc(q.answer)}</button>
                  <button class="btn btn-primary" data-action="dm-next">
                    ${ss.index + 1 < items.length ? "Next Item →" : "See Results 🏆"}
                  </button>
                </div>
              </div>
            `
              : ""
          }
        </section>
      `;
    },

    afterRender(quest, ss) {
      if (ss.typingMode && !ss.answered) {
        const el = document.getElementById("dm-input");
        if (el) el.focus();
      }
    },

    handleAction(action, target, quest, ss, ctx) {
      switch (action) {
        case "dm-hint":
          window.SoundFX.click();
          ss.showHint = true;
          ctx.render();
          return true;
        case "dm-toggle-typing":
          window.SoundFX.click();
          ss.typingMode = !ss.typingMode;
          ctx.render();
          return true;
        case "dm-choose":
          submitChoice(target.dataset.val, quest, ss, ctx);
          return true;
        case "dm-next":
          advance(quest, ss, ctx);
          return true;
        default:
          return false;
      }
    },

    handleInput(target, quest, ss) {
      if (target.id === "dm-input") {
        ss.typedValue = target.value;
        return true;
      }
      return false;
    },

    handleSubmit(formType, quest, ss, ctx) {
      if (formType === "dm-type") {
        const val = (ss.typedValue || "").trim();
        if (!val) return true;
        submitChoice(val, quest, ss, ctx);
        return true;
      }
      return false;
    },

    handleKey(e, quest, ss, ctx) {
      if (e.key === "Enter" && ss.answered) {
        e.preventDefault();
        advance(quest, ss, ctx);
        return true;
      }
      const num = Number(e.key);
      if (num >= 1 && num <= 4 && !ss.answered && !ss.typingMode) {
        const opt = (ss.shuffledOptions[ss.index] || [])[num - 1];
        if (opt) {
          submitChoice(opt, quest, ss, ctx);
          return true;
        }
      }
      return false;
    }
  };
})();
