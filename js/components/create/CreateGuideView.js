/**
 * Play2Learn Platform — Create Mode: AI Authoring Guide & Live Asset Validator
 */

(function () {
  const QUEST_CATALOG = [
    { icon: "🃏", type: "flashcards", name: "Flashcards & Audio Lab", desc: "3D flip cards with word, IPA, category filters, definition, example, and TTS audio." },
    { icon: "🕵️", type: "definition_match", name: "Definition / Clue Match", desc: "Read a clue or definition and choose from 4 options or type the answer." },
    { icon: "🐞", type: "bug_hunter", name: "Bug Hunter", desc: "Decide if a sentence is correct, tap the wrong word, and fix the mistake." },
    { icon: "✍️", type: "cloze_passage", name: "Cloze Passage Builder", desc: "Split-screen reading passage with numbered blanks and a Word Box with distractors." },
    { icon: "🚂", type: "sentence_scramble", name: "Sentence Scramble", desc: "Tap jumbled word tiles in order to build complete sentences." },
    { icon: "🎧", type: "category_sort", name: "Category / Sound Sort", desc: "Listen and sort words into IPA vowel buckets or custom topic groups." },
    { icon: "💬", type: "dialogue", name: "Chat Dialogue", desc: "2-speaker messenger conversation with inline blanks, clues, and 2-voice playback." },
    { icon: "🏆", type: "boss_blitz", name: "Boss Blitz Showdown", desc: "Fast-paced mixed quiz — auto-generated from earlier activities or custom items." }
  ];

  const MINIMAL_TEMPLATE = {
    schemaVersion: "1.0",
    meta: {
      book: "My Custom Course",
      unit: "Lesson 1",
      title: "Solar System Quest",
      subtitle: "Quick 2-quest starter template",
      ttsLang: "en-US",
      introNote: "Welcome! Edit this template or generate a full lesson with AI."
    },
    playConfig: {
      allowTeamMode: true,
      allowSoloMode: true,
      defaultMode: "team",
      goalScore: 60,
      teamA: { name: "Team Tigers", mascot: "tiger" },
      teamB: { name: "Team Dragons", mascot: "dragon" }
    },
    quests: [
      {
        id: "vocab",
        type: "flashcards",
        short: "Vocabulary",
        badge: "Warm-up · 2 words",
        icon: "🃏",
        title: "Space Vocabulary",
        desc: "Flip cards to learn key space words.",
        isWarmup: true,
        data: [
          { id: "orbit", word: "orbit", ipa: "/ˈɔː.bɪt/", category: "space", icon: "🪐", enDef: "The curved path of a planet around a star.", example: "Earth completes one orbit around the Sun every year." },
          { id: "gravity", word: "gravity", ipa: "/ˈɡræv.ə.ti/", category: "space", icon: "🌍", enDef: "The natural force that pulls objects toward each other.", example: "Gravity keeps the planets in orbit." }
        ]
      },
      {
        id: "q1",
        type: "definition_match",
        short: "Clue Match",
        badge: "Quest 1 · 2 items",
        icon: "🕵️",
        title: "Space Clue Match",
        desc: "Choose the word that matches each clue.",
        data: [
          { id: 1, clue: "The curved path of a planet around a star.", hint: "Starts with 'o'.", icon: "🪐", answer: "orbit", options: ["orbit", "comet", "crater", "moon"] },
          { id: 2, clue: "The force that pulls objects toward each other.", hint: "Starts with 'g'.", icon: "🌍", answer: "gravity", options: ["gravity", "oxygen", "rocket", "meteor"] }
        ]
      }
    ]
  };

  const SAMPLE_QUEST_EXAMPLES = {
    flashcards: {
      id: "vocab",
      type: "flashcards",
      short: "Vocabulary",
      badge: "Warm-up",
      icon: "🃏",
      title: "Vocabulary & Audio Lab",
      desc: "Flip cards to learn key words, meanings, and examples.",
      isWarmup: true,
      data: [
        { id: "fc-1", word: "orbit", ipa: "/ˈɔːbɪt/", category: "Space", icon: "🪐", enDef: "The curved path of a planet around a star.", example: "Earth completes one orbit around the Sun every year." }
      ]
    },
    definition_match: {
      id: "q-def",
      type: "definition_match",
      short: "Definition Match",
      badge: "Activity 1",
      icon: "🕵️",
      title: "Definition / Clue Match",
      desc: "Read the clue and choose or type the matching word.",
      data: [
        { id: 1, clue: "The curved path of a planet around a star.", hint: "Starts with 'o'.", icon: "🪐", answer: "orbit", accepted: ["orbit"], options: ["orbit", "comet", "crater", "moon"] }
      ]
    },
    bug_hunter: {
      id: "q-bug",
      type: "bug_hunter",
      short: "Bug Hunter",
      badge: "Activity 2",
      icon: "🐞",
      title: "Bug Hunter",
      desc: "Decide if each sentence is correct, tap the wrong word, and fix it.",
      data: [
        { id: 1, sentence: "Yesterday I must go to the doctor.", hint: "Use past obligation.", hasMistake: true, wrongWord: "must", correctWord: "had to", accepted: ["had to"], options: ["had to", "must", "have to", "mustn't"], explanation: "Use 'had to' for past obligation." }
      ]
    },
    cloze_passage: {
      id: "q-cloze",
      type: "cloze_passage",
      short: "Passage Builder",
      badge: "Activity 3",
      icon: "✍️",
      title: "Cloze Passage Builder",
      desc: "Complete the passage using the word box.",
      data: {
        passageTitle: "Space Diary",
        wordBank: ["orbit", "gravity", "rocket"],
        extraWords: ["rocket"],
        segments: [
          { text: "Planets stay in " },
          { blankId: 1, answer: "orbit", hint: "Path around a star" },
          { text: " because of " },
          { blankId: 2, answer: "gravity", hint: "Pulling force" },
          { text: "." }
        ]
      }
    },
    sentence_scramble: {
      id: "q-scramble",
      type: "sentence_scramble",
      short: "Word Order",
      badge: "Activity 4",
      icon: "🚂",
      title: "Sentence Scramble",
      desc: "Put the jumbled words in the correct order.",
      data: [
        { id: 1, chunks: ["did", "you", "see", "the moon"], answerOrder: ["did", "you", "see", "the moon"], displaySentence: "Did you see the moon?", acceptedSentences: ["did you see the moon"], hint: "Past simple question", punctuation: "?" }
      ]
    },
    category_sort: {
      id: "q-sort",
      type: "category_sort",
      short: "Sound Sort",
      badge: "Activity 5",
      icon: "🎧",
      title: "Category / Sound Sort",
      desc: "Listen and sort words into the matching groups.",
      data: {
        buckets: [
          { id: "long-i", ipa: "/iː/", label: "Long ee", cue: "as in see" },
          { id: "short-i", ipa: "/ɪ/", label: "Short i", cue: "as in sit" }
        ],
        words: [
          { word: "see", bucket: "long-i", parts: ["s", "ee", ""], ipa: "/siː/" },
          { word: "sit", bucket: "short-i", parts: ["s", "i", "t"], ipa: "/sɪt/" }
        ]
      }
    },
    dialogue: {
      id: "q-chat",
      type: "dialogue",
      short: "Chat Dialogue",
      badge: "Activity 6",
      icon: "💬",
      title: "Chat Dialogue",
      desc: "Complete the conversation using the clues.",
      data: {
        speakers: {
          A: { name: "Sam", avatar: "🧑", side: "left" },
          B: { name: "Mia", avatar: "👧", side: "right" }
        },
        lines: [
          {
            speaker: "A",
            spoken: "Hi Mia! Are you ready for the game?",
            segments: [
              { text: "Hi Mia! Are you " },
              { blankId: 1, firstLetter: "r", answer: "ready", hint: "Prepared", options: ["ready", "late", "tired", "busy"] },
              { text: " for the game?" }
            ]
          },
          {
            speaker: "B",
            spoken: "Yes, let's start!",
            segments: [{ text: "Yes, let's start!" }]
          }
        ]
      }
    },
    boss_blitz: {
      id: "q-boss",
      type: "boss_blitz",
      short: "Boss Blitz",
      badge: "Showdown",
      icon: "🏆",
      title: "Boss Blitz Showdown",
      desc: "Fast-paced mixed review quiz.",
      data: {
        items: [
          { typeLabel: "Quick Quiz", prompt: "What keeps planets in orbit?", hint: "Starts with 'g'.", speakText: "What keeps planets in orbit?", answer: "gravity", options: ["gravity", "wind", "clouds", "rain"] }
        ]
      }
    }
  };

  let cachedGuideMd = "";
  if (typeof fetch === "function") {
    fetch("./docs/play2learn-ai-guide.md")
      .then((r) => (r.ok ? r.text() : ""))
      .then((txt) => {
        if (txt) cachedGuideMd = txt;
      })
      .catch(() => {});
  }

  function resolvePlayModeChoice(createState = {}) {
    if (Array.isArray(createState.selectedModes)) {
      const hasTeam = createState.selectedModes.includes("team");
      const hasSolo = createState.selectedModes.includes("solo");
      if (hasTeam && hasSolo) return "both";
      if (hasTeam) return "team";
      if (hasSolo) return "solo";
    }
    return createState.playModeChoice || "both";
  }

  function buildMasterPrompt(createState = {}) {
    const playModeChoice = resolvePlayModeChoice(createState);
    const selectedIds = Array.isArray(createState.selectedActivities)
      ? createState.selectedActivities
      : QUEST_CATALOG.map((q) => q.type);
    const selectedQuests = QUEST_CATALOG.filter((q) => selectedIds.includes(q.type));

    const playModeLabel =
      playModeChoice === "team"
        ? "2-Team Race Only (disable Solo Mode)"
        : playModeChoice === "solo"
        ? "Solo Only (disable 2-Team Race Mode)"
        : "Both 2-Team Race & Solo (students or teachers can switch between them)";

    const teamLine =
      playModeChoice === "solo"
        ? ""
        : `\n- Team Names & Goal: [e.g., Team Tigers vs. Team Dragons, Goal: 100 points]`;

    const activitiesBlock =
      selectedQuests.length > 0
        ? selectedQuests.map((q, idx) => `${idx + 1}. ${q.name} (${q.desc})`).join("\n")
        : "- Choose the 2 to 4 best activities that fit my lesson content.";

    return `Hi! Please create a complete, ready-to-play interactive classroom game for Play2Learn using the instructions at the end of this message.

MY GAME PREFERENCES (edit or leave as-is):
- Lesson Title: [e.g., Unit 9: Sports, Games & Rules]
- Book / Course & Unit: [e.g., Prepare Level 3 - Unit 9]
- Spoken Audio Language: American English (en-US, default — change only if you need another language/accent)
- Play Mode: ${playModeLabel}${teamLine}

ACTIVITIES I WANT TO INCLUDE:
${activitiesBlock}

OUTPUT INSTRUCTIONS FOR AI:
- Output ONLY ONE valid JSON configuration object (inside a single json code block) following the exact Play2Learn file structure at the end of this message.
- Only include the activities listed above (and follow the exact Play Mode choice above).

HERE IS MY LESSON CONTENT:
[Paste or attach your textbook pages, vocabulary list, grammar rules, reading passage, or notes here]`;
  }

  function buildFallbackTechSpec() {
    return [
      "PLAY2LEARN JSON ASSET SPECIFICATION (Schema v1.0):",
      "",
      "1. TOP-LEVEL JSON STRUCTURE:",
      "{",
      '  "schemaVersion": "1.0",',
      '  "meta": { "book": "...", "unit": "...", "title": "...", "subtitle": "...", "ttsLang": "en-US", "introNote": "..." },',
      '  "playConfig": { "allowTeamMode": true, "allowSoloMode": true, "defaultMode": "team", "goalScore": 100, "teamA": { "name": "Team Tigers", "mascot": "tiger" }, "teamB": { "name": "Team Dragons", "mascot": "dragon" } },',
      '  "quests": [ ... ]',
      "}",
      "",
      "2. QUEST OBJECT SHAPE:",
      '{ "id": "unique-id", "type": "<quest_type>", "title": "...", "short": "...", "badge": "...", "icon": "...", "desc": "...", "isWarmup": false, "data": ... }',
      "",
      "3. EXACT DATA SHAPES FOR EACH QUEST TYPE:",
      '- "flashcards" (set "isWarmup": true): [ { "id": "fc1", "word": "orbit", "ipa": "/ˈɔːbɪt/", "category": "Space", "icon": "🪐", "enDef": "...", "example": "..." } ]',
      '- "definition_match": [ { "id": 1, "clue": "...", "hint": "...", "icon": "🕵️", "answer": "orbit", "accepted": ["orbit"], "options": ["orbit", "moon", "star", "comet"] } ]',
      '- "bug_hunter": [ { "id": 1, "sentence": "Yesterday I must go home.", "hint": "...", "hasMistake": true, "wrongWord": "must", "correctWord": "had to", "accepted": ["had to"], "options": ["had to", "must", "have to", "mustn\'t"], "explanation": "..." } ] (note: wrongWord MUST match an exact word token in sentence)',
      '- "cloze_passage": { "passageTitle": "...", "wordBank": ["w1", "w2", "extra"], "extraWords": ["extra"], "segments": [ { "text": "Part 1 " }, { "blankId": 1, "answer": "w1", "hint": "..." }, { "text": " end." } ] }',
      '- "sentence_scramble": [ { "id": 1, "chunks": ["did", "you", "go"], "answerOrder": ["did", "you", "go"], "displaySentence": "Did you go?", "acceptedSentences": ["did you go"], "hint": "...", "punctuation": "?" } ]',
      '- "category_sort": { "buckets": [ { "id": "b1", "ipa": "/iː/", "label": "Group 1", "cue": "as in see" }, { "id": "b2", "ipa": "/ɪ/", "label": "Group 2", "cue": "as in sit" } ], "words": [ { "word": "see", "bucket": "b1", "parts": ["s", "ee", ""], "ipa": "/siː/" } ] }',
      '- "dialogue": { "speakers": { "A": { "name": "Sam", "avatar": "🧑", "side": "left" }, "B": { "name": "Mia", "avatar": "👧", "side": "right" } }, "lines": [ { "speaker": "A", "spoken": "Hello!", "segments": [ { "text": "Hi " }, { "blankId": 1, "firstLetter": "t", "answer": "there", "hint": "...", "options": ["there", "here", "where", "then"] }, { "text": "!" } ] } ] }',
      '- "boss_blitz": { "autoGenerate": true, "count": 10 } OR { "items": [ { "typeLabel": "Quiz", "prompt": "...", "hint": "...", "speakText": "...", "answer": "A", "options": ["A", "B", "C", "D"] } ] }'
    ].join("\n");
  }

  function buildDynamicSampleObject(createState = {}) {
    const playModeChoice = resolvePlayModeChoice(createState);
    const selectedIds = Array.isArray(createState.selectedActivities)
      ? createState.selectedActivities
      : QUEST_CATALOG.map((q) => q.type);
    const picked = selectedIds.length > 0 ? selectedIds : ["flashcards", "definition_match"];
    const quests = picked
      .map((type) => SAMPLE_QUEST_EXAMPLES[type])
      .filter(Boolean);

    return {
      schemaVersion: "1.0",
      meta: {
        book: "Course Name",
        unit: "Unit 1",
        title: "Sample Lesson Game",
        subtitle: "Generated from Play2Learn Sample JSON",
        ttsLang: "en-US",
        introNote: "Welcome! Complete each activity to master the lesson."
      },
      playConfig: {
        allowTeamMode: playModeChoice !== "solo",
        allowSoloMode: playModeChoice !== "team",
        defaultMode: playModeChoice === "solo" ? "solo" : "team",
        goalScore: 100,
        teamA: { name: "Team Tigers", mascot: "tiger" },
        teamB: { name: "Team Dragons", mascot: "dragon" }
      },
      quests
    };
  }

  function buildDynamicSampleJSON(createState = {}) {
    return JSON.stringify(buildDynamicSampleObject(createState), null, 2);
  }

  function extractAiSpec(guideText) {
    if (!guideText) return buildFallbackTechSpec();
    const marker = "## Part 2:";
    const idx = guideText.indexOf(marker);
    return idx >= 0 ? guideText.slice(idx).trim() : guideText;
  }

  function buildCopyBundle(createState = {}) {
    const prompt = buildMasterPrompt(createState);
    const sampleJson = buildDynamicSampleJSON(createState);
    const guide = extractAiSpec(cachedGuideMd);
    const playModeChoice = resolvePlayModeChoice(createState);
    const selectedIds = Array.isArray(createState.selectedActivities)
      ? createState.selectedActivities
      : QUEST_CATALOG.map((q) => q.type);
    const modeRule =
      playModeChoice === "team"
        ? `allowTeamMode: true, allowSoloMode: false, defaultMode: "team"`
        : playModeChoice === "solo"
        ? `allowTeamMode: false, allowSoloMode: true, defaultMode: "solo"`
        : `allowTeamMode: true, allowSoloMode: true, defaultMode: "team"`;
    const questRule =
      selectedIds.length > 0
        ? `Include ONLY these quest types in "quests": ${selectedIds.join(", ")}.`
        : `Choose appropriate quest types from the guide.`;
    return [
      prompt,
      "",
      "============================================================",
      "PLAY2LEARN JSON SPECIFICATION (FOR AI):",
      `REQUIRED PLAYCONFIG: ${modeRule}`,
      `REQUIRED QUESTS: ${questRule}`,
      'REQUIRED TTS LANGUAGE: Default "meta.ttsLang" to "en-US" unless the teacher explicitly specifies another language.',
      "============================================================",
      guide,
      "",
      "============================================================",
      "EXACT WORKING JSON EXAMPLE (OUTPUT ONE JSON OBJECT MATCHING THIS STRUCTURE):",
      "```json",
      sampleJson,
      "```"
    ].join("\n");
  }

  window.P2L_CREATE_GUIDE = {
    QUEST_CATALOG,
    getMasterPrompt: buildMasterPrompt,
    getCopyBundle: buildCopyBundle,
    getSampleJSON: buildDynamicSampleJSON,

    render(createState = {}) {
      const { esc } = window.P2L_UTILS;
      const jsonText = createState.jsonText || "";
      const validation = createState.validation || null;
      const normalized = createState.normalized || null;
      const copied = Boolean(createState.copied);
      const copyError = Boolean(createState.copyError);
      const playModeChoice = resolvePlayModeChoice(createState);
      const hasTeam = playModeChoice === "both" || playModeChoice === "team";
      const hasSolo = playModeChoice === "both" || playModeChoice === "solo";
      const selectedIds = Array.isArray(createState.selectedActivities)
        ? createState.selectedActivities
        : QUEST_CATALOG.map((q) => q.type);

      return `
        <div class="create-shell">
          <header class="create-header">
            <button class="btn btn-ghost btn-sm" data-action="back-to-picker">← Back to Mode Picker</button>
            <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
              <span class="stage-badge" style="background:var(--coral-soft);color:var(--coral-dark);">Create Game Mode</span>
            </div>
          </header>

          <section class="create-hero">
            <h1>Create an Interactive Game with AI</h1>
            <p>
              No coding required! Use <strong>Gemini, ChatGPT, or Claude</strong> to turn your lesson notes into a ready-to-play interactive game in 4 simple steps.
            </p>
          </section>

          <!-- STEP 1: PLAY MODE & QUEST CATALOG -->
          <section class="create-section">
            <div class="create-step-title">
              <span class="step-pill">Step 1</span>
              <h2>Choose Play Mode &amp; Activities</h2>
            </div>
            <p class="create-step-sub">
              Click to choose how students play and which activities to include. Your prompt in Step 2 updates automatically!
            </p>

            <div class="create-activities-bar" style="margin-bottom:10px;">
              <span class="create-mode-label">Play Mode (select 1 or both):</span>
            </div>
            <div class="playmode-grid" style="margin-bottom:18px;">
              <button
                type="button"
                class="catalog-card ${hasTeam ? "selected" : "unselected"}"
                data-action="create-toggle-playmode"
                data-mode="team"
                aria-pressed="${hasTeam}"
              >
                <div class="catalog-head">
                  <span class="catalog-icon">🏆</span>
                  <div style="flex:1;text-align:left;">
                    <strong>2 Teams Race</strong>
                  </div>
                  <span class="catalog-check">${hasTeam ? "✓ Included" : "Off"}</span>
                </div>
                <p style="text-align:left;">Live classroom team battle with mascots, turns, and finish-line podium.</p>
              </button>

              <button
                type="button"
                class="catalog-card ${hasSolo ? "selected" : "unselected"}"
                data-action="create-toggle-playmode"
                data-mode="solo"
                aria-pressed="${hasSolo}"
              >
                <div class="catalog-head">
                  <span class="catalog-icon">👤</span>
                  <div style="flex:1;text-align:left;">
                    <strong>Solo Mode</strong>
                  </div>
                  <span class="catalog-check">${hasSolo ? "✓ Included" : "Off"}</span>
                </div>
                <p style="text-align:left;">Self-study mode with stars, XP, streaks, and personal progress.</p>
              </button>
            </div>

            <div class="create-activities-bar">
              <span class="create-mode-label">Activities (${selectedIds.length}/${QUEST_CATALOG.length} selected):</span>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button type="button" class="btn btn-ghost btn-sm" data-action="create-select-all-activities">Select All</button>
                <button type="button" class="btn btn-ghost btn-sm" data-action="create-clear-activities">Clear All</button>
              </div>
            </div>

            <div class="catalog-grid">
              ${QUEST_CATALOG.map((item) => {
                const isSelected = selectedIds.includes(item.type);
                return `
                <button
                  type="button"
                  class="catalog-card ${isSelected ? "selected" : "unselected"}"
                  data-action="create-toggle-activity"
                  data-type="${esc(item.type)}"
                  aria-pressed="${isSelected}"
                >
                  <div class="catalog-head">
                    <span class="catalog-icon">${item.icon}</span>
                    <div style="flex:1;text-align:left;">
                      <strong>${esc(item.name)}</strong>
                    </div>
                    <span class="catalog-check">${isSelected ? "✓ Included" : "Off"}</span>
                  </div>
                  <p style="text-align:left;">${esc(item.desc)}</p>
                </button>
              `;
              }).join("")}
            </div>
          </section>

          <!-- STEP 2 & 3: PLAIN-TEXT TEACHER PROMPT -->
          <section class="create-section">
            <div class="create-step-title">
              <span class="step-pill">Step 2 &amp; 3</span>
              <h2>Copy the Prompt &amp; Give It to Your AI</h2>
            </div>
            <p class="create-step-sub">
              Click <strong>Copy Prompt for AI</strong> below (or click inside the box, press <code>Ctrl+A</code> then <code>Ctrl+C</code>), paste it into Gemini, ChatGPT, or Claude, and add your lesson notes or worksheet photo. Everything the AI needs — including the sample JSON at the end — is right here!
            </p>
            <div class="prompt-box">
              <div class="prompt-box-bar">
                <span>📝 Full Prompt for AI (Includes Sample JSON at the End)</span>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button type="button" class="btn btn-ghost btn-sm" data-action="create-download-prompt" style="background:rgba(255,255,255,0.12);color:#fff;border-color:rgba(255,255,255,0.25);">
                    📄 Download Prompt (.txt)
                  </button>
                  <button type="button" class="btn btn-primary btn-sm" data-action="create-copy-prompt">
                    ${copied ? "✓ Copied!" : "📋 Copy Prompt for AI"}
                  </button>
                </div>
              </div>
              <textarea id="create-prompt-preview" class="prompt-preview" readonly rows="14">${esc(buildCopyBundle(createState))}</textarea>
            </div>
            ${
              copyError
                ? `
              <div class="validation-box error" style="margin-top:10px;">
                <strong>⚠️ Your browser blocked automatic clipboard copy.</strong> Click <strong>Download Prompt (.txt)</strong> above, or copy directly from the box below (<code>Ctrl+A</code> then <code>Ctrl+C</code>):
                <textarea class="json-textarea" rows="5" readonly style="margin-top:8px;">${esc(buildCopyBundle(createState))}</textarea>
              </div>
            `
                : ""
            }
          </section>

          <!-- STEP 4: LIVE CHECKER & LAUNCHER -->
          <section class="create-section">
            <div class="create-step-title">
              <span class="step-pill">Step 4</span>
              <h2>Check &amp; Launch Your Game</h2>
            </div>
            <p class="create-step-sub">
              Paste the game generated by your AI (or upload a saved game file) to check it, save it for later, and launch it straight into Play Mode.
            </p>

            <div class="validator-toolbar">
              <button class="btn btn-ghost btn-sm" data-action="create-browse-file">📂 Upload Game File</button>
              <input type="file" id="create-file-input" accept=".json,.p2l.json,application/json" style="display:none;" />
              <button class="btn btn-ghost btn-sm" data-action="create-load-template">✨ Load Starter Example</button>
              <button class="btn btn-ghost btn-sm" data-action="create-clear">✕ Clear</button>
            </div>

            <textarea
              id="create-json-input"
              class="json-textarea validator-textarea"
              rows="14"
              placeholder='Paste the game generated by your AI here...'
            >${esc(jsonText)}</textarea>

            <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px;">
              <button class="btn btn-primary" data-action="create-validate">✓ Check Game</button>
              ${
                validation && validation.valid && normalized
                  ? `
                  <button class="btn btn-ghost" data-action="create-download-json">⬇️ Save Game File</button>
                  <button class="btn btn-coral" data-action="create-launch-play">🚀 Launch in Play Mode →</button>
                `
                  : ""
              }
            </div>

            ${
              validation
                ? validation.valid && normalized
                  ? `
                  <div class="validation-box ok" role="status" style="margin-top:14px;">
                    <strong>✅ Valid Play2Learn Asset! Ready to play.</strong>
                    ${
                      Array.isArray(validation.autoFixes) && validation.autoFixes.length > 0
                        ? `
                      <div style="margin-top:8px;padding:8px 10px;border-radius:10px;background:rgba(255,255,255,0.75);font-size:0.86rem;">
                        <strong>🪄 Auto-Fixed ${validation.autoFixes.length} issue(s):</strong>
                        <ul style="margin:4px 0 0 18px;">
                          ${validation.autoFixes.map((f) => `<li>${esc(f)}</li>`).join("")}
                        </ul>
                      </div>
                    `
                        : ""
                    }
                    <div class="validated-summary">
                      <span><strong>Title:</strong> ${esc(normalized.meta.title)}</span>
                      <span><strong>TTS Audio:</strong> ${esc(normalized.meta.ttsLang)}</span>
                      <span><strong>Activities (${normalized.quests.length}):</strong> ${normalized.quests.map((q) => `${q.icon} ${esc(q.short)}`).join(" · ")}</span>
                    </div>
                  </div>
                `
                  : `
                  <div class="validation-box error" role="alert" style="margin-top:14px;">
                    <strong>⚠️ Validation Failed (${validation.errors.length} issue${validation.errors.length > 1 ? "s" : ""}) — paste these errors back to your AI to fix:</strong>
                    <ul>
                      ${validation.errors.map((err) => `<li>${esc(err)}</li>`).join("")}
                    </ul>
                  </div>
                `
                : ""
            }
          </section>
        </div>
      `;
    },

    getMinimalTemplateJSON() {
      return JSON.stringify(MINIMAL_TEMPLATE, null, 2);
    }
  };
})();
