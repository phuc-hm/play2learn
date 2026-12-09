/**
 * Play2Learn Platform — Custom Quest: Dialogue ("dialogue")
 */

(function () {
  window.P2L_QUESTS = window.P2L_QUESTS || {};

  function getEditableBlanks(quest) {
    const blanks = [];
    ((quest.data && quest.data.lines) || []).forEach((line) => {
      (line.segments || []).forEach((seg) => {
        if (seg && seg.blankId !== undefined && !seg.isExample) blanks.push(seg);
      });
    });
    return blanks;
  }

  function getAccepted(seg) {
    if (Array.isArray(seg.accepted) && seg.accepted.length) return seg.accepted;
    return [seg.answer];
  }

  function getSpokenLine(line) {
    if (line.spoken) return line.spoken;
    return (line.segments || [])
      .map((s) => (s.text !== undefined ? s.text : s.answer || ""))
      .join("");
  }

  function checkDialogue(quest, ss, ctx) {
    const { norm, computeStars } = window.P2L_UTILS;
    const blanks = getEditableBlanks(quest);
    const totalBlanks = blanks.length;
    let correct = 0;
    const results = {};

    blanks.forEach((seg) => {
      const userVal = norm(ss.answers[seg.blankId] || "");
      const ok = getAccepted(seg).map(norm).includes(userVal);
      results[seg.blankId] = ok;
      if (ok) correct += 1;
    });

    ss.results = results;
    ss.score = correct;
    ss.checked = true;

    if (correct === totalBlanks) {
      if (!ss.completedOnce) {
        ss.completedOnce = true;
        ctx.awardPoints(35, true);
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

  window.P2L_QUESTS.dialogue = {
    init(quest) {
      const { shuffle } = window.P2L_UTILS;
      const blanks = getEditableBlanks(quest);
      const shuffledOptions = {};
      blanks.forEach((seg) => {
        if (Array.isArray(seg.options) && seg.options.length) {
          shuffledOptions[seg.blankId] = shuffle(seg.options);
        }
      });
      return {
        answers: {},
        activeBlank: blanks[0] ? blanks[0].blankId : null,
        checked: false,
        results: {},
        typingMode: blanks.every((b) => !Array.isArray(b.options) || b.options.length === 0),
        showHint: false,
        speakingLine: -1,
        score: 0,
        completedOnce: false,
        shuffledOptions
      };
    },

    render(quest, ss, ctx) {
      const { esc, getNextQuestInfo } = window.P2L_UTILS;
      const ART = window.P2L_ART;
      const d = quest.data || { speakers: {}, lines: [] };
      const blanks = getEditableBlanks(quest);
      const totalBlanks = blanks.length;
      const filledCount = blanks.filter((b) => (ss.answers[b.blankId] || "").trim().length > 0).length;
      const activeSeg = blanks.find((b) => b.blankId === ss.activeBlank) || null;
      const nextInfo = getNextQuestInfo(quest, ctx.asset);

      return `
        <section class="stage-shell">
          <div class="stage-topbar">
            <div class="stage-title-group">
              <span class="stage-icon">${esc(quest.icon)}</span>
              <div>
                <h2>${esc(quest.title)}</h2>
                <p>${esc(quest.desc || "Complete the conversation using the clues.")}</p>
              </div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
              <span class="stage-badge">Filled ${filledCount} / ${totalBlanks}</span>
              <button class="btn btn-ghost btn-sm" data-action="dlg-toggle-typing">
                ${ss.typingMode ? "🎯 Use Word Picker" : "⌨️ Type in Blanks"}
              </button>
              <button class="speak-btn" data-action="dlg-play-dialogue">🔊 Play Full Dialogue</button>
            </div>
          </div>

          <div class="desktop-split">
            <div class="chat-thread">
              ${d.lines
                .map((line, lineIdx) => {
                  const sp = (d.speakers && d.speakers[line.speaker]) || {
                    name: line.speaker,
                    side: line.speaker === "B" ? "right" : "left"
                  };
                  return `
                    <div class="chat-row ${sp.side === "right" ? "right" : ""} ${ss.speakingLine === lineIdx ? "speaking" : ""}">
                      ${ART.avatar(line.speaker)}
                      <div class="chat-bubble">
                        <div class="chat-speaker">${esc(sp.name)}</div>
                        <div>
                          ${(line.segments || [])
                            .map((seg) => {
                              if (seg.text !== undefined) return esc(seg.text);
                              if (seg.isExample) {
                                return `<span class="inline-blank example">(${seg.blankId}) ${esc(seg.answer)}</span>`;
                              }
                              const val = ss.answers[seg.blankId] || "";
                              const fl = seg.firstLetter || (seg.answer ? seg.answer.charAt(0) : "");
                              if (ss.typingMode) {
                                const statusCls = ss.checked
                                  ? ss.results[seg.blankId]
                                    ? "ok"
                                    : "err"
                                  : "";
                                const placeholder = `${fl}${"_".repeat(Math.max(3, (seg.answer || "").length - 1))}`;
                                return `<input
                                  type="text"
                                  class="chat-input-inline ${statusCls}"
                                  data-chat-blank="${seg.blankId}"
                                  value="${esc(val)}"
                                  placeholder="${esc(placeholder)}"
                                  aria-label="Blank ${seg.blankId} starting with ${fl}"
                                  autocomplete="off"
                                />`;
                              } else {
                                let cls = "";
                                if (ss.checked) {
                                  cls = ss.results[seg.blankId] ? "checked-ok" : "checked-err";
                                } else if (ss.activeBlank === seg.blankId) {
                                  cls = "active";
                                } else if (val) {
                                  cls = "filled";
                                }
                                const label = val ? val : `(${seg.blankId}) ${fl}____`;
                                return `<button type="button" class="inline-blank ${cls}" data-action="dlg-select-blank" data-blank="${seg.blankId}">${esc(label)}</button>`;
                              }
                            })
                            .join("")}
                        </div>
                      </div>
                    </div>
                  `;
                })
                .join("")}
            </div>

            <div class="sticky-panel" style="display:flex;flex-direction:column;gap:14px;">
              ${
                !ss.typingMode && activeSeg
                  ? `
                  <div class="chat-picker-dock">
                    <div style="margin-bottom:8px;">
                      <strong style="font-family:var(--font-display);font-size:1.05rem;">
                        🎯 Blank (${activeSeg.blankId}) — starts with "${esc((activeSeg.firstLetter || activeSeg.answer.charAt(0)).toUpperCase())}"
                      </strong>
                      ${
                        activeSeg.hint
                          ? `<div style="color:var(--teal-dark);font-weight:700;font-size:0.88rem;margin-top:4px;">💡 Clue: ${esc(activeSeg.hint)}</div>`
                          : ""
                      }
                    </div>
                    <div style="display:grid;gap:9px;margin-top:12px;">
                      ${(ss.shuffledOptions[activeSeg.blankId] || activeSeg.options || [])
                        .map(
                          (opt, idx) => `
                        <button
                          type="button"
                          class="choice-btn ${ss.answers[activeSeg.blankId] === opt ? "correct" : ""}"
                          style="padding:12px 15px;font-size:1rem;"
                          data-action="dlg-pick-opt"
                          data-blank="${activeSeg.blankId}"
                          data-val="${esc(opt)}"
                        >
                          <span>${esc(opt)}</span>
                          ${idx < 4 ? `<kbd>${idx + 1}</kbd>` : ""}
                        </button>
                      `
                        )
                        .join("")}
                    </div>
                  </div>
                `
                  : `
                  <div class="word-bank">
                    <div class="word-bank-title">
                      <span>⌨️ Typing Mode Active</span>
                      <span style="color:var(--muted);font-size:0.85rem;">Type directly into the blanks inside the chat bubbles.</span>
                    </div>
                    <button class="btn btn-ghost btn-sm" data-action="dlg-toggle-hint">
                      💡 ${ss.showHint ? "Hide Clues" : "Show All Clues"}
                    </button>
                    ${
                      ss.showHint
                        ? `<div class="hint-box" style="font-size:0.84rem;line-height:1.6;">
                            ${blanks
                              .map(
                                (b) =>
                                  `(${b.blankId}) ${esc(b.firstLetter || b.answer.charAt(0))}...: ${esc(b.hint || "Context clue")}`
                              )
                              .join("<br>")}
                          </div>`
                        : ""
                    }
                  </div>
                `
              }

              <div class="word-bank">
                <div style="display:flex;flex-wrap:wrap;gap:10px;">
                  <button class="btn btn-primary" style="flex:1;" data-action="dlg-check" ${filledCount < totalBlanks ? "disabled" : ""}>
                    Check Dialogue ✓
                  </button>
                  <button class="btn btn-ghost" data-action="dlg-reset">↺ Reset</button>
                </div>
                ${
                  ss.checked
                    ? `
                    <div class="feedback-banner ${ss.score === totalBlanks ? "ok" : "err"}" style="margin-top:14px;">
                      <div class="feedback-text">
                        <strong>
                          ${
                            ss.score === totalBlanks
                              ? `🎉 Amazing! ${ss.score}/${totalBlanks} blanks completed!`
                              : `You scored ${ss.score}/${totalBlanks}! Review the red blanks and try again.`
                          }
                        </strong>
                        <span>${
                          ss.score === totalBlanks
                            ? "Press 'Play Full Dialogue' to hear the conversation!"
                            : "Check the context and first-letter clues for each red blank."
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
          </div>
        </section>
      `;
    },

    handleAction(action, target, quest, ss, ctx) {
      const blanks = getEditableBlanks(quest);
      switch (action) {
        case "dlg-toggle-typing":
          window.SoundFX.click();
          ss.typingMode = !ss.typingMode;
          ctx.render();
          return true;
        case "dlg-select-blank": {
          window.SoundFX.click();
          const matched = blanks.find((b) => String(b.blankId) === String(target.dataset.blank));
          ss.activeBlank = matched ? matched.blankId : target.dataset.blank;
          ctx.render();
          return true;
        }
        case "dlg-pick-opt": {
          window.SoundFX.click();
          const matched = blanks.find((b) => String(b.blankId) === String(target.dataset.blank));
          const bId = matched ? matched.blankId : target.dataset.blank;
          ss.answers[bId] = target.dataset.val;
          ss.checked = false;
          const nextEmpty = blanks.find((b) => !ss.answers[b.blankId]);
          if (nextEmpty) ss.activeBlank = nextEmpty.blankId;
          ctx.render();
          return true;
        }
        case "dlg-toggle-hint":
          window.SoundFX.click();
          ss.showHint = !ss.showHint;
          ctx.render();
          return true;
        case "dlg-check":
          checkDialogue(quest, ss, ctx);
          return true;
        case "dlg-reset":
          window.SoundFX.click();
          ss.answers = {};
          ss.activeBlank = blanks[0] ? blanks[0].blankId : null;
          ss.checked = false;
          ss.results = {};
          ctx.render();
          return true;
        case "dlg-play-dialogue": {
          const lines = (quest.data.lines || []).map((l) => ({
            speaker: l.speaker,
            text: getSpokenLine(l)
          }));
          window.SoundFX.speakSequence(
            lines,
            { rate: 0.94 },
            (idx) => {
              if (ctx.state.view === quest.id && ctx.state.stageState === ss) {
                ss.speakingLine = idx;
                ctx.render();
              }
            },
            () => {
              if (ctx.state.view === quest.id && ctx.state.stageState === ss) {
                ss.speakingLine = -1;
                ctx.render();
              }
            }
          );
          return true;
        }
        default:
          return false;
      }
    },

    handleInput(target, quest, ss) {
      if (target.dataset && target.dataset.chatBlank !== undefined) {
        const blanks = getEditableBlanks(quest);
        const matched = blanks.find((b) => String(b.blankId) === String(target.dataset.chatBlank));
        const bId = matched ? matched.blankId : target.dataset.chatBlank;
        ss.answers[bId] = target.value;
        ss.checked = false;
        const btn = document.querySelector('[data-action="dlg-check"]');
        if (btn) {
          const filled = blanks.filter((b) => (ss.answers[b.blankId] || "").trim().length > 0).length;
          btn.disabled = filled < blanks.length;
          const badge = document.querySelector(".stage-topbar .stage-badge");
          if (badge) badge.textContent = `Filled ${filled} / ${blanks.length}`;
        }
        return true;
      }
      return false;
    },

    handleKey(e, quest, ss, ctx) {
      const num = Number(e.key);
      if (num >= 1 && num <= 4 && !ss.typingMode && ss.activeBlank !== null && ss.activeBlank !== undefined) {
        const opts = ss.shuffledOptions[ss.activeBlank];
        if (opts && opts[num - 1]) {
          window.SoundFX.click();
          ss.answers[ss.activeBlank] = opts[num - 1];
          ss.checked = false;
          const blanks = getEditableBlanks(quest);
          const nextEmpty = blanks.find((b) => !ss.answers[b.blankId]);
          if (nextEmpty) ss.activeBlank = nextEmpty.blankId;
          ctx.render();
          return true;
        }
      }
      return false;
    }
  };
})();
