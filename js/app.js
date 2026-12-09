/**
 * Play2Learn Platform — Core Engine
 * Orchestrates ModePicker, Create Mode, Play Mode, Fixed Shell, Team Arena, and Quest Renderers.
 */

(function () {
  const LAST_ASSET_KEY = "play2learn_last_asset_v1";
  const PROGRESS_PREFIX = "play2learn_progress_v1_";

  const CHEER_LINES = ["Roar! Awesome!", "Zoom! +Points!", "Unstoppable!", "Genius move!", "Go! Go! Go!"];
  const OOPS_LINES = ["Oops! Next time!", "So close!", "Keep racing!", "Shake it off!"];

  let moodTimer = null;

  function assetSlug(asset) {
    const raw = `${asset.meta.book}_${asset.meta.unit}_${asset.meta.title}`.toLowerCase();
    return raw.replace(/[^a-z0-9]+/g, "_").slice(0, 60) || "custom";
  }

  function stripCodeFences(text) {
    const trimmed = String(text || "").trim();
    const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
    return match ? match[1].trim() : trimmed;
  }

  function parseAndValidate(rawText) {
    const cleaned = stripCodeFences(rawText);
    if (!cleaned) {
      return { valid: false, errors: ["Please paste or upload a JSON Game Asset first."] };
    }
    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch (err) {
      return { valid: false, errors: [`Invalid JSON syntax: ${err.message}`] };
    }
    const check = window.P2L_SCHEMA.validateAsset(parsed);
    if (!check.valid) {
      return { valid: false, errors: check.errors };
    }
    return {
      valid: true,
      errors: [],
      raw: parsed,
      normalized: window.P2L_SCHEMA.normalizeAsset(parsed)
    };
  }

  function loadLastAssetMeta() {
    try {
      const raw = localStorage.getItem(LAST_ASSET_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.meta ? parsed.meta : null;
    } catch (e) {
      return null;
    }
  }

  function loadLastAssetRaw() {
    try {
      const raw = localStorage.getItem(LAST_ASSET_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function saveLastAsset(rawAsset) {
    try {
      localStorage.setItem(LAST_ASSET_KEY, JSON.stringify(rawAsset));
    } catch (e) {}
  }

  function loadProgress(slug) {
    try {
      const raw = localStorage.getItem(PROGRESS_PREFIX + slug);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  const state = {
    platformMode: "picker", // "picker" | "play" | "create"
    picker: {
      pastedJson: "",
      errors: [],
      loadingSample: false,
      lastAssetMeta: loadLastAssetMeta()
    },
    create: {
      jsonText: "",
      validation: null,
      normalized: null,
      copied: false,
      selectedModes: ["team", "solo"],
      selectedActivities: [
        "flashcards",
        "definition_match",
        "bug_hunter",
        "cloze_passage",
        "sentence_scramble",
        "category_sort",
        "dialogue",
        "boss_blitz"
      ]
    },
    asset: null,
    rawAsset: null,
    assetSlug: "",
    settingsOpen: false,
    view: "home",
    playMode: "team",
    xp: 0,
    streak: 0,
    bestStreak: 0,
    stageStars: {},
    learnedCards: [],
    teams: {
      a: { name: "Team Tigers", mascot: "tiger", score: 0, streak: 0, mood: "idle", bubble: "", floatPts: "" },
      b: { name: "Team Dragons", mascot: "dragon", score: 0, streak: 0, mood: "idle", bubble: "", floatPts: "" },
      turn: "a",
      goalScore: 100,
      victoryShown: false
    },
    soloCoach: {
      mood: "idle",
      msg: "Ready to play? Let's go!"
    },
    modal: null, // null | "answers" | "teams" | "victory"
    stageState: null
  };

  function persist() {
    if (!state.asset || !state.assetSlug) return;
    try {
      localStorage.setItem(
        PROGRESS_PREFIX + state.assetSlug,
        JSON.stringify({
          playMode: state.playMode,
          xp: state.xp,
          bestStreak: state.bestStreak,
          stageStars: state.stageStars,
          learnedCards: state.learnedCards,
          teams: {
            a: { name: state.teams.a.name },
            b: { name: state.teams.b.name },
            goalScore: state.teams.goalScore
          }
        })
      );
    } catch (e) {}
  }

  function activateAsset(rawAsset, normalizedAsset) {
    saveLastAsset(rawAsset);
    state.picker.lastAssetMeta = normalizedAsset.meta;

    const slug = assetSlug(normalizedAsset);
    const saved = loadProgress(slug) || {};
    const allowTeam = normalizedAsset.playConfig.allowTeamMode !== false;
    const allowSolo = normalizedAsset.playConfig.allowSoloMode !== false;

    state.asset = normalizedAsset;
    state.rawAsset = rawAsset;
    state.assetSlug = slug;
    state.settingsOpen = false;
    state.platformMode = "play";
    state.view = "home";
    state.modal = null;
    state.stageState = null;

    let resolvedMode = saved.playMode || normalizedAsset.playConfig.defaultMode || "team";
    if (!allowTeam) resolvedMode = "solo";
    if (!allowSolo) resolvedMode = "team";
    state.playMode = resolvedMode;
    state.xp = saved.xp || 0;
    state.streak = 0;
    state.bestStreak = saved.bestStreak || 0;
    state.learnedCards = Array.isArray(saved.learnedCards) ? saved.learnedCards : [];

    const stars = {};
    normalizedAsset.quests.forEach((q) => {
      if (!q.isWarmup) stars[q.id] = (saved.stageStars && saved.stageStars[q.id]) || 0;
    });
    state.stageStars = stars;

    state.teams = {
      a: {
        name: (saved.teams && saved.teams.a && saved.teams.a.name) || normalizedAsset.playConfig.teamA.name,
        mascot: normalizedAsset.playConfig.teamA.mascot,
        score: 0,
        streak: 0,
        mood: "idle",
        bubble: "",
        floatPts: ""
      },
      b: {
        name: (saved.teams && saved.teams.b && saved.teams.b.name) || normalizedAsset.playConfig.teamB.name,
        mascot: normalizedAsset.playConfig.teamB.mascot,
        score: 0,
        streak: 0,
        mood: "idle",
        bubble: "",
        floatPts: ""
      },
      turn: "a",
      goalScore: (saved.teams && saved.teams.goalScore) || normalizedAsset.playConfig.goalScore || 100,
      victoryShown: false
    };

    state.soloCoach = {
      mood: "idle",
      msg: `Ready for ${normalizedAsset.meta.title}? Let's go!`
    };

    window.SoundFX.setLang(normalizedAsset.meta.ttsLang || "en-US");
    document.title = `Play2Learn — ${normalizedAsset.meta.title}`;
    render();
    window.scrollTo(0, 0);
  }

  function totalStars() {
    return Object.values(state.stageStars).reduce((a, b) => a + b, 0);
  }

  function maxTotalStars() {
    return Object.keys(state.stageStars).length * 3;
  }

  function getFlashcardCount() {
    if (!state.asset) return 0;
    return state.asset.quests
      .filter((q) => q.type === "flashcards" && Array.isArray(q.data))
      .reduce((sum, q) => sum + q.data.length, 0);
  }

  function clearReactionLater() {
    if (moodTimer) clearTimeout(moodTimer);
    moodTimer = setTimeout(() => {
      state.teams.a.mood = "idle";
      state.teams.b.mood = "idle";
      state.teams.a.bubble = "";
      state.teams.b.bubble = "";
      state.teams.a.floatPts = "";
      state.teams.b.floatPts = "";
      state.soloCoach.mood = "idle";
      if (state.platformMode === "play") render();
    }, 1700);
  }

  function recordStageComplete(questId, correct, total) {
    const { computeStars } = window.P2L_UTILS;
    const earned = computeStars(correct, total);
    if (questId && earned > (state.stageStars[questId] || 0)) {
      state.stageStars[questId] = earned;
    }
    persist();
    window.SoundFX.fanfare();
    window.Confetti.burst(60);
    return earned;
  }

  function awardPoints(base = 10, switchTeamAfter = true) {
    const { pickRandom } = window.P2L_UTILS;
    window.SoundFX.correct();
    if (state.playMode === "solo") {
      state.streak += 1;
      if (state.streak > state.bestStreak) state.bestStreak = state.streak;
      const bonus = Math.min((state.streak - 1) * 2, 10);
      const pts = base + bonus;
      state.xp += pts;
      state.soloCoach.mood = "happy";
      state.soloCoach.msg =
        state.streak >= 3
          ? `🔥 ${state.streak} in a row! +${pts} XP!`
          : `${pickRandom(CHEER_LINES)} +${pts} XP`;
      persist();
      clearReactionLater();
      return pts;
    } else {
      const activeKey = state.teams.turn;
      const otherKey = activeKey === "a" ? "b" : "a";
      const team = state.teams[activeKey];
      team.streak += 1;
      const streakBonus = team.streak >= 2 ? 5 : 0;
      const pts = base + streakBonus;
      team.score += pts;
      team.mood = "happy";
      team.bubble = team.streak >= 2 ? `🔥 x${team.streak} Streak!` : pickRandom(CHEER_LINES);
      team.floatPts = `+${pts} PTS!`;
      state.teams[otherKey].mood = "idle";
      state.teams[otherKey].bubble = "";
      state.teams[otherKey].floatPts = "";

      if (team.score >= state.teams.goalScore && !state.teams.victoryShown) {
        state.teams.victoryShown = true;
        team.mood = "winner";
        state.modal = "victory";
        window.SoundFX.fanfare();
        window.Confetti.burst(85);
      } else {
        window.Confetti.burst(20);
        clearReactionLater();
      }

      if (switchTeamAfter) {
        state.teams.turn = otherKey;
      }
      return pts;
    }
  }

  function recordMiss(switchTeamAfter = false) {
    const { pickRandom } = window.P2L_UTILS;
    window.SoundFX.wrong();
    if (state.playMode === "solo") {
      state.streak = 0;
      state.soloCoach.mood = "oops";
      state.soloCoach.msg = pickRandom(OOPS_LINES);
      clearReactionLater();
    } else {
      const activeKey = state.teams.turn;
      const team = state.teams[activeKey];
      team.streak = 0;
      team.mood = "oops";
      team.bubble = pickRandom(OOPS_LINES);
      team.floatPts = "";
      clearReactionLater();
      if (switchTeamAfter) {
        state.teams.turn = activeKey === "a" ? "b" : "a";
      }
    }
  }

  function getContext() {
    return {
      state,
      asset: state.asset,
      totalStars,
      maxTotalStars,
      getFlashcardCount,
      persist,
      render,
      awardPoints,
      recordMiss,
      recordStageComplete
    };
  }

  function getActiveQuest() {
    if (!state.asset || state.view === "home") return null;
    return state.asset.quests.find((q) => q.id === state.view) || null;
  }

  function openStage(stageId) {
    window.SoundFX.stopSpeech();
    window.SoundFX.click();
    const quest = state.asset && state.asset.quests.find((q) => q.id === stageId);
    if (!quest) {
      state.view = "home";
      state.stageState = null;
      render();
      return;
    }
    const renderer = window.P2L_QUESTS[quest.type];
    state.view = quest.id;
    state.stageState = renderer && renderer.init ? renderer.init(quest, state.asset, getContext()) : {};
    render();
    window.scrollTo(0, 0);
  }

  function renderModal(ctx) {
    if (!state.modal) return "";
    if (state.modal === "answers") return window.P2L_ANSWER_KEY.render(ctx);
    if (state.modal === "teams") return window.P2L_ARENA.renderTeamsModal(ctx);
    if (state.modal === "victory") return window.P2L_ARENA.renderVictoryModal(ctx);
    return "";
  }

  function render() {
    const root = document.getElementById("app");
    if (!root) return;

    if (state.platformMode === "picker") {
      state.picker.lastAssetMeta = loadLastAssetMeta();
      root.innerHTML = window.P2L_MODE_PICKER.render(state.picker);
      wireDropzone();
      return;
    }

    if (state.platformMode === "create") {
      root.innerHTML = window.P2L_CREATE_GUIDE.render(state.create);
      return;
    }

    const ctx = getContext();
    const activeQuest = getActiveQuest();
    let content = "";
    if (activeQuest && window.P2L_QUESTS[activeQuest.type]) {
      content = window.P2L_QUESTS[activeQuest.type].render(activeQuest, state.stageState, ctx);
    } else {
      content = window.P2L_SHELL.renderHome(ctx);
    }

    root.innerHTML = `
      ${window.P2L_SHELL.renderHeader(ctx)}
      <div class="desktop-shell">
        ${window.P2L_SHELL.renderSidebar(ctx)}
        <main class="main-content">
          ${content}
        </main>
      </div>
      ${renderModal(ctx)}
    `;

    if (activeQuest && window.P2L_QUESTS[activeQuest.type] && window.P2L_QUESTS[activeQuest.type].afterRender) {
      window.P2L_QUESTS[activeQuest.type].afterRender(activeQuest, state.stageState, ctx);
    }
  }

  function handleFileRead(file, targetMode) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || "");
      if (targetMode === "create") {
        state.create.jsonText = text;
        const res = parseAndValidate(text);
        state.create.validation = { valid: res.valid, errors: res.errors };
        state.create.normalized = res.normalized || null;
        render();
      } else {
        state.picker.pastedJson = text;
        const res = parseAndValidate(text);
        if (res.valid) {
          state.picker.errors = [];
          activateAsset(res.raw, res.normalized);
        } else {
          state.picker.errors = res.errors;
          render();
        }
      }
    };
    reader.readAsText(file);
  }

  function wireDropzone() {
    const dz = document.getElementById("picker-dropzone");
    if (!dz) return;
    dz.addEventListener("dragover", (e) => {
      e.preventDefault();
      dz.classList.add("drag-over");
    });
    dz.addEventListener("dragleave", () => {
      dz.classList.remove("drag-over");
    });
    dz.addEventListener("drop", (e) => {
      e.preventDefault();
      dz.classList.remove("drag-over");
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      handleFileRead(file, "picker");
    });
  }

  async function loadSampleAsset() {
    state.picker.loadingSample = true;
    state.picker.errors = [];
    render();
    try {
      const resp = await fetch("./assets/sample-unit10.json");
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const raw = await resp.json();
      const check = window.P2L_SCHEMA.validateAsset(raw);
      if (!check.valid) {
        state.picker.errors = check.errors;
        state.picker.loadingSample = false;
        render();
        return;
      }
      state.picker.loadingSample = false;
      activateAsset(raw, window.P2L_SCHEMA.normalizeAsset(raw));
    } catch (err) {
      state.picker.loadingSample = false;
      state.picker.errors = [
        `Could not load ./assets/sample-unit10.json (${err.message}). If opening directly via file://, serve via a local web server or paste/upload the JSON file.`
      ];
      render();
    }
  }

  function downloadTextFile(filename, content, mime = "application/json") {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // ---------- Event Delegation ----------

  document.addEventListener("change", (e) => {
    if (e.target.id === "picker-file-input") {
      handleFileRead(e.target.files[0], "picker");
    } else if (e.target.id === "create-file-input") {
      handleFileRead(e.target.files[0], "create");
    }
  });

  document.addEventListener("input", (e) => {
    if (e.target.id === "picker-json-input") {
      state.picker.pastedJson = e.target.value;
      return;
    }
    if (e.target.id === "create-json-input") {
      state.create.jsonText = e.target.value;
      return;
    }
    if (state.platformMode === "play") {
      const activeQuest = getActiveQuest();
      const renderer = activeQuest && window.P2L_QUESTS[activeQuest.type];
      if (renderer && renderer.handleInput) {
        renderer.handleInput(e.target, activeQuest, state.stageState, getContext());
      }
    }
  });

  document.addEventListener("submit", (e) => {
    const form = e.target.closest("[data-form]");
    if (!form) return;
    e.preventDefault();
    const formType = form.dataset.form;

    if (formType === "team-settings") {
      const aName = (document.getElementById("team-a-name").value || "").trim() || "Team Tigers";
      const bName = (document.getElementById("team-b-name").value || "").trim() || "Team Dragons";
      state.teams.a.name = aName;
      state.teams.b.name = bName;
      state.modal = null;
      persist();
      window.SoundFX.click();
      render();
      return;
    }

    if (state.platformMode === "play") {
      const activeQuest = getActiveQuest();
      const renderer = activeQuest && window.P2L_QUESTS[activeQuest.type];
      if (renderer && renderer.handleSubmit) {
        renderer.handleSubmit(formType, activeQuest, state.stageState, getContext());
      }
    }
  });

  document.addEventListener("click", (e) => {
    const target = e.target.closest("[data-action]");
    if (!target) return;

    const action = target.dataset.action;
    if (action === "speak" || action === "fc-learn") e.stopPropagation();

    if (action === "close-modal-backdrop") {
      if (e.target === target) {
        state.modal = null;
        render();
      }
      return;
    }

    switch (action) {
      // --- Mode Picker Actions ---
      case "picker-browse": {
        if (e.target.id === "picker-file-input") return;
        const input = document.getElementById("picker-file-input");
        if (input) input.click();
        return;
      }
      case "picker-load-paste": {
        const res = parseAndValidate(state.picker.pastedJson);
        if (res.valid) {
          state.picker.errors = [];
          activateAsset(res.raw, res.normalized);
        } else {
          state.picker.errors = res.errors;
          render();
        }
        return;
      }
      case "picker-load-sample":
        loadSampleAsset();
        return;
      case "picker-resume": {
        const raw = loadLastAssetRaw();
        if (raw) {
          const check = window.P2L_SCHEMA.validateAsset(raw);
          if (check.valid) {
            activateAsset(raw, window.P2L_SCHEMA.normalizeAsset(raw));
            return;
          }
        }
        state.picker.errors = ["Saved lesson could not be loaded."];
        render();
        return;
      }
      case "open-create-mode":
        window.SoundFX.click();
        state.platformMode = "create";
        render();
        window.scrollTo(0, 0);
        return;
      case "toggle-settings-menu":
        window.SoundFX.click();
        state.settingsOpen = !state.settingsOpen;
        render();
        return;

      case "save-current-game": {
        window.SoundFX.click();
        state.settingsOpen = false;
        const toSave = state.rawAsset || state.asset;
        if (toSave) {
          const fname = `${state.assetSlug || "play2learn-game"}.p2l.json`;
          downloadTextFile(fname, JSON.stringify(toSave, null, 2));
        }
        render();
        return;
      }

      case "back-to-picker":
      case "switch-mode":
        window.SoundFX.stopSpeech();
        window.SoundFX.click();
        state.settingsOpen = false;
        state.platformMode = "picker";
        state.modal = null;
        render();
        window.scrollTo(0, 0);
        return;

      // --- Create Mode Actions ---
      case "create-toggle-playmode": {
        const mode = target.dataset.mode;
        if (mode !== "team" && mode !== "solo") return;
        const modes = Array.isArray(state.create.selectedModes) ? state.create.selectedModes : ["team", "solo"];
        if (modes.includes(mode)) {
          if (modes.length === 1) return; // keep at least 1 mode selected
          state.create.selectedModes = modes.filter((m) => m !== mode);
        } else {
          state.create.selectedModes = [...modes, mode];
        }
        render();
        return;
      }

      case "create-toggle-activity": {
        const type = target.dataset.type;
        if (!type) return;
        const list = state.create.selectedActivities || [];
        if (list.includes(type)) {
          state.create.selectedActivities = list.filter((t) => t !== type);
        } else {
          state.create.selectedActivities = [...list, type];
        }
        render();
        return;
      }

      case "create-select-all-activities":
        state.create.selectedActivities = (window.P2L_CREATE_GUIDE.QUEST_CATALOG || []).map((q) => q.type);
        render();
        return;

      case "create-clear-activities":
        state.create.selectedActivities = [];
        render();
        return;

      case "create-copy-prompt": {
        const prompt = window.P2L_CREATE_GUIDE.getCopyBundle
          ? window.P2L_CREATE_GUIDE.getCopyBundle(state.create)
          : window.P2L_CREATE_GUIDE.getMasterPrompt(state.create);
        state.create.copyError = false;
        const markCopied = () => {
          state.create.copied = true;
          state.create.copyError = false;
          render();
          setTimeout(() => {
            state.create.copied = false;
            if (state.platformMode === "create") render();
          }, 2200);
        };
        const markCopyFailed = () => {
          state.create.copied = false;
          state.create.copyError = true;
          render();
        };
        const fallbackCopy = () => {
          try {
            const ta = document.createElement("textarea");
            ta.value = prompt;
            ta.setAttribute("readonly", "");
            ta.style.position = "fixed";
            ta.style.top = "0";
            ta.style.left = "0";
            ta.style.opacity = "0";
            document.body.appendChild(ta);
            ta.focus();
            ta.select();
            if (ta.setSelectionRange) ta.setSelectionRange(0, prompt.length);
            const ok = document.execCommand && document.execCommand("copy");
            ta.remove();
            if (ok) {
              markCopied();
            } else {
              markCopyFailed();
            }
          } catch (e) {
            markCopyFailed();
          }
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(prompt).then(markCopied).catch(fallbackCopy);
        } else {
          fallbackCopy();
        }
        return;
      }
      case "create-download-prompt": {
        const bundle = window.P2L_CREATE_GUIDE.getCopyBundle
          ? window.P2L_CREATE_GUIDE.getCopyBundle(state.create)
          : window.P2L_CREATE_GUIDE.getMasterPrompt(state.create);
        downloadTextFile("play2learn-ai-prompt.txt", bundle, "text/plain");
        return;
      }
      case "create-download-sample": {
        const sample = window.P2L_CREATE_GUIDE.getSampleJSON
          ? window.P2L_CREATE_GUIDE.getSampleJSON(state.create)
          : window.P2L_CREATE_GUIDE.getMinimalTemplateJSON();
        downloadTextFile("play2learn-sample.json", sample, "application/json");
        return;
      }
      case "create-download-guide":
        fetch("./docs/play2learn-ai-guide.md")
          .then((r) => (r.ok ? r.text() : Promise.reject()))
          .then((md) => downloadTextFile("play2learn-ai-guide.md", md, "text/markdown"))
          .catch(() => downloadTextFile("play2learn-ai-prompt.txt", window.P2L_CREATE_GUIDE.getMasterPrompt(), "text/plain"));
        return;
      case "create-browse-file": {
        const input = document.getElementById("create-file-input");
        if (input) input.click();
        return;
      }
      case "create-load-template":
        state.create.jsonText = window.P2L_CREATE_GUIDE.getMinimalTemplateJSON();
        state.create.validation = null;
        state.create.normalized = null;
        render();
        return;
      case "create-clear":
        state.create.jsonText = "";
        state.create.validation = null;
        state.create.normalized = null;
        render();
        return;
      case "create-validate": {
        const ta = document.getElementById("create-json-input");
        if (ta) state.create.jsonText = ta.value;
        let res = parseAndValidate(state.create.jsonText);
        let autoFixes = [];
        if (!res.valid && window.P2L_SCHEMA.repairAssetText) {
          const repaired = window.P2L_SCHEMA.repairAssetText(state.create.jsonText);
          if (repaired.fixes && repaired.fixes.length > 0) {
            state.create.jsonText = repaired.text;
            autoFixes = repaired.fixes;
          }
          if (repaired.success) {
            res = { valid: true, errors: [], raw: repaired.raw, normalized: repaired.normalized };
          } else {
            res = { valid: false, errors: repaired.errors };
          }
        }
        state.create.validation = { valid: res.valid, errors: res.errors, autoFixes };
        state.create.normalized = res.normalized || null;
        render();
        return;
      }
      case "create-download-json": {
        const ta = document.getElementById("create-json-input");
        if (ta) state.create.jsonText = ta.value;
        const res = parseAndValidate(state.create.jsonText);
        if (res.valid) {
          const fname = `${assetSlug(res.normalized)}.p2l.json`;
          downloadTextFile(fname, JSON.stringify(res.raw, null, 2));
        }
        return;
      }
      case "create-launch-play": {
        const ta = document.getElementById("create-json-input");
        if (ta) state.create.jsonText = ta.value;
        const res = parseAndValidate(state.create.jsonText);
        if (res.valid) {
          activateAsset(res.raw, res.normalized);
        } else {
          state.create.validation = { valid: false, errors: res.errors };
          render();
        }
        return;
      }

      // --- Play Mode Shell Actions ---
      case "go-home":
        window.SoundFX.stopSpeech();
        window.SoundFX.click();
        state.view = "home";
        state.stageState = null;
        render();
        window.scrollTo(0, 0);
        return;

      case "start-battle": {
        state.playMode = "team";
        persist();
        const firstPlayable = state.asset.quests.find((q) => !q.isWarmup) || state.asset.quests[0];
        if (firstPlayable) openStage(firstPlayable.id);
        return;
      }

      case "set-mode": {
        const nextMode = target.dataset.mode;
        if (nextMode === "team" && state.asset?.playConfig?.allowTeamMode === false) return;
        if (nextMode === "solo" && state.asset?.playConfig?.allowSoloMode === false) return;
        window.SoundFX.click();
        state.playMode = nextMode;
        persist();
        render();
        return;
      }

      case "set-turn":
        window.SoundFX.click();
        state.teams.turn = target.dataset.team;
        render();
        return;

      case "set-goal":
        window.SoundFX.click();
        state.teams.goalScore = Number(target.dataset.goal) || 100;
        persist();
        render();
        return;

      case "toggle-mute":
        window.SoundFX.setMuted(!window.SoundFX.isMuted());
        render();
        return;

      case "open-answers":
        window.SoundFX.click();
        state.modal = "answers";
        render();
        return;

      case "open-teams":
        window.SoundFX.click();
        state.modal = "teams";
        render();
        return;

      case "open-victory":
        window.SoundFX.fanfare();
        window.Confetti.burst(75);
        state.modal = "victory";
        render();
        return;

      case "close-modal":
        window.SoundFX.click();
        state.modal = null;
        render();
        return;

      case "reset-team-scores":
        window.SoundFX.click();
        state.teams.a.score = 0;
        state.teams.b.score = 0;
        state.teams.a.streak = 0;
        state.teams.b.streak = 0;
        state.teams.a.mood = "idle";
        state.teams.b.mood = "idle";
        state.teams.a.bubble = "";
        state.teams.b.bubble = "";
        state.teams.turn = "a";
        state.teams.victoryShown = false;
        state.modal = null;
        render();
        return;

      case "reset-progress": {
        window.SoundFX.click();
        state.settingsOpen = false;
        state.xp = 0;
        state.streak = 0;
        state.learnedCards = [];
        Object.keys(state.stageStars).forEach((k) => {
          state.stageStars[k] = 0;
        });
        state.teams.a.score = 0;
        state.teams.b.score = 0;
        state.teams.a.streak = 0;
        state.teams.b.streak = 0;
        state.teams.victoryShown = false;
        persist();
        if (state.view !== "home") openStage(state.view);
        else render();
        return;
      }

      case "open-stage":
        openStage(target.dataset.stage);
        return;

      case "speak":
        window.SoundFX.speak(target.dataset.text, { rate: 0.94 });
        return;
    }

    // --- Delegate to Active Quest Renderer ---
    if (state.platformMode === "play") {
      const activeQuest = getActiveQuest();
      const renderer = activeQuest && window.P2L_QUESTS[activeQuest.type];
      if (renderer && renderer.handleAction) {
        renderer.handleAction(action, target, activeQuest, state.stageState, getContext());
      }
    }
  });

  // ---------- Desktop Keyboard Shortcuts ----------

  document.addEventListener("keydown", (e) => {
    if (state.platformMode !== "play") return;
    const tag = (e.target && e.target.tagName) || "";
    const inInput = tag === "INPUT" || tag === "TEXTAREA";

    if (e.key === "Escape" && state.modal) {
      state.modal = null;
      render();
      return;
    }

    if (inInput || state.modal) return;
    const activeQuest = getActiveQuest();
    if (!activeQuest || !state.stageState) return;

    if (e.code === "Space") {
      const speakBtn = document.querySelector(".main-content .speak-btn");
      if (speakBtn) {
        e.preventDefault();
        speakBtn.click();
      }
      return;
    }

    const renderer = window.P2L_QUESTS[activeQuest.type];
    if (renderer && renderer.handleKey) {
      renderer.handleKey(e, activeQuest, state.stageState, getContext());
    }
  });

  render();
})();
