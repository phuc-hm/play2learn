# Play2Learn Platform — Complete Guide (For Teachers & AI)

Welcome to the **Play2Learn Platform** guide!
- **Part 1 (For Teachers)** explains in plain language how the platform works and how to turn your lesson into a game using any AI assistant (Gemini, ChatGPT, Claude) without writing any code.
- **Part 2 (For AI Assistants)** contains the exact technical specification (`schemaVersion: "1.0"`) so the AI can generate a valid, ready-to-play game file.

---

## Part 1: For Teachers (Plain-Language Guide)

### How Play2Learn Works
Play2Learn is a modular classroom game platform with two types of building blocks:
1. **Fixed Platform Features** (always included automatically):
   - **Quest Map & Sidebar**: Lets you jump between activities and track stars/completion.
   - **Sound & Voice Controls**: Read-aloud pronunciation and sound effects toggle.
   - **Teacher Answer Key**: Instant answer sheet generated automatically from your game.
   - **Progress & Podium**: Star ratings, XP, streaks, and end-of-game celebration.
2. **Custom Lesson Components** (configured for your lesson):
   - **Play Mode Options**: Choose whether your game supports **2-Team Race Mode**, **Solo Mode**, or **both** (you can also customize team names and goal score).
   - **8 Pre-Designed Activities**: Pick only the activities that fit your lesson (2, 3, or all 8):
     1. **Vocabulary Flashcards (`flashcards`)** — Flip cards with word, pronunciation, meaning, example sentence, and audio.
     2. **Definition Match (`definition_match`)** — Read a clue/definition and choose or type the matching word.
     3. **Bug Hunter (`bug_hunter`)** — Decide if a sentence is correct or has a mistake, tap the wrong word, and fix it.
     4. **Passage Builder (`cloze_passage`)** — Fill in the blanks in a blog post or short text using a word bank (with optional extra distractor words).
     5. **Sentence Scramble (`sentence_scramble`)** — Tap jumbled word tiles to put sentences in the right order.
     6. **Group / Sound Sorting (`category_sort`)** — Listen to or read words and sort them into categories or pronunciation groups.
     7. **Chat Dialogue (`dialogue`)** — Complete a 2-speaker conversation using clues and 2-voice audio playback.
     8. **Boss Blitz Review (`boss_blitz`)** — Fast-paced final quiz (can auto-generate questions from your earlier activities or use custom quiz questions).

### 4 Simple Steps to Create a Game
1. **Download this guide (`play2learn-ai-guide.md`)** from Create Mode and upload/attach it to your AI chat (Gemini, ChatGPT, or Claude).
2. **Copy the Plain-Text Teacher Prompt** from Create Mode, fill in your preferences (title, language, Solo/Team mode, desired activities), and paste your lesson content (vocabulary list, textbook text, grammar notes).
3. **Copy the AI's output** and paste it into the **Validator** in Create Mode (Step 4). If anything is invalid, paste the error message back to the AI and ask it to fix it.
4. **Click `Download .p2l.json`** to save your game file for future classes, or click **`Launch in Play Mode`** to play immediately!

---

## Part 2: For AI Assistants — Technical Specification (Schema v1.0)

You are helping a teacher create an interactive classroom game for the **Play2Learn Platform**.
Your job is to read the teacher's lesson content (vocabulary, grammar, reading passage, dialogue, pronunciation, or quiz notes) and output **ONE complete, valid JSON object** matching `schemaVersion: "1.0"`.

