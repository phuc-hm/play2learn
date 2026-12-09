const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

const ROOT = path.resolve(__dirname, "..");

function createMockDOM() {
  const listeners = {};
  const elements = new Map();
  const appEl = {
    id: "app",
    innerHTML: "",
    addEventListener() {}
  };
  elements.set("app", appEl);

  const storage = new Map();

  const windowObj = {
    innerWidth: 1280,
    innerHeight: 800,
    scrollTo() {},
    addEventListener(type, fn) {
      listeners[type] = listeners[type] || [];
      listeners[type].push(fn);
    },
    AudioContext: null,
    webkitAudioContext: null,
    speechSynthesis: {
      getVoices: () => [
        { name: "US English", lang: "en-US" },
        { name: "UK English", lang: "en-GB" },
        { name: "Vietnamese", lang: "vi-VN" }
      ],
      cancel() {},
      speak(utter) {
        windowObj.__lastUtterance = utter;
      }
    }
  };

  const documentObj = {
    title: "",
    getElementById(id) {
      return elements.get(id) || null;
    },
    querySelector() {
      return null;
    },
    createElement(tag) {
      return {
        tagName: tag.toUpperCase(),
        style: {},
        className: "",
        getContext: () => ({
          clearRect() {},
          save() {},
          restore() {},
          translate() {},
          rotate() {},
          fillRect() {}
        }),
        click() {},
        remove() {}
      };
    },
    body: {
      appendChild() {}
    },
    addEventListener(type, fn) {
      listeners[type] = listeners[type] || [];
      listeners[type].push(fn);
    }
  };

  const localStorageObj = {
    getItem: (k) => (storage.has(k) ? storage.get(k) : null),
    setItem: (k, v) => storage.set(k, String(v)),
    removeItem: (k) => storage.delete(k)
  };

  const sandbox = {
    window: windowObj,
    document: documentObj,
    localStorage: localStorageObj,
    navigator: { clipboard: { writeText: async () => {} } },
    SpeechSynthesisUtterance: function (text) {
      this.text = text;
      this.lang = "";
      this.rate = 1;
      this.pitch = 1;
      this.voice = null;
    },
    fetch: async () => {
      throw new Error("fetch not mocked");
    },
    setTimeout,
    clearTimeout,
    requestAnimationFrame: () => {},
    console,
    URL: { createObjectURL: () => "blob:test", revokeObjectURL: () => {} },
    Blob: function () {}
  };
  sandbox.window.window = sandbox.window;
  sandbox.window.document = documentObj;
  sandbox.window.localStorage = localStorageObj;
  sandbox.globalThis = sandbox;

  return { sandbox, windowObj, documentObj, appEl };
}

function loadScript(ctx, relPath) {
  const full = path.join(ROOT, relPath);
  const code = fs.readFileSync(full, "utf8");
  vm.runInContext(code, ctx, { filename: relPath });
}

