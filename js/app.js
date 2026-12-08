/**
 * Play2Learn — Unit 10: People & Tech Quest
 * Cambridge Prepare Second Edition · Level 3
 * 100% English UI · Animated Cartoon Mascots · Live 2-Team Race Arena · Desktop Sidebar & Shortcuts
 */

(function () {
  const DATA = window.UNIT10_DATA;
  const ART = window.P2L_ART;
  const STORAGE_KEY = "play2learn_cambridge_l3_u10_v3";

  const STAGE_META = [
    {
      id: "flashcards",
      short: "Vocabulary Lab",
      badge: "Warm-up · 22 words",
      icon: "🃏",
      title: "Vocabulary & Audio Lab",
      desc: "Flip 3D flashcards to practise definitions, IPA pronunciation, and example sentences.",
      isWarmup: true
    },
    {
      id: "ex1",
      short: "Ex 1 · Who's Who",
      badge: "Exercise 1 · 7 items",
      icon: "🕵️",
      title: "Exercise 1: Who's Who?",
      desc: "Read the definitions and choose or type the matching people words.",
      starsKey: "ex1"
    },
    {
      id: "ex2",
      short: "Ex 2 · Bug Hunter",
      badge: "Exercise 2 · 9 items",
      icon: "🐞",
      title: "Exercise 2: Bug Hunter",
      desc: "Decide if each sentence is correct, underline the wrong word, and fix the mistake.",
      starsKey: "ex2"
    },
    {
      id: "ex3",
      short: "Ex 3 · Blog Builder",
      badge: "Exercise 3 · 6 blanks",
      icon: "✍️",
      title: "Exercise 3: Blog Builder",
      desc: "Complete the blog post using the word box — watch out for three extra words!",
      starsKey: "ex3"
    },
    {
      id: "ex4",
      short: "Ex 4 · Word Order",
      badge: "Exercise 4 · 6 items",
      icon: "🚂",
      title: "Exercise 4: Sentence Scramble",
      desc: "Put the jumbled word tiles in the correct order to build complete sentences.",
      starsKey: "ex4"
    },
    {
      id: "ex5",
      short: "Ex 5 · Vowel Sounds",
      badge: "Exercise 5 · 10 words",
      icon: "🎧",
      title: "Exercise 5: Vowel Sound Studio",
      desc: "Listen and sort 10 words into 8 IPA vowel groups with automatic letter underlining.",
      starsKey: "ex5"
    },
    {
      id: "ex6",
      short: "Ex 6 · Chat Quest",
      badge: "Exercise 6 · Dialogue",
      icon: "💬",
      title: "Exercise 6: Chat Quest",
      desc: "Complete the conversation between Sally and Cathy using the first-letter clues.",
      starsKey: "ex6"
    },
    {
      id: "boss",
      short: "Boss Blitz Mix",
      badge: "Showdown · 10 items",
      icon: "🏆",
      title: "Boss Blitz: Unit 10 Showdown",
      desc: "A fast-paced mixed showdown pulling from all 6 exercises — ultimate 2-team battle!",
      starsKey: "boss",
      isBoss: true
    }
  ];

  const CHEER_LINES = ["Roar! Awesome!", "Zoom! +Points!", "Unstoppable!", "Genius move!", "Go! Go! Go!"];
  const OOPS_LINES = ["Oops! Next time!", "So close!", "Keep racing!", "Shake it off!"];

  function loadSaved() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return null;
  }

  const saved = loadSaved() || {};

  const state = {
    view: "home",
    playMode: saved.playMode || "team", // Default to exciting 2-Team Race mode!
    xp: saved.xp || 0,
    streak: 0,
    bestStreak: saved.bestStreak || 0,
    stageStars: Object.assign(
      { ex1: 0, ex2: 0, ex3: 0, ex4: 0, ex5: 0, ex6: 0, boss: 0 },
      saved.stageStars || {}
    ),
    learnedCards: Array.isArray(saved.learnedCards) ? saved.learnedCards : [],
    teams: {
      a: {
        name: (saved.teams && saved.teams.a && saved.teams.a.name) || "Team Tigers",
        score: 0,
        streak: 0,
        mood: "idle",
        bubble: "",
        floatPts: ""
      },
      b: {
        name: (saved.teams && saved.teams.b && saved.teams.b.name) || "Team Dragons",
        score: 0,
        streak: 0,
        mood: "idle",
        bubble: "",
        floatPts: ""
      },
      turn: "a",
      goalScore: (saved.teams && saved.teams.goalScore) || 100,
      victoryShown: false
    },
    soloCoach: {
      mood: "idle",
      msg: "Ready to master Unit 10? Let's go!"
    },
    modal: null, // null | "answers" | "teams" | "victory"
    stageState: null
  };

  let moodTimer = null;

  function persist() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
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

  // ---------- Utilities ----------

  function esc(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function norm(str) {
    return String(str || "")
      .trim()
      .toLowerCase()
      .replace(/[’‘`]/g, "'")
      .replace(/\s+/g, " ");
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function capitalizeFirst(str) {
    return str ? str.charAt(0).toUpperCase() + str.slice(1) : str;
  }

  function starsHTML(count) {
    let out = "";
    for (let i = 1; i <= 3; i++) out += i <= count ? "⭐" : "☆";
    return out;
  }

  function totalStars() {
    return Object.values(state.stageStars).reduce((a, b) => a + b, 0);
  }

  function maxTotalStars() {
    return Object.keys(state.stageStars).length * 3;
  }

  function computeStars(correct, total) {
    if (total <= 0) return 3;
    const ratio = correct / total;
    if (ratio >= 0.9) return 3;
    if (ratio >= 0.65) return 2;
    if (ratio > 0) return 1;
    return 0;
  }

  function letterPatternHint(word) {
    return word
      .split(" ")
      .map((part) => part[0] + " " + "_ ".repeat(Math.max(0, part.length - 1)).trim())
      .join("   /   ");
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
      render();
    }, 1700);
  }

  function recordStageComplete(starsKey, correct, total) {
    const earned = computeStars(correct, total);
    if (starsKey && earned > (state.stageStars[starsKey] || 0)) {
      state.stageStars[starsKey] = earned;
    }
    persist();
    window.SoundFX.fanfare();
    window.Confetti.burst(60);
    return earned;
  }

  function awardPoints(base = 10, switchTeamAfter = true) {
    window.SoundFX.correct();
    if (state.playMode === "solo") {
      state.streak += 1;
      if (state.streak > state.bestStreak) state.bestStreak = state.streak;
      const bonus = Math.min((state.streak - 1) * 2, 10);
      const pts = base + bonus;
      state.xp += pts;
      state.soloCoach.mood = "happy";
      state.soloCoach.msg = state.streak >= 3 ? `🔥 ${state.streak} in a row! +${pts} XP!` : `${pickRandom(CHEER_LINES)} +${pts} XP`;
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

  // ---------- Stage Initializers ----------

  function openStage(stageId) {
    window.SoundFX.stopSpeech();
    window.SoundFX.click();
    state.view = stageId;

    if (stageId === "flashcards") {
      state.stageState = { filter: "all", flipped: {} };
    } else if (stageId === "ex1") {
      state.stageState = {
        index: 0,
        results: [],
        answered: false,
        lastCorrect: null,
        selectedChoice: null,
        typedValue: "",
        showHint: false,
        typingMode: false,
        shuffledOptions: DATA.ex1.map((q) => shuffle(q.options)),
        finished: false,
        earnedStars: 0
      };
    } else if (stageId === "ex2") {
      state.stageState = {
        index: 0,
        results: [],
        phase: "decide",
        wrongTapNote: "",
        selectedFix: null,
        typedFix: "",
        showHint: false,
        typingMode: false,
        lastCorrect: null,
        shuffledOptions: DATA.ex2.map((q) => shuffle(q.options || [])),
        finished: false,
        earnedStars: 0
      };
    } else if (stageId === "ex3") {
      state.stageState = {
        answers: {},
        activeBlank: 2,
        checked: false,
        results: {},
        showHint: false,
        score: 0,
        completedOnce: false
      };
    } else if (stageId === "ex4") {
      state.stageState = {
        index: 0,
        results: [],
        trays: DATA.ex4.map((q) => {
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
    } else if (stageId === "ex5") {
      const remaining = shuffle(DATA.ex5.words.filter((w) => !w.isExample));
      const placed = {};
      DATA.ex5.buckets.forEach((b) => {
        placed[b.id] = [];
      });
      const exampleWord = DATA.ex5.words.find((w) => w.isExample);
      if (exampleWord) placed[exampleWord.bucket].push(exampleWord);
      state.stageState = {
        queue: remaining,
        selectedWord: remaining[0] ? remaining[0].word : null,
        placed,
        mistakes: 0,
        shakeBucket: null,
        feedback: null,
        finished: false,
        earnedStars: 0
      };
    } else if (stageId === "ex6") {
      const shuffledOptions = {};
      DATA.ex6.lines.forEach((line) => {
        line.segments.forEach((seg) => {
          if (seg.blankId && !seg.isExample) {
            shuffledOptions[seg.blankId] = shuffle(seg.options);
          }
        });
      });
      state.stageState = {
        answers: {},
        activeBlank: 2,
        checked: false,
        results: {},
        typingMode: false,
        showHint: false,
        speakingLine: -1,
        score: 0,
        completedOnce: false,
        shuffledOptions
      };
    } else if (stageId === "boss") {
      state.stageState = buildBossStage();
    } else {
      state.stageState = null;
    }

    render();
    window.scrollTo(0, 0);
  }

  function buildBossStage() {
    const pool = [];
    DATA.ex1.slice(1).forEach((q) => {
      pool.push({
        typeLabel: "People Definition",
        prompt: `Who is this? "${q.clue}"`,
        hint: q.hint,
        speakText: q.clue,
        answer: q.answer,
        options: shuffle(q.options)
      });
    });
    DATA.ex2
      .filter((q) => q.hasMistake && !q.isExample)
      .forEach((q) => {
        pool.push({
          typeLabel: "Fix the Mistake",
          prompt: `Replace "${q.wrongWord}" in: "${q.sentence}"`,
          hint: q.explanation,
          speakText: q.sentence,
          answer: q.correctWord,
          options: shuffle(q.options)
        });
      });
    [
      { prompt: "I ______ a short article on my blog every week.", answer: "post", options: ["post", "download", "menu", "site"], hint: "Verb: publish an article online." },
      { prompt: "I usually ______ a photo to go with the story.", answer: "upload", options: ["upload", "record", "search", "menu"], hint: "Verb: put a photo onto the internet." },
      { prompt: "This week I want to ______ a voice message.", answer: "record", options: ["record", "link", "save", "site"], hint: "Verb: capture audio electronically." },
      { prompt: "People can ______ for more information online.", answer: "search", options: ["search", "post", "save", "download"], hint: "Verb: look for information on the web." },
      { prompt: "______ this website address on your computer.", answer: "Save", options: ["Save", "Menu", "Link", "Upload"], hint: "Verb: keep a file or address on your computer." }
    ].forEach((q) => {
      pool.push({
        typeLabel: "Tech Vocabulary",
        prompt: q.prompt,
        hint: q.hint,
        speakText: q.prompt.replace("______", q.answer),
        answer: q.answer,
        options: shuffle(q.options)
      });
    });
    [
      { word: "board", ipa: "/ɔː/", options: ["/ɔː/", "/əʊ/", "/ɜː/", "/ɒ/"] },
      { word: "search", ipa: "/ɜː/", options: ["/ɜː/", "/ɑː/", "/e/", "/ɪ/"] },
      { word: "upload", ipa: "/əʊ/", options: ["/əʊ/", "/ɔː/", "/ɒ/", "/eɪ/"] },
      { word: "contact", ipa: "/ɒ/", options: ["/ɒ/", "/əʊ/", "/ɑː/", "/e/"] },
      { word: "classmate", ipa: "/ɑː/", options: ["/ɑː/", "/e/", "/ɪ/", "/ɔː/"] }
    ].forEach((s) => {
      pool.push({
        typeLabel: "Vowel Sound",
        prompt: `Which vowel sound is in the word "${s.word}"?`,
        hint: `Press Listen to hear the stressed vowel sound in "${s.word}".`,
        speakText: s.word,
        answer: s.ipa,
        options: shuffle(s.options)
      });
    });

    return {
      questions: shuffle(pool).slice(0, 10),
      index: 0,
      results: [],
      answered: false,
      lastCorrect: null,
      selectedChoice: null,
      showHint: false,
      finished: false,
      earnedStars: 0
    };
  }

  // ---------- Live 2-Team Animated Race Arena ----------

  function renderRaceArena() {
    const goal = state.teams.goalScore;
    const pctA = Math.min(100, Math.round((state.teams.a.score / goal) * 100));
    const pctB = Math.min(100, Math.round((state.teams.b.score / goal) * 100));
    const runnerLeftA = Math.min(82, Math.max(2, pctA * 0.8));
    const runnerLeftB = Math.min(82, Math.max(2, pctB * 0.8));

    return `
      <div class="race-arena" aria-label="2-Team Live Race Arena">
        <div class="race-arena-top">
          <div class="race-arena-title">
            <span>🏁 Live 2-Team Race</span>
            <span class="stage-badge">Goal: ${goal} pts</span>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <span class="desktop-shortcuts-hint">
              <span><kbd>1</kbd>–<kbd>4</kbd> Pick</span>
              <span><kbd>Enter</kbd> Next</span>
              <span><kbd>Space</kbd> Audio</span>
            </span>
            <button class="btn btn-ghost btn-sm" data-action="open-teams">✏️ Teams &amp; Goal</button>
            <button class="btn btn-coral btn-sm" data-action="open-victory">🏆 Crown Winner</button>
            ${
              state.view !== "home"
                ? `<button class="btn btn-ghost btn-sm mobile-back-btn" data-action="go-home">← Map</button>`
                : ""
            }
          </div>
        </div>

        <div class="race-lanes">
          <button class="race-lane team-a ${state.teams.turn === "a" ? "active-turn" : ""}" data-action="set-turn" data-team="a" title="Click to give Team 1 the turn">
            <div class="lane-header">
              <span class="lane-name">
                <span>${esc(state.teams.a.name)}</span>
                ${state.teams.turn === "a" ? `<span class="turn-tag">Your Turn</span>` : ""}
                ${state.teams.a.streak >= 2 ? `<span class="lane-streak">🔥 x${state.teams.a.streak}</span>` : ""}
              </span>
              <span class="lane-score-box" style="color:var(--team-a);">
                <span>${state.teams.a.score}</span>
                <span class="lane-goal-small">/ ${goal}</span>
              </span>
            </div>
            <div class="track-road">
              <div class="track-progress-fill" style="width:${pctA}%;"></div>
              <div class="track-runner" style="left:${runnerLeftA}%;">
                ${state.teams.a.floatPts ? `<span class="runner-float-pts">${esc(state.teams.a.floatPts)}</span>` : ""}
                ${state.teams.a.bubble ? `<span class="runner-bubble">${esc(state.teams.a.bubble)}</span>` : ""}
                ${ART.tiger(state.teams.a.mood, 44)}
              </div>
              <span class="track-finish-flag">🏁</span>
            </div>
          </button>

          <button class="race-lane team-b ${state.teams.turn === "b" ? "active-turn" : ""}" data-action="set-turn" data-team="b" title="Click to give Team 2 the turn">
            <div class="lane-header">
              <span class="lane-name">
                <span>${esc(state.teams.b.name)}</span>
                ${state.teams.turn === "b" ? `<span class="turn-tag">Your Turn</span>` : ""}
                ${state.teams.b.streak >= 2 ? `<span class="lane-streak">🔥 x${state.teams.b.streak}</span>` : ""}
              </span>
              <span class="lane-score-box" style="color:var(--team-b);">
                <span>${state.teams.b.score}</span>
                <span class="lane-goal-small">/ ${goal}</span>
              </span>
            </div>
            <div class="track-road">
              <div class="track-progress-fill" style="width:${pctB}%;"></div>
              <div class="track-runner" style="left:${runnerLeftB}%;">
                ${state.teams.b.floatPts ? `<span class="runner-float-pts">${esc(state.teams.b.floatPts)}</span>` : ""}
                ${state.teams.b.bubble ? `<span class="runner-bubble">${esc(state.teams.b.bubble)}</span>` : ""}
                ${ART.dragon(state.teams.b.mood, 44)}
              </div>
              <span class="track-finish-flag">🏁</span>
            </div>
          </button>
        </div>
      </div>
    `;
  }

  // ---------- Header & Sidebar ----------

  function renderHeader() {
    const muted = window.SoundFX.isMuted();
    return `
      <header class="app-header">
        <div class="header-inner">
          <button class="brand" data-action="go-home" aria-label="Go to Overview">
            <span class="brand-mark">🎮</span>
            <span>
              <div class="brand-title">Play2Learn · Unit 10</div>
              <div class="brand-sub">${esc(DATA.meta.book)}</div>
            </span>
          </button>

          <div class="header-controls">
            <span class="level-pill">🎓 Cambridge Level 3</span>

            <div class="segmented" role="group" aria-label="Game Mode">
              <button class="${state.playMode === "team" ? "active" : ""}" data-action="set-mode" data-mode="team">
                🏆 2 Teams Race
              </button>
              <button class="${state.playMode === "solo" ? "active" : ""}" data-action="set-mode" data-mode="solo">
                👤 Solo
              </button>
            </div>

            <button class="icon-pill-btn" data-action="toggle-mute" aria-label="Toggle sound">
              ${muted ? "🔇 Muted" : "🔊 Sound On"}
            </button>

            <button class="icon-pill-btn" data-action="open-answers" title="Teacher Answer Key">
              🔑 Answer Key
            </button>
          </div>
        </div>

        <div class="status-strip">
          ${
            state.playMode === "team"
              ? renderRaceArena()
              : `
              <div class="solo-stats">
                <span class="stat-chip stars">⭐ ${totalStars()} / ${maxTotalStars()} Stars</span>
                <span class="stat-chip">⚡ ${state.xp} XP</span>
                <span class="stat-chip streak">🔥 Streak: ${state.streak}</span>
                <span class="stat-chip">🃏 Mastered: ${state.learnedCards.length}/${DATA.flashcards.length}</span>
              </div>
              <div style="display:flex;align-items:center;gap:12px;">
                <span class="desktop-shortcuts-hint">
                  <span><kbd>1</kbd>–<kbd>4</kbd> Pick</span>
                  <span><kbd>Enter</kbd> Next</span>
                  <span><kbd>Space</kbd> Audio</span>
                </span>
                ${
                  state.view !== "home"
                    ? `<button class="btn btn-ghost btn-sm mobile-back-btn" data-action="go-home">← Lesson Map</button>`
                    : ""
                }
              </div>
            `
          }
        </div>
      </header>
    `;
  }

  function renderSidebar() {
    const pct = Math.round((totalStars() / maxTotalStars()) * 100);
    return `
      <aside class="desktop-sidebar" aria-label="Unit 10 Navigation">
        <div class="sidebar-heading">Unit 10 Quest Map</div>
        <button class="sidebar-nav-btn ${state.view === "home" ? "active" : ""}" data-action="go-home">
          <span class="sidebar-nav-left">
            <span>🏠</span>
            <span class="sidebar-nav-label">Overview</span>
          </span>
        </button>
        ${STAGE_META.map((st) => {
          const stars = st.starsKey ? state.stageStars[st.starsKey] || 0 : null;
          return `
            <button class="sidebar-nav-btn ${state.view === st.id ? "active" : ""}" data-action="open-stage" data-stage="${st.id}">
              <span class="sidebar-nav-left">
                <span>${st.icon}</span>
                <span class="sidebar-nav-label">${esc(st.short)}</span>
              </span>
              <span class="sidebar-stars">
                ${
                  st.isWarmup
                    ? `${state.learnedCards.length}/${DATA.flashcards.length}`
                    : starsHTML(stars)
                }
              </span>
            </button>
          `;
        }).join("")}

        <div class="sidebar-progress">
          <div class="sidebar-progress-label">
            <span>Unit Mastery</span>
            <span>${pct}%</span>
          </div>
          <div class="progress-bar-track" style="margin-bottom:0;height:10px;">
            <div class="progress-bar-fill" style="width:${pct}%"></div>
          </div>
        </div>

        <div class="sidebar-coach">
          ${ART.owl(state.soloCoach.mood, 48)}
          <div class="sidebar-coach-text">
            <strong>Coach Ollie</strong>
            <span>${esc(state.soloCoach.msg)}</span>
          </div>
        </div>
      </aside>
    `;
  }

  // ---------- Home View ----------

  function renderHome() {
    const pct = Math.round((totalStars() / maxTotalStars()) * 100);
    return `
      <section class="hero-banner">
        <div>
          <div class="hero-eyebrow">📘 ${esc(DATA.meta.book)} · ${esc(DATA.meta.unit)}</div>
          <h1>People &amp; Tech Quest</h1>
          <p>
            Race your animated mascots across all 6 activities of
            <strong>Cambridge Prepare Second Edition Level 3 — Unit 10 Vocabulary: Plus</strong>!
            Compete head-to-head in <strong>2-Team Race Mode</strong> (Tiger Spark vs. Dragon Dash)
            or collect all ${maxTotalStars()} stars in <strong>Solo Mode</strong>.
          </p>
          <div class="hero-actions">
            <button class="btn btn-coral" data-action="start-battle">
              🏁 Start 2-Team Battle!
            </button>
            <button class="btn btn-primary" data-action="open-stage" data-stage="flashcards">
              🃏 Vocabulary Lab
            </button>
            <button class="btn btn-ghost" data-action="open-stage" data-stage="boss">
              🏆 Boss Blitz Showdown
            </button>
          </div>
        </div>

        <div class="hero-progress-card">
          ${ART.heroScene()}
          <div class="progress-row">
            <span>Unit 10 Stars</span>
            <span>${pct}% (${totalStars()}/${maxTotalStars()} ⭐)</span>
          </div>
          <div class="progress-bar-track" style="margin-bottom:0;">
            <div class="progress-bar-fill" style="width:${pct}%"></div>
          </div>
        </div>
      </section>

      <div class="section-heading">
        <h2>All 6 Lesson Activities &amp; Showdown</h2>
        <span>Every correct answer pushes your mascot closer to the finish line!</span>
      </div>

      <div class="stage-grid">
        ${STAGE_META.map((st) => {
          const stars = st.starsKey ? state.stageStars[st.starsKey] || 0 : null;
          return `
            <button class="stage-card ${st.isBoss ? "boss-card" : ""}" data-action="open-stage" data-stage="${st.id}">
              <div class="stage-card-top">
                <span class="stage-icon">${st.icon}</span>
                <span class="stage-badge">${esc(st.badge)}</span>
              </div>
              <h3>${esc(st.title)}</h3>
              <p>${esc(st.desc)}</p>
              <div class="stage-card-foot">
                <span class="stars-display">
                  ${
                    st.isWarmup
                      ? `Mastered ${state.learnedCards.length}/${DATA.flashcards.length}`
                      : starsHTML(stars)
                  }
                </span>
                <span class="stage-play-cta">Play →</span>
              </div>
            </button>
          `;
        }).join("")}
      </div>
    `;
  }

  // ---------- Warm-up Flashcards ----------

  function renderFlashcards() {
    const ss = state.stageState;
    const list = DATA.flashcards.filter((c) => ss.filter === "all" || c.category === ss.filter);

    return `
      <section class="stage-shell">
        <div class="stage-topbar">
          <div class="stage-title-group">
            <span class="stage-icon">🃏</span>
            <div>
              <h2>Vocabulary &amp; Audio Lab</h2>
              <p>Click any card to flip between word, IPA, definition, and example sentence.</p>
            </div>
          </div>
          <button class="btn btn-primary btn-sm" data-action="open-stage" data-stage="ex1">
            Continue to Exercise 1 →
          </button>
        </div>

        <div class="filter-row">
          <button class="btn btn-sm ${ss.filter === "all" ? "btn-primary" : "btn-ghost"}" data-action="fc-filter" data-filter="all">
            All Words (${DATA.flashcards.length})
          </button>
          <button class="btn btn-sm ${ss.filter === "people" ? "btn-primary" : "btn-ghost"}" data-action="fc-filter" data-filter="people">
            👥 People (10)
          </button>
          <button class="btn btn-sm ${ss.filter === "tech" ? "btn-primary" : "btn-ghost"}" data-action="fc-filter" data-filter="tech">
            💻 Internet &amp; Tech (12)
          </button>
        </div>

        <div class="flashcard-grid">
          ${list
            .map((card) => {
              const isFlipped = Boolean(ss.flipped[card.id]);
              const isLearned = state.learnedCards.includes(card.id);
              return `
                <div class="flashcard ${isFlipped ? "flipped" : ""}" data-action="fc-flip" data-id="${esc(card.id)}">
                  <div class="flashcard-inner">
                    <div class="flashcard-face front">
                      ${isLearned ? `<span class="fc-learned-badge">✓ Mastered</span>` : ""}
                      <div class="fc-emoji">${card.icon}</div>
                      <div>
                        <div class="fc-word">${esc(card.word)}</div>
                        <div class="fc-ipa">${esc(card.ipa)}</div>
                      </div>
                      <div style="display:flex;gap:8px;align-items:center;">
                        <button class="speak-btn" data-action="speak" data-text="${esc(card.word)}">🔊 Listen</button>
                        <span style="font-size:0.78rem;color:var(--muted);font-weight:700;">Click to flip</span>
                      </div>
                    </div>
                    <div class="flashcard-face back">
                      <div class="fc-def">${esc(card.enDef)}</div>
                      <div class="fc-example">"${esc(card.example)}"</div>
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                        <button class="speak-btn" style="padding:5px 10px;font-size:0.8rem;" data-action="speak" data-text="${esc(card.example)}">🔊 Example</button>
                        <button class="btn btn-sm ${isLearned ? "btn-primary" : "btn-ghost"}" style="white-space:nowrap;padding:5px 10px;font-size:0.8rem;" data-action="fc-learn" data-id="${esc(card.id)}">
                          ${isLearned ? "✓ Mastered" : "+ Master"}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              `;
            })
            .join("")}
        </div>
      </section>
    `;
  }

  // ---------- Stage 1: Ex 1 People Definitions ----------

  function renderEx1() {
    const ss = state.stageState;
    if (ss.finished) {
      return renderSummary({
        title: "Exercise 1 Complete: Who's Who?",
        correct: ss.results.filter(Boolean).length,
        total: DATA.ex1.length,
        stars: ss.earnedStars,
        replayStage: "ex1",
        nextStage: "ex2",
        nextLabel: "Next: Exercise 2 (Bug Hunter) →"
      });
    }

    const q = DATA.ex1[ss.index];
    const choices = ss.shuffledOptions[ss.index];
    const letters = ["A", "B", "C", "D"];

    return `
      <section class="stage-shell">
        <div class="stage-topbar">
          <div class="stage-title-group">
            <span class="stage-icon">🕵️</span>
            <div>
              <h2>Exercise 1: Who's Who?</h2>
              <p>Read the definitions and choose or write the people words.</p>
            </div>
          </div>
          <span class="stage-badge">Item ${ss.index + 1} / ${DATA.ex1.length}</span>
        </div>

        ${renderStepDots(DATA.ex1.length, ss.index, ss.results)}

        <div class="question-box">
          <div class="question-meta">
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <span class="q-badge">${q.icon} Definition #${q.id}</span>
              ${q.isExample ? `<span class="q-badge example">✨ Worksheet Example (relative)</span>` : ""}
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="speak-btn" data-action="speak" data-text="${esc(q.clue)}">🔊 Listen</button>
              ${!ss.answered ? `<button class="btn btn-ghost btn-sm" data-action="ex1-hint">💡 Hint</button>` : ""}
              ${
                !ss.answered
                  ? `<button class="btn btn-ghost btn-sm" data-action="ex1-toggle-typing">
                      ${ss.typingMode ? "🎯 Multiple Choice" : "⌨️ Type Answer"}
                    </button>`
                  : ""
              }
            </div>
          </div>

          <div class="clue-text">"${esc(q.clue)}"</div>

          ${
            ss.showHint
              ? `<div class="hint-box">💡 Hint: ${esc(q.hint)} · Letters: <code>${esc(letterPatternHint(q.answer))}</code></div>`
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
                    <button class="choice-btn ${cls}" data-action="ex1-choose" data-val="${esc(opt)}" ${ss.answered ? "disabled" : ""}>
                      <span style="display:flex;align-items:center;gap:10px;">
                        <span class="choice-letter">${letters[idx]}</span>
                        <span>${esc(opt)}</span>
                      </span>
                      <span style="display:flex;align-items:center;gap:6px;">
                        ${!ss.answered ? `<kbd>${idx + 1}</kbd>` : ""}
                        ${ss.answered && norm(opt) === norm(q.answer) ? "✓" : ""}
                      </span>
                    </button>
                  `;
                })
                .join("")}
            </div>
          `
            : `
            <form class="typing-row" data-form="ex1-type">
              <input
                type="text"
                class="text-input"
                id="ex1-input"
                placeholder="Type the matching people word..."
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
                <button class="btn btn-primary" data-action="ex1-next">
                  ${ss.index + 1 < DATA.ex1.length ? "Next Item →" : "See Results 🏆"}
                </button>
              </div>
            </div>
          `
            : ""
        }
      </section>
    `;
  }

  // ---------- Stage 2: Ex 2 Bug Hunter ----------

  function renderEx2() {
    const ss = state.stageState;
    if (ss.finished) {
      return renderSummary({
        title: "Exercise 2 Complete: Bug Hunter!",
        correct: ss.results.filter(Boolean).length,
        total: DATA.ex2.length,
        stars: ss.earnedStars,
        replayStage: "ex2",
        nextStage: "ex3",
        nextLabel: "Next: Exercise 3 (Blog Builder) →"
      });
    }

    const q = DATA.ex2[ss.index];
    const tokens = q.sentence.split(" ");
    const choices = ss.shuffledOptions[ss.index] || [];
    const letters = ["A", "B", "C", "D"];

    return `
      <section class="stage-shell">
        <div class="stage-topbar">
          <div class="stage-title-group">
            <span class="stage-icon">🐞</span>
            <div>
              <h2>Exercise 2: Bug Hunter</h2>
              <p>Underline and correct the mistakes in six of the sentences and question.</p>
            </div>
          </div>
          <span class="stage-badge">Sentence ${ss.index + 1} / ${DATA.ex2.length}</span>
        </div>

        ${renderStepDots(DATA.ex2.length, ss.index, ss.results)}

        <div class="question-box">
          <div class="question-meta">
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <span class="q-badge">Item #${q.id}</span>
              ${ART.bugBadge(ss.phase === "resolved" && ss.lastCorrect)}
              ${q.isExample ? `<span class="q-badge example">✨ Example (penfriends → guests)</span>` : ""}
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
              ${ss.phase !== "resolved" ? `<button class="btn btn-ghost btn-sm" data-action="ex2-hint">💡 Hint</button>` : ""}
              ${
                ss.phase === "fixWord"
                  ? `<button class="btn btn-ghost btn-sm" data-action="ex2-toggle-typing">
                      ${ss.typingMode ? "🎯 Multiple Choice" : "⌨️ Type Answer"}
                    </button>`
                  : ""
              }
            </div>
          </div>

          <div class="sentence-tokens">
            ${tokens
              .map((tok, i) => {
                const clean = tok.replace(/[.,?!]/g, "").toLowerCase();
                const isTarget = q.wrongWord && clean === q.wrongWord.toLowerCase();
                let cls = "";
                if (ss.phase === "pickWord") cls = "selectable";
                if ((ss.phase === "fixWord" || ss.phase === "resolved") && isTarget) {
                  cls = ss.phase === "resolved" && ss.lastCorrect ? "fixed-right" : "underlined-wrong";
                }
                const display =
                  ss.phase === "resolved" && isTarget && q.correctWord
                    ? tok.replace(new RegExp(q.wrongWord, "i"), q.correctWord)
                    : tok;
                return `
                  <button
                    type="button"
                    class="word-token ${cls}"
                    ${ss.phase === "pickWord" ? `data-action="ex2-tap-word" data-idx="${i}"` : "disabled"}
                  >${esc(display)}</button>
                `;
              })
              .join("")}
          </div>

          ${ss.showHint ? `<div class="hint-box">💡 Hint: ${esc(q.hint)}</div>` : ""}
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
              <button class="choice-btn" data-action="ex2-decide" data-choice="correct">
                <span>✅ This sentence is CORRECT</span>
                <kbd>1</kbd>
              </button>
              <button class="choice-btn" data-action="ex2-decide" data-choice="mistake">
                <span>🔍 There is a MISTAKE</span>
                <kbd>2</kbd>
              </button>
            </div>
          `
            : ""
        }

        ${
          ss.phase === "fixWord"
            ? !ss.typingMode
              ? `
                <div style="margin-bottom:10px;font-weight:800;color:var(--ink-soft);">
                  Replace <span style="color:var(--rose-dark);text-decoration:line-through;">${esc(q.wrongWord)}</span> with the correct word:
                </div>
                <div class="choice-grid">
                  ${choices
                    .map(
                      (opt, idx) => `
                    <button class="choice-btn" data-action="ex2-fix-choose" data-val="${esc(opt)}">
                      <span style="display:flex;align-items:center;gap:10px;">
                        <span class="choice-letter">${letters[idx]}</span>
                        <span>${esc(opt)}</span>
                      </span>
                      <kbd>${idx + 1}</kbd>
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
                <form class="typing-row" data-form="ex2-fix-type">
                  <input
                    type="text"
                    class="text-input"
                    id="ex2-input"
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
                <span>${esc(q.explanation)}</span>
              </div>
              <button class="btn btn-primary" data-action="ex2-next">
                ${ss.index + 1 < DATA.ex2.length ? "Next Sentence →" : "See Results 🏆"}
              </button>
            </div>
          `
            : ""
        }
      </section>
    `;
  }

  // ---------- Stage 3: Ex 3 Blog Builder ----------

  function renderEx3() {
    const ss = state.stageState;
    const usedWords = new Set(Object.values(ss.answers).map((w) => norm(w)));
    const totalBlanks = 6;
    const filledCount = Object.keys(ss.answers).length;
    const activeSeg = DATA.ex3.segments.find((s) => s.blankId === ss.activeBlank);

    return `
      <section class="stage-shell">
        <div class="stage-topbar">
          <div class="stage-title-group">
            <span class="stage-icon">✍️</span>
            <div>
              <h2>Exercise 3: Blog Builder</h2>
              <p>Complete the text with the words from the box. There are three extra words.</p>
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <span class="stage-badge">Filled ${filledCount} / ${totalBlanks}</span>
            <button class="speak-btn" data-action="speak" data-text="${esc(DATA.ex3.fullText)}">🔊 Read Blog Aloud</button>
          </div>
        </div>

        <div class="desktop-split">
          <div class="blog-paper">
            <div class="blog-header">
              <div style="display:flex;align-items:center;gap:10px;">
                <span style="font-size:1.5rem;">🌐</span>
                <div>
                  <div style="font-family:var(--font-display);font-weight:700;font-size:1.12rem;">My Weekly School &amp; Sports Blog</div>
                  <div style="font-size:0.82rem;color:var(--muted);font-weight:700;">Click a blank (2–7), then pick a word from the Word Box</div>
                </div>
              </div>
              <button class="btn btn-ghost btn-sm" data-action="ex3-hint">
                💡 ${ss.showHint ? "Hide Hint" : "Show Hint"}
              </button>
            </div>

            <div class="blog-paragraph">
              ${DATA.ex3.segments
                .map((seg) => {
                  if (seg.text) return esc(seg.text);
                  if (seg.isExample) {
                    return `<span class="inline-blank example" title="Worksheet example">① ${esc(seg.answer)}</span>`;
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
                  return `<button type="button" class="inline-blank ${cls}" data-action="ex3-select-blank" data-blank="${seg.blankId}">${esc(displayVal)}</button>`;
                })
                .join("")}
            </div>

            ${
              activeSeg && ss.showHint && !ss.checked
                ? `<div class="hint-box">💡 Clue for blank (${activeSeg.blankId}): <strong>${esc(activeSeg.hint)}</strong></div>`
                : ""
            }
          </div>

          <div class="sticky-panel">
            <div class="word-bank">
              <div class="word-bank-title">
                <span>📦 Word Box</span>
                <span style="color:var(--coral-dark);font-size:0.84rem;">⚠️ Watch out: 3 extra distractor words!</span>
              </div>
              <div class="bank-chips">
                <button type="button" class="bank-chip used" disabled>blog ✓</button>
                ${DATA.ex3.wordBank
                  .map((w) => {
                    const isUsed = usedWords.has(norm(w));
                    return `
                      <button
                        type="button"
                        class="bank-chip ${isUsed ? "used" : ""}"
                        data-action="ex3-pick-word"
                        data-word="${esc(w)}"
                        ${isUsed ? "disabled" : ""}
                      >${esc(w)}</button>
                    `;
                  })
                  .join("")}
              </div>

              <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:18px;">
                <button class="btn btn-primary" style="flex:1;" data-action="ex3-check" ${filledCount < totalBlanks ? "disabled" : ""}>
                  Check Blog ✓
                </button>
                <button class="btn btn-ghost" data-action="ex3-reset">↺ Reset</button>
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
                          ? `🎉 Perfect ${ss.score}/${totalBlanks}! The 3 extra words are: download, menu, site.`
                          : `You got ${ss.score}/${totalBlanks} right! Click any red blank to swap your answer.`
                      }
                    </strong>
                    <span>${
                      ss.score === totalBlanks
                        ? "Try clicking 'Read Blog Aloud' to practise pronunciation!"
                        : "Tip: Look at the noun right after each blank (article, photo, websites, voice message)."
                    }</span>
                  </div>
                  ${
                    ss.score === totalBlanks
                      ? `<button class="btn btn-coral btn-sm" data-action="open-stage" data-stage="ex4">Next: Exercise 4 →</button>`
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
  }

  // ---------- Stage 4: Ex 4 Sentence Scramble ----------

  function renderEx4() {
    const ss = state.stageState;
    if (ss.finished) {
      return renderSummary({
        title: "Exercise 4 Complete: Sentence Scramble!",
        correct: ss.results.filter(Boolean).length,
        total: DATA.ex4.length,
        stars: ss.earnedStars,
        replayStage: "ex4",
        nextStage: "ex5",
        nextLabel: "Next: Exercise 5 (Vowel Sound Studio) →"
      });
    }

    const q = DATA.ex4[ss.index];
    const placedIds = new Set(ss.placed.map((p) => p.id));
    const trayItems = ss.trays[ss.index].filter((item) => !placedIds.has(item.id));

    return `
      <section class="stage-shell">
        <div class="stage-topbar">
          <div class="stage-title-group">
            <span class="stage-icon">🚂</span>
            <div>
              <h2>Exercise 4: Sentence Scramble</h2>
              <p>Put the words in the correct order to make sentences.</p>
            </div>
          </div>
          <span class="stage-badge">Sentence ${ss.index + 1} / ${DATA.ex4.length}</span>
        </div>

        ${renderStepDots(DATA.ex4.length, ss.index, ss.results)}

        <div class="question-box">
          <div class="question-meta">
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <span class="q-badge">Item #${q.id} (Ends with "${q.punctuation}")</span>
              ${q.isExample ? `<span class="q-badge example">✨ Worksheet Example</span>` : ""}
            </div>
            ${!ss.answered ? `<button class="btn btn-ghost btn-sm" data-action="ex4-hint">💡 Place Next Word</button>` : ""}
          </div>

          ${ss.showHint ? `<div class="hint-box">💡 Structure tip: ${esc(q.hint)}</div>` : ""}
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
                    data-action="ex4-remove"
                    data-pos="${i}"
                    ${ss.answered ? "disabled" : ""}
                  >${esc(i === 0 ? capitalizeFirst(tile.text) : tile.text)}</button>
                `
                  )
                  .join("") + `<span style="font-family:var(--font-display);font-size:1.3rem;font-weight:700;color:var(--teal-dark);">${q.punctuation}</span>`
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
                    data-action="ex4-place"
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
              <button class="btn btn-primary" data-action="ex4-check" ${trayItems.length > 0 ? "disabled" : ""}>
                Check Sentence ✓
              </button>
              <button class="btn btn-ghost" data-action="ex4-clear" ${ss.placed.length === 0 ? "disabled" : ""}>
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
                <button class="btn btn-primary" data-action="ex4-next">
                  ${ss.index + 1 < DATA.ex4.length ? "Next Sentence →" : "See Results 🏆"}
                </button>
              </div>
            </div>
          `
        }
      </section>
    `;
  }

  // ---------- Stage 5: Ex 5 Pronunciation Vowel Sounds ----------

  function renderEx5() {
    const ss = state.stageState;
    if (ss.finished) {
      const score = Math.max(1, 9 - ss.mistakes);
      return renderSummary({
        title: "Exercise 5 Complete: Vowel Sound Studio!",
        correct: Math.min(9, score),
        total: 9,
        stars: ss.earnedStars,
        replayStage: "ex5",
        nextStage: "ex6",
        nextLabel: "Next: Exercise 6 (Chat Quest) →",
        extraNote: "All 10 words sorted into the 8 IPA vowel sound groups with target vowel letters underlined!"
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
            <span class="stage-icon">🎧</span>
            <div>
              <h2>Exercise 5: Pronunciation — Vowel Sounds</h2>
              <p>Complete the table with the words from the box. Underline the letters that make the sound. Listen and check.</p>
            </div>
          </div>
          <span class="stage-badge">${ss.queue.length} / 9 left</span>
        </div>

        <div class="desktop-split-sound">
          <div class="sound-active-card sticky-panel">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
              <strong style="font-family:var(--font-display);font-size:1.06rem;">1. Pick &amp; listen to a word</strong>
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
              Word Queue (click to select &amp; hear):
            </div>
            <div class="sound-queue">
              ${ss.queue
                .map(
                  (w) => `
                <button
                  type="button"
                  class="sound-word-chip ${ss.selectedWord === w.word ? "selected" : ""}"
                  data-action="ex5-select"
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
                : `<div class="hint-box" style="margin-top:14px;">2. Click the matching IPA vowel bucket on the right to sort the selected word!</div>`
            }
          </div>

          <div class="sound-buckets-grid">
            ${DATA.ex5.buckets
              .map((bucket) => {
                const items = ss.placed[bucket.id] || [];
                const remainingSlots = Math.max(0, bucket.maxSlots - items.length);
                const canDrop = remainingSlots > 0 && Boolean(activeObj);
                return `
                  <div
                    class="sound-bucket ${canDrop ? "clickable" : ""} ${ss.shakeBucket === bucket.id ? "shake" : ""}"
                    ${canDrop ? `data-action="ex5-drop" data-bucket="${bucket.id}" role="button" tabindex="0"` : ""}
                  >
                    <div class="bucket-head">
                      <span class="bucket-ipa">${esc(bucket.ipa)}</span>
                      <span class="bucket-cue">${esc(bucket.cue)}</span>
                    </div>
                    <div class="bucket-slots">
                      ${items
                        .map(
                          (item) => `
                        <button
                          type="button"
                          class="sorted-word-pill"
                          data-action="speak"
                          data-text="${esc(item.word)}"
                          title="Click to hear ${esc(item.word)} (${esc(item.ipa)})"
                        >
                          <span>${esc(item.parts[0])}<span class="vowel-underline">${esc(item.parts[1])}</span>${esc(item.parts[2])}</span>
                          <span style="font-size:0.78rem;">🔊</span>
                        </button>
                      `
                        )
                        .join("")}
                      ${Array.from({ length: remainingSlots })
                        .map(() => `<span class="empty-slot-hint">+ Drop word here</span>`)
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
  }

  // ---------- Stage 6: Ex 6 Chat Quest ----------

  function renderEx6() {
    const ss = state.stageState;
    const blankIds = [2, 3, 4, 5, 6, 7, 8];
    const filledCount = blankIds.filter((id) => (ss.answers[id] || "").trim().length > 0).length;

    let activeSeg = null;
    DATA.ex6.lines.forEach((line) => {
      line.segments.forEach((seg) => {
        if (seg.blankId === ss.activeBlank) activeSeg = seg;
      });
    });

    return `
      <section class="stage-shell">
        <div class="stage-topbar">
          <div class="stage-title-group">
            <span class="stage-icon">💬</span>
            <div>
              <h2>Exercise 6: Chat Quest</h2>
              <p>Complete the conversation with suitable words using the first-letter clues.</p>
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <span class="stage-badge">Filled ${filledCount} / 7</span>
            <button class="btn btn-ghost btn-sm" data-action="ex6-toggle-typing">
              ${ss.typingMode ? "🎯 Use Word Picker" : "⌨️ Type in Blanks"}
            </button>
            <button class="speak-btn" data-action="ex6-play-dialogue">🔊 Play Full Dialogue</button>
          </div>
        </div>

        <div class="desktop-split">
          <div class="chat-thread">
            ${DATA.ex6.lines
              .map((line, lineIdx) => {
                const sp = DATA.ex6.speakers[line.speaker];
                return `
                  <div class="chat-row ${sp.side === "right" ? "right" : ""} ${ss.speakingLine === lineIdx ? "speaking" : ""}">
                    ${ART.avatar(line.speaker)}
                    <div class="chat-bubble">
                      <div class="chat-speaker">${esc(sp.name)}</div>
                      <div>
                        ${line.segments
                          .map((seg) => {
                            if (seg.text) return esc(seg.text);
                            if (seg.isExample) {
                              return `<span class="inline-blank example">① ${esc(seg.answer)}</span>`;
                            }
                            const val = ss.answers[seg.blankId] || "";
                            if (ss.typingMode) {
                              const statusCls = ss.checked
                                ? ss.results[seg.blankId]
                                  ? "ok"
                                  : "err"
                                : "";
                              const placeholder = `${seg.firstLetter}${"_".repeat(Math.max(3, seg.answer.length - 1))}`;
                              return `<input
                                type="text"
                                class="chat-input-inline ${statusCls}"
                                data-chat-blank="${seg.blankId}"
                                value="${esc(val)}"
                                placeholder="${esc(placeholder)}"
                                aria-label="Blank ${seg.blankId} starting with ${seg.firstLetter}"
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
                              const label = val ? val : `(${seg.blankId}) ${seg.firstLetter}____`;
                              return `<button type="button" class="inline-blank ${cls}" data-action="ex6-select-blank" data-blank="${seg.blankId}">${esc(label)}</button>`;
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
                      🎯 Blank (${activeSeg.blankId}) — starts with "${esc(activeSeg.firstLetter.toUpperCase())}"
                    </strong>
                    <div style="color:var(--teal-dark);font-weight:700;font-size:0.88rem;margin-top:4px;">
                      💡 Clue: ${esc(activeSeg.hint)}
                    </div>
                  </div>
                  <div style="display:grid;gap:9px;margin-top:12px;">
                    ${(ss.shuffledOptions[activeSeg.blankId] || activeSeg.options)
                      .map(
                        (opt, idx) => `
                      <button
                        type="button"
                        class="choice-btn ${ss.answers[activeSeg.blankId] === opt ? "correct" : ""}"
                        style="padding:12px 15px;font-size:1rem;"
                        data-action="ex6-pick-opt"
                        data-blank="${activeSeg.blankId}"
                        data-val="${esc(opt)}"
                      >
                        <span>${esc(opt)}</span>
                        <kbd>${idx + 1}</kbd>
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
                    <span style="color:var(--muted);font-size:0.85rem;">Type directly into blanks (2)–(8) inside the chat bubbles.</span>
                  </div>
                  <button class="btn btn-ghost btn-sm" data-action="ex6-toggle-hint">
                    💡 ${ss.showHint ? "Hide Clues" : "Show All Clues"}
                  </button>
                  ${
                    ss.showHint
                      ? `<div class="hint-box" style="font-size:0.84rem;line-height:1.6;">
                          (2) g...: people staying for the weekend<br>
                          (3) c...: activity at the Vertical Club<br>
                          (4) m...: someone in a club<br>
                          (5) s...: look online<br>
                          (6) c...: friend in your class<br>
                          (7) b...: website with articles<br>
                          (8) l...: clickable web address
                        </div>`
                      : ""
                  }
                </div>
              `
            }

            <div class="word-bank">
              <div style="display:flex;flex-wrap:wrap;gap:10px;">
                <button class="btn btn-primary" style="flex:1;" data-action="ex6-check" ${filledCount < 7 ? "disabled" : ""}>
                  Check Dialogue ✓
                </button>
                <button class="btn btn-ghost" data-action="ex6-reset">↺ Reset</button>
              </div>
              ${
                ss.checked
                  ? `
                  <div class="feedback-banner ${ss.score === 7 ? "ok" : "err"}" style="margin-top:14px;">
                    <div class="feedback-text">
                      <strong>
                        ${
                          ss.score === 7
                            ? "🎉 Amazing! 7/7 blanks completed!"
                            : `You scored ${ss.score}/7! Review the red blanks and try again.`
                        }
                      </strong>
                      <span>${
                        ss.score === 7
                          ? "Press 'Play Full Dialogue' to hear Sally and Cathy's conversation!"
                          : "Hint: Check singular vs. plural ('some guests') and 'Vertical Club' → climbing."
                      }</span>
                    </div>
                    ${
                      ss.score === 7
                        ? `<button class="btn btn-coral btn-sm" data-action="open-stage" data-stage="boss">Play Boss Blitz 🏆</button>`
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
  }

  // ---------- Boss Blitz ----------

  function renderBoss() {
    const ss = state.stageState;
    if (ss.finished) {
      return renderSummary({
        title: "Boss Blitz Complete!",
        correct: ss.results.filter(Boolean).length,
        total: ss.questions.length,
        stars: ss.earnedStars,
        replayStage: "boss",
        nextStage: "home",
        nextLabel: "Back to Overview 🏠"
      });
    }

    const q = ss.questions[ss.index];
    const letters = ["A", "B", "C", "D"];

    return `
      <section class="stage-shell">
        <div class="stage-topbar">
          <div class="stage-title-group">
            <span class="stage-icon">🏆</span>
            <div>
              <h2>Boss Blitz: Unit 10 Showdown</h2>
              <p>Mixed quick-fire showdown covering all 6 exercises — perfect for 2-team battles!</p>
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
              ${!ss.answered ? `<button class="btn btn-ghost btn-sm" data-action="boss-hint">💡 Hint</button>` : ""}
            </div>
          </div>
          <div class="clue-text">${esc(q.prompt)}</div>
          ${ss.showHint ? `<div class="hint-box">💡 ${esc(q.hint)}</div>` : ""}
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
                <button class="choice-btn ${cls}" data-action="boss-choose" data-val="${esc(opt)}" ${ss.answered ? "disabled" : ""}>
                  <span style="display:flex;align-items:center;gap:10px;">
                    <span class="choice-letter">${letters[idx]}</span>
                    <span>${esc(opt)}</span>
                  </span>
                  ${!ss.answered ? `<kbd>${idx + 1}</kbd>` : ""}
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
                <span>${esc(q.hint)}</span>
              </div>
              <button class="btn btn-primary" data-action="boss-next">
                ${ss.index + 1 < ss.questions.length ? "Next Question →" : "Finish Showdown 🏆"}
              </button>
            </div>
          `
            : ""
        }
      </section>
    `;
  }

  // ---------- Shared Components ----------

  function renderStepDots(total, currentIdx, results) {
    return `
      <div class="step-dots" aria-label="Question progress">
        ${Array.from({ length: total })
          .map((_, i) => {
            let cls = "";
            if (i < results.length) cls = results[i] ? "done-ok" : "done-err";
            else if (i === currentIdx) cls = "current";
            return `<span class="step-dot ${cls}"></span>`;
          })
          .join("")}
      </div>
    `;
  }

  function renderSummary({ title, correct, total, stars, replayStage, nextStage, nextLabel, extraNote }) {
    const teamSummary =
      state.playMode === "team"
        ? `<p style="font-size:1.06rem;color:var(--ink);">
            Live Race Score: <strong style="color:var(--team-a);">${esc(state.teams.a.name)}: ${state.teams.a.score}</strong>
            — <strong style="color:var(--team-b);">${esc(state.teams.b.name)}: ${state.teams.b.score}</strong>
          </p>`
        : "";

    return `
      <section class="stage-shell">
        <div class="summary-card">
          <div style="display:flex;justify-content:center;gap:16px;margin-bottom:10px;">
            ${state.playMode === "team" ? `${ART.tiger("happy", 64)}${ART.dragon("happy", 64)}` : ART.owl("happy", 68)}
          </div>
          <h3>${esc(title)}</h3>
          <div class="summary-stars">${starsHTML(stars)}</div>
          <p>
            You scored <strong>${correct} / ${total}</strong> correct!
            ${extraNote ? `<br>${esc(extraNote)}` : ""}
          </p>
          ${teamSummary}
          <div class="summary-actions">
            <button class="btn btn-ghost" data-action="open-stage" data-stage="${replayStage}">↺ Replay Stage</button>
            ${
              state.playMode === "team"
                ? `<button class="btn btn-coral" data-action="open-victory">🏆 Crown Winner</button>`
                : ""
            }
            <button class="btn btn-primary" data-action="${nextStage === "home" ? "go-home" : "open-stage"}" data-stage="${nextStage}">
              ${esc(nextLabel)}
            </button>
          </div>
        </div>
      </section>
    `;
  }

  function renderModal() {
    if (!state.modal) return "";

    if (state.modal === "victory") {
      const a = state.teams.a;
      const b = state.teams.b;
      const isTie = a.score === b.score;
      const aWins = a.score > b.score;
      const headline = isTie
        ? "It's a Super Tie! 🤝"
        : `${aWins ? a.name : b.name} Wins the Race! 🏆`;

      return `
        <div class="modal-backdrop" data-action="close-modal-backdrop">
          <div class="modal-card" role="dialog" aria-modal="true" aria-label="Victory Ceremony" style="text-align:center;">
            <div class="modal-head">
              <h3>🎉 Championship Podium</h3>
              <button class="btn btn-ghost btn-sm" data-action="close-modal">Close ✕</button>
            </div>

            <div class="podium-stage">
              <div class="podium-slot">
                ${ART.tiger(aWins || isTie ? "winner" : "happy", 76)}
                <div class="podium-block ${aWins || isTie ? "first" : "second"}">
                  <div>${aWins || isTie ? "🥇 1st" : "🥈 2nd"}</div>
                  <div style="font-size:0.9rem;">${esc(a.name)}</div>
                  <div style="font-size:1.35rem;">${a.score} pts</div>
                </div>
              </div>

              <div class="podium-slot">
                ${ART.dragon(!aWins || isTie ? "winner" : "happy", 76)}
                <div class="podium-block ${!aWins || isTie ? "first" : "second"}">
                  <div>${!aWins || isTie ? "🥇 1st" : "🥈 2nd"}</div>
                  <div style="font-size:0.9rem;">${esc(b.name)}</div>
                  <div style="font-size:1.35rem;">${b.score} pts</div>
                </div>
              </div>
            </div>

            <h3 style="font-family:var(--font-display);font-size:1.6rem;margin:0 0 8px;">${esc(headline)}</h3>
            <p style="color:var(--ink-soft);font-weight:600;margin:0 0 20px;">
              Amazing teamwork across Cambridge Prepare Level 3 · Unit 10!
            </p>
            <div class="summary-actions">
              <button class="btn btn-ghost" data-action="reset-team-scores">↺ Start New Race (0 - 0)</button>
              <button class="btn btn-primary" data-action="close-modal">Keep Playing →</button>
            </div>
          </div>
        </div>
      `;
    }

    if (state.modal === "answers") {
      return `
        <div class="modal-backdrop" data-action="close-modal-backdrop">
          <div class="modal-card" role="dialog" aria-modal="true" aria-label="Teacher Answer Key">
            <div class="modal-head">
              <h3>🔑 Answer Key — Cambridge Prepare Level 3 · Unit 10</h3>
              <button class="btn btn-ghost btn-sm" data-action="close-modal">Close ✕</button>
            </div>

            <div class="answer-section">
              <h4>Exercise 1 — People words</h4>
              <ol>
                <li><strong>relative</strong> (example)</li>
                <li><strong>classmate</strong></li>
                <li><strong>penfriend</strong></li>
                <li><strong>member</strong></li>
                <li><strong>old friend</strong></li>
                <li><strong>contact</strong></li>
                <li><strong>neighbour</strong></li>
              </ol>
            </div>

            <div class="answer-section">
              <h4>Exercise 2 — Underline and correct mistakes (6 mistakes)</h4>
              <ol>
                <li><s>penfriends</s> → <strong>guests</strong> (example)</li>
                <li><s>contacts</s> → <strong>classmates</strong></li>
                <li><s>neighbour</s> → <strong>friend</strong></li>
                <li><s>relative</s> → <strong>member</strong></li>
                <li><strong>✓ Correct</strong></li>
                <li><s>guest</s> → <strong>neighbour</strong></li>
                <li><s>guests</s> → <strong>contacts</strong></li>
                <li><strong>✓ Correct</strong></li>
                <li><strong>✓ Correct</strong></li>
              </ol>
            </div>

            <div class="answer-section">
              <h4>Exercise 3 — Complete the text (3 extra words: download, menu, site)</h4>
              <ol>
                <li><strong>blog</strong> (example)</li>
                <li><strong>post</strong></li>
                <li><strong>upload</strong></li>
                <li><strong>link</strong></li>
                <li><strong>search</strong></li>
                <li><strong>record</strong></li>
                <li><strong>Save</strong></li>
              </ol>
            </div>

            <div class="answer-section">
              <h4>Exercise 4 — Put the words in the correct order</h4>
              <ol>
                <li><strong>Did you read Harry's blog about his holiday?</strong> (example)</li>
                <li><strong>We download free songs from a website.</strong></li>
                <li><strong>Go to the menu to see all the options.</strong></li>
                <li><strong>Let's start a chat on the message board.</strong></li>
                <li><strong>Don't forget to save your document.</strong></li>
                <li><strong>I'll do some research on the web tonight.</strong></li>
              </ol>
            </div>

            <div class="answer-section">
              <h4>Exercise 5 — Pronunciation: Vowel sounds</h4>
              <ol>
                <li>/eɪ/: n<u>eigh</u>bour</li>
                <li>/ɑː/: cl<u>a</u>ssmate</li>
                <li>/e/: g<u>ue</u>st, m<u>e</u>mber</li>
                <li>/ɪ/: l<u>i</u>nk</li>
                <li>/ɒ/: c<u>o</u>ntact</li>
                <li>/əʊ/: p<u>o</u>st, upl<u>oa</u>d</li>
                <li>/ɔː/: b<u>oa</u>rd</li>
                <li>/ɜː/: s<u>ear</u>ch</li>
              </ol>
            </div>

            <div class="answer-section">
              <h4>Exercise 6 — Complete the conversation</h4>
              <ol>
                <li><strong>neighbour</strong> (example)</li>
                <li><strong>guests</strong></li>
                <li><strong>climbing</strong></li>
                <li><strong>member</strong></li>
                <li><strong>search</strong></li>
                <li><strong>classmate</strong></li>
                <li><strong>blog</strong></li>
                <li><strong>link</strong></li>
              </ol>
            </div>
          </div>
        </div>
      `;
    }

    if (state.modal === "teams") {
      return `
        <div class="modal-backdrop" data-action="close-modal-backdrop">
          <div class="modal-card" role="dialog" aria-modal="true" aria-label="Team Race Settings">
            <div class="modal-head">
              <h3>🏁 2-Team Race Settings</h3>
              <button class="btn btn-ghost btn-sm" data-action="close-modal">Close ✕</button>
            </div>
            <form data-form="team-settings" style="display:grid;gap:14px;">
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
                <div>
                  <label style="display:block;font-weight:800;margin-bottom:6px;color:var(--team-a);">Team 1 (Tiger Spark)</label>
                  <input type="text" class="text-input" style="width:100%;" id="team-a-name" value="${esc(state.teams.a.name)}" maxlength="22" />
                </div>
                <div>
                  <label style="display:block;font-weight:800;margin-bottom:6px;color:var(--team-b);">Team 2 (Dragon Dash)</label>
                  <input type="text" class="text-input" style="width:100%;" id="team-b-name" value="${esc(state.teams.b.name)}" maxlength="22" />
                </div>
              </div>
              <div>
                <label style="display:block;font-weight:800;margin-bottom:6px;">Race Finish Goal (Points to Win)</label>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  ${[60, 100, 150]
                    .map(
                      (g) => `
                    <button type="button" class="btn btn-sm ${state.teams.goalScore === g ? "btn-primary" : "btn-ghost"}" data-action="set-goal" data-goal="${g}">
                      🏁 ${g} pts
                    </button>
                  `
                    )
                    .join("")}
                </div>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;margin-top:6px;">
                <button type="button" class="btn btn-ghost" data-action="reset-team-scores">↺ Reset Race (0 - 0)</button>
                <button type="submit" class="btn btn-primary">Save Settings ✓</button>
              </div>
            </form>
          </div>
        </div>
      `;
    }

    return "";
  }

  // ---------- Main Render ----------

  function render() {
    const root = document.getElementById("app");
    const viewMap = {
      flashcards: renderFlashcards,
      ex1: renderEx1,
      ex2: renderEx2,
      ex3: renderEx3,
      ex4: renderEx4,
      ex5: renderEx5,
      ex6: renderEx6,
      boss: renderBoss
    };
    const content = (viewMap[state.view] || renderHome)();

    root.innerHTML = `
      ${renderHeader()}
      <div class="desktop-shell">
        ${renderSidebar()}
        <main class="main-content">
          ${content}
        </main>
      </div>
      <footer class="app-footer">
        <span>Play2Learn · Cambridge Prepare Second Edition Level 3 · Unit 10 Vocabulary: Plus</span>
        <span>Animated 2-Team Race Arena · Desktop, Smartboard &amp; Mobile Ready</span>
      </footer>
      ${renderModal()}
    `;

    if (state.view === "ex1" && state.stageState && state.stageState.typingMode && !state.stageState.answered) {
      const el = document.getElementById("ex1-input");
      if (el) el.focus();
    }
    if (state.view === "ex2" && state.stageState && state.stageState.phase === "fixWord" && state.stageState.typingMode) {
      const el = document.getElementById("ex2-input");
      if (el) el.focus();
    }
  }

  // ---------- Desktop Keyboard Shortcuts ----------

  document.addEventListener("keydown", (e) => {
    const tag = (e.target && e.target.tagName) || "";
    const inInput = tag === "INPUT" || tag === "TEXTAREA";

    if (e.key === "Escape" && state.modal) {
      state.modal = null;
      render();
      return;
    }

    if (inInput || state.modal) return;
    const ss = state.stageState;
    if (!ss) return;

    if (e.code === "Space") {
      const speakBtn = document.querySelector(".main-content .speak-btn");
      if (speakBtn) {
        e.preventDefault();
        speakBtn.click();
      }
      return;
    }

    if (e.key === "Enter") {
      if (state.view === "ex1" && ss.answered) {
        e.preventDefault();
        advanceEx1();
      } else if (state.view === "ex2" && ss.phase === "resolved") {
        e.preventDefault();
        advanceEx2();
      } else if (state.view === "ex4" && ss.answered) {
        e.preventDefault();
        advanceEx4();
      } else if (state.view === "boss" && ss.answered) {
        e.preventDefault();
        advanceBoss();
      }
      return;
    }

    const num = Number(e.key);
    if (num >= 1 && num <= 4) {
      const idx = num - 1;
      if (state.view === "ex1" && !ss.answered && !ss.typingMode) {
        const opt = ss.shuffledOptions[ss.index][idx];
        if (opt) handleEx1Submit(opt);
      } else if (state.view === "ex2" && ss.phase === "decide" && num <= 2) {
        handleEx2Decide(num === 1 ? "correct" : "mistake");
      } else if (state.view === "ex2" && ss.phase === "fixWord" && !ss.typingMode) {
        const opt = (ss.shuffledOptions[ss.index] || [])[idx];
        if (opt) handleEx2Fix(opt);
      } else if (state.view === "ex6" && !ss.typingMode && ss.activeBlank) {
        const opts = ss.shuffledOptions[ss.activeBlank];
        if (opts && opts[idx]) {
          window.SoundFX.click();
          ss.answers[ss.activeBlank] = opts[idx];
          ss.checked = false;
          const nextEmpty = [2, 3, 4, 5, 6, 7, 8].find((id) => !ss.answers[id]);
          if (nextEmpty) ss.activeBlank = nextEmpty;
          render();
        }
      } else if (state.view === "boss" && !ss.answered) {
        const opt = ss.questions[ss.index].options[idx];
        if (opt) handleBossChoose(opt);
      }
    }
  });

  // ---------- Click & Form Event Delegation ----------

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
      case "go-home":
        window.SoundFX.stopSpeech();
        window.SoundFX.click();
        state.view = "home";
        state.stageState = null;
        render();
        window.scrollTo(0, 0);
        break;

      case "start-battle":
        state.playMode = "team";
        persist();
        openStage("ex1");
        break;

      case "set-mode":
        window.SoundFX.click();
        state.playMode = target.dataset.mode;
        persist();
        render();
        break;

      case "set-turn":
        window.SoundFX.click();
        state.teams.turn = target.dataset.team;
        render();
        break;

      case "set-goal":
        window.SoundFX.click();
        state.teams.goalScore = Number(target.dataset.goal) || 100;
        persist();
        render();
        break;

      case "toggle-mute":
        window.SoundFX.setMuted(!window.SoundFX.isMuted());
        render();
        break;

      case "open-answers":
        window.SoundFX.click();
        state.modal = "answers";
        render();
        break;

      case "open-teams":
        window.SoundFX.click();
        state.modal = "teams";
        render();
        break;

      case "open-victory":
        window.SoundFX.fanfare();
        window.Confetti.burst(75);
        state.modal = "victory";
        render();
        break;

      case "close-modal":
        window.SoundFX.click();
        state.modal = null;
        render();
        break;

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
        break;

      case "open-stage":
        openStage(target.dataset.stage);
        break;

      case "speak":
        window.SoundFX.speak(target.dataset.text, { rate: 0.94 });
        break;

      case "fc-filter":
        window.SoundFX.click();
        state.stageState.filter = target.dataset.filter;
        render();
        break;

      case "fc-flip":
        window.SoundFX.click();
        state.stageState.flipped[target.dataset.id] = !state.stageState.flipped[target.dataset.id];
        render();
        break;

      case "fc-learn": {
        window.SoundFX.click();
        const id = target.dataset.id;
        const idx = state.learnedCards.indexOf(id);
        if (idx >= 0) state.learnedCards.splice(idx, 1);
        else state.learnedCards.push(id);
        persist();
        render();
        break;
      }

      case "ex1-hint":
        window.SoundFX.click();
        state.stageState.showHint = true;
        render();
        break;

      case "ex1-toggle-typing":
        window.SoundFX.click();
        state.stageState.typingMode = !state.stageState.typingMode;
        render();
        break;

      case "ex1-choose":
        handleEx1Submit(target.dataset.val);
        break;

      case "ex1-next":
        advanceEx1();
        break;

      case "ex2-hint":
        window.SoundFX.click();
        state.stageState.showHint = true;
        render();
        break;

      case "ex2-toggle-typing":
        window.SoundFX.click();
        state.stageState.typingMode = !state.stageState.typingMode;
        render();
        break;

      case "ex2-decide":
        handleEx2Decide(target.dataset.choice);
        break;

      case "ex2-tap-word":
        handleEx2TapWord(Number(target.dataset.idx));
        break;

      case "ex2-fix-choose":
        handleEx2Fix(target.dataset.val);
        break;

      case "ex2-next":
        advanceEx2();
        break;

      case "ex3-select-blank": {
        window.SoundFX.click();
        const bId = Number(target.dataset.blank);
        const ss = state.stageState;
        if (ss.answers[bId]) {
          delete ss.answers[bId];
          ss.checked = false;
        }
        ss.activeBlank = bId;
        render();
        break;
      }

      case "ex3-pick-word": {
        window.SoundFX.click();
        const word = target.dataset.word;
        const ss = state.stageState;
        let slot = ss.activeBlank;
        if (!slot || ss.answers[slot]) {
          slot = [2, 3, 4, 5, 6, 7].find((id) => !ss.answers[id]);
        }
        if (slot) {
          ss.answers[slot] = word;
          ss.checked = false;
          const nextEmpty = [2, 3, 4, 5, 6, 7].find((id) => !ss.answers[id]);
          ss.activeBlank = nextEmpty || slot;
        }
        render();
        break;
      }

      case "ex3-hint":
        window.SoundFX.click();
        state.stageState.showHint = !state.stageState.showHint;
        render();
        break;

      case "ex3-check":
        handleEx3Check();
        break;

      case "ex3-reset":
        window.SoundFX.click();
        state.stageState.answers = {};
        state.stageState.activeBlank = 2;
        state.stageState.checked = false;
        state.stageState.results = {};
        render();
        break;

      case "ex4-place": {
        window.SoundFX.click();
        const ss = state.stageState;
        const id = Number(target.dataset.id);
        const item = ss.trays[ss.index].find((x) => x.id === id);
        if (item && !ss.placed.some((p) => p.id === id)) ss.placed.push(item);
        render();
        break;
      }

      case "ex4-remove":
        window.SoundFX.click();
        state.stageState.placed.splice(Number(target.dataset.pos), 1);
        render();
        break;

      case "ex4-clear":
        window.SoundFX.click();
        state.stageState.placed = [];
        render();
        break;

      case "ex4-hint":
        handleEx4Hint();
        break;

      case "ex4-check":
        handleEx4Check();
        break;

      case "ex4-next":
        advanceEx4();
        break;

      case "ex5-select": {
        const word = target.dataset.word;
        state.stageState.selectedWord = word;
        state.stageState.feedback = null;
        window.SoundFX.speak(word, { rate: 0.94 });
        render();
        break;
      }

      case "ex5-drop":
        handleEx5Drop(target.dataset.bucket);
        break;

      case "ex6-toggle-typing":
        window.SoundFX.click();
        state.stageState.typingMode = !state.stageState.typingMode;
        render();
        break;

      case "ex6-select-blank":
        window.SoundFX.click();
        state.stageState.activeBlank = Number(target.dataset.blank);
        render();
        break;

      case "ex6-pick-opt": {
        window.SoundFX.click();
        const bId = Number(target.dataset.blank);
        const ss = state.stageState;
        ss.answers[bId] = target.dataset.val;
        ss.checked = false;
        const nextEmpty = [2, 3, 4, 5, 6, 7, 8].find((id) => !ss.answers[id]);
        if (nextEmpty) ss.activeBlank = nextEmpty;
        render();
        break;
      }

      case "ex6-toggle-hint":
        window.SoundFX.click();
        state.stageState.showHint = !state.stageState.showHint;
        render();
        break;

      case "ex6-check":
        handleEx6Check();
        break;

      case "ex6-reset":
        window.SoundFX.click();
        state.stageState.answers = {};
        state.stageState.activeBlank = 2;
        state.stageState.checked = false;
        state.stageState.results = {};
        render();
        break;

      case "ex6-play-dialogue": {
        const ss = state.stageState;
        const lines = DATA.ex6.lines.map((l) => ({ speaker: l.speaker, text: l.spoken }));
        window.SoundFX.speakSequence(
          lines,
          0.94,
          (idx) => {
            if (state.view === "ex6" && state.stageState === ss) {
              ss.speakingLine = idx;
              render();
            }
          },
          () => {
            if (state.view === "ex6" && state.stageState === ss) {
              ss.speakingLine = -1;
              render();
            }
          }
        );
        break;
      }

      case "boss-hint":
        window.SoundFX.click();
        state.stageState.showHint = true;
        render();
        break;

      case "boss-choose":
        handleBossChoose(target.dataset.val);
        break;

      case "boss-next":
        advanceBoss();
        break;
    }
  });

  document.addEventListener("input", (e) => {
    if (e.target.id === "ex1-input" && state.stageState) {
      state.stageState.typedValue = e.target.value;
    } else if (e.target.id === "ex2-input" && state.stageState) {
      state.stageState.typedFix = e.target.value;
    } else if (e.target.dataset && e.target.dataset.chatBlank && state.stageState) {
      const bId = Number(e.target.dataset.chatBlank);
      state.stageState.answers[bId] = e.target.value;
      state.stageState.checked = false;
      const btn = document.querySelector('[data-action="ex6-check"]');
      if (btn) {
        const filled = [2, 3, 4, 5, 6, 7, 8].filter((id) => (state.stageState.answers[id] || "").trim().length > 0).length;
        btn.disabled = filled < 7;
        const badge = document.querySelector(".stage-topbar .stage-badge");
        if (badge) badge.textContent = `Filled ${filled} / 7`;
      }
    }
  });

  document.addEventListener("submit", (e) => {
    const form = e.target.closest("[data-form]");
    if (!form) return;
    e.preventDefault();

    const type = form.dataset.form;
    if (type === "ex1-type") {
      const val = (state.stageState.typedValue || "").trim();
      if (!val) return;
      handleEx1Submit(val);
    } else if (type === "ex2-fix-type") {
      const val = (state.stageState.typedFix || "").trim();
      if (!val) return;
      handleEx2Fix(val);
    } else if (type === "team-settings") {
      const aName = (document.getElementById("team-a-name").value || "").trim() || "Team Tigers";
      const bName = (document.getElementById("team-b-name").value || "").trim() || "Team Dragons";
      state.teams.a.name = aName;
      state.teams.b.name = bName;
      state.modal = null;
      persist();
      window.SoundFX.click();
      render();
    }
  });

  // ---------- Stage Logic Handlers ----------

  function handleEx1Submit(val) {
    const ss = state.stageState;
    if (ss.answered) return;
    const q = DATA.ex1[ss.index];
    const ok = q.accepted.map(norm).includes(norm(val));
    ss.answered = true;
    ss.lastCorrect = ok;
    ss.selectedChoice = val;
    ss.results.push(ok);
    if (ok) {
      awardPoints(10, true);
      window.SoundFX.speak(q.answer, { rate: 0.94 });
    } else {
      recordMiss(true);
    }
    render();
  }

  function advanceEx1() {
    const ss = state.stageState;
    window.SoundFX.click();
    if (ss.index + 1 < DATA.ex1.length) {
      ss.index += 1;
      ss.answered = false;
      ss.lastCorrect = null;
      ss.selectedChoice = null;
      ss.typedValue = "";
      ss.showHint = false;
    } else {
      ss.finished = true;
      ss.earnedStars = recordStageComplete("ex1", ss.results.filter(Boolean).length, DATA.ex1.length);
    }
    render();
  }

  function handleEx2Decide(choice) {
    const ss = state.stageState;
    const q = DATA.ex2[ss.index];
    if (choice === "correct") {
      ss.phase = "resolved";
      ss.lastCorrect = !q.hasMistake;
      ss.results.push(!q.hasMistake);
      if (!q.hasMistake) awardPoints(12, true);
      else recordMiss(true);
    } else {
      if (q.hasMistake) {
        window.SoundFX.click();
        ss.phase = "pickWord";
        ss.wrongTapNote = "";
      } else {
        ss.phase = "resolved";
        ss.lastCorrect = false;
        ss.results.push(false);
        recordMiss(true);
      }
    }
    render();
  }

  function handleEx2TapWord(idx) {
    const ss = state.stageState;
    const q = DATA.ex2[ss.index];
    const tokens = q.sentence.split(" ");
    const clean = (tokens[idx] || "").replace(/[.,?!]/g, "").toLowerCase();
    if (clean === q.wrongWord.toLowerCase()) {
      window.SoundFX.correct();
      ss.wrongTapNote = "";
      ss.phase = "fixWord";
    } else {
      window.SoundFX.wrong();
      ss.wrongTapNote = `"${tokens[idx]}" is fine here — try clicking the people word that doesn't fit the meaning.`;
    }
    render();
  }

  function handleEx2Fix(val) {
    const ss = state.stageState;
    const q = DATA.ex2[ss.index];
    const ok = q.accepted.map(norm).includes(norm(val));
    ss.phase = "resolved";
    ss.lastCorrect = ok;
    ss.selectedFix = val;
    ss.results.push(ok);
    if (ok) {
      awardPoints(15, true);
      window.SoundFX.speak(q.correctWord, { rate: 0.94 });
    } else {
      recordMiss(true);
    }
    render();
  }

  function advanceEx2() {
    const ss = state.stageState;
    window.SoundFX.click();
    if (ss.index + 1 < DATA.ex2.length) {
      ss.index += 1;
      ss.phase = "decide";
      ss.wrongTapNote = "";
      ss.selectedFix = null;
      ss.typedFix = "";
      ss.showHint = false;
      ss.lastCorrect = null;
    } else {
      ss.finished = true;
      ss.earnedStars = recordStageComplete("ex2", ss.results.filter(Boolean).length, DATA.ex2.length);
    }
    render();
  }

  function handleEx3Check() {
    const ss = state.stageState;
    let correct = 0;
    const results = {};
    DATA.ex3.segments.forEach((seg) => {
      if (seg.blankId && !seg.isExample) {
        const ok = norm(ss.answers[seg.blankId]) === norm(seg.answer);
        results[seg.blankId] = ok;
        if (ok) correct += 1;
      }
    });
    ss.results = results;
    ss.score = correct;
    ss.checked = true;

    if (correct === 6) {
      if (!ss.completedOnce) {
        ss.completedOnce = true;
        awardPoints(30, true);
      }
      recordStageComplete("ex3", 6, 6);
    } else {
      recordMiss(false);
      const partialStars = computeStars(correct, 6);
      if (partialStars > (state.stageStars.ex3 || 0)) {
        state.stageStars.ex3 = partialStars;
        persist();
      }
    }
    render();
  }

  function handleEx4Hint() {
    const ss = state.stageState;
    const q = DATA.ex4[ss.index];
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
    render();
  }

  function handleEx4Check() {
    const ss = state.stageState;
    const q = DATA.ex4[ss.index];
    const built = norm(ss.placed.map((p) => p.text).join(" "));
    const ok = q.acceptedSentences.map(norm).includes(built);
    ss.answered = true;
    ss.lastCorrect = ok;
    ss.results.push(ok);
    if (ok) {
      awardPoints(15, true);
      window.SoundFX.speak(q.displaySentence, { rate: 0.94 });
    } else {
      recordMiss(true);
    }
    render();
  }

  function advanceEx4() {
    const ss = state.stageState;
    window.SoundFX.click();
    if (ss.index + 1 < DATA.ex4.length) {
      ss.index += 1;
      ss.placed = [];
      ss.answered = false;
      ss.lastCorrect = null;
      ss.showHint = false;
    } else {
      ss.finished = true;
      ss.earnedStars = recordStageComplete("ex4", ss.results.filter(Boolean).length, DATA.ex4.length);
    }
    render();
  }

  function handleEx5Drop(bucketId) {
    const ss = state.stageState;
    const wordObj = ss.queue.find((w) => w.word === ss.selectedWord);
    if (!wordObj) return;

    if (wordObj.bucket === bucketId) {
      ss.placed[bucketId].push(wordObj);
      ss.queue = ss.queue.filter((w) => w.word !== wordObj.word);
      ss.selectedWord = ss.queue[0] ? ss.queue[0].word : null;
      ss.shakeBucket = null;
      ss.feedback = {
        ok: true,
        msg: `✓ Correct! "${wordObj.word}" (${wordObj.ipa}) — underlined letters: "${wordObj.parts[1]}".`
      };
      awardPoints(12, true);
      window.SoundFX.speak(wordObj.word, { rate: 0.94 });

      if (ss.queue.length === 0) {
        ss.finished = true;
        const score = Math.max(1, 9 - ss.mistakes);
        ss.earnedStars = recordStageComplete("ex5", Math.min(9, score), 9);
      }
    } else {
      ss.mistakes += 1;
      ss.shakeBucket = bucketId;
      const targetBucket = DATA.ex5.buckets.find((b) => b.id === bucketId);
      ss.feedback = {
        ok: false,
        msg: `Not ${targetBucket ? targetBucket.ipa : "that one"}! Listen to "${wordObj.word}" again and try another vowel group.`
      };
      recordMiss(false);
      window.SoundFX.speak(wordObj.word, { rate: 0.94 });
    }
    render();
  }

  function handleEx6Check() {
    const ss = state.stageState;
    let correct = 0;
    const results = {};
    DATA.ex6.lines.forEach((line) => {
      line.segments.forEach((seg) => {
        if (seg.blankId && !seg.isExample) {
          const userVal = norm(ss.answers[seg.blankId] || "");
          const ok = seg.accepted.map(norm).includes(userVal);
          results[seg.blankId] = ok;
          if (ok) correct += 1;
        }
      });
    });
    ss.results = results;
    ss.score = correct;
    ss.checked = true;

    if (correct === 7) {
      if (!ss.completedOnce) {
        ss.completedOnce = true;
        awardPoints(35, true);
      }
      recordStageComplete("ex6", 7, 7);
    } else {
      recordMiss(false);
      const partialStars = computeStars(correct, 7);
      if (partialStars > (state.stageStars.ex6 || 0)) {
        state.stageStars.ex6 = partialStars;
        persist();
      }
    }
    render();
  }

  function handleBossChoose(val) {
    const ss = state.stageState;
    if (ss.answered) return;
    const q = ss.questions[ss.index];
    const ok = norm(val) === norm(q.answer);
    ss.answered = true;
    ss.lastCorrect = ok;
    ss.selectedChoice = val;
    ss.results.push(ok);
    if (ok) awardPoints(15, true);
    else recordMiss(true);
    render();
  }

  function advanceBoss() {
    const ss = state.stageState;
    window.SoundFX.click();
    if (ss.index + 1 < ss.questions.length) {
      ss.index += 1;
      ss.answered = false;
      ss.lastCorrect = null;
      ss.selectedChoice = null;
      ss.showHint = false;
    } else {
      ss.finished = true;
      ss.earnedStars = recordStageComplete("boss", ss.results.filter(Boolean).length, ss.questions.length);
    }
    render();
  }

  render();
})();
