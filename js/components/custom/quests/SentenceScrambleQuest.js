/**
 * Play2Learn Platform — Custom Quest: Sentence Scramble ("sentence_scramble")
 */

(function () {
  window.P2L_QUESTS = window.P2L_QUESTS || {};

  function getAcceptedSentences(q) {
    if (Array.isArray(q.acceptedSentences) && q.acceptedSentences.length) {
      return q.acceptedSentences;
    }
    return [q.answerOrder.join(" ")];
  }

  function handleHint(quest, ss, ctx) {
    const { norm } = window.P2L_UTILS;
    const q = quest.data[ss.index];
    window.SoundFX.click();
    ss.showHint = true;
    const nextPos = ss.placed.length;
    if (nextPos < q.answerOrder.length) {
      const targetText = q.answerOrder[nextPos];
      const placedIds = new Set(ss.placed.map((p) => p.id));
      const candidate = ss.trays[ss.index].find(
        (t) => !placedIds.has(t.id) && norm(t.text) === norm(targetText)
      );
      if (candidate) ss.placed.push(candidate);
    }
    ctx.render();
  }

  function handleCheck(quest, ss, ctx) {
    const { norm } = window.P2L_UTILS;
    const q = quest.data[ss.index];
    const built = norm(ss.placed.map((p) => p.text).join(" "));
    const ok = getAcceptedSentences(q).map(norm).includes(built);
    ss.answered = true;
    ss.lastCorrect = ok;
    ss.results.push(ok);
    if (ok) {
      ctx.awardPoints(15, true);
      window.SoundFX.speak(q.displaySentence, { rate: 0.94 });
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
      ss.placed = [];
      ss.answered = false;
      ss.lastCorrect = null;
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

  window.P2L_QUESTS.sentence_scramble = {
    init(quest) {
      const { shuffle } = window.P2L_UTILS;
      const items = Array.isArray(quest.data) ? quest.data : [];
      return {
        index: 0,
        results: [],
        trays: items.map((q) => {
          const shuffled = shuffle(q.chunks.map((text, i) => ({ id: i, text })));
          if (shuffled.map((x) => x.text).join(" ") === q.answerOrder.join(" ")) {
            shuffled.reverse();
          }
          return shuffled;
        }),
        placed: [],
        answered: false,
        lastCorrect: null,
        showHint: false,
        finished: false,
        earnedStars: 0
      };
    },

    render(quest, ss, ctx) {
      const { esc, capitalizeFirst, renderStepDots, renderSummary, getNextQuestInfo } =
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
      const punct = q.punctuation || ".";
      const placedIds = new Set(ss.placed.map((p) => p.id));
      const trayItems = ss.trays[ss.index].filter((item) => !placedIds.has(item.id));

      return `
        <section class="stage-shell">
          <div class="stage-topbar">
            <div class="stage-title-group">
              <span class="stage-icon">${esc(quest.icon)}</span>
              <div>
                <h2>${esc(quest.title)}</h2>
                <p>${esc(quest.desc || "Put the words in the correct order to make sentences.")}</p>
              </div>
            </div>
            <span class="stage-badge">Sentence ${ss.index + 1} / ${items.length}</span>
          </div>

          ${renderStepDots(items.length, ss.index, ss.results)}

          <div class="question-box">
            <div class="question-meta">
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                <span class="q-badge">Item #${q.id || ss.index + 1} (Ends with "${esc(punct)}")</span>
                ${q.isExample ? `<span class="q-badge example">✨ Example</span>` : ""}
              </div>
              ${!ss.answered ? `<button class="btn btn-ghost btn-sm" data-action="ss-hint">💡 Place Next Word</button>` : ""}
            </div>

            ${ss.showHint && q.hint ? `<div class="hint-box">💡 Structure tip: ${esc(q.hint)}</div>` : ""}
          </div>

          <div style="font-weight:800;font-size:0.9rem;color:var(--ink-soft);margin-bottom:8px;">
            <span class="train-chug">🚂</span> Word Train Track (click a placed tile to send it back):
          </div>
          <div class="sentence-track">
            <span class="train-chug" aria-hidden="true">🚂</span>
            ${
              ss.placed.length
                ? ss.placed
                    .map(
                      (tile, i) => `
                    <button
                      type="button"
                      class="tile-btn"
                      data-action="ss-remove"
                      data-pos="${i}"
                      ${ss.answered ? "disabled" : ""}
                    >${esc(i === 0 ? capitalizeFirst(tile.text) : tile.text)}</button>
                  `
                    )
                    .join("") + `<span style="font-family:var(--font-display);font-size:1.3rem;font-weight:700;color:var(--teal-dark);">${esc(punct)}</span>`
                : `<span class="track-placeholder">Click the word tiles below in the right order...</span>`
            }
          </div>

          <div class="tile-tray">
            ${
              trayItems.length
                ? trayItems
                    .map(
                      (tile) => `
                    <button
                      type="button"
                      class="tile-btn in-tray"
                      data-action="ss-place"
                      data-id="${tile.id}"
                      ${ss.answered ? "disabled" : ""}
                    >${esc(tile.text)}</button>
                  `
                    )
                    .join("")
                : `<span class="track-placeholder">All tiles placed! Click "Check Sentence ✓" below.</span>`
            }
          </div>

          ${
            !ss.answered
              ? `
              <div style="display:flex;gap:10px;flex-wrap:wrap;">
                <button class="btn btn-primary" data-action="ss-check" ${trayItems.length > 0 ? "disabled" : ""}>
                  Check Sentence ✓
                </button>
                <button class="btn btn-ghost" data-action="ss-clear" ${ss.placed.length === 0 ? "disabled" : ""}>
                  ↺ Clear
                </button>
              </div>
            `
              : `
              <div class="feedback-banner ${ss.lastCorrect ? "ok" : "err"}">
                <div class="feedback-text">
                  <strong>${ss.lastCorrect ? "🎉 Correct word order!" : "💡 Correct sentence:"}</strong>
                  <span>${esc(q.displaySentence)}</span>
                </div>
                <div style="display:flex;gap:8px;align-items:center;">
                  <button class="speak-btn" data-action="speak" data-text="${esc(q.displaySentence)}">🔊 Listen</button>
                  <button class="btn btn-primary" data-action="ss-next">
                    ${ss.index + 1 < items.length ? "Next Sentence →" : "See Results 🏆"}
                  </button>
                </div>
              </div>
            `
          }
        </section>
      `;
    },

    handleAction(action, target, quest, ss, ctx) {
      switch (action) {
        case "ss-place": {
          window.SoundFX.click();
          const id = Number(target.dataset.id);
          const item = ss.trays[ss.index].find((x) => x.id === id);
          if (item && !ss.placed.some((p) => p.id === id)) ss.placed.push(item);
          ctx.render();
          return true;
        }
        case "ss-remove":
          window.SoundFX.click();
          ss.placed.splice(Number(target.dataset.pos), 1);
          ctx.render();
          return true;
        case "ss-clear":
          window.SoundFX.click();
          ss.placed = [];
          ctx.render();
          return true;
        case "ss-hint":
          handleHint(quest, ss, ctx);
          return true;
        case "ss-check":
          handleCheck(quest, ss, ctx);
          return true;
        case "ss-next":
          advance(quest, ss, ctx);
          return true;
        default:
          return false;
      }
    },

    handleKey(e, quest, ss, ctx) {
      if (e.key === "Enter" && ss.answered) {
        e.preventDefault();
        advance(quest, ss, ctx);
        return true;
      }
      return false;
    }
  };
})();