### Output Rules
1. Output **valid JSON only** (no trailing commas, no comments). Wrap it in a ```json code block so the teacher can copy it easily.
2. Every quest must have a unique `id` (e.g., `"vocab"`, `"q1"`, `"q2"`), a supported `type`, a `title`, and valid `data`.
3. Teachers can include **any subset** of the 8 quest types below, in **any order**, and may repeat a quest type multiple times with different `id`s.
4. Set `meta.ttsLang` to a BCP-47 language tag matching the lesson language (e.g., `"en-US"`, `"en-GB"`, `"vi-VN"`, `"fr-FR"`). Defaults to `"en-US"` if omitted.
5. In `playConfig`, set `"allowTeamMode": false` for a Solo-only game, or `"allowSoloMode": false` for a 2-Team-only game (cannot both be `false`). Supported `mascot` values: `"tiger"` or `"dragon"`.

---

## Top-Level JSON Structure

```json
{
  "schemaVersion": "1.0",
  "meta": {
    "book": "Course or Textbook Name",
    "unit": "Unit / Lesson Number",
    "title": "Lesson Game Title",
    "subtitle": "Short description of the game",
    "ttsLang": "en-US",
    "introNote": "Welcome message shown on the Lesson Home screen."
  },
  "playConfig": {
    "allowTeamMode": true,
    "allowSoloMode": true,
    "defaultMode": "team",
    "goalScore": 100,
    "teamA": { "name": "Team Tigers", "mascot": "tiger" },
    "teamB": { "name": "Team Dragons", "mascot": "dragon" }
  },
  "quests": [
    // Array of quest objects (see 8 supported types below)
  ]
}
```

---

## Supported Quest Types (`quests[].type`)

### 1. `"flashcards"` — Vocabulary & Audio Lab
3D flip cards with word, optional IPA, category filter, definition, and example sentence.
```json
{
  "id": "flashcards",
  "type": "flashcards",
  "short": "Vocabulary Lab",
  "badge": "Warm-up · 6 words",
  "icon": "🃏",
  "title": "Vocabulary & Audio Lab",
  "desc": "Flip cards to practise words, meanings, and examples.",
  "isWarmup": true,
  "data": [
    {
      "id": "orbit",
      "word": "orbit",
      "ipa": "/ˈɔː.bɪt/",
      "category": "space",
      "icon": "🪐",
      "enDef": "The curved path of a planet or spacecraft around a star or planet.",
      "example": "The Earth takes one year to complete an orbit around the Sun."
    }
  ]
}
```

### 2. `"definition_match"` — Clue / Definition Match
Students read a clue and pick from `options` (or type the answer).
```json
{
  "id": "ex1",
  "type": "definition_match",
  "short": "Definition Match",
  "badge": "Quest 1 · 4 items",
  "icon": "🕵️",
  "title": "Definition Match",
  "desc": "Read the clues and choose or type the matching word.",
  "data": [
    {
      "id": 1,
      "isExample": false,
      "clue": "The curved path of a planet around a star.",
      "hint": "Starts with 'o' (5 letters).",
      "icon": "🪐",
      "answer": "orbit",
      "accepted": ["orbit"],
      "options": ["orbit", "comet", "galaxy", "crater"]
    }
  ]
}
```

### 3. `"bug_hunter"` — Spot & Fix Mistakes
3-step detective quest: decide if the sentence is correct (`hasMistake: false`) or has a mistake (`hasMistake: true`), tap the `wrongWord` in `sentence`, and fix it with `correctWord`.
**Important:** When `hasMistake` is `true`, `wrongWord` MUST match an exact word token in `sentence` (ignoring punctuation).
```json
{
  "id": "ex2",
  "type": "bug_hunter",
  "short": "Bug Hunter",
  "badge": "Quest 2 · 2 items",
  "icon": "🐞",
  "title": "Bug Hunter",
  "desc": "Spot whether each sentence is correct or fix the wrong word.",
  "data": [
    {
      "id": 1,
      "sentence": "Mars is the closest planet to the Sun.",
      "hint": "Check the order of planets from the Sun.",
      "hasMistake": true,
      "wrongWord": "Mars",
      "correctWord": "Mercury",
      "accepted": ["Mercury"],
      "options": ["Mercury", "Venus", "Earth", "Jupiter"],
      "explanation": "Mercury is the closest planet to the Sun."
    },
    {
      "id": 2,
      "sentence": "Saturn is famous for its bright rings.",
      "hasMistake": false,
      "explanation": "This sentence is correct!"
    }
  ]
}
```

### 4. `"cloze_passage"` — Fill-in-the-Blank Passage
Split-screen reading passage with numbered blanks and a Word Box (can include extra distractor words).
```json
{
  "id": "ex3",
  "type": "cloze_passage",
  "short": "Passage Builder",
  "badge": "Quest 3 · 2 blanks",
  "icon": "✍️",
  "title": "Passage Builder",
  "desc": "Complete the passage using the Word Box.",
  "data": {
    "passageTitle": "Our Solar System",
    "wordBank": ["orbit", "gravity", "asteroid"],
    "extraWords": ["asteroid"],
    "segments": [
      { "text": "Planets stay in their " },
      { "blankId": 1, "answer": "orbit", "hint": "Path around the Sun" },
      { "text": " because of the Sun's strong " },
      { "blankId": 2, "answer": "gravity", "hint": "Pulling force" },
      { "text": "." }
    ]
  }
}
```

### 5. `"sentence_scramble"` — Word Order
Students tap jumbled `chunks` to match `answerOrder`.
```json
{
  "id": "ex4",
  "type": "sentence_scramble",
  "short": "Word Order",
  "badge": "Quest 4 · 1 item",
  "icon": "🚂",
  "title": "Sentence Scramble",
  "desc": "Put the word tiles in the correct order.",
  "data": [
    {
      "id": 1,
      "chunks": ["orbits", "the Sun", "the Earth", "every year"],
      "answerOrder": ["the Earth", "orbits", "the Sun", "every year"],
      "displaySentence": "The Earth orbits the Sun every year.",
      "acceptedSentences": ["the earth orbits the sun every year"],
      "hint": "Subject + verb + object + time.",
      "punctuation": "."
    }
  ]
}
```

### 6. `"category_sort"` — Sound or Topic Sorting
Students listen/read items in `words` and sort them into `buckets` (at least 2 buckets).
For phonics/vowel sorting, include `ipa` and `cue` on buckets and `parts: [prefix, targetLetters, suffix]` on words. For general topic sorting, use `label` on buckets.
```json
{
  "id": "ex5",
  "type": "category_sort",
  "short": "Category Sort",
  "badge": "Quest 5 · 4 words",
  "icon": "🎧",
  "title": "Category Sort Studio",
  "desc": "Sort each word into the matching group.",
  "data": {
    "buckets": [
      { "id": "rocky", "label": "Rocky Planets", "cue": "Inner solar system" },
      { "id": "gas", "label": "Gas Giants", "cue": "Outer solar system" }
    ],
    "words": [
      { "word": "Mercury", "bucket": "rocky", "isExample": true },
      { "word": "Mars", "bucket": "rocky" },
      { "word": "Jupiter", "bucket": "gas" },
      { "word": "Saturn", "bucket": "gas" }
    ]
  }
}
```

### 7. `"dialogue"` — Interactive Chat Quest
2-speaker conversation (`A` and `B`) with inline blanks, first-letter clues, and multiple-choice or typing options.
```json
{
  "id": "ex6",
  "type": "dialogue",
  "short": "Chat Quest",
  "badge": "Quest 6 · Dialogue",
  "icon": "💬",
  "title": "Chat Quest",
  "desc": "Complete the dialogue using the clues.",
  "data": {
    "speakers": {
      "A": { "name": "Mia", "side": "left" },
      "B": { "name": "Leo", "side": "right" }
    },
    "lines": [
      {
        "speaker": "A",
        "segments": [
          { "text": "Which planet has bright " },
          { "blankId": 1, "firstLetter": "r", "answer": "rings", "hint": "Circular bands around Saturn", "options": ["rings", "rocks", "rivers", "roads"] },
          { "text": "?" }
        ]
      },
      {
        "speaker": "B",
        "segments": [{ "text": "That's Saturn!" }]
      }
    ]
  }
}
```

### 8. `"boss_blitz"` — Mixed Showdown
Either auto-generate mixed questions from earlier quests (`{ "autoGenerate": true, "count": 10 }`) OR provide custom `items`:
```json
{
  "id": "boss",
  "type": "boss_blitz",
  "short": "Boss Blitz",
  "badge": "Showdown · 10 items",
  "icon": "🏆",
  "title": "Boss Blitz Showdown",
  "desc": "Fast-paced mixed review!",
  "data": {
    "autoGenerate": true,
    "count": 10
  }
}
```