function run() {
  const { sandbox, windowObj, appEl } = createMockDOM();
  vm.createContext(sandbox);

  const scripts = [
    "js/schema.js",
    "js/utils.js",
    "js/audio.js",
    "js/illustrations.js",
    "js/components/fixed/ModePicker.js",
    "js/components/fixed/HeaderAndSidebar.js",
    "js/components/fixed/AnswerKeyModal.js",
    "js/components/custom/TeamArenaConfig.js",
    "js/components/custom/quests/FlashcardsQuest.js",
    "js/components/custom/quests/DefinitionMatchQuest.js",
    "js/components/custom/quests/BugHunterQuest.js",
    "js/components/custom/quests/ClozePassageQuest.js",
    "js/components/custom/quests/SentenceScrambleQuest.js",
    "js/components/custom/quests/CategorySortQuest.js",
    "js/components/custom/quests/DialogueQuest.js",
    "js/components/custom/quests/BossBlitzQuest.js",
    "js/components/create/CreateGuideView.js",
    "js/app.js"
  ];

  scripts.forEach((s) => loadScript(sandbox, s));
  console.log("✓ All 18 scripts loaded without syntax or runtime errors.");

  // 1. Initial ModePicker render
  assert(appEl.innerHTML.includes("Play2Learn Platform"), "Initial render should show ModePicker");
  assert(appEl.innerHTML.includes("Play Mode"), "Initial render should show Play Mode card");
  assert(appEl.innerHTML.includes("Create Game Mode"), "Initial render should show Create Mode card");
  console.log("✓ Initial ModePicker rendered cleanly.");

  // 2. Validate assets/sample-unit10.json
  const sampleRaw = JSON.parse(fs.readFileSync(path.join(ROOT, "assets/sample-unit10.json"), "utf8"));
  const sampleCheck = windowObj.P2L_SCHEMA.validateAsset(sampleRaw);
  assert.strictEqual(sampleCheck.valid, true, `Sample asset errors: ${sampleCheck.errors.join("; ")}`);
  const sampleAsset = windowObj.P2L_SCHEMA.normalizeAsset(sampleRaw);
  assert.strictEqual(sampleAsset.quests.length, 8, "Sample asset should have 8 quests");
  assert.strictEqual(sampleAsset.meta.ttsLang, "en-GB", "Sample asset ttsLang should be en-GB");
  console.log("✓ assets/sample-unit10.json passed schema validation & normalization.");

  // 3. Invalid schema edge cases
  const invalidCases = [
    [null, "Asset root must be a JSON object"],
    [{ schemaVersion: "2.0", meta: { title: "X" }, quests: [] }, "Unsupported schemaVersion"],
    [{ schemaVersion: "1.0", meta: {}, quests: [] }, 'Missing required "meta.title"'],
    [{ schemaVersion: "1.0", meta: { title: "T" }, quests: [] }, '"quests" must be a non-empty array'],
    [
      {
        schemaVersion: "1.0",
        meta: { title: "T" },
        quests: [
          { id: "q1", type: "unknown_type", title: "X", data: [] },
          { id: "q1", type: "flashcards", title: "Y", data: [] }
        ]
      },
      "Duplicate quest id"
    ],
    [
      {
        schemaVersion: "1.0",
        meta: { title: "T" },
        quests: [
          {
            id: "b1",
            type: "bug_hunter",
            title: "BH",
            data: [{ sentence: "Hello world", hasMistake: true }]
          }
        ]
      },
      'requires "wrongWord" and "correctWord"'
    ],
    [
      {
        schemaVersion: "1.0",
        meta: { title: "T" },
        quests: [
          {
            id: "c1",
            type: "category_sort",
            title: "CS",
            data: { buckets: [{ id: "a" }, { id: "b" }], words: [{ word: "x", bucket: "missing" }] }
          }
        ]
      },
      'valid "bucket"'
    ]
  ];

  invalidCases.forEach(([badInput, expectedSubstring]) => {
    const res = windowObj.P2L_SCHEMA.validateAsset(badInput);
    assert.strictEqual(res.valid, false, `Expected invalid for ${expectedSubstring}`);
    assert(
      res.errors.some((e) => e.includes(expectedSubstring)),
      `Expected error containing "${expectedSubstring}", got: ${res.errors.join(" | ")}`
    );
  });
  console.log("✓ Schema validator rejects all 7 malformed/invalid edge cases with clear errors.");

  // 4. SoundFX configurable ttsLang
  assert.strictEqual(windowObj.SoundFX.getLang(), "en-US", "Default SoundFX lang should be en-US");
  windowObj.SoundFX.setLang("vi-VN");
  assert.strictEqual(windowObj.SoundFX.getLang(), "vi-VN", "SoundFX lang should update to vi-VN");
  windowObj.SoundFX.speak("Xin chào");
  assert.strictEqual(windowObj.__lastUtterance.lang, "vi-VN", "SpeechSynthesisUtterance should use vi-VN");
  windowObj.SoundFX.setLang("");
  assert.strictEqual(windowObj.SoundFX.getLang(), "en-US", "Empty lang should fall back to en-US");
  console.log("✓ SoundFX configurable ttsLang (default en-US + custom tags) verified.");

  // 5. Test rendering & interactions for all 8 quest types on sample-unit10.json
  const mockCtx = {
    asset: sampleAsset,
    state: {
      view: "home",
      playMode: "team",
      xp: 0,
      streak: 0,
      bestStreak: 0,
      stageStars: { ex1: 0, ex2: 0, ex3: 0, ex4: 0, ex5: 0, ex6: 0, boss: 0 },
      learnedCards: [],
      teams: {
        a: { name: "Team Tigers", mascot: "tiger", score: 0, streak: 0, mood: "idle", bubble: "", floatPts: "" },
        b: { name: "Team Dragons", mascot: "dragon", score: 0, streak: 0, mood: "idle", bubble: "", floatPts: "" },
        turn: "a",
        goalScore: 100,
        victoryShown: false
      },
      soloCoach: { mood: "idle", msg: "Go!" }
    },
    totalStars: () => 0,
    maxTotalStars: () => 21,
    getFlashcardCount: () => 22,
    persist: () => {},
    render: () => {},
    awardPoints: (pts) => pts,
    recordMiss: () => {},
    recordStageComplete: () => 3
  };

  sampleAsset.quests.forEach((quest) => {
    const renderer = windowObj.P2L_QUESTS[quest.type];
    assert(renderer, `Missing renderer for ${quest.type}`);
    const ss = renderer.init(quest, sampleAsset, mockCtx);
    const html = renderer.render(quest, ss, mockCtx);
    assert(
      typeof html === "string" && html.includes(windowObj.P2L_UTILS.esc(quest.title)),
      `Quest ${quest.id} failed to render title`
    );
  });
  console.log("✓ All 8 quest types initialized & rendered cleanly from sample-unit10.json.");

  // 6. Test BugHunterQuest 3-step interaction & ClozePassageQuest dynamic blanks
  const bhQuest = sampleAsset.quests.find((q) => q.type === "bug_hunter");
  const bhRenderer = windowObj.P2L_QUESTS.bug_hunter;
  const bhState = bhRenderer.init(bhQuest, sampleAsset, mockCtx);
  bhRenderer.handleAction("bh-decide", { dataset: { choice: "mistake" } }, bhQuest, bhState, mockCtx);
  assert.strictEqual(bhState.phase, "pickWord", "BugHunter should advance to pickWord");
  bhRenderer.handleAction("bh-tap-word", { dataset: { idx: "3" } }, bhQuest, bhState, mockCtx); // "penfriends"
  assert.strictEqual(bhState.phase, "fixWord", "BugHunter should advance to fixWord on tapping wrongWord");
  bhRenderer.handleAction("bh-fix-choose", { dataset: { val: "guests" } }, bhQuest, bhState, mockCtx);
  assert.strictEqual(bhState.phase, "resolved", "BugHunter should resolve after choosing fix");
  assert.strictEqual(bhState.lastCorrect, true, "BugHunter should mark 'guests' as correct");

  const cpQuest = sampleAsset.quests.find((q) => q.type === "cloze_passage");
  const cpRenderer = windowObj.P2L_QUESTS.cloze_passage;
  const cpState = cpRenderer.init(cpQuest, sampleAsset, mockCtx);
  assert.strictEqual(cpState.activeBlank, 2, "ClozePassage should start at first non-example blank (2)");
  ["post", "upload", "link", "search", "record", "save"].forEach((w) => {
    cpRenderer.handleAction("cp-pick-word", { dataset: { word: w } }, cpQuest, cpState, mockCtx);
  });
  cpRenderer.handleAction("cp-check", { dataset: {} }, cpQuest, cpState, mockCtx);
  assert.strictEqual(cpState.checked, true);
  assert.strictEqual(cpState.score, 6, "ClozePassage should score 6/6 on all correct words");
  console.log("✓ BugHunter 3-step flow & ClozePassage dynamic blank flow verified.");

  // 7. Test Custom Minimal Asset (2 quests, omitted ttsLang, allowTeamMode: false)
  const minimalRaw = {
    schemaVersion: "1.0",
    meta: { title: "Minimal Biology" },
    playConfig: { allowTeamMode: false },
    quests: [
      {
        id: "bio-cards",
        type: "flashcards",
        title: "Cell Parts",
        data: [{ word: "nucleus", enDef: "Control center of the cell" }]
      },
      {
        id: "bio-boss",
        type: "boss_blitz",
        title: "Quick Boss",
        data: { autoGenerate: true, count: 4 }
      }
    ]
  };
  const minCheck = windowObj.P2L_SCHEMA.validateAsset(minimalRaw);
  assert.strictEqual(minCheck.valid, true, `Minimal asset errors: ${minCheck.errors.join("; ")}`);
  const minNorm = windowObj.P2L_SCHEMA.normalizeAsset(minimalRaw);
  assert.strictEqual(minNorm.meta.ttsLang, "en-US", "Omitted ttsLang should default to en-US");
  assert.strictEqual(minNorm.playConfig.allowTeamMode, false);

  const minCtx = {
    ...mockCtx,
    asset: minNorm,
    state: { ...mockCtx.state, playMode: "solo", stageStars: { "bio-boss": 0 } },
    maxTotalStars: () => 3,
    getFlashcardCount: () => 1
  };
  const headerHtml = windowObj.P2L_SHELL.renderHeader(minCtx);
  assert(!headerHtml.includes("2 Teams Race"), "Header should hide 2-Team toggle when allowTeamMode is false");
  const sidebarHtml = windowObj.P2L_SHELL.renderSidebar(minCtx);
  assert(sidebarHtml.includes("Cell Parts") && sidebarHtml.includes("Quick Boss"), "Sidebar should adapt dynamically");
  const akHtml = windowObj.P2L_ANSWER_KEY.render(minCtx);
  assert(akHtml.includes("nucleus") && akHtml.includes("Quick Boss"), "AnswerKey should adapt dynamically");
  console.log("✓ Minimal custom asset (Solo-only, default en-US, dynamic sidebar & answer key) verified.");

  // 8. Test CreateGuideView & Starter Template
  const createHtml = windowObj.P2L_CREATE_GUIDE.render({ jsonText: "", validation: null });
  assert(createHtml.includes("Create an Interactive Game with AI"), "CreateGuideView should render");
  const templateJson = JSON.parse(windowObj.P2L_CREATE_GUIDE.getMinimalTemplateJSON());
  assert.strictEqual(windowObj.P2L_SCHEMA.validateAsset(templateJson).valid, true, "Starter template must be valid");
  console.log("✓ CreateGuideView & starter template verified.");

  // 9. Test newly fixed edge cases:
  // 9a. BugHunter mismatched wrongWord & double spaces; BossBlitz options < 2; normalizeAsset goalScore
  const badBh = {
    schemaVersion: "1.0",
    meta: { title: "Bad BH" },
    quests: [{
      id: "bh",
      type: "bug_hunter",
      title: "BH",
      data: [{ sentence: "She  goed home.", hasMistake: true, wrongWord: "go", correctWord: "went" }]
    }]
  };
  const badBhRes = windowObj.P2L_SCHEMA.validateAsset(badBh);
  assert.strictEqual(badBhRes.valid, false, "Schema should reject wrongWord not matching any token in sentence");
  assert(badBhRes.errors.some((e) => e.includes("exact word token")), "Error should explain wrongWord token mismatch");

  const bhDoubleSpaceQuest = {
    id: "bh2",
    type: "bug_hunter",
    title: "BH2",
    data: [{ sentence: "She  goed home.", hasMistake: true, wrongWord: "goed", correctWord: "went", options: ["went", "go"] }]
  };
  const bh2State = bhRenderer.init(bhDoubleSpaceQuest, sampleAsset, mockCtx);
  bhRenderer.handleAction("bh-decide", { dataset: { choice: "mistake" } }, bhDoubleSpaceQuest, bh2State, mockCtx);
  bhRenderer.handleAction("bh-tap-word", { dataset: { idx: "1" } }, bhDoubleSpaceQuest, bh2State, mockCtx);
  assert.strictEqual(bh2State.phase, "fixWord", "BugHunter should handle multiple spaces when tapping token index 1");

  const badBb = {
    schemaVersion: "1.0",
    meta: { title: "Bad BB" },
    quests: [{ id: "bb", type: "boss_blitz", title: "BB", data: { items: [{ prompt: "P", answer: "A", options: ["A"] }] } }]
  };
  assert.strictEqual(windowObj.P2L_SCHEMA.validateAsset(badBb).valid, false, "BossBlitz item with <2 options should fail");

  const goalNorm = windowObj.P2L_SCHEMA.normalizeAsset({
    schemaVersion: "1.0",
    meta: { title: "Goal Test" },
    playConfig: { goalScore: 150 },
    quests: [{ id: "fc", type: "flashcards", title: "FC", data: [{ word: "a", enDef: "b" }] }]
  });
  assert.strictEqual(goalNorm.playConfig.goalScore, 150, "normalizeAsset should preserve playConfig.goalScore");

  // 9b. ClozePassage & Dialogue with string ("b1") and 0 blankIds + typingMode
  const cpStrQuest = {
    id: "cp-str",
    type: "cloze_passage",
    title: "CP String IDs",
    data: {
      wordBank: ["sun", "moon"],
      segments: [
        { text: "The " },
        { blankId: 0, answer: "sun" },
        { text: " and " },
        { blankId: "b1", answer: "moon" }
      ]
    }
  };
  const cpStrState = cpRenderer.init(cpStrQuest, sampleAsset, mockCtx);
  assert.strictEqual(cpStrState.activeBlank, 0, "ClozePassage should support blankId 0");
  cpRenderer.handleAction("cp-pick-word", { dataset: { word: "sun" } }, cpStrQuest, cpStrState, mockCtx);
  assert.strictEqual(cpStrState.answers[0], "sun", "ClozePassage should fill blankId 0");
  cpRenderer.handleAction("cp-select-blank", { dataset: { blank: "b1" } }, cpStrQuest, cpStrState, mockCtx);
  assert.strictEqual(cpStrState.activeBlank, "b1", "ClozePassage should select string blankId 'b1'");
  cpRenderer.handleAction("cp-pick-word", { dataset: { word: "moon" } }, cpStrQuest, cpStrState, mockCtx);
  cpRenderer.handleAction("cp-check", { dataset: {} }, cpStrQuest, cpStrState, mockCtx);
  assert.strictEqual(cpStrState.score, 2, "ClozePassage should score 2/2 for blankId 0 and 'b1'");

  const dlgRenderer = windowObj.P2L_QUESTS.dialogue;
  const dlgStrQuest = {
    id: "dlg-str",
    type: "dialogue",
    title: "Dialogue String IDs",
    data: {
      speakers: { A: { name: "A", side: "left" }, B: { name: "B", side: "right" } },
      lines: [
        { speaker: "A", segments: [{ blankId: 0, answer: "hello", options: ["hello", "bye"] }] },
        { speaker: "B", segments: [{ blankId: "b1", answer: "world", options: ["world", "mars"] }] }
      ]
    }
  };
  const dlgState = dlgRenderer.init(dlgStrQuest, sampleAsset, mockCtx);
  dlgRenderer.handleKey({ key: "1" }, dlgStrQuest, dlgState, mockCtx);
  assert.strictEqual(dlgState.answers[0], dlgState.shuffledOptions[0][0], "Dialogue handleKey should work when activeBlank is 0");
  dlgRenderer.handleInput({ dataset: { chatBlank: "b1" }, value: "world" }, dlgStrQuest, dlgState);
  assert.strictEqual(dlgState.answers["b1"], "world", "Dialogue handleInput should work for string blankId 'b1'");

  // 9c. SentenceScrambleQuest end-to-end flow
  const ssQuest = sampleAsset.quests.find((q) => q.type === "sentence_scramble");
  const ssRenderer = windowObj.P2L_QUESTS.sentence_scramble;
  const ssState = ssRenderer.init(ssQuest, sampleAsset, mockCtx);
  for (let i = 0; i < ssQuest.data.length; i++) {
    const item = ssQuest.data[i];
    item.answerOrder.forEach((word) => {
      const tile = ssState.trays[i].find((t) => t.text === word && !ssState.placed.some((p) => p.id === t.id));
      ssRenderer.handleAction("ss-place", { dataset: { id: String(tile.id) } }, ssQuest, ssState, mockCtx);
    });
    ssRenderer.handleAction("ss-check", { dataset: {} }, ssQuest, ssState, mockCtx);
    assert.strictEqual(ssState.lastCorrect, true, `SentenceScramble item ${i} should pass`);
    ssRenderer.handleAction("ss-next", { dataset: {} }, ssQuest, ssState, mockCtx);
  }
  assert.strictEqual(ssState.finished, true, "SentenceScramble should finish after all items");
  console.log("✓ BugHunter double-space/token validation, ClozePassage & Dialogue 0/string blankIds, BossBlitz options, and SentenceScramble end-to-end verified.");

  // 10. allowSoloMode: false & both-disabled validation
  const bothDisabled = {
    schemaVersion: "1.0",
    meta: { title: "Bad Modes" },
    playConfig: { allowTeamMode: false, allowSoloMode: false },
    quests: sampleAsset.quests.slice(0, 1)
  };
  assert.strictEqual(windowObj.P2L_SCHEMA.validateAsset(bothDisabled).valid, false, "Disabling both Team and Solo modes should fail validation");

  const teamOnlyAsset = {
    schemaVersion: "1.0",
    meta: { title: "Team Only Quest" },
    playConfig: { allowTeamMode: true, allowSoloMode: false, defaultMode: "solo" },
    quests: sampleAsset.quests.slice(0, 1)
  };
  const normTeamOnly = windowObj.P2L_SCHEMA.normalizeAsset(teamOnlyAsset);
  assert.strictEqual(normTeamOnly.playConfig.allowSoloMode, false);
  assert.strictEqual(normTeamOnly.playConfig.defaultMode, "team", "When allowSoloMode is false, defaultMode must resolve to team");
  const teamOnlyHeader = windowObj.P2L_SHELL.renderHeader({
    ...mockCtx,
    asset: normTeamOnly,
    state: { ...mockCtx.state, playMode: normTeamOnly.playConfig.defaultMode, settingsOpen: true },
    maxTotalStars: () => 3,
    getFlashcardCount: () => 0
  });
  assert.ok(!teamOnlyHeader.includes('data-mode="solo"'), "Solo button should not render when allowSoloMode is false");
  assert.ok(teamOnlyHeader.includes("2 Teams Race"), "2 Teams Race pill should render when allowSoloMode is false");
  assert.ok(teamOnlyHeader.includes("save-current-game"), "Settings menu should include Save Game File when open");
  console.log("✓ allowSoloMode: false & both-modes-disabled validation verified.");

  // 11. Dynamic Create Mode Play Mode & Activity selection updates prompt & copy bundle
  const customCreateState = {
    selectedModes: ["solo"],
    selectedActivities: ["flashcards", "bug_hunter"]
  };
  const dynPrompt = windowObj.P2L_CREATE_GUIDE.getMasterPrompt(customCreateState);
  assert.ok(dynPrompt.includes("Solo Only (disable 2-Team Race Mode)"), "Prompt should reflect Solo Only choice");
  assert.ok(dynPrompt.includes("Flashcards & Audio Lab") && dynPrompt.includes("Bug Hunter"), "Prompt should list selected activities");
  assert.ok(!dynPrompt.includes("Cloze Passage Builder"), "Prompt should omit unselected activities");
  const dynBundle = windowObj.P2L_CREATE_GUIDE.getCopyBundle(customCreateState);
  assert.ok(dynBundle.includes("allowTeamMode: false, allowSoloMode: true"), "Bundle should include Solo-only playConfig rule");
  assert.ok(dynBundle.includes("Include ONLY these quest types in \"quests\": flashcards, bug_hunter."), "Bundle should specify selected quest types");
  const bothBundle = windowObj.P2L_CREATE_GUIDE.getCopyBundle({ selectedModes: ["team", "solo"], selectedActivities: ["flashcards"] });
  assert.ok(bothBundle.includes("allowTeamMode: true, allowSoloMode: true"), "Selecting both modes should enable both flags");
  const dynHtml = windowObj.P2L_CREATE_GUIDE.render(customCreateState);
  assert.ok(dynHtml.includes("Activities (2/8 selected)"), "CreateGuideView should render selected count");
  const sampleJsonStr = windowObj.P2L_CREATE_GUIDE.getSampleJSON(customCreateState);
  const sampleParsed = JSON.parse(sampleJsonStr);
  assert.strictEqual(windowObj.P2L_SCHEMA.validateAsset(sampleParsed).valid, true, "Dynamic sample JSON must pass schema validation");
  assert.strictEqual(sampleParsed.playConfig.allowTeamMode, false);
  assert.strictEqual(sampleParsed.playConfig.allowSoloMode, true);
  assert.deepStrictEqual(sampleParsed.quests.map((q) => q.type), ["flashcards", "bug_hunter"]);
  assert.ok(dynBundle.includes("EXACT WORKING JSON EXAMPLE"), "Copy bundle should embed exact working sample JSON");
  console.log("✓ Create Mode dynamic Play Mode, Activity selection & embedded sample JSON verified.");

  // 12. Auto-fix JSON syntax & schema repairs
  const brokenRawText = `Here is your game!
  \`\`\`json
  {
    “meta”: { "title": "Auto Repaired Game" },
    "quests": [
      {
        "type": "cloze_passage",
        "data": {
          "segments": [
            { "text": "The " },
            { "blankId": 1, "answer": "sun" },
            { "text": " rises." },
          ],
        },
      },
      {
        "id": "boss",
        "type": "boss_blitz",
        "title": "Boss",
        "data": [
          { "prompt": "Q1", "answer": "A1" },
        ],
      },
    ],
  }
  \`\`\``;
  const repairedRes = windowObj.P2L_SCHEMA.repairAssetText(brokenRawText);
  assert.strictEqual(repairedRes.success, true, `Auto-fix should repair syntax & schema errors: ${repairedRes.errors.join("; ")}`);
  assert.ok(repairedRes.fixes.length >= 4, "Auto-fix should report multiple repairs");
  assert.strictEqual(repairedRes.normalized.quests[0].data.wordBank[0], "sun");
  assert.strictEqual(repairedRes.normalized.quests[1].data.items[0].options.length, 4);

  // Missing opening '{' and missing closing ']}' at end
  const missingBracesText = `"meta": { "title": "Missing Braces" }, "quests": [ { "id": "q1", "type": "flashcards", "title": "Cards", "data": [ { "word": "sun", "enDef": "A star" } ] }`;
  const repairedBraces = windowObj.P2L_SCHEMA.repairAssetText(missingBracesText);
  assert.strictEqual(repairedBraces.success, true, `Missing outer/closing braces should auto-repair: ${repairedBraces.errors.join("; ")}`);
  console.log("✓ Check Game auto-fix (syntax, missing outer/closing braces & schema repairs) verified.");

  console.log("\nALL AUTOMATED TESTS PASSED!");
}

run();
