/**
 * Play2Learn Platform — Custom Quest: Cloze Passage ("cloze_passage")
 */

(function () {
  window.P2L_QUESTS = window.P2L_QUESTS || {};

  function getEditableBlanks(quest) {
    const segs = (quest.data && quest.data.segments) || [];
    return segs.filter((s) => s && s.blankId !== undefined && !s.isExample);
  }

  function getFullText(quest) {
    if (quest.data && quest.data.fullText) return quest.data.fullText;
    const segs = (quest.data && quest.data.segments) || [];
    return segs
      .map((s) => (s.text !== undefined ? s.text : s.capitalize ? s.answer.charAt(0).toUpperCase() + s.answer.slice(1) : s.answer))
      .join("");
  }

  function check(quest, ss, ctx) {
    const { norm, computeStars } = window.P2L_UTILS;
    const blanks = getEditableBlanks(quest);
    const totalBlanks = blanks.length;
    let correct = 0;
    const results = {};

    blanks.forEach((seg) => {
      const ok = norm(ss.answers[seg.blankId]) === norm(seg.answer);
      results[seg.blankId] = ok;
      if (ok) correct += 1;
    });

    ss.results = results;
    ss.score = correct;
    ss.checked = true;

    if (correct === totalBlanks) {
      if (!ss.completedOnce) {
        ss.completedOnce = true;
        ctx.awardPoints(30, true);
      }
      ctx.recordStageComplete(quest.id, totalBlanks, totalBlanks);
    } else {
      ctx.recordMiss(false);
      const partialStars = computeStars(correct, totalBlanks);
      if (partialStars > (ctx.state.stageStars[quest.id] || 0)) {
        ctx.state.stageStars[quest.id] = partialStars;
        ctx.persist();
      }
    }
    ctx.render();
  }

  window.P2L_QUESTS.cloze_passage = {
    init(quest) {
      const blanks = getEditableBlanks(quest);
      return {
        answers: {},
        activeBlank: blanks[0] ? blanks[0].blankId : null,
        checked: false,
        results: {},
        showHint: false,
        score: 0,
        completedOnce: false
      };
    },

    render(quest, ss, ctx) {
      const { esc, norm, capitalizeFirst, getNextQuestInfo } = window.P2L_UTILS;
      const d = quest.data || {};
      const segs = d.segments || [];
      const editableBlanks = getEditableBlanks(quest);
      const exampleBlanks = segs.filter((s) => s && s.blankId !== undefined && s.isExample);
      const totalBlanks = editableBlanks.length;
      const filledCount = editableBlanks.filter((b) => Boolean(ss.answers[b.blankId])).length;
      const usedWords = new Set(Object.values(ss.answers).map((w) => norm(w)));
      const activeSeg = segs.find((s) => s.blankId === ss.activeBlank);
      const fullText = getFullText(quest);
      const nextInfo = getNextQuestInfo(quest, ctx.asset);
      const extraWords = Array.isArray(d.extraWords) ? d.extraWords : [];

      return `
        <section class="stage-shell">
          <div class="stage-topbar">
            <div class="stage-title-group">
              <span class="stage-icon">${esc(quest.icon)}</span>
              <div>
                <h2>${esc(quest.title)}</h2>
                <p>${esc(quest.desc || "Complete the passage using the words from the Word Box.")}</p>
              </div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
              <span class="stage-badge">Filled ${filledCount} / ${totalBlanks}</span>
              <button class="speak-btn" data-action="speak" data-text="${esc(fullText)}">🔊 Read Aloud</button>
            </div>
          </div>

          <div class="desktop-split">
            <div class="blog-paper">
              <div class="blog-header">
                <div style="display:flex;align-items:center;gap:10px;">
                  <span style="font-size:1.5rem;">🌐</span>
                  <div>
                    <div style="font-family:var(--font-display);font-weight:700;font-size:1.12rem;">${esc(d.passageTitle || quest.title)}</div>
                    <div style="font-size:0.82rem;color:var(--muted);font-weight:700;">Click a blank, then pick a word from the Word Box</div>
                  </div>
                </div>
                <button class="btn btn-ghost btn-sm" data-action="cp-hint">
                  💡 ${ss.showHint ? "Hide Hint" : "Show Hint"}
                </button>
              </div>

              <div class="blog-paragraph">
                ${segs
                  .map((seg) => {
                    if (seg.text !== undefined) return esc(seg.text);
                    if (seg.isExample) {
                      return `<span class="inline-blank example" title="Example">(${seg.blankId}) ${esc(seg.answer)}</span>`;
                    }
                    const val = ss.answers[seg.blankId] || "";
                    const displayVal = val
                      ? seg.capitalize
                        ? capitalizeFirst(val)
                        : val
                      : `(${seg.blankId}) _____`;
                    let cls = "";
                    if (ss.checked) {
                      cls = ss.results[seg.blankId] ? "checked-ok" : "checked-err";
                    } else if (ss.activeBlank === seg.blankId) {
                      cls = "active";
                    } else if (val) {
                      cls = "filled";
                    }
                    return `<button type="button" class="inline-blank ${cls}" data-action="cp-select-blank" data-blank="${seg.blankId}">${esc(displayVal)}</button>`;
                  })
                  .join("")}
              </div>

              ${
                activeSeg && ss.showHint && !ss.checked && activeSeg.hint
                  ? `<div class="hint-box">💡 Clue for blank (${activeSeg.blankId}): <strong>${esc(activeSeg.hint)}</strong></div>`
                  : ""
              }
            </div>

            <div class="sticky-panel">
              <div class="word-bank">
                <div class="word-bank-title">
                  <span>📦 Word Box</span>
                  ${
                    extraWords.length > 0
                      ? `<span style="color:var(--coral-dark);font-size:0.84rem;">⚠️ Watch out: ${extraWords.length} extra distractor word${extraWords.length > 1 ? "s" : ""}!</span>`
                      : ""
                  }
                </div>
                <div class="bank-chips">
                  ${exampleBlanks
                    .map((b) => `<button type="button" class="bank-chip used" disabled>${esc(b.answer)} ✓</button>`)
                    .join("")}
                  ${(d.wordBank || [])
                    .map((w) => {
                      const isUsed = usedWords.has(norm(w));
                      return `
                        <button
                          type="button"
                          class="bank-chip ${isUsed ? "used" : ""}"
                          data-action="cp-pick-word"
                          data-word="${esc(w)}"
                          ${isUsed ? "disabled" : ""}
                        >${esc(w)}</button>
                      `;
                    })
                    .join("")}
                </div>

                <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:18px;">
                  <button class="btn btn-primary" style="flex:1;" data-action="cp-check" ${filledCount < totalBlanks ? "disabled" : ""}>
                    Check Answers ✓
                  </button>
                  <button class="btn btn-ghost" data-action="cp-reset">↺ Reset</button>
                </div>
              </div>

              ${
                ss.checked
                  ? `
                  <div class="feedback-banner ${ss.score === totalBlanks ? "ok" : "err"}">
                    <div class="feedback-text">
                      <strong>
                        ${
                          ss.score === totalBlanks
                            ? `🎉 Perfect ${ss.score}/${totalBlanks}!${extraWords.length ? ` Extra words: ${extraWords.map(esc).join(", ")}.` : ""}`
                            : `You got ${ss.score}/${totalBlanks} right! Click any red blank to swap your answer.`
                        }
                      </strong>
                      <span>${
                        ss.score === totalBlanks
                          ? "Try clicking 'Read Aloud' to practise pronunciation!"
                          : "Tip: Check the surrounding grammar and context clues around each blank."
                      }</span>
                    </div>
                    ${
                      ss.score === totalBlanks
                        ? `<button class="btn btn-coral btn-sm" data-action="${nextInfo.nextStage === "home" ? "go-home" : "open-stage"}" data-stage="${esc(nextInfo.nextStage)}">${esc(nextInfo.nextLabel)}</button>`
                        : ""
                    }
                  </div>
                `
                  : ""
              }
            </div>
          </div>
        </section>
      `;
    },

    handleAction(action, target, quest, ss, ctx) {
      const blanks = getEditableBlanks(quest);
      switch (action) {
        case "cp-select-blank": {
          window.SoundFX.click();
          const matched = blanks.find((b) => String(b.blankId) === String(target.dataset.blank));
          const bId = matched ? matched.blankId : target.dataset.blank;
          if (ss.answers[bId]) {
            delete ss.answers[bId];
            ss.checked = false;
          }
          ss.activeBlank = bId;
          ctx.render();
          return true;
        }
        case "cp-pick-word": {
          window.SoundFX.click();
          const word = target.dataset.word;
          let slot = ss.activeBlank;
          if (slot === null || slot === undefined || ss.answers[slot]) {
            const firstEmpty = blanks.find((b) => !ss.answers[b.blankId]);
            slot = firstEmpty ? firstEmpty.blankId : null;
          }
          if (slot !== null && slot !== undefined) {
            ss.answers[slot] = word;
            ss.checked = false;
            const nextEmpty = blanks.find((b) => !ss.answers[b.blankId]);
            ss.activeBlank = nextEmpty ? nextEmpty.blankId : slot;
          }
          ctx.render();
          return true;
        }
        case "cp-hint":
          window.SoundFX.click();
          ss.showHint = !ss.showHint;
          ctx.render();
          return true;
        case "cp-check":
          check(quest, ss, ctx);
          return true;
        case "cp-reset":
          window.SoundFX.click();
          ss.answers = {};
          ss.activeBlank = blanks[0] ? blanks[0].blankId : null;
          ss.checked = false;
          ss.results = {};
          ctx.render();
          return true;
        default:
          return false;
      }
    }
  };
})();
