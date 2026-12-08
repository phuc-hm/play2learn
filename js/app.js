/**
 * Play2Learn — Unit 10: People & Tech Quest
 * Interactive Classroom & Self-Study Game Engine
 * Supports: Elementary & Middle School modes, Solo & 2-Team Battle modes, TTS & SFX, LocalStorage save
 */

(function () {
  const DATA = window.UNIT10_DATA;
  const STORAGE_KEY = "play2learn_unit10_v1";

  const STAGE_META = [
    {
      id: "flashcards",
      badge: "Khởi động · 22 từ",
      icon: "🃏",
      title: "Kho Từ Vựng & Phát Âm",
      desc: "Lật thẻ flashcard nghe giọng Anh-Anh chuẩn, xem phiên âm IPA, ví dụ và nghĩa tiếng Việt.",
      isWarmup: true
    },
    {
      id: "ex1",
      badge: "Bài 1 · 7 câu",
      icon: "🕵️",
      title: "Ai Là Ai? (Who's Who)",
      desc: "Đọc định nghĩa tiếng Anh và đoán đúng từ chỉ người (relative, classmate, neighbour...).",
      starsKey: "ex1"
    },
    {
      id: "ex2",
      badge: "Bài 2 · 9 câu",
      icon: "🐞",
      title: "Thợ Săn Lỗi Sai (Bug Hunter)",
      desc: "Phân biệt câu đúng/sai, chạm gạch chân từ dùng sai và sửa lại cho chuẩn xác!",
      starsKey: "ex2"
    },
    {
      id: "ex3",
      badge: "Bài 3 · 6 chỗ trống",
      icon: "✍️",
      title: "Xây Dựng Blog (Blog Builder)",
      desc: "Hoàn thành bài viết blog từ kho từ vựng công nghệ — cẩn thận 3 từ gây nhiễu nhé!",
      starsKey: "ex3"
    },
    {
      id: "ex4",
      badge: "Bài 4 · 6 câu",
      icon: "🚂",
      title: "Đoàn Tàu Ghép Câu",
      desc: "Sắp xếp các mảnh từ lộn xộn thành câu tiếng Anh hoàn chỉnh đúng ngữ pháp.",
      starsKey: "ex4"
    },
    {
      id: "ex5",
      badge: "Bài 5 · 10 từ IPA",
      icon: "🎧",
      title: "Phòng Thu Nguyên Âm",
      desc: "Nghe phát âm, phân loại 10 từ vào đúng 8 ô nguyên âm IPA và gạch chân chữ cái phát âm.",
      starsKey: "ex5"
    },
    {
      id: "ex6",
      badge: "Bài 6 · Hội thoại",
      icon: "💬",
      title: "Hội Thoại Hàng Xóm",
      desc: "Hoàn thành đoạn chat giữa Sally & Cathy dựa vào chữ cái gợi ý đầu tiên, sau đó nghe cả bài!",
      starsKey: "ex6"
    },
    {
      id: "boss",
      badge: "Thử thách tổng hợp · 10 câu",
      icon: "🏆",
      title: "Đấu Trường Siêu Tốc (Boss Blitz)",
      desc: "Trộn ngẫu nhiên câu hỏi từ cả 6 bài học — cực hợp để ôn tập cuối giờ hoặc thi đấu 2 đội!",
      starsKey: "boss",
      isBoss: true
    }
  ];

  // ---------- Persistent State ----------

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
    level: saved.level || "elementary", // "elementary" | "middle"
    playMode: saved.playMode || "solo", // "solo" | "team"
    xp: saved.xp || 0,
    streak: 0,
    bestStreak: saved.bestStreak || 0,
    stageStars: Object.assign(
      { ex1: 0, ex2: 0, ex3: 0, ex4: 0, ex5: 0, ex6: 0, boss: 0 },
      saved.stageStars || {}
    ),
    learnedCards: Array.isArray(saved.learnedCards) ? saved.learnedCards : [],
    teams: {
      a: { name: (saved.teams && saved.teams.a && saved.teams.a.name) || "Đội Hổ 🐯", score: 0 },
      b: { name: (saved.teams && saved.teams.b && saved.teams.b.name) || "Đội Rồng 🐲", score: 0 },
      turn: "a"
    },
    modal: null, // null | "answers" | "teams"
    stageState: null
  };

  function persist() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          level: state.level,
          playMode: state.playMode,
          xp: state.xp,
          bestStreak: state.bestStreak,
          stageStars: state.stageStars,
          learnedCards: state.learnedCards,
          teams: {
            a: { name: state.teams.a.name },
            b: { name: state.teams.b.name }
          }
        })
      );
    } catch (e) {}
  }

  // ---------- Utility Helpers ----------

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

  function ttsRate() {
    return state.level === "elementary" ? 0.84 : 0.98;
  }

  function starsHTML(count) {
    let out = "";
    for (let i = 1; i <= 3; i++) {
      out += i <= count ? "⭐" : "☆";
    }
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

  function recordStageComplete(starsKey, correct, total) {
    const earned = computeStars(correct, total);
    if (starsKey && earned > (state.stageStars[starsKey] || 0)) {
      state.stageStars[starsKey] = earned;
    }
    persist();
    window.SoundFX.fanfare();
    window.Confetti.burst(56);
    return earned;
  }

  function awardPoints(base = 10, switchTeamAfter = true) {
    window.SoundFX.correct();
    if (state.playMode === "solo") {
      state.streak += 1;
      if (state.streak > state.bestStreak) state.bestStreak = state.streak;
      const bonus = Math.min((state.streak - 1) * 2, 10);
      state.xp += base + bonus;
      persist();
      return base + bonus;
    } else {
      const active = state.teams.turn;
      state.teams[active].score += base;
      if (switchTeamAfter) {
        state.teams.turn = active === "a" ? "b" : "a";
      }
      return base;
    }
  }

  function recordMiss(switchTeamAfter = false) {
    window.SoundFX.wrong();
    if (state.playMode === "solo") {
      state.streak = 0;
    } else if (switchTeamAfter) {
      state.teams.turn = state.teams.turn === "a" ? "b" : "a";
    }
  }

  function letterPatternHint(word) {
    return word
      .split(" ")
      .map((part) => part[0] + " " + "_ ".repeat(Math.max(0, part.length - 1)).trim())
      .join("   /   ");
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
        forceChoices: false,
        shuffledOptions: DATA.ex1.map((q) => shuffle(q.options)),
        finished: false,
        earnedStars: 0
      };
    } else if (stageId === "ex2") {
      state.stageState = {
        index: 0,
        results: [],
        phase: "decide", // decide | pickWord | fixWord | resolved
        hadMistakeOnItem: false,
        underlinedIndex: null,
        wrongTapNote: "",
        selectedFix: null,
        typedFix: "",
        showHint: false,
        forceChoices: false,
        lastCorrect: null,
        shuffledOptions: DATA.ex2.map((q) => shuffle(q.options || [])),
        finished: false,
        earnedStars: 0
      };
    } else if (stageId === "ex3") {
      state.stageState = {
        answers: {}, // blankId -> word
        activeBlank: 2,
        checked: false,
        results: {}, // blankId -> boolean
        showHint: false,
        score: 0,
        completedOnce: false
      };
    } else if (stageId === "ex4") {
      state.stageState = {
        index: 0,
        results: [],
        trays: DATA.ex4.map((q) => {
          let shuffled = shuffle(q.chunks.map((text, i) => ({ id: i, text })));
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
      state.stageState = {
        answers: {}, // blankId (2..8) -> string
        activeBlank: 2,
        checked: false,
        results: {},
        showHint: false,
        speakingLine: -1,
        score: 0,
        completedOnce: false,
        shuffledOptions: {}
      };
      DATA.ex6.lines.forEach((line) => {
        line.segments.forEach((seg) => {
          if (seg.blankId && !seg.isExample) {
            state.stageState.shuffledOptions[seg.blankId] = shuffle(seg.options);
          }
        });
      });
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

    // From Ex 1
    DATA.ex1.slice(1).forEach((q) => {
      pool.push({
        typeLabel: "Định nghĩa (People)",
        prompt: `Ai đây? "${q.clue}"`,
        viHint: q.viHint,
        speakText: q.clue,
        answer: q.answer,
        options: shuffle(q.options)
      });
    });

    // From Ex 2 (mistake items)
    DATA.ex2
      .filter((q) => q.hasMistake && !q.isExample)
      .forEach((q) => {
        pool.push({
          typeLabel: "Sửa từ sai",
          prompt: `Thay từ in đậm "${q.wrongWord}" trong câu: "${q.sentence}"`,
          viHint: q.viTrans,
          speakText: q.sentence,
          answer: q.correctWord,
          options: shuffle(q.options)
        });
      });

    // From Ex 3
    const ex3Clues = [
      { prompt: "I ______ a short article on my blog every week.", answer: "post", options: ["post", "download", "menu", "site"], viHint: "đăng bài" },
      { prompt: "I usually ______ a photo to go with the story.", answer: "upload", options: ["upload", "record", "search", "menu"], viHint: "tải ảnh lên" },
      { prompt: "This week I want to ______ a voice message.", answer: "record", options: ["record", "link", "save", "site"], viHint: "ghi âm" },
      { prompt: "People can ______ for more information online.", answer: "search", options: ["search", "post", "save", "download"], viHint: "tìm kiếm" },
      { prompt: "______ this website address on your computer.", answer: "Save", options: ["Save", "Menu", "Link", "Upload"], viHint: "lưu lại" }
    ];
    ex3Clues.forEach((q) => {
      pool.push({
        typeLabel: "Từ vựng công nghệ",
        prompt: q.prompt,
        viHint: q.viHint,
        speakText: q.prompt.replace("______", q.answer),
        answer: q.answer,
        options: shuffle(q.options)
      });
    });

    // From Ex 5
    const soundSamples = [
      { word: "board", ipa: "/ɔː/", options: ["/ɔː/", "/əʊ/", "/ɜː/", "/ɒ/"] },
      { word: "search", ipa: "/ɜː/", options: ["/ɜː/", "/ɑː/", "/e/", "/ɪ/"] },
      { word: "upload", ipa: "/əʊ/", options: ["/əʊ/", "/ɔː/", "/ɒ/", "/eɪ/"] },
      { word: "contact", ipa: "/ɒ/", options: ["/ɒ/", "/əʊ/", "/ɑː/", "/e/"] },
      { word: "classmate", ipa: "/ɑː/", options: ["/ɑː/", "/e/", "/ɪ/", "/ɔː/"] }
    ];
    soundSamples.forEach((s) => {
      pool.push({
        typeLabel: "Phát âm nguyên âm",
        prompt: `Từ "${s.word}" chứa âm nguyên âm nào sau đây?`,
        viHint: `Bấm nút Nghe để cảm nhận nguyên âm trong từ "${s.word}"!`,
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

  // ---------- Top Header & Status Strip ----------

  function renderHeader() {
    const muted = window.SoundFX.isMuted();
    return `
      <header class="app-header">
        <div class="header-inner">
          <button class="brand" data-action="go-home" aria-label="Về trang chủ">
            <span class="brand-mark">🎮</span>
            <span>
              <div class="brand-title">Play2Learn · Unit 10</div>
              <div class="brand-sub">${esc(DATA.meta.book)}</div>
            </span>
          </button>

          <div class="header-controls">
            <div class="segmented" role="group" aria-label="Cấp độ học sinh">
              <button class="${state.level === "elementary" ? "active" : ""}" data-action="set-level" data-level="elementary" title="Có lựa chọn bấm chạm và gợi ý tiếng Việt">
                🌱 Tiểu học
              </button>
              <button class="${state.level === "middle" ? "active" : ""}" data-action="set-level" data-level="middle" title="Thử thách gõ chính tả tiếng Anh">
                🚀 Trung học
              </button>
            </div>

            <div class="segmented" role="group" aria-label="Chế độ chơi">
              <button class="${state.playMode === "solo" ? "active" : ""}" data-action="set-mode" data-mode="solo">
                👤 Tự học
              </button>
              <button class="${state.playMode === "team" ? "active" : ""}" data-action="set-mode" data-mode="team">
                🏆 2 Đội
              </button>
            </div>

            <button class="icon-pill-btn" data-action="toggle-mute" aria-label="Bật hoặc tắt âm thanh">
              ${muted ? "🔇 Tắt tiếng" : "🔊 Âm thanh"}
            </button>

            <button class="icon-pill-btn" data-action="open-answers" title="Bảng đáp án nhanh dành cho giáo viên">
              🔑 Đáp án
            </button>
          </div>
        </div>

        <div class="status-strip">
          ${
            state.playMode === "solo"
              ? `
              <div class="solo-stats">
                <span class="stat-chip stars">⭐ ${totalStars()} / ${maxTotalStars()} sao</span>
                <span class="stat-chip">⚡ ${state.xp} XP</span>
                <span class="stat-chip streak">🔥 Chuỗi đúng: ${state.streak}</span>
                <span class="stat-chip">🃏 Đã thuộc: ${state.learnedCards.length}/${DATA.flashcards.length}</span>
              </div>
              ${
                state.view !== "home"
                  ? `<button class="btn btn-ghost btn-sm" data-action="go-home">← Bản đồ bài học</button>`
                  : ""
              }
            `
              : `
              <div class="team-board">
                <div class="team-cards">
                  <button class="team-pill team-a ${state.teams.turn === "a" ? "active-turn" : ""}" data-action="set-turn" data-team="a" title="Bấm để chọn lượt cho đội này">
                    <span class="team-name-row">
                      <span>${esc(state.teams.a.name)}</span>
                      ${state.teams.turn === "a" ? `<span class="turn-tag">Lượt chơi</span>` : ""}
                    </span>
                    <span class="team-score">${state.teams.a.score}</span>
                  </button>
                  <button class="team-pill team-b ${state.teams.turn === "b" ? "active-turn" : ""}" data-action="set-turn" data-team="b" title="Bấm để chọn lượt cho đội này">
                    <span class="team-name-row">
                      <span>${esc(state.teams.b.name)}</span>
                      ${state.teams.turn === "b" ? `<span class="turn-tag">Lượt chơi</span>` : ""}
                    </span>
                    <span class="team-score">${state.teams.b.score}</span>
                  </button>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button class="btn btn-ghost btn-sm" data-action="open-teams">✏️ Sửa tên / Reset điểm</button>
                  ${
                    state.view !== "home"
                      ? `<button class="btn btn-ghost btn-sm" data-action="go-home">← Bản đồ</button>`
                      : ""
                  }
                </div>
              </div>
            `
          }
        </div>
      </header>
    `;
  }

  // ---------- Home View ----------

  function renderHome() {
    const pct = Math.round((totalStars() / maxTotalStars()) * 100);
    return `
      <section class="hero-banner">
        <div>
          <div class="hero-eyebrow">📘 ${esc(DATA.meta.unit)}</div>
          <h1>People &amp; Tech Quest</h1>
          <p>
            Trò chơi tương tác dạy và học tiếng Anh bám sát trọn bộ 6 bài tập trong giáo trình
            <strong>Prepare Second Edition Level 3 — Unit 10 Vocabulary: Plus</strong>.
            Phù hợp cho cả <strong>Tiểu học</strong> (chạm chọn, có gợi ý song ngữ) và
            <strong>Trung học</strong> (gõ chính tả, thử thách tốc độ) hoặc chiếu bảng lớp chia <strong>2 Đội thi đấu</strong>!
          </p>
          <div class="hero-actions">
            <button class="btn btn-primary" data-action="open-stage" data-stage="flashcards">
              🃏 Khởi động Từ vựng
            </button>
            <button class="btn btn-coral" data-action="open-stage" data-stage="ex1">
              🚀 Bắt đầu Bài 1 ngay
            </button>
            <button class="btn btn-ghost" data-action="open-stage" data-stage="boss">
              🏆 Đấu trường tổng hợp
            </button>
          </div>
        </div>

        <div class="hero-progress-card">
          <div class="progress-row">
            <span>Tiến độ chinh phục Unit 10</span>
            <span>${pct}% (${totalStars()}/${maxTotalStars()} ⭐)</span>
          </div>
          <div class="progress-bar-track">
            <div class="progress-bar-fill" style="width:${pct}%"></div>
          </div>
          <div class="level-guide">
            <div class="level-guide-item">
              <span>🌱</span>
              <div><strong>Chế độ Tiểu học:</strong> Chạm chọn đáp án nhanh, hiện gợi ý tiếng Việt, giọng đọc chậm rõ.</div>
            </div>
            <div class="level-guide-item">
              <span>🚀</span>
              <div><strong>Chế độ Trung học:</strong> Tự gõ chính tả tiếng Anh, gợi ý ẩn, giọng đọc tốc độ tự nhiên.</div>
            </div>
            <div class="level-guide-item">
              <span>🏆</span>
              <div><strong>Chế độ 2 Đội:</strong> Chia lớp thành 2 đội bấm chọn lượt, cộng điểm trực tiếp trên bảng!</div>
            </div>
          </div>
        </div>
      </section>

      <div class="section-heading">
        <h2>Bản đồ 6 Thử Thách &amp; Đấu Trường</h2>
        <span>Chọn bất kỳ hoạt động nào để bắt đầu dạy hoặc tự luyện</span>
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
                      ? `Đã thuộc ${state.learnedCards.length}/${DATA.flashcards.length}`
                      : starsHTML(stars)
                  }
                </span>
                <span class="stage-play-cta">Chơi ngay →</span>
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
              <h2>Kho Từ Vựng &amp; Phát Âm Unit 10</h2>
              <p>Chạm vào thẻ để lật xem nghĩa tiếng Việt &amp; câu ví dụ. Bấm 🔊 để nghe giọng Anh-Anh!</p>
            </div>
          </div>
          <button class="btn btn-primary btn-sm" data-action="open-stage" data-stage="ex1">
            Vào Bài 1 ngay →
          </button>
        </div>

        <div class="filter-row">
          <button class="btn btn-sm ${ss.filter === "all" ? "btn-primary" : "btn-ghost"}" data-action="fc-filter" data-filter="all">
            Tất cả (${DATA.flashcards.length})
          </button>
          <button class="btn btn-sm ${ss.filter === "people" ? "btn-primary" : "btn-ghost"}" data-action="fc-filter" data-filter="people">
            👥 Từ chỉ người (10)
          </button>
          <button class="btn btn-sm ${ss.filter === "tech" ? "btn-primary" : "btn-ghost"}" data-action="fc-filter" data-filter="tech">
            💻 Internet &amp; Công nghệ (12)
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
                      ${isLearned ? `<span class="fc-learned-badge">✓ Đã thuộc</span>` : ""}
                      <div class="fc-emoji">${card.icon}</div>
                      <div>
                        <div class="fc-word">${esc(card.word)}</div>
                        <div class="fc-ipa">${esc(card.ipa)}</div>
                      </div>
                      <div style="display:flex;gap:8px;align-items:center;">
                        <button class="speak-btn" data-action="speak" data-text="${esc(card.word)}">🔊 Nghe</button>
                        <span style="font-size:0.78rem;color:var(--muted);font-weight:700;">Chạm lật thẻ</span>
                      </div>
                    </div>
                    <div class="flashcard-face back">
                      <div>
                        <div class="fc-meaning">${esc(card.viMeaning)}</div>
                        <div class="fc-def">${esc(card.enDef)}</div>
                      </div>
                      <div class="fc-example">"${esc(card.example)}"</div>
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                        <button class="speak-btn" style="white-space:nowrap;padding:5px 10px;font-size:0.8rem;" data-action="speak" data-text="${esc(card.example)}">🔊 Ví dụ</button>
                        <button class="btn btn-sm ${isLearned ? "btn-primary" : "btn-ghost"}" style="white-space:nowrap;padding:5px 10px;font-size:0.8rem;" data-action="fc-learn" data-id="${esc(card.id)}">
                          ${isLearned ? "✓ Đã thuộc" : "+ Đã thuộc"}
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
        title: "Hoàn thành Bài 1: Ai Là Ai?",
        correct: ss.results.filter(Boolean).length,
        total: DATA.ex1.length,
        stars: ss.earnedStars,
        replayStage: "ex1",
        nextStage: "ex2",
        nextLabel: "Sang Bài 2: Thợ Săn Lỗi Sai →"
      });
    }

    const q = DATA.ex1[ss.index];
    const choices = ss.shuffledOptions[ss.index];
    const useChoices = state.level === "elementary" || ss.forceChoices;
    const letters = ["A", "B", "C", "D"];

    return `
      <section class="stage-shell">
        <div class="stage-topbar">
          <div class="stage-title-group">
            <span class="stage-icon">🕵️</span>
            <div>
              <h2>Bài 1: Ai Là Ai? (Who's Who)</h2>
              <p>Read the definitions and write the people words.</p>
            </div>
          </div>
          <span class="stage-badge">Câu ${ss.index + 1} / ${DATA.ex1.length}</span>
        </div>

        ${renderStepDots(DATA.ex1.length, ss.index, ss.results)}

        <div class="question-box">
          <div class="question-meta">
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <span class="q-badge">${q.icon} Định nghĩa #${q.id}</span>
              ${q.isExample ? `<span class="q-badge example">✨ Câu mẫu trong sách (relative)</span>` : ""}
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="speak-btn" data-action="speak" data-text="${esc(q.clue)}">🔊 Nghe câu hỏi</button>
              ${
                state.level === "middle" && !ss.answered
                  ? `<button class="btn btn-ghost btn-sm" data-action="ex1-hint">💡 Gợi ý</button>`
                  : ""
              }
            </div>
          </div>

          <div class="clue-text">"${esc(q.clue)}"</div>

          ${
            state.level === "elementary" || ss.showHint
              ? `<div class="hint-box">💡 Nghĩa tiếng Việt: ${esc(q.viHint)}${
                  state.level === "middle" ? ` · Mẫu chữ: <code>${esc(letterPatternHint(q.answer))}</code>` : ""
                }</div>`
              : ""
          }
        </div>

        ${
          useChoices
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
                      ${ss.answered && norm(opt) === norm(q.answer) ? "<span>✓</span>" : ""}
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
                placeholder="Gõ từ chỉ người bằng tiếng Anh..."
                value="${esc(ss.typedValue)}"
                autocomplete="off"
                ${ss.answered ? "disabled" : ""}
              />
              <button type="submit" class="btn btn-primary" ${ss.answered ? "disabled" : ""}>Kiểm tra ✓</button>
              ${
                !ss.answered
                  ? `<button type="button" class="btn btn-ghost btn-sm" data-action="ex1-switch-choices">Đổi sang chọn đáp án</button>`
                  : ""
              }
            </form>
          `
        }

        ${
          ss.answered
            ? `
            <div class="feedback-banner ${ss.lastCorrect ? "ok" : "err"}">
              <div class="feedback-text">
                <strong>${ss.lastCorrect ? "🎉 Chính xác tuyệt vời!" : `💡 Đáp án đúng là: "${esc(q.answer)}"`}</strong>
                <span>${esc(q.clue)} → <strong>${esc(q.answer)}</strong> (${esc(q.viHint)})</span>
              </div>
              <div style="display:flex;gap:8px;align-items:center;">
                <button class="speak-btn" data-action="speak" data-text="${esc(q.answer)}">🔊 ${esc(q.answer)}</button>
                <button class="btn btn-primary" data-action="ex1-next">
                  ${ss.index + 1 < DATA.ex1.length ? "Câu tiếp theo →" : "Xem kết quả 🏆"}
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
        title: "Hoàn thành Bài 2: Thợ Săn Lỗi Sai!",
        correct: ss.results.filter(Boolean).length,
        total: DATA.ex2.length,
        stars: ss.earnedStars,
        replayStage: "ex2",
        nextStage: "ex3",
        nextLabel: "Sang Bài 3: Xây Dựng Blog →"
      });
    }

    const q = DATA.ex2[ss.index];
    const tokens = q.sentence.split(" ");
    const useChoices = state.level === "elementary" || ss.forceChoices;
    const choices = ss.shuffledOptions[ss.index] || [];
    const letters = ["A", "B", "C", "D"];

    return `
      <section class="stage-shell">
        <div class="stage-topbar">
          <div class="stage-title-group">
            <span class="stage-icon">🐞</span>
            <div>
              <h2>Bài 2: Thợ Săn Lỗi Sai (Bug Hunter)</h2>
              <p>Underline and correct the mistakes in six of the sentences and question.</p>
            </div>
          </div>
          <span class="stage-badge">Câu ${ss.index + 1} / ${DATA.ex2.length}</span>
        </div>

        ${renderStepDots(DATA.ex2.length, ss.index, ss.results)}

        <div class="question-box">
          <div class="question-meta">
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <span class="q-badge">Câu #${q.id}</span>
              ${q.isExample ? `<span class="q-badge example">✨ Câu mẫu (penfriends → guests)</span>` : ""}
              ${
                ss.phase === "pickWord"
                  ? `<span class="q-badge" style="background:var(--coral-soft);color:var(--coral-dark);border-color:#fdba8c;">👆 Bước 2: Chạm vào TỪ BỊ SAI để gạch chân!</span>`
                  : ""
              }
              ${
                ss.phase === "fixWord"
                  ? `<span class="q-badge" style="background:var(--teal-soft);color:var(--teal-dark);border-color:#99f6e4;">✍️ Bước 3: Chọn hoặc gõ từ đúng thay thế!</span>`
                  : ""
              }
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="speak-btn" data-action="speak" data-text="${esc(q.sentence)}">🔊 Nghe câu</button>
              ${
                state.level === "middle" && ss.phase !== "resolved"
                  ? `<button class="btn btn-ghost btn-sm" data-action="ex2-hint">💡 Gợi ý nghĩa</button>`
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
                    ? `${tok.replace(new RegExp(q.wrongWord, "i"), q.correctWord)}`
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

          ${
            state.level === "elementary" || ss.showHint
              ? `<div class="hint-box">💡 Nghĩa dự định: ${esc(q.viTrans)}</div>`
              : ""
          }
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
                <span>✅ Câu này hoàn toàn ĐÚNG</span>
                <span>Correct</span>
              </button>
              <button class="choice-btn" data-action="ex2-decide" data-choice="mistake">
                <span>🔍 Câu này CÓ LỖI SAI</span>
                <span>Find Mistake</span>
              </button>
            </div>
          `
            : ""
        }

        ${
          ss.phase === "fixWord"
            ? useChoices
              ? `
                <div style="margin-bottom:10px;font-weight:800;color:var(--ink-soft);">
                  Thay <span style="color:var(--rose-dark);text-decoration:line-through;">${esc(q.wrongWord)}</span> bằng từ nào đúng nhất?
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
                    </button>
                  `
                    )
                    .join("")}
                </div>
              `
              : `
                <div style="margin-bottom:10px;font-weight:800;color:var(--ink-soft);">
                  Gõ từ đúng để thay cho <span style="color:var(--rose-dark);text-decoration:line-through;">${esc(q.wrongWord)}</span>:
                </div>
                <form class="typing-row" data-form="ex2-fix-type">
                  <input
                    type="text"
                    class="text-input"
                    id="ex2-input"
                    placeholder="Gõ từ sửa lại (ví dụ: ${esc(q.correctWord[0])}...)"
                    value="${esc(ss.typedFix)}"
                    autocomplete="off"
                  />
                  <button type="submit" class="btn btn-primary">Sửa lỗi ✓</button>
                  <button type="button" class="btn btn-ghost btn-sm" data-action="ex2-switch-choices">Đổi sang chọn đáp án</button>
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
                      ? "🎉 Xuất sắc! Bạn phát hiện chuẩn xác!"
                      : q.hasMistake
                      ? `💡 Câu này có lỗi: "${esc(q.wrongWord)}" → "${esc(q.correctWord)}"`
                      : "💡 Câu này thực ra ĐÚNG rồi, không có lỗi sai!"
                  }
                </strong>
                <span>${esc(q.explanation)}</span>
              </div>
              <button class="btn btn-primary" data-action="ex2-next">
                ${ss.index + 1 < DATA.ex2.length ? "Câu tiếp theo →" : "Xem kết quả 🏆"}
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
    const totalBlanks = 6; // blanks 2..7
    const filledCount = Object.keys(ss.answers).length;

    const activeSeg = DATA.ex3.segments.find((s) => s.blankId === ss.activeBlank);

    return `
      <section class="stage-shell">
        <div class="stage-topbar">
          <div class="stage-title-group">
            <span class="stage-icon">✍️</span>
            <div>
              <h2>Bài 3: Xây Dựng Blog (Blog Builder)</h2>
              <p>Complete the text with the words from the box. There are three extra words.</p>
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <span class="stage-badge">Đã điền ${filledCount} / ${totalBlanks}</span>
            ${
              ss.checked && ss.score === totalBlanks
                ? `<button class="speak-btn" data-action="speak" data-text="${esc(DATA.ex3.fullText)}">🔊 Nghe toàn bộ bài Blog</button>`
                : ""
            }
          </div>
        </div>

        <div class="blog-paper">
          <div class="blog-header">
            <div style="display:flex;align-items:center;gap:10px;">
              <span style="font-size:1.5rem;">🌐</span>
              <div>
                <div style="font-family:var(--font-display);font-weight:700;font-size:1.1rem;">My Weekly School &amp; Sports Blog</div>
                <div style="font-size:0.8rem;color:var(--muted);font-weight:700;">Chạm vào chỗ trống (2–7), rồi chọn từ phù hợp ở hộp bên dưới</div>
              </div>
            </div>
            ${
              state.level === "middle"
                ? `<button class="btn btn-ghost btn-sm" data-action="ex3-hint">💡 ${ss.showHint ? "Ẩn gợi ý" : "Gợi ý chỗ trống đang chọn"}</button>`
                : ""
            }
          </div>

          <div class="blog-paragraph">
            ${DATA.ex3.segments
              .map((seg) => {
                if (seg.text) return esc(seg.text);
                if (seg.isExample) {
                  return `<span class="inline-blank example" title="Ví dụ mẫu">① ${esc(seg.answer)}</span>`;
                }
                const val = ss.answers[seg.blankId] || "";
                const displayVal = val
                  ? seg.capitalize
                    ? val.charAt(0).toUpperCase() + val.slice(1)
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
            activeSeg && (state.level === "elementary" || ss.showHint) && !ss.checked
              ? `<div class="hint-box">💡 Gợi ý cho ô số (${activeSeg.blankId}): <strong>${esc(activeSeg.viHint)}</strong></div>`
              : ""
          }
        </div>

        <div class="word-bank">
          <div class="word-bank-title">
            <span>📦 Kho từ vựng (Word Box)</span>
            <span style="color:var(--coral-dark);">⚠️ Cẩn thận: có 3 từ thừa gây nhiễu!</span>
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
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:18px;justify-content:space-between;align-items:center;">
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button class="btn btn-primary" data-action="ex3-check" ${filledCount < totalBlanks ? "disabled" : ""}>
              Kiểm tra bài Blog ✓
            </button>
            <button class="btn btn-ghost" data-action="ex3-reset">↺ Làm lại</button>
          </div>
          ${
            ss.checked
              ? `<button class="btn btn-coral" data-action="open-stage" data-stage="ex4">Sang Bài 4: Ghép Câu →</button>`
              : ""
          }
        </div>

        ${
          ss.checked
            ? `
            <div class="feedback-banner ${ss.score === totalBlanks ? "ok" : "err"}">
              <div class="feedback-text">
                <strong>
                  ${
                    ss.score === totalBlanks
                      ? `🎉 Hoàn hảo ${ss.score}/${totalBlanks}! 3 từ thừa chính là: download, menu, site!`
                      : `Bạn đúng ${ss.score}/${totalBlanks} chỗ trống! Bấm vào các ô màu đỏ để chọn lại từ đúng nhé.`
                  }
                </strong>
                <span>${
                  ss.score === totalBlanks
                    ? "Bấm nút '🔊 Nghe toàn bộ bài Blog' ở góc trên để luyện nghe cả đoạn văn!"
                    : "Mẹo: Đọc kỹ danh từ phía sau chỗ trống (short article, photo, websites, voice message...)."
                }</span>
              </div>
              <button class="speak-btn" data-action="speak" data-text="${esc(DATA.ex3.fullText)}">🔊 Nghe cả đoạn</button>
            </div>
          `
            : ""
        }
      </section>
    `;
  }

  // ---------- Stage 4: Ex 4 Sentence Scramble ----------

  function renderEx4() {
    const ss = state.stageState;
    if (ss.finished) {
      return renderSummary({
        title: "Hoàn thành Bài 4: Đoàn Tàu Ghép Câu!",
        correct: ss.results.filter(Boolean).length,
        total: DATA.ex4.length,
        stars: ss.earnedStars,
        replayStage: "ex4",
        nextStage: "ex5",
        nextLabel: "Sang Bài 5: Phòng Thu Nguyên Âm →"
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
              <h2>Bài 4: Đoàn Tàu Ghép Câu</h2>
              <p>Put the words in the correct order to make sentences.</p>
            </div>
          </div>
          <span class="stage-badge">Câu ${ss.index + 1} / ${DATA.ex4.length}</span>
        </div>

        ${renderStepDots(DATA.ex4.length, ss.index, ss.results)}

        <div class="question-box">
          <div class="question-meta">
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <span class="q-badge">Câu #${q.id} (Kết thúc bằng dấu "${q.punctuation}")</span>
              ${q.isExample ? `<span class="q-badge example">✨ Câu mẫu trong sách</span>` : ""}
            </div>
            ${
              !ss.answered
                ? `<button class="btn btn-ghost btn-sm" data-action="ex4-hint">💡 Gợi ý từ tiếp theo</button>`
                : ""
            }
          </div>

          ${
            state.level === "elementary" || ss.showHint
              ? `<div class="hint-box">💡 Nghĩa tiếng Việt: ${esc(q.viHint)}</div>`
              : ""
          }
        </div>

        <div style="font-weight:800;font-size:0.9rem;color:var(--ink-soft);margin-bottom:8px;">
          🚂 Đường ray ghép câu (Chạm vào từ trên ray để trả về khay):
        </div>
        <div class="sentence-track">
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
              : `<span class="track-placeholder">Bấm vào từng mảnh từ bên dưới để ghép thành câu hoàn chỉnh...</span>`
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
              : `<span class="track-placeholder">Đã xếp hết tất cả mảnh từ! Bấm "Kiểm tra ✓" nhé.</span>`
          }
        </div>

        ${
          !ss.answered
            ? `
            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              <button class="btn btn-primary" data-action="ex4-check" ${trayItems.length > 0 ? "disabled" : ""}>
                Kiểm tra câu ✓
              </button>
              <button class="btn btn-ghost" data-action="ex4-clear" ${ss.placed.length === 0 ? "disabled" : ""}>
                ↺ Xếp lại
              </button>
            </div>
          `
            : `
            <div class="feedback-banner ${ss.lastCorrect ? "ok" : "err"}">
              <div class="feedback-text">
                <strong>${ss.lastCorrect ? "🎉 Quá chuẩn! Câu hoàn chỉnh rất mượt!" : "💡 Thứ tự chuẩn của câu là:"}</strong>
                <span>${esc(q.displaySentence)} — <em>${esc(q.viHint)}</em></span>
              </div>
              <div style="display:flex;gap:8px;align-items:center;">
                <button class="speak-btn" data-action="speak" data-text="${esc(q.displaySentence)}">🔊 Nghe câu</button>
                <button class="btn btn-primary" data-action="ex4-next">
                  ${ss.index + 1 < DATA.ex4.length ? "Câu tiếp theo →" : "Xem kết quả 🏆"}
                </button>
              </div>
            </div>
          `
        }
      </section>
    `;
  }

  function capitalizeFirst(str) {
    if (!str) return str;
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  // ---------- Stage 5: Ex 5 Pronunciation Vowel Sounds ----------

  function renderEx5() {
    const ss = state.stageState;
    if (ss.finished) {
      const score = Math.max(1, 9 - ss.mistakes);
      return renderSummary({
        title: "Hoàn thành Bài 5: Phòng Thu Nguyên Âm!",
        correct: Math.min(9, score),
        total: 9,
        stars: ss.earnedStars,
        replayStage: "ex5",
        nextStage: "ex6",
        nextLabel: "Sang Bài 6: Hội Thoại Hàng Xóm →",
        extraNote: "Tất cả 10 từ đã được xếp vào đúng 8 nhóm nguyên âm IPA kèm gạch chân chữ cái phát âm!"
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
              <h2>Bài 5: Phòng Thu Nguyên Âm (Vowel Sounds)</h2>
              <p>Complete the table with the words from the box. Underline the letters that make the sound. Listen &amp; check!</p>
            </div>
          </div>
          <span class="stage-badge">Còn lại: ${ss.queue.length} / 9 từ</span>
        </div>

        <div class="sound-active-card">
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">
            <div>
              <strong style="font-family:var(--font-display);font-size:1.08rem;">
                Bước 1: Chọn &amp; nghe 1 từ bên dưới → Bước 2: Bấm vào ô nguyên âm IPA tương ứng!
              </strong>
              ${
                activeObj
                  ? `<div style="margin-top:4px;font-size:0.9rem;color:var(--teal-dark);font-weight:700;">
                      Đang chọn từ: <span style="font-size:1.1rem;color:var(--coral-dark);">${esc(activeObj.word)}</span>
                      ${state.level === "elementary" ? `(Hãy lắng nghe nguyên âm chính trong từ này!)` : ""}
                    </div>`
                  : ""
              }
            </div>
            ${
              activeObj
                ? `<button class="speak-btn" data-action="speak" data-text="${esc(activeObj.word)}">🔊 Nghe "${esc(activeObj.word)}"</button>`
                : ""
            }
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
              ? `<div class="hint-box" style="margin-top:12px;${
                  ss.feedback.ok
                    ? "background:var(--green-soft);border-color:#86efac;color:var(--green-dark);"
                    : "background:var(--rose-soft);border-color:#fda4af;color:var(--rose-dark);"
                }">${esc(ss.feedback.msg)}</div>`
              : ""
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
                        title="Bấm để nghe lại phát âm ${esc(item.ipa)}"
                      >
                        <span>${esc(item.parts[0])}<span class="vowel-underline">${esc(item.parts[1])}</span>${esc(item.parts[2])}</span>
                        <span style="font-size:0.78rem;">🔊</span>
                      </button>
                    `
                      )
                      .join("")}
                    ${Array.from({ length: remainingSlots })
                      .map(() => `<span class="empty-slot-hint">+ Thả từ vào đây</span>`)
                      .join("")}
                  </div>
                </div>
              `;
            })
            .join("")}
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
              <h2>Bài 6: Hội Thoại Hàng Xóm (Chat Quest)</h2>
              <p>Complete the conversation with suitable words (dựa vào chữ cái đầu gợi ý).</p>
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <span class="stage-badge">Đã điền ${filledCount} / 7</span>
            <button class="speak-btn" data-action="ex6-play-dialogue">🔊 Nghe toàn bộ hội thoại</button>
          </div>
        </div>

        <div class="chat-thread">
          ${DATA.ex6.lines
            .map((line, lineIdx) => {
              const sp = DATA.ex6.speakers[line.speaker];
              return `
                <div class="chat-row ${sp.side === "right" ? "right" : ""} ${ss.speakingLine === lineIdx ? "speaking" : ""}">
                  <div class="chat-avatar">${sp.avatar}</div>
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
                          if (state.level === "middle") {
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
                              aria-label="Chỗ trống ${seg.blankId} bắt đầu bằng chữ ${seg.firstLetter}"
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

        ${
          state.level === "elementary" && activeSeg
            ? `
            <div class="chat-picker-dock">
              <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;">
                <strong>🎯 Chọn từ cho ô số (${activeSeg.blankId}) — bắt đầu bằng chữ "${esc(activeSeg.firstLetter.toUpperCase())}"</strong>
                <span style="color:var(--teal-dark);font-weight:700;font-size:0.9rem;">💡 Gợi ý: ${esc(activeSeg.viHint)}</span>
              </div>
              <div class="choice-grid">
                ${(ss.shuffledOptions[activeSeg.blankId] || activeSeg.options)
                  .map(
                    (opt) => `
                  <button
                    type="button"
                    class="choice-btn ${ss.answers[activeSeg.blankId] === opt ? "correct" : ""}"
                    data-action="ex6-pick-opt"
                    data-blank="${activeSeg.blankId}"
                    data-val="${esc(opt)}"
                  >
                    <span>${esc(opt)}</span>
                    <span style="font-size:0.85rem;color:var(--muted);">Chọn</span>
                  </button>
                `
                  )
                  .join("")}
              </div>
            </div>
          `
            : state.level === "middle"
            ? `
            <div style="margin-bottom:12px;">
              <button class="btn btn-ghost btn-sm" data-action="ex6-toggle-hint">
                💡 ${ss.showHint ? "Ẩn gợi ý tiếng Việt" : "Xem gợi ý tiếng Việt cho 7 chỗ trống"}
              </button>
              ${
                ss.showHint
                  ? `<div class="hint-box">
                      (2) g...: khách · (3) c...: leo núi · (4) m...: thành viên · (5) s...: tìm kiếm · (6) c...: bạn cùng lớp · (7) b...: trang blog · (8) l...: đường dẫn
                    </div>`
                  : ""
              }
            </div>
          `
            : ""
        }

        <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:18px;justify-content:space-between;align-items:center;">
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button class="btn btn-primary" data-action="ex6-check" ${filledCount < 7 ? "disabled" : ""}>
              Kiểm tra hội thoại ✓
            </button>
            <button class="btn btn-ghost" data-action="ex6-reset">↺ Làm lại</button>
          </div>
          ${
            ss.checked
              ? `<button class="btn btn-coral" data-action="open-stage" data-stage="boss">Vào Đấu Trường Tổng Hợp 🏆</button>`
              : ""
          }
        </div>

        ${
          ss.checked
            ? `
            <div class="feedback-banner ${ss.score === 7 ? "ok" : "err"}">
              <div class="feedback-text">
                <strong>
                  ${
                    ss.score === 7
                      ? "🎉 Quá đỉnh! Bạn hoàn thành 7/7 chỗ trống của đoạn hội thoại!"
                      : `Bạn đúng ${ss.score}/7 chỗ trống! Sửa lại các ô màu đỏ và kiểm tra lại nhé.`
                  }
                </strong>
                <span>${
                  ss.score === 7
                    ? "Bấm '🔊 Nghe toàn bộ hội thoại' để luyện nghe & đóng vai Sally và Cathy trên lớp!"
                    : "Chú ý: ô (2) 'some g...' là số nhiều (guests), ô (3) Vertical Club = câu lạc bộ leo núi (climbing)."
                }</span>
              </div>
              <button class="speak-btn" data-action="ex6-play-dialogue">🔊 Nghe A &amp; B</button>
            </div>
          `
            : ""
        }
      </section>
    `;
  }

  // ---------- Boss Blitz ----------

  function renderBoss() {
    const ss = state.stageState;
    if (ss.finished) {
      return renderSummary({
        title: "Hoàn thành Đấu Trường Siêu Tốc!",
        correct: ss.results.filter(Boolean).length,
        total: ss.questions.length,
        stars: ss.earnedStars,
        replayStage: "boss",
        nextStage: "home",
        nextLabel: "Về Bản Đồ Unit 10 🏠"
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
              <h2>Đấu Trường Siêu Tốc (Boss Blitz)</h2>
              <p>Ôn tập tổng hợp toàn bộ Unit 10 — cực vui cho hoạt động cuối tiết hoặc thi đấu 2 đội!</p>
            </div>
          </div>
          <span class="stage-badge">Câu ${ss.index + 1} / ${ss.questions.length}</span>
        </div>

        ${renderStepDots(ss.questions.length, ss.index, ss.results)}

        <div class="question-box">
          <div class="question-meta">
            <span class="q-badge example">⚡ ${esc(q.typeLabel)}</span>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="speak-btn" data-action="speak" data-text="${esc(q.speakText)}">🔊 Nghe</button>
              ${
                state.level === "middle" && !ss.answered
                  ? `<button class="btn btn-ghost btn-sm" data-action="boss-hint">💡 Gợi ý</button>`
                  : ""
              }
            </div>
          </div>
          <div class="clue-text">${esc(q.prompt)}</div>
          ${
            state.level === "elementary" || ss.showHint
              ? `<div class="hint-box">💡 ${esc(q.viHint)}</div>`
              : ""
          }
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
                <strong>${ss.lastCorrect ? "🔥 Tuyệt vời! Ghi điểm ngay!" : `💡 Đáp án chuẩn là: "${esc(q.answer)}"`}</strong>
                <span>${esc(q.viHint)}</span>
              </div>
              <button class="btn btn-primary" data-action="boss-next">
                ${ss.index + 1 < ss.questions.length ? "Câu tiếp theo →" : "Tổng kết đấu trường 🏆"}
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
      <div class="step-dots" aria-label="Tiến trình câu hỏi">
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
        ? `<p style="font-size:1.05rem;color:var(--ink);">
            Tỉ số hiện tại: <strong style="color:var(--team-a);">${esc(state.teams.a.name)}: ${state.teams.a.score}</strong>
            — <strong style="color:var(--team-b);">${esc(state.teams.b.name)}: ${state.teams.b.score}</strong>
          </p>`
        : "";

    return `
      <section class="stage-shell">
        <div class="summary-card">
          <div class="summary-trophy">${stars === 3 ? "🏆" : stars === 2 ? "🌟" : "👏"}</div>
          <h3>${esc(title)}</h3>
          <div class="summary-stars">${starsHTML(stars)}</div>
          <p>
            Kết quả: <strong>${correct} / ${total}</strong> câu chính xác!
            ${extraNote ? `<br>${esc(extraNote)}` : ""}
          </p>
          ${teamSummary}
          <div class="summary-actions">
            <button class="btn btn-ghost" data-action="open-stage" data-stage="${replayStage}">↺ Chơi lại màn này</button>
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

    if (state.modal === "answers") {
      return `
        <div class="modal-backdrop" data-action="close-modal-backdrop">
          <div class="modal-card" role="dialog" aria-modal="true" aria-label="Đáp án giáo viên Unit 10">
            <div class="modal-head">
              <h3>🔑 Bảng Đáp Án Chuẩn — Unit 10 Vocabulary: Plus</h3>
              <button class="btn btn-ghost btn-sm" data-action="close-modal">Đóng ✕</button>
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
              <h4>Exercise 4 — Put words in the correct order</h4>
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
          <div class="modal-card" role="dialog" aria-modal="true" aria-label="Cài đặt 2 đội thi đấu">
            <div class="modal-head">
              <h3>🏆 Cài đặt Chế độ Thi Đấu 2 Đội</h3>
              <button class="btn btn-ghost btn-sm" data-action="close-modal">Đóng ✕</button>
            </div>
            <form data-form="team-settings" style="display:grid;gap:14px;">
              <div>
                <label style="display:block;font-weight:800;margin-bottom:6px;color:var(--team-a);">Tên Đội 1 (Đỏ)</label>
                <input type="text" class="text-input" style="width:100%;" id="team-a-name" value="${esc(state.teams.a.name)}" maxlength="24" />
              </div>
              <div>
                <label style="display:block;font-weight:800;margin-bottom:6px;color:var(--team-b);">Tên Đội 2 (Xanh)</label>
                <input type="text" class="text-input" style="width:100%;" id="team-b-name" value="${esc(state.teams.b.name)}" maxlength="24" />
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;margin-top:6px;">
                <button type="button" class="btn btn-ghost" data-action="reset-team-scores">↺ Reset tỉ số về 0 - 0</button>
                <button type="submit" class="btn btn-primary">Lưu cài đặt ✓</button>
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
    let content = "";

    switch (state.view) {
      case "flashcards":
        content = renderFlashcards();
        break;
      case "ex1":
        content = renderEx1();
        break;
      case "ex2":
        content = renderEx2();
        break;
      case "ex3":
        content = renderEx3();
        break;
      case "ex4":
        content = renderEx4();
        break;
      case "ex5":
        content = renderEx5();
        break;
      case "ex6":
        content = renderEx6();
        break;
      case "boss":
        content = renderBoss();
        break;
      default:
        content = renderHome();
    }

    root.innerHTML = `
      ${renderHeader()}
      <main class="main-wrap">
        ${content}
      </main>
      <footer class="app-footer">
        <span>Play2Learn · Interactive English Teaching Game · Unit 10 Vocabulary: Plus (Prepare 2nd Ed Level 3)</span>
        <span>Hỗ trợ Tiểu học &amp; Trung học · Tự học &amp; Lớp học 2 Đội · GitHub Pages Ready</span>
      </footer>
      ${renderModal()}
    `;

    // Keep focus on typing input when appropriate
    if (state.view === "ex1" && state.level === "middle" && state.stageState && !state.stageState.answered && !state.stageState.forceChoices) {
      const el = document.getElementById("ex1-input");
      if (el) el.focus();
    }
    if (state.view === "ex2" && state.level === "middle" && state.stageState && state.stageState.phase === "fixWord" && !state.stageState.forceChoices) {
      const el = document.getElementById("ex2-input");
      if (el) el.focus();
    }
  }

  // ---------- Event Delegation ----------

  document.addEventListener("click", (e) => {
    const target = e.target.closest("[data-action]");
    if (!target) return;

    const action = target.dataset.action;

    // Prevent flashcard flip when clicking inner buttons
    if (action === "speak" || action === "fc-learn") {
      e.stopPropagation();
    }

    // Close modal only when clicking backdrop itself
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
        break;

      case "set-level":
        window.SoundFX.click();
        state.level = target.dataset.level;
        persist();
        render();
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

      case "close-modal":
        window.SoundFX.click();
        state.modal = null;
        render();
        break;

      case "reset-team-scores":
        window.SoundFX.click();
        state.teams.a.score = 0;
        state.teams.b.score = 0;
        state.teams.turn = "a";
        state.modal = null;
        render();
        break;

      case "open-stage":
        openStage(target.dataset.stage);
        break;

      case "speak":
        window.SoundFX.speak(target.dataset.text, { rate: ttsRate() });
        break;

      // --- Flashcards ---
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

      // --- Ex 1 ---
      case "ex1-hint":
        window.SoundFX.click();
        state.stageState.showHint = true;
        render();
        break;

      case "ex1-switch-choices":
        window.SoundFX.click();
        state.stageState.forceChoices = true;
        render();
        break;

      case "ex1-choose":
        handleEx1Submit(target.dataset.val);
        break;

      case "ex1-next":
        advanceEx1();
        break;

      // --- Ex 2 ---
      case "ex2-hint":
        window.SoundFX.click();
        state.stageState.showHint = true;
        render();
        break;

      case "ex2-switch-choices":
        window.SoundFX.click();
        state.stageState.forceChoices = true;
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

      // --- Ex 3 ---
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

      // --- Ex 4 ---
      case "ex4-place": {
        window.SoundFX.click();
        const ss = state.stageState;
        const id = Number(target.dataset.id);
        const item = ss.trays[ss.index].find((x) => x.id === id);
        if (item && !ss.placed.some((p) => p.id === id)) {
          ss.placed.push(item);
        }
        render();
        break;
      }

      case "ex4-remove": {
        window.SoundFX.click();
        const pos = Number(target.dataset.pos);
        state.stageState.placed.splice(pos, 1);
        render();
        break;
      }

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

      // --- Ex 5 ---
      case "ex5-select": {
        const word = target.dataset.word;
        state.stageState.selectedWord = word;
        state.stageState.feedback = null;
        window.SoundFX.speak(word, { rate: ttsRate() });
        render();
        break;
      }

      case "ex5-drop":
        handleEx5Drop(target.dataset.bucket);
        break;

      // --- Ex 6 ---
      case "ex6-select-blank":
        window.SoundFX.click();
        state.stageState.activeBlank = Number(target.dataset.blank);
        render();
        break;

      case "ex6-pick-opt": {
        window.SoundFX.click();
        const bId = Number(target.dataset.blank);
        const val = target.dataset.val;
        const ss = state.stageState;
        ss.answers[bId] = val;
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
          ttsRate(),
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

      // --- Boss ---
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

  // Live input tracking for Middle School typing fields
  document.addEventListener("input", (e) => {
    if (e.target.id === "ex1-input" && state.stageState) {
      state.stageState.typedValue = e.target.value;
    } else if (e.target.id === "ex2-input" && state.stageState) {
      state.stageState.typedFix = e.target.value;
    } else if (e.target.dataset && e.target.dataset.chatBlank && state.stageState) {
      const bId = Number(e.target.dataset.chatBlank);
      state.stageState.answers[bId] = e.target.value;
      state.stageState.checked = false;
      // Enable Check button dynamically without full re-render stealing focus
      const btn = document.querySelector('[data-action="ex6-check"]');
      if (btn) {
        const filled = [2, 3, 4, 5, 6, 7, 8].filter((id) => (state.stageState.answers[id] || "").trim().length > 0).length;
        btn.disabled = filled < 7;
        const badge = document.querySelector(".stage-topbar .stage-badge");
        if (badge) badge.textContent = `Đã điền ${filled} / 7`;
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
      const aName = (document.getElementById("team-a-name").value || "").trim() || "Đội 1";
      const bName = (document.getElementById("team-b-name").value || "").trim() || "Đội 2";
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
      window.SoundFX.speak(q.answer, { rate: ttsRate() });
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
      ss.forceChoices = false;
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
      if (!q.hasMistake) {
        ss.phase = "resolved";
        ss.lastCorrect = true;
        ss.results.push(true);
        awardPoints(12, true);
      } else {
        ss.phase = "resolved";
        ss.lastCorrect = false;
        ss.results.push(false);
        recordMiss(true);
      }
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
      ss.underlinedIndex = idx;
      ss.wrongTapNote = "";
      ss.phase = "fixWord";
    } else {
      window.SoundFX.wrong();
      ss.hadMistakeOnItem = true;
      ss.wrongTapNote = `Từ "${tokens[idx]}" đúng rồi! Hãy tìm từ chỉ người đang bị dùng sai ngữ cảnh nhé.`;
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
      window.SoundFX.speak(q.correctWord, { rate: ttsRate() });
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
      ss.hadMistakeOnItem = false;
      ss.underlinedIndex = null;
      ss.wrongTapNote = "";
      ss.selectedFix = null;
      ss.typedFix = "";
      ss.showHint = false;
      ss.forceChoices = false;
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
      // Still save partial progress stars if helpful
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

    // Place the next correct word if current prefix is valid
    const nextPos = ss.placed.length;
    if (nextPos < q.answerOrder.length) {
      const targetText = q.answerOrder[nextPos];
      const placedIds = new Set(ss.placed.map((p) => p.id));
      const candidate = ss.trays[ss.index].find(
        (t) => !placedIds.has(t.id) && norm(t.text) === norm(targetText)
      );
      if (candidate) {
        ss.placed.push(candidate);
      }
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
      window.SoundFX.speak(q.displaySentence, { rate: ttsRate() });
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
        msg: `✓ Chính xác! "${wordObj.word}" (${wordObj.ipa}) — chữ cái phát âm là "${wordObj.parts[1]}".`
      };
      awardPoints(12, true);
      window.SoundFX.speak(wordObj.word, { rate: ttsRate() });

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
        msg: `Chưa đúng ô ${targetBucket ? targetBucket.ipa : ""}! Hãy bấm nghe lại từ "${wordObj.word}" và thử ô nguyên âm khác nhé.`
      };
      recordMiss(false);
      window.SoundFX.speak(wordObj.word, { rate: ttsRate() });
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
    if (ok) {
      awardPoints(15, true);
    } else {
      recordMiss(true);
    }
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

  // Initial mount
  render();
})();
