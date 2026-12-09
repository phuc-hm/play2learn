/**
 * Play2Learn Platform — Custom Quest: Boss Blitz ("boss_blitz")
 * Supports explicit `data.items` or `data.autoGenerate: true` (sampling from other quests).
 */

(function () {
  window.P2L_QUESTS = window.P2L_QUESTS || {};

  function buildAutoPool(asset) {
    const { shuffle } = window.P2L_UTILS;
    const pool = [];
    const quests = (asset && asset.quests) || [];

    quests.forEach((q) => {
      if (q.type === "definition_match" && Array.isArray(q.data)) {
        q.data
          .filter((item) => !item.isExample && Array.isArray(item.options) && item.options.length >= 2)
          .forEach((item) => {
            pool.push({
              typeLabel: q.short || "Definition",
              prompt: `"${item.clue}"`,
              hint: item.hint || "",
              speakText: item.clue,
              answer: item.answer,
              options: shuffle(item.options)
            });
          });
      } else if (q.type === "bug_hunter" && Array.isArray(q.data)) {
        q.data
          .filter((item) => item.hasMistake && !item.isExample && Array.isArray(item.options) && item.options.length >= 2)
          .forEach((item) => {
            pool.push({
              typeLabel: "Fix the Mistake",
              prompt: `Replace "${item.wrongWord}" in: "${item.sentence}"`,
              hint: item.explanation || item.hint || "",
              speakText: item.sentence,
              answer: item.correctWord,
              options: shuffle(item.options)
            });
          });
      } else if (q.type === "cloze_passage" && q.data && Array.isArray(q.data.segments)) {
        const bank = q.data.wordBank || [];
        const segs = q.data.segments;
        segs.forEach((seg, idx) => {
          if (seg && seg.blankId !== undefined && !seg.isExample && bank.length >= 2) {
            const before = segs[idx - 1] && segs[idx - 1].text ? segs[idx - 1].text.slice(-36) : "";
            const after = segs[idx + 1] && segs[idx + 1].text ? segs[idx + 1].text.slice(0, 36) : "";
            const distractors = shuffle(bank.filter((w) => w.toLowerCase() !== seg.answer.toLowerCase())).slice(0, 3);
            const ans = seg.capitalize ? seg.answer.charAt(0).toUpperCase() + seg.answer.slice(1) : seg.answer;
            const opts = shuffle([ans, ...distractors]);
            pool.push({
              typeLabel: "Passage Vocabulary",
              prompt: `...${before} ______ ${after}...`,
              hint: seg.hint || "Choose the word that fits the passage.",
              speakText: `${before} ${ans} ${after}`,
              answer: ans,
              options: opts
            });
          }
        });
      } else if (q.type === "category_sort" && q.data && Array.isArray(q.data.buckets) && Array.isArray(q.data.words)) {
        const buckets = q.data.buckets;
        if (buckets.length >= 2) {
          q.data.words
            .filter((w) => !w.isExample)
            .forEach((w) => {
              const target = buckets.find((b) => b.id === w.bucket);
              if (!target) return;
              const label = target.ipa || target.label || target.id;
              const others = shuffle(buckets.filter((b) => b.id !== w.bucket))
                .slice(0, 3)
                .map((b) => b.ipa || b.label || b.id);
              pool.push({
                typeLabel: "Group Match",
                prompt: `Which group does "${w.word}" belong to?`,
                hint: `Listen to "${w.word}" and match its group.`,
                speakText: w.word,
                answer: label,
                options: shuffle([label, ...others])
              });
            });
        }
      } else if (q.type === "dialogue" && q.data && Array.isArray(q.data.lines)) {
        q.data.lines.forEach((line) => {
          (line.segments || []).forEach((seg) => {
            if (seg && seg.blankId !== undefined && !seg.isExample && Array.isArray(seg.options) && seg.options.length >= 2) {
              pool.push({
                typeLabel: "Dialogue Clue",
                prompt: `${seg.hint || "Complete the dialogue"} (starts with "${(seg.firstLetter || seg.answer.charAt(0)).toUpperCase()}")`,
                hint: seg.hint || "",
                speakText: seg.answer,
                answer: seg.answer,
                options: shuffle(seg.options)
              });
            }
          });
        });
      } else if (q.type === "flashcards" && Array.isArray(q.data) && q.data.length >= 4 && pool.length < 4) {
        q.data.slice(0, 4).forEach((card) => {
          const distractors = shuffle(q.data.filter((c) => c.word !== card.word))
            .slice(0, 3)
            .map((c) => c.word);
          pool.push({
            typeLabel: "Vocabulary",
            prompt: `Which word means: "${card.enDef}"?`,
            hint: card.example || "",
            speakText: card.enDef,
            answer: card.word,
            options: shuffle([card.word, ...distractors])
          });
        });
      }
    });

    return shuffle(pool);
  }

  function choose(val, quest, ss, ctx) {
    if (ss.answered) return;
    const { norm } = window.P2L_UTILS;
    const q = ss.questions[ss.index];
    const ok = norm(val) === norm(q.answer);
    ss.answered = true;
    ss.lastCorrect = ok;
    ss.selectedChoice = val;
    ss.results.push(ok);
    if (ok) ctx.awardPoints(15, true);
    else ctx.recordMiss(true);
    ctx.render();
  }

  function advance(quest, ss, ctx) {
    window.SoundFX.click();
    if (ss.index + 1 < ss.questions.length) {
      ss.index += 1;
      ss.answered = false;
      ss.lastCorrect = null;
      ss.selectedChoice = null;
      ss.showHint = false;
    } else {
      ss.finished = true;
      ss.earnedStars = ctx.recordStageComplete(
        quest.id,
        ss.results.filter(Boolean).length,
        ss.questions.length
      );
    }
    ctx.render();
  }

  window.P2L_QUESTS.boss_blitz = {
    init(quest, asset) {
      const { shuffle } = window.P2L_UTILS;
      const d = quest.data || {};
      let questions = [];

      if (Array.isArray(d.items) && d.items.length > 0) {
        questions = d.items.map((item) => ({
          typeLabel: item.typeLabel || "Showdown",
          prompt: item.prompt,
          hint: item.hint || "",
          speakText: item.speakText || item.prompt,
          answer: item.answer,
          options: shuffle(item.options)
        }));
      } else {
        const count = typeof d.count === "number" && d.count > 0 ? d.count : 10;
        questions = buildAutoPool(asset).slice(0, count);
      }

      return {
        questions,
        index: 0,
        results: [],
        answered: false,
        lastCorrect: null,
        selectedChoice: null,
        showHint: false,
        finished: false,
        earnedStars: 0
      };
    },

    render(quest, ss, ctx) {
      const { esc, norm, renderStepDots, renderSummary, getNextQuestInfo } = window.P2L_UTILS;

      if (!ss.questions || ss.questions.length === 0) {
        return `
          <section class="stage-shell">
            <div class="summary-card">
              <h3>${esc(quest.title)}</h3>
              <p>No showdown questions are available yet. Add <code>data.items</code> or other quests to auto-generate questions.</p>
              <button class="btn btn-primary" data-action="go-home">← Back to Lesson Map</button>
            </div>
          </section>
        `;
      }

      if (ss.finished) {
        const nextInfo = getNextQuestInfo(quest, ctx.asset);
        return renderSummary({
          title: `${quest.title} Complete!`,
          correct: ss.results.filter(Boolean).length,
          total: ss.questions.length,
          stars: ss.earnedStars,
          replayStage: quest.id,
          nextStage: nextInfo.nextStage,
          nextLabel: nextInfo.nextLabel,
          ctx
        });
      }

      const q = ss.questions[ss.index];
      const letters = ["A", "B", "C", "D", "E", "F"];

      return `
        <section class="stage-shell">
          <div class="stage-topbar">
            <div class="stage-title-group">
              <span class="stage-icon">${esc(quest.icon)}</span>
              <div>
                <h2>${esc(quest.title)}</h2>
                <p>${esc(quest.desc || "Mixed quick-fire showdown — perfect for 2-team battles!")}</p>
              </div>
            </div>
            <span class="stage-badge">Question ${ss.index + 1} / ${ss.questions.length}</span>
          </div>

          ${renderStepDots(ss.questions.length, ss.index, ss.results)}

          <div class="question-box">
            <div class="question-meta">
              <span class="q-badge example">⚡ ${esc(q.typeLabel)}</span>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button class="speak-btn" data-action="speak" data-text="${esc(q.speakText)}">🔊 Listen</button>
                ${!ss.answered && q.hint ? `<button class="btn btn-ghost btn-sm" data-action="bb-hint">💡 Hint</button>` : ""}
              </div>
            </div>
            <div class="clue-text">${esc(q.prompt)}</div>
            ${ss.showHint && q.hint ? `<div class="hint-box">💡 ${esc(q.hint)}</div>` : ""}
          </div>

          <div class="choice-grid">
            ${q.options
              .map((opt, idx) => {
                let cls = "";
                if (ss.answered) {
                  if (norm(opt) === norm(q.answer)) cls = "correct";
                  else if (ss.selectedChoice === opt) cls = "wrong";
                }
                return `
                  <button class="choice-btn ${cls}" data-action="bb-choose" data-val="${esc(opt)}" ${ss.answered ? "disabled" : ""}>
                    <span style="display:flex;align-items:center;gap:10px;">
                      <span class="choice-letter">${letters[idx] || idx + 1}</span>
                      <span>${esc(opt)}</span>
                    </span>
                    ${!ss.answered && idx < 4 ? `<kbd>${idx + 1}</kbd>` : ""}
                  </button>
                `;
              })
              .join("")}
          </div>

          ${
            ss.answered
              ? `
              <div class="feedback-banner ${ss.lastCorrect ? "ok" : "err"}">
                <div class="feedback-text">
                  <strong>${ss.lastCorrect ? "🔥 Awesome! Points scored!" : `💡 Correct answer: "${esc(q.answer)}"`}</strong>
                  <span>${esc(q.hint || "")}</span>
                </div>
                <button class="btn btn-primary" data-action="bb-next">
                  ${ss.index + 1 < ss.questions.length ? "Next Question →" : "Finish Showdown 🏆"}
                </button>
              </div>
            `
              : ""
          }
        </section>
      `;
    },

    handleAction(action, target, quest, ss, ctx) {
      switch (action) {
        case "bb-hint":
          window.SoundFX.click();
          ss.showHint = true;
          ctx.render();
          return true;
        case "bb-choose":
          choose(target.dataset.val, quest, ss, ctx);
          return true;
        case "bb-next":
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
      const num = Number(e.key);
      if (num >= 1 && num <= 4 && !ss.answered && ss.questions[ss.index]) {
        const opt = ss.questions[ss.index].options[num - 1];
        if (opt) {
          choose(opt, quest, ss, ctx);
          return true;
        }
      }
      return false;
    }
  };
})();
