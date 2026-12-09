/**
 * Play2Learn Platform — Custom Quest: Category / Sound Sort ("category_sort")
 */

(function () {
  window.P2L_QUESTS = window.P2L_QUESTS || {};

  function handleDrop(bucketId, quest, ss, ctx) {
    const d = quest.data;
    const wordObj = ss.queue.find((w) => w.word === ss.selectedWord);
    if (!wordObj) return;

    if (wordObj.bucket === bucketId) {
      ss.placed[bucketId].push(wordObj);
      ss.queue = ss.queue.filter((w) => w.word !== wordObj.word);
      ss.selectedWord = ss.queue[0] ? ss.queue[0].word : null;
      ss.shakeBucket = null;
      const detail =
        Array.isArray(wordObj.parts) && wordObj.parts.length === 3
          ? ` — underlined: "${wordObj.parts[1]}"`
          : "";
      ss.feedback = {
        ok: true,
        msg: `✓ Correct! "${wordObj.word}"${wordObj.ipa ? ` (${wordObj.ipa})` : ""}${detail}.`
      };
      ctx.awardPoints(12, true);
      window.SoundFX.speak(wordObj.word, { rate: 0.94 });

      if (ss.queue.length === 0) {
        ss.finished = true;
        const score = Math.max(1, ss.totalToSort - ss.mistakes);
        ss.earnedStars = ctx.recordStageComplete(
          quest.id,
          Math.min(ss.totalToSort, score),
          ss.totalToSort
        );
      }
    } else {
      ss.mistakes += 1;
      ss.shakeBucket = bucketId;
      const targetBucket = d.buckets.find((b) => b.id === bucketId);
      const label = targetBucket ? targetBucket.ipa || targetBucket.label || targetBucket.id : "that group";
      ss.feedback = {
        ok: false,
        msg: `Not ${label}! Listen to "${wordObj.word}" again and try another group.`
      };
      ctx.recordMiss(false);
      window.SoundFX.speak(wordObj.word, { rate: 0.94 });
    }
    ctx.render();
  }

  window.P2L_QUESTS.category_sort = {
    init(quest) {
      const { shuffle } = window.P2L_UTILS;
      const d = quest.data || { buckets: [], words: [] };
      const remaining = shuffle((d.words || []).filter((w) => !w.isExample));
      const placed = {};
      (d.buckets || []).forEach((b) => {
        placed[b.id] = [];
      });
      (d.words || [])
        .filter((w) => w.isExample)
        .forEach((exWord) => {
          if (placed[exWord.bucket]) placed[exWord.bucket].push(exWord);
        });

      return {
        queue: remaining,
        totalToSort: Math.max(1, remaining.length),
        selectedWord: remaining[0] ? remaining[0].word : null,
        placed,
        mistakes: 0,
        shakeBucket: null,
        feedback: null,
        finished: false,
        earnedStars: 0
      };
    },

    render(quest, ss, ctx) {
      const { esc, renderSummary, getNextQuestInfo } = window.P2L_UTILS;
      const ART = window.P2L_ART;
      const d = quest.data;

      if (ss.finished) {
        const nextInfo = getNextQuestInfo(quest, ctx.asset);
        const score = Math.max(1, ss.totalToSort - ss.mistakes);
        return renderSummary({
          title: `${quest.title} Complete!`,
          correct: Math.min(ss.totalToSort, score),
          total: ss.totalToSort,
          stars: ss.earnedStars,
          replayStage: quest.id,
          nextStage: nextInfo.nextStage,
          nextLabel: nextInfo.nextLabel,
          extraNote: `All ${d.words.length} items sorted into ${d.buckets.length} groups!`,
          ctx
        });
      }

      const activeObj = ss.queue.find((w) => w.word === ss.selectedWord) || ss.queue[0] || null;
      if (activeObj && ss.selectedWord !== activeObj.word) {
        ss.selectedWord = activeObj.word;
      }

      return `
        <section class="stage-shell">
          <div class="stage-topbar">
            <div class="stage-title-group">
              <span class="stage-icon">${esc(quest.icon)}</span>
              <div>
                <h2>${esc(quest.title)}</h2>
                <p>${esc(quest.desc || "Listen and sort each item into the matching group.")}</p>
              </div>
            </div>
            <span class="stage-badge">${ss.queue.length} / ${ss.totalToSort} left</span>
          </div>

          <div class="desktop-split-sound">
            <div class="sound-active-card sticky-panel">
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
                <strong style="font-family:var(--font-display);font-size:1.06rem;">1. Pick &amp; listen</strong>
                ${ART.soundWaves()}
              </div>
              ${
                activeObj
                  ? `
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 14px;border-radius:14px;background:var(--surface);border:2px solid var(--coral);margin-bottom:12px;">
                    <span style="font-family:var(--font-display);font-size:1.3rem;font-weight:700;color:var(--coral-dark);">${esc(activeObj.word)}</span>
                    <button class="speak-btn" data-action="speak" data-text="${esc(activeObj.word)}">🔊 Listen</button>
                  </div>
                `
                  : ""
              }
              <div style="font-size:0.84rem;color:var(--muted);font-weight:700;margin-bottom:6px;">
                Item Queue (click to select &amp; hear):
              </div>
              <div class="sound-queue">
                ${ss.queue
                  .map(
                    (w) => `
                  <button
                    type="button"
                    class="sound-word-chip ${ss.selectedWord === w.word ? "selected" : ""}"
                    data-action="cs-select"
                    data-word="${esc(w.word)}"
                  >
                    <span>🔊</span>
                    <span>${esc(w.word)}</span>
                  </button>
                `
                  )
                  .join("")}
              </div>

              ${
                ss.feedback
                  ? `<div class="hint-box" style="margin-top:14px;${
                      ss.feedback.ok
                        ? "background:var(--green-soft);border-color:#86efac;color:var(--green-dark);"
                        : "background:var(--rose-soft);border-color:#fda4af;color:var(--rose-dark);"
                    }">${esc(ss.feedback.msg)}</div>`
                  : `<div class="hint-box" style="margin-top:14px;">2. Click the matching group on the right to sort the selected item!</div>`
              }
            </div>

            <div class="sound-buckets-grid">
              ${d.buckets
                .map((bucket) => {
                  const items = ss.placed[bucket.id] || [];
                  const expectedCount =
                    typeof bucket.maxSlots === "number"
                      ? bucket.maxSlots
                      : d.words.filter((w) => w.bucket === bucket.id).length;
                  const remainingSlots = Math.max(0, expectedCount - items.length);
                  const canDrop = remainingSlots > 0 && Boolean(activeObj);
                  const headTitle = bucket.ipa || bucket.label || bucket.id;
                  return `
                    <div
                      class="sound-bucket ${canDrop ? "clickable" : ""} ${ss.shakeBucket === bucket.id ? "shake" : ""}"
                      ${canDrop ? `data-action="cs-drop" data-bucket="${esc(bucket.id)}" role="button" tabindex="0"` : ""}
                    >
                      <div class="bucket-head">
                        <span class="bucket-ipa">${esc(headTitle)}</span>
                        ${bucket.cue ? `<span class="bucket-cue">${esc(bucket.cue)}</span>` : ""}
                      </div>
                      <div class="bucket-slots">
                        ${items
                          .map((item) => {
                            const inner =
                              Array.isArray(item.parts) && item.parts.length === 3
                                ? `${esc(item.parts[0])}<span class="vowel-underline">${esc(item.parts[1])}</span>${esc(item.parts[2])}`
                                : esc(item.word);
                            return `
                              <button
                                type="button"
                                class="sorted-word-pill"
                                data-action="speak"
                                data-text="${esc(item.word)}"
                                title="Click to hear ${esc(item.word)}"
                              >
                                <span>${inner}</span>
                                <span style="font-size:0.78rem;">🔊</span>
                              </button>
                            `;
                          })
                          .join("")}
                        ${Array.from({ length: remainingSlots })
                          .map(() => `<span class="empty-slot-hint">+ Drop item here</span>`)
                          .join("")}
                      </div>
                    </div>
                  `;
                })
                .join("")}
            </div>
          </div>
        </section>
      `;
    },

    handleAction(action, target, quest, ss, ctx) {
      switch (action) {
        case "cs-select": {
          const word = target.dataset.word;
          ss.selectedWord = word;
          ss.feedback = null;
          window.SoundFX.speak(word, { rate: 0.94 });
          ctx.render();
          return true;
        }
        case "cs-drop":
          handleDrop(target.dataset.bucket, quest, ss, ctx);
          return true;
        default:
          return false;
      }
    }
  };
})();
