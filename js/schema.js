/**
 * Play2Learn Platform — Asset Schema & Validator (v1.0)
 * Validates and normalizes self-contained lesson JSON assets.
 */

(function () {
  const SUPPORTED_QUEST_TYPES = [
    "flashcards",
    "definition_match",
    "bug_hunter",
    "cloze_passage",
    "sentence_scramble",
    "category_sort",
    "dialogue",
    "boss_blitz"
  ];

  const QUEST_DEFAULTS = {
    flashcards: { icon: "🃏", isWarmup: true },
    definition_match: { icon: "🕵️", isWarmup: false },
    bug_hunter: { icon: "🐞", isWarmup: false },
    cloze_passage: { icon: "✍️", isWarmup: false },
    sentence_scramble: { icon: "🚂", isWarmup: false },
    category_sort: { icon: "🎧", isWarmup: false },
    dialogue: { icon: "💬", isWarmup: false },
    boss_blitz: { icon: "🏆", isWarmup: false }
  };

  function isObj(v) {
    return v !== null && typeof v === "object" && !Array.isArray(v);
  }

  function isNonEmptyStr(v) {
    return typeof v === "string" && v.trim().length > 0;
  }

  function validateQuestData(quest, idx, errors) {
    const prefix = `quests[${idx}] (${quest.id || quest.type || "unnamed"})`;
    const d = quest.data;

    switch (quest.type) {
      case "flashcards": {
        if (!Array.isArray(d) || d.length === 0) {
          errors.push(`${prefix}: "data" must be a non-empty array of flashcard objects.`);
          return;
        }
        d.forEach((c, i) => {
          if (!isObj(c) || !isNonEmptyStr(c.word) || !isNonEmptyStr(c.enDef)) {
            errors.push(`${prefix}.data[${i}]: each flashcard requires "word" and "enDef".`);
          }
        });
        break;
      }

      case "definition_match": {
        if (!Array.isArray(d) || d.length === 0) {
          errors.push(`${prefix}: "data" must be a non-empty array of question items.`);
          return;
        }
        d.forEach((item, i) => {
          if (!isObj(item) || !isNonEmptyStr(item.clue) || !isNonEmptyStr(item.answer)) {
            errors.push(`${prefix}.data[${i}]: requires "clue" and "answer".`);
          }
          if (!Array.isArray(item.options) || item.options.length < 2) {
            errors.push(`${prefix}.data[${i}]: requires "options" array with at least 2 choices.`);
          }
        });
        break;
      }

      case "bug_hunter": {
        if (!Array.isArray(d) || d.length === 0) {
          errors.push(`${prefix}: "data" must be a non-empty array of sentence items.`);
          return;
        }
        d.forEach((item, i) => {
          if (!isObj(item) || !isNonEmptyStr(item.sentence) || typeof item.hasMistake !== "boolean") {
            errors.push(`${prefix}.data[${i}]: requires "sentence" and boolean "hasMistake".`);
          } else if (item.hasMistake && (!isNonEmptyStr(item.wrongWord) || !isNonEmptyStr(item.correctWord))) {
            errors.push(`${prefix}.data[${i}]: when hasMistake is true, requires "wrongWord" and "correctWord".`);
          } else if (item.hasMistake) {
            const target = item.wrongWord.trim().replace(/[.,?!;:"'()]/g, "").toLowerCase();
            const tokens = item.sentence
              .trim()
              .split(/\s+/)
              .map((t) => t.replace(/[.,?!;:"'()]/g, "").toLowerCase());
            if (!tokens.includes(target)) {
              errors.push(
                `${prefix}.data[${i}]: wrongWord "${item.wrongWord}" must match an exact word token in "sentence".`
              );
            }
          }
        });
        break;
      }

      case "cloze_passage": {
        if (!isObj(d) || !Array.isArray(d.segments) || d.segments.length === 0 || !Array.isArray(d.wordBank)) {
          errors.push(`${prefix}: "data" requires "segments" array and "wordBank" array.`);
          return;
        }
        const blanks = d.segments.filter((s) => isObj(s) && s.blankId !== undefined);
        if (blanks.length === 0) {
          errors.push(`${prefix}.data.segments: must contain at least one blank segment ({ blankId, answer }).`);
        }
        blanks.forEach((b, i) => {
          if (!isNonEmptyStr(b.answer)) {
            errors.push(`${prefix}.data.segments blank #${i + 1}: missing "answer".`);
          }
        });
        break;
      }

      case "sentence_scramble": {
        if (!Array.isArray(d) || d.length === 0) {
          errors.push(`${prefix}: "data" must be a non-empty array of scramble items.`);
          return;
        }
        d.forEach((item, i) => {
          if (
            !isObj(item) ||
            !Array.isArray(item.chunks) ||
            item.chunks.length < 2 ||
            !Array.isArray(item.answerOrder) ||
            item.answerOrder.length < 2 ||
            !isNonEmptyStr(item.displaySentence)
          ) {
            errors.push(`${prefix}.data[${i}]: requires "chunks", "answerOrder", and "displaySentence".`);
          }
        });
        break;
      }

      case "category_sort": {
        if (!isObj(d) || !Array.isArray(d.buckets) || d.buckets.length < 2 || !Array.isArray(d.words) || d.words.length === 0) {
          errors.push(`${prefix}: "data" requires "buckets" (>= 2) and non-empty "words" array.`);
          return;
        }
        const bucketIds = new Set(d.buckets.map((b) => b.id));
        d.words.forEach((w, i) => {
          if (!isObj(w) || !isNonEmptyStr(w.word) || !bucketIds.has(w.bucket)) {
            errors.push(`${prefix}.data.words[${i}]: requires "word" and valid "bucket" matching a bucket id.`);
          }
        });
        break;
      }

      case "dialogue": {
        if (!isObj(d) || !isObj(d.speakers) || !Array.isArray(d.lines) || d.lines.length === 0) {
          errors.push(`${prefix}: "data" requires "speakers" object and non-empty "lines" array.`);
          return;
        }
        d.lines.forEach((line, i) => {
          if (!isObj(line) || !isNonEmptyStr(line.speaker) || !Array.isArray(line.segments)) {
            errors.push(`${prefix}.data.lines[${i}]: requires "speaker" and "segments" array.`);
          }
        });
        break;
      }

      case "boss_blitz": {
        if (d !== undefined && d !== null) {
          if (!isObj(d)) {
            errors.push(`${prefix}: "data" must be an object (e.g., { items: [...] } or { autoGenerate: true }).`);
          } else if (Array.isArray(d.items)) {
            d.items.forEach((item, i) => {
              if (!isObj(item) || !isNonEmptyStr(item.prompt) || !isNonEmptyStr(item.answer) || !Array.isArray(item.options) || item.options.length < 2) {
                errors.push(`${prefix}.data.items[${i}]: requires "prompt", "answer", and "options" (>= 2 choices).`);
              }
            });
          }
        }
        break;
      }
    }
  }

  function validateAsset(raw) {
    const errors = [];
    if (!isObj(raw)) {
      return { valid: false, errors: ["Asset root must be a JSON object."] };
    }

    if (raw.schemaVersion !== undefined && String(raw.schemaVersion) !== "1.0") {
      errors.push(`Unsupported schemaVersion "${raw.schemaVersion}". Expected "1.0".`);
    }

    if (!isObj(raw.meta) || !isNonEmptyStr(raw.meta.title)) {
      errors.push('Missing required "meta.title" string.');
    }

    if (raw.playConfig !== undefined && !isObj(raw.playConfig)) {
      errors.push('"playConfig" must be an object.');
    } else if (raw.playConfig?.allowTeamMode === false && raw.playConfig?.allowSoloMode === false) {
      errors.push('playConfig cannot disable both "allowTeamMode" and "allowSoloMode".');
    }

    if (!Array.isArray(raw.quests) || raw.quests.length === 0) {
      errors.push('"quests" must be a non-empty array.');
    } else {
      const seenIds = new Set();
      raw.quests.forEach((q, idx) => {
        if (!isObj(q)) {
          errors.push(`quests[${idx}] must be an object.`);
          return;
        }
        if (!isNonEmptyStr(q.id)) {
          errors.push(`quests[${idx}] is missing a unique "id".`);
        } else if (seenIds.has(q.id)) {
          errors.push(`Duplicate quest id "${q.id}" at quests[${idx}].`);
        } else {
          seenIds.add(q.id);
        }

        if (!SUPPORTED_QUEST_TYPES.includes(q.type)) {
          errors.push(
            `quests[${idx}] has unsupported type "${q.type}". Supported: ${SUPPORTED_QUEST_TYPES.join(", ")}.`
          );
          return;
        }
        if (!isNonEmptyStr(q.title)) {
          errors.push(`quests[${idx}] (${q.id || q.type}) is missing "title".`);
        }
        validateQuestData(q, idx, errors);
      });
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  function normalizeAsset(raw) {
    const meta = {
      book: raw.meta?.book || "Play2Learn Lesson",
      unit: raw.meta?.unit || "Custom Unit",
      title: raw.meta?.title || "Interactive Lesson",
      subtitle: raw.meta?.subtitle || "Interactive classroom & self-study quest",
      ttsLang: raw.meta?.ttsLang || "en-US",
      introNote: raw.meta?.introNote || ""
    };

    const allowTeamMode = raw.playConfig?.allowTeamMode !== false;
    const allowSoloMode = raw.playConfig?.allowSoloMode !== false;
    const defaultMode = !allowTeamMode
      ? "solo"
      : !allowSoloMode
      ? "team"
      : raw.playConfig?.defaultMode === "team"
      ? "team"
      : "solo";

    const playConfig = {
      allowTeamMode,
      allowSoloMode,
      defaultMode,
      goalScore: Number(raw.playConfig?.goalScore) > 0 ? Number(raw.playConfig.goalScore) : 100,
      teamA: {
        name: raw.playConfig?.teamA?.name || "Team Spark",
        mascot: raw.playConfig?.teamA?.mascot || "spark"
      },
      teamB: {
        name: raw.playConfig?.teamB?.name || "Team Nova",
        mascot: raw.playConfig?.teamB?.mascot || "nova"
      }
    };

    const quests = (raw.quests || []).map((q) => {
      const defs = QUEST_DEFAULTS[q.type] || { icon: "📘", isWarmup: false };
      return {
        id: q.id,
        type: q.type,
        short: q.short || q.title,
        badge: q.badge || q.type.replace(/_/g, " "),
        icon: q.icon || defs.icon,
        title: q.title,
        desc: q.desc || "",
        isWarmup: typeof q.isWarmup === "boolean" ? q.isWarmup : defs.isWarmup,
        data: q.data || {}
      };
    });

    return {
      schemaVersion: "1.0",
      meta,
      playConfig,
      quests
    };
  }

  function repairJsonSyntax(rawText) {
    const fixes = [];
    let txt = String(rawText || "").trim();
    if (!txt) return { text: "", fixes };

    // 1. Strip markdown code fences if present
    const fenceMatch = txt.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenceMatch && fenceMatch[1]) {
      txt = fenceMatch[1].trim();
      fixes.push("Removed markdown code fences (```json).");
    }

    // 2. If user missed the very first '{' (starts with a property like "schemaVersion": ...), prepend '{'
    if (!txt.startsWith("{") && /^"[a-zA-Z0-9_]+":/.test(txt.replace(/\s+/g, ""))) {
      txt = "{\n" + txt;
      fixes.push("Added missing opening '{'.");
    }

    // 3. Trim any conversational prose before first '{' and after last '}'
    const firstBrace = txt.indexOf("{");
    if (firstBrace > 0) {
      txt = txt.slice(firstBrace);
      fixes.push("Trimmed extra text before the JSON object.");
    }

    // 4. Replace smart/curly double quotes with standard ASCII quotes
    if (/[\u201C\u201D]/.test(txt)) {
      txt = txt.replace(/[\u201C\u201D]/g, '"');
      fixes.push("Replaced curly quotes with standard double quotes.");
    }

    // 5. Remove trailing commas before } or ]
    const withoutTrailing = txt.replace(/,\s*([}\]])/g, "$1");
    if (withoutTrailing !== txt) {
      txt = withoutTrailing;
      fixes.push("Removed trailing commas.");
    }

    // 6. Balance missing closing ']' or '}' at the end (ignoring characters inside strings)
    const stack = [];
    let inStr = false;
    let escaped = false;
    let balancedEnd = -1;
    for (let i = 0; i < txt.length; i++) {
      const ch = txt[i];
      if (inStr) {
        if (escaped) {
          escaped = false;
        } else if (ch === "\\") {
          escaped = true;
        } else if (ch === '"') {
          inStr = false;
        }
        continue;
      }
      if (ch === '"') {
        inStr = true;
      } else if (ch === "{" || ch === "[") {
        stack.push(ch === "{" ? "}" : "]");
      } else if (ch === "}" || ch === "]") {
        if (stack.length > 0 && stack[stack.length - 1] === ch) {
          stack.pop();
          if (stack.length === 0) {
            balancedEnd = i;
            break;
          }
        }
      }
    }
    if (balancedEnd !== -1 && balancedEnd < txt.length - 1) {
      txt = txt.slice(0, balancedEnd + 1);
      fixes.push("Trimmed extra text after the JSON object.");
    } else if (!inStr && stack.length > 0) {
      // Remove any trailing comma before appending missing closing brackets/braces
      txt = txt.replace(/,\s*$/, "") + stack.reverse().join("");
      fixes.push(`Added ${stack.length} missing closing bracket(s)/brace(s) (${stack.join("")}).`);
    }

    return { text: txt, fixes };
  }

  function repairParsedAsset(raw) {
    const fixes = [];
    if (!isObj(raw)) return { asset: raw, fixes };

    const out = JSON.parse(JSON.stringify(raw));

    if (String(out.schemaVersion || "") !== "1.0") {
      out.schemaVersion = "1.0";
      fixes.push('Set schemaVersion to "1.0".');
    }

    if (!isObj(out.meta)) out.meta = {};
    if (!isNonEmptyStr(out.meta.title)) {
      out.meta.title = "Play2Learn Custom Game";
      fixes.push('Added default "meta.title".');
    }

    if (isObj(out.playConfig) && out.playConfig.allowTeamMode === false && out.playConfig.allowSoloMode === false) {
      out.playConfig.allowSoloMode = true;
      fixes.push('Re-enabled "allowSoloMode" because both modes were disabled.');
    }

    if (Array.isArray(out.quests)) {
      const usedIds = new Set();
      out.quests.forEach((q, idx) => {
        if (!isObj(q)) return;

        if (!isNonEmptyStr(q.id) || usedIds.has(q.id)) {
          let candidate = `activity-${idx + 1}`;
          let n = 1;
          while (usedIds.has(candidate)) {
            candidate = `activity-${idx + 1}-${n++}`;
          }
          q.id = candidate;
          fixes.push(`Assigned unique id "${q.id}" to activity #${idx + 1}.`);
        }
        usedIds.add(q.id);

        if (!isNonEmptyStr(q.title)) {
          q.title = isNonEmptyStr(q.short) ? q.short : `Activity ${idx + 1}`;
          fixes.push(`Added missing title for "${q.id}".`);
        }

        if (q.type === "definition_match" && Array.isArray(q.data)) {
          const allAnswers = q.data.map((x) => x && x.answer).filter(isNonEmptyStr);
          q.data.forEach((item) => {
            if (!isObj(item)) return;
            if (!Array.isArray(item.options) || item.options.length < 2) {
              const pool = [item.answer, ...allAnswers.filter((a) => a !== item.answer)].filter(isNonEmptyStr);
              while (pool.length < 4) pool.push(`Option ${pool.length + 1}`);
              item.options = pool.slice(0, 4);
              fixes.push(`Generated missing options in "${q.id}".`);
            }
          });
        }

        if (q.type === "bug_hunter" && Array.isArray(q.data)) {
          q.data.forEach((item) => {
            if (!isObj(item)) return;
            if (typeof item.hasMistake !== "boolean") {
              item.hasMistake = Boolean(isNonEmptyStr(item.wrongWord) && isNonEmptyStr(item.correctWord));
              fixes.push(`Inferred "hasMistake" in "${q.id}".`);
            }
            if (item.hasMistake && isNonEmptyStr(item.sentence) && isNonEmptyStr(item.wrongWord)) {
              const tokens = item.sentence.trim().split(/\s+/).map((t) => t.replace(/^[^a-zA-Z0-9']+|[^a-zA-Z0-9']+$/g, "").toLowerCase());
              const cleanWrong = item.wrongWord.trim().replace(/^[^a-zA-Z0-9']+|[^a-zA-Z0-9']+$/g, "").toLowerCase();
              if (!tokens.includes(cleanWrong)) {
                const match = tokens.find((t) => t && cleanWrong.includes(t));
                if (match) {
                  item.wrongWord = match;
                  fixes.push(`Aligned wrongWord "${match}" to match sentence token in "${q.id}".`);
                }
              }
            }
          });
        }

        if (q.type === "cloze_passage" && isObj(q.data) && Array.isArray(q.data.segments)) {
          if (!Array.isArray(q.data.wordBank)) {
            const answers = q.data.segments
              .filter((s) => isObj(s) && s.blankId !== undefined && isNonEmptyStr(s.answer))
              .map((s) => s.answer);
            const extras = Array.isArray(q.data.extraWords) ? q.data.extraWords : [];
            q.data.wordBank = [...new Set([...answers, ...extras])];
            fixes.push(`Built missing "wordBank" in "${q.id}".`);
          }
        }

        if (q.type === "sentence_scramble" && Array.isArray(q.data)) {
          q.data.forEach((item) => {
            if (!isObj(item)) return;
            if (!isNonEmptyStr(item.displaySentence) && Array.isArray(item.answerOrder)) {
              item.displaySentence = item.answerOrder.join(" ") + (item.punctuation || ".");
              fixes.push(`Built missing "displaySentence" in "${q.id}".`);
            }
            if ((!Array.isArray(item.answerOrder) || item.answerOrder.length < 2) && isNonEmptyStr(item.displaySentence)) {
              const words = item.displaySentence.replace(/[.!?]+$/, "").trim().split(/\s+/);
              if (words.length >= 2) {
                item.answerOrder = words;
                if (!Array.isArray(item.chunks) || item.chunks.length < 2) {
                  item.chunks = [...words].reverse();
                }
                fixes.push(`Built "chunks" and "answerOrder" from displaySentence in "${q.id}".`);
              }
            }
          });
        }

        if (q.type === "boss_blitz") {
          if (Array.isArray(q.data)) {
            q.data = { items: q.data };
            fixes.push(`Wrapped boss_blitz array into { items: [...] } in "${q.id}".`);
          }
          if (isObj(q.data) && Array.isArray(q.data.items)) {
            q.data.items.forEach((item) => {
              if (!isObj(item)) return;
              if (!Array.isArray(item.options) || item.options.length < 2) {
                const base = isNonEmptyStr(item.answer) ? [item.answer] : ["Option A"];
                while (base.length < 4) base.push(`Option ${String.fromCharCode(65 + base.length)}`);
                item.options = base;
                fixes.push(`Added missing options in boss_blitz "${q.id}".`);
              }
            });
          }
        }
      });
    }

    return { asset: out, fixes };
  }

  function repairAssetText(rawText) {
    const syntax = repairJsonSyntax(rawText);
    if (!syntax.text) {
      return { success: false, text: rawText, fixes: [], errors: ["Please paste or upload a JSON Game Asset first."] };
    }

    let parsed;
    try {
      parsed = JSON.parse(syntax.text);
    } catch (err) {
      return {
        success: false,
        text: syntax.text,
        fixes: syntax.fixes,
        errors: [`Invalid JSON syntax: ${err.message}`]
      };
    }

    const schemaRepair = repairParsedAsset(parsed);
    const allFixes = [...syntax.fixes, ...schemaRepair.fixes];
    const check = validateAsset(schemaRepair.asset);
    const pretty = JSON.stringify(schemaRepair.asset, null, 2);

    return {
      success: check.valid,
      text: pretty,
      raw: schemaRepair.asset,
      normalized: check.valid ? normalizeAsset(schemaRepair.asset) : null,
      fixes: allFixes,
      errors: check.errors
    };
  }

  window.P2L_SCHEMA = {
    SUPPORTED_QUEST_TYPES,
    QUEST_DEFAULTS,
    validateAsset,
    normalizeAsset,
    repairAssetText
  };
})();
