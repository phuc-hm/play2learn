/**
 * Play2Learn Platform — Custom Quest: Bug Hunter ("bug_hunter")
 */

(function () {
  window.P2L_QUESTS = window.P2L_QUESTS || {};

  function getAccepted(q) {
    if (Array.isArray(q.accepted) && q.accepted.length) return q.accepted;
    return q.correctWord ? [q.correctWord] : [];
  }

  function decide(choice, quest, ss, ctx) {
    const q = quest.data[ss.index];
    if (choice === "correct") {
      ss.phase = "resolved";
      ss.lastCorrect = !q.hasMistake;
      ss.results.push(!q.hasMistake);
      if (!q.hasMistake) ctx.awardPoints(12, true);
      else ctx.recordMiss(true);
    } else {
      if (q.hasMistake) {
        window.SoundFX.click();
        ss.phase = "pickWord";
        ss.wrongTapNote = "";
      } else {
        ss.phase = "resolved";
        ss.lastCorrect = false;
        ss.results.push(false);
        ctx.recordMiss(true);
      }
    }
    ctx.render();
  }

  function tapWord(idx, quest, ss, ctx) {
    const q = quest.data[ss.index];
    const tokens = q.sentence.trim().split(/\s+/);
    const targetClean = q.wrongWord ? q.wrongWord.trim().replace(/[.,?!;:"'()]/g, "").toLowerCase() : "";
    const clean = (tokens[idx] || "").replace(/[.,?!;:"'()]/g, "").toLowerCase();
    if (targetClean && clean === targetClean) {
      window.SoundFX.correct();
      ss.wrongTapNote = "";
      ss.phase = "fixWord";
      if (!Array.isArray(q.options) || q.options.length === 0) {
        ss.typingMode = true;
      }
    } else {
      window.SoundFX.wrong();
      ss.wrongTapNote = `"${tokens[idx]}" is fine here — try clicking the word that doesn't fit the meaning.`;
    }
    ctx.render();
  }

  function fixWord(val, quest, ss, ctx) {
    const { norm } = window.P2L_UTILS;
    const q = quest.data[ss.index];
    const ok = getAccepted(q).map(norm).includes(norm(val));
    ss.phase = "resolved";
    ss.lastCorrect = ok;
    ss.selectedFix = val;
    ss.results.push(ok);
    if (ok) {
      ctx.awardPoints(15, true);
      window.SoundFX.speak(q.correctWord, { rate: 0.94 });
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
      ss.phase = "decide";
      ss.wrongTapNote = "";
      ss.selectedFix = null;
      ss.typedFix = "";
      ss.showHint = false;
      ss.lastCorrect = null;
      ss.typingMode = false;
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

  window.P2L_QUESTS.bug_hunter = {
    init(quest) {
      const { shuffle } = window.P2L_UTILS;
      const items = Array.isArray(quest.data) ? quest.data : [];
      return {
        index: 0,
        results: [],
        phase: "decide",
        wrongTapNote: "",
        selectedFix: null,
        typedFix: "",
        showHint: false,
        typingMode: false,
        lastCorrect: null,
        shuffledOptions: items.map((q) => shuffle(q.options || [])),
        finished: false,
        earnedStars: 0
      };
    },

    render(quest, ss, ctx) {
      const { esc, renderStepDots, renderSummary, getNextQuestInfo } = window.P2L_UTILS;
      const ART = window.P2L_ART;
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
      const tokens = q.sentence.trim().split(/\s+/);
      const choices = ss.shuffledOptions[ss.index] || [];
      const letters = ["A", "B", "C", "D", "E", "F"];
      const hasChoices = choices.length > 0;

      return `
        <section class="stage-shell">
          <div class="stage-topbar">
            <div class="stage-title-group">
              <span class="stage-icon">${esc(quest.icon)}</span>
              <div>
                <h2>${esc(quest.title)}</h2>
                <p>${esc(quest.desc || "Decide if each sentence is correct, underline the wrong word, and fix the mistake.")}</p>
              </div>
            </div>
            <span class="stage-badge">Sentence ${ss.index + 1} / ${items.length}</span>
          </div>

          ${renderStepDots(items.length, ss.index, ss.results)}

          <div class="question-box">
            <div class="question-meta">
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                <span class="q-badge">Item #${q.id || ss.index + 1}</span>
                ${ART.bugBadge(ss.phase === "resolved" && ss.lastCorrect)}
                ${q.isExample ? `<span class="q-badge example">✨ Example (${esc(q.wrongWord)} → ${esc(q.correctWord)})</span>` : ""}
                ${
                  ss.phase === "pickWord"
                    ? `<span class="q-badge" style="background:var(--coral-soft);color:var(--coral-dark);border-color:#fdba8c;">👆 Step 2: Click the WRONG word to underline it!</span>`
                    : ""
                }
                ${
                  ss.phase === "fixWord"
                    ? `<span class="q-badge" style="background:var(--teal-soft);color:var(--teal-dark);border-color:#99f6e4;">✍️ Step 3: Choose or type the correction!</span>`
                    : ""
                }
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button class="speak-btn" data-action="speak" data-text="${esc(q.sentence)}">🔊 Listen</button>
                ${ss.phase !== "resolved" && q.hint ? `<button class="btn btn-ghost btn-sm" data-action="bh-hint">💡 Hint</button>` : ""}
                ${
                  ss.phase === "fixWord" && hasChoices
                    ? `<button class="btn btn-ghost btn-sm" data-action="bh-toggle-typing">
                        ${ss.typingMode ? "🎯 Multiple Choice" : "⌨️ Type Answer"}
                      </button>`
                    : ""
                }
              </div>
            </div>

            <div class="sentence-tokens">
              ${tokens
                .map((tok, i) => {
                  const clean = tok.replace(/[.,?!;:"'()]/g, "").toLowerCase();
                  const targetClean = q.wrongWord ? q.wrongWord.trim().replace(/[.,?!;:"'()]/g, "").toLowerCase() : "";
                  const isTarget = Boolean(targetClean) && clean === targetClean;
                  let cls = "";
                  if (ss.phase === "pickWord") cls = "selectable";
                  if ((ss.phase === "fixWord" || ss.phase === "resolved") && isTarget) {
                    cls = ss.phase === "resolved" && ss.lastCorrect ? "fixed-right" : "underlined-wrong";
                  }
                  const display =
                    ss.phase === "resolved" && isTarget && q.correctWord
                      ? tok.replace(new RegExp(q.wrongWord.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"), q.correctWord)
                      : tok;
                  return `
                    <button
                      type="button"
                      class="word-token ${cls}"
                      ${ss.phase === "pickWord" ? `data-action="bh-tap-word" data-idx="${i}"` : "disabled"}
                    >${esc(display)}</button>
                  `;
                })
                .join("")}
            </div>

            ${ss.showHint && q.hint ? `<div class="hint-box">💡 Hint: ${esc(q.hint)}</div>` : ""}
            ${
              ss.wrongTapNote
                ? `<div class="hint-box" style="background:var(--rose-soft);border-color:#fda4af;color:var(--rose-dark);">${esc(ss.wrongTapNote)}</div>`
                : ""
            }
          </div>

          ${
            ss.phase === "decide"
              ? `
              <div class="decision-row">
                <button class="choice-btn" data-action="bh-decide" data-choice="correct">
                  <span>✅ This sentence is CORRECT</span>
                  <kbd>1</kbd>
                </button>
                <button class="choice-btn" data-action="bh-decide" data-choice="mistake">
                  <span>🔍 There is a MISTAKE</span>
                  <kbd>2</kbd>
                </button>
              </div>
            `
              : ""
          }

          ${
            ss.phase === "fixWord"
              ? !ss.typingMode && hasChoices
                ? `
                  <div style="margin-bottom:10px;font-weight:800;color:var(--ink-soft);">
                    Replace <span style="color:var(--rose-dark);text-decoration:line-through;">${esc(q.wrongWord)}</span> with the correct word:
                  </div>
                  <div class="choice-grid">
                    ${choices
                      .map(
                        (opt, idx) => `
                      <button class="choice-btn" data-action="bh-fix-choose" data-val="${esc(opt)}">
                        <span style="display:flex;align-items:center;gap:10px;">
                          <span class="choice-letter">${letters[idx] || idx + 1}</span>
                          <span>${esc(opt)}</span>
                        </span>
                        ${idx < 4 ? `<kbd>${idx + 1}</kbd>` : ""}
                      </button>
                    `
                      )
                      .join("")}
                  </div>
                `
                : `
                  <div style="margin-bottom:10px;font-weight:800;color:var(--ink-soft);">
                    Type the correct word to replace <span style="color:var(--rose-dark);text-decoration:line-through;">${esc(q.wrongWord)}</span>:
                  </div>
                  <form class="typing-row" data-form="bh-fix-type">
                    <input
                      type="text"
                      class="text-input"
                      id="bh-input"
                      placeholder="Type the correction..."
                      value="${esc(ss.typedFix)}"
                      autocomplete="off"
                    />
                    <button type="submit" class="btn btn-primary">Fix Mistake ✓</button>
                  </form>
                `
              : ""
          }

          ${
            ss.phase === "resolved"
              ? `
              <div class="feedback-banner ${ss.lastCorrect ? "ok" : "err"}">
                <div class="feedback-text">
                  <strong>
                    ${
                      ss.lastCorrect
                        ? "🎉 Brilliant detective work!"
                        : q.hasMistake
                        ? `💡 Correction: "${esc(q.wrongWord)}" → "${esc(q.correctWord)}"`
                        : "💡 Actually, this sentence is already CORRECT!"
                    }
                  </strong>
                  <span>${esc(q.explanation || "")}</span>
                </div>
                <button class="btn btn-primary" data-action="bh-next">
                  ${ss.index + 1 < items.length ? "Next Sentence →" : "See Results 🏆"}
                </button>
              </div>
            `
              : ""
          }
        </section>
      `;
    },

    afterRender(quest, ss) {
      if (ss.phase === "fixWord" && ss.typingMode) {
        const el = document.getElementById("bh-input");
        if (el) el.focus();
      }
    },

    handleAction(action, target, quest, ss, ctx) {
      switch (action) {
        case "bh-hint":
          window.SoundFX.click();
          ss.showHint = true;
          ctx.render();
          return true;
        case "bh-toggle-typing":
          window.SoundFX.click();
          ss.typingMode = !ss.typingMode;
          ctx.render();
          return true;
        case "bh-decide":
          decide(target.dataset.choice, quest, ss, ctx);
          return true;
        case "bh-tap-word":
          tapWord(Number(target.dataset.idx), quest, ss, ctx);
          return true;
        case "bh-fix-choose":
          fixWord(target.dataset.val, quest, ss, ctx);
          return true;
        case "bh-next":
          advance(quest, ss, ctx);
          return true;
        default:
          return false;
      }
    },

    handleInput(target, quest, ss) {
      if (target.id === "bh-input") {
        ss.typedFix = target.value;
        return true;
      }
      return false;
    },

    handleSubmit(formType, quest, ss, ctx) {
      if (formType === "bh-fix-type") {
        const val = (ss.typedFix || "").trim();
        if (!val) return true;
        fixWord(val, quest, ss, ctx);
        return true;
      }
      return false;
    },

    handleKey(e, quest, ss, ctx) {
      if (e.key === "Enter" && ss.phase === "resolved") {
        e.preventDefault();
        advance(quest, ss, ctx);
        return true;
      }
      const num = Number(e.key);
      if (num >= 1 && num <= 4) {
        if (ss.phase === "decide" && num <= 2) {
          decide(num === 1 ? "correct" : "mistake", quest, ss, ctx);
          return true;
        }
        if (ss.phase === "fixWord" && !ss.typingMode) {
          const opt = (ss.shuffledOptions[ss.index] || [])[num - 1];
          if (opt) {
            fixWord(opt, quest, ss, ctx);
            return true;
          }
        }
      }
      return false;
    }
  };
})();
