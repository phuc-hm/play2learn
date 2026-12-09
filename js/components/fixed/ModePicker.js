/**
 * Play2Learn Platform — Fixed Component: ModePicker
 * Initial landing screen allowing teachers/students to choose Play Mode or Create Mode.
 */

(function () {
  window.P2L_MODE_PICKER = {
    render(pickerState = {}) {
      const { esc } = window.P2L_UTILS;
      const ART = window.P2L_ART;
      const errorList = pickerState.errors || [];
      const pastedJson = pickerState.pastedJson || "";
      const lastAssetMeta = pickerState.lastAssetMeta || null;
      const loadingSample = Boolean(pickerState.loadingSample);

      return `
        <div class="platform-landing">
          <header class="landing-hero">
            <div class="landing-brand-row">
              <span class="brand-mark" style="width:48px;height:48px;font-size:1.6rem;">🎮</span>
              <div>
                <div class="landing-eyebrow">Interactive Teaching &amp; Learning Platform</div>
                <h1 class="landing-title">Play2Learn Platform</h1>
              </div>
            </div>
            <p class="landing-subtitle">
              Turn any lesson into an animated, classroom-ready interactive game with 2-team races, audio flashcards, and 8 customizable activities.
            </p>
          </header>

          <div class="mode-cards-grid">
            <!-- PLAY MODE CARD -->
            <section class="mode-card play-mode-card">
              <div class="mode-card-head">
                <span class="mode-icon">🕹️</span>
                <div>
                  <span class="stage-badge">Classroom &amp; Self-Study</span>
                  <h2>Play Mode</h2>
                </div>
              </div>
              <p class="mode-desc">
                Open a Game Asset file (<code>.json</code> or <code>.p2l.json</code>) to launch the interactive lesson in <strong>Solo</strong> or <strong>2-Team Race</strong> mode.
              </p>

              ${
                lastAssetMeta
                  ? `
                  <div class="resume-banner">
                    <div>
                      <div style="font-size:0.78rem;font-weight:800;color:var(--teal-dark);text-transform:uppercase;">Last Loaded Lesson</div>
                      <div style="font-family:var(--font-display);font-weight:700;font-size:1.02rem;">${esc(lastAssetMeta.title)}</div>
                      <div style="font-size:0.82rem;color:var(--muted);">${esc(lastAssetMeta.book)} · ${esc(lastAssetMeta.unit)}</div>
                    </div>
                    <button class="btn btn-primary btn-sm" data-action="picker-resume">Resume ▶</button>
                  </div>
                `
                  : ""
              }

              <div class="asset-dropzone" id="picker-dropzone" data-action="picker-browse">
                <div style="font-size:2rem;margin-bottom:6px;">📂</div>
                <div style="font-weight:800;font-size:0.98rem;">Drop your Game Asset (.json / .p2l.json) here</div>
                <div style="font-size:0.84rem;color:var(--muted);margin-top:2px;">or click to browse from your computer</div>
                <input type="file" id="picker-file-input" accept=".json,.p2l.json,application/json" style="display:none;" />
              </div>

              <div class="picker-divider"><span>OR</span></div>

              <div style="display:grid;gap:8px;">
                <label for="picker-json-input" style="font-weight:800;font-size:0.86rem;color:var(--ink-soft);">
                  Paste Game Asset JSON directly:
                </label>
                <textarea
                  id="picker-json-input"
                  class="json-textarea"
                  rows="4"
                  placeholder='{"schemaVersion":"1.0","meta":{"title":"My Lesson"}, "quests":[...]}'
                >${esc(pastedJson)}</textarea>
                <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
                  <button class="btn btn-primary" style="flex:1;" data-action="picker-load-paste">
                    Load Pasted JSON ▶
                  </button>
                  <button class="btn btn-ghost btn-sm" data-action="picker-load-sample" ${loadingSample ? "disabled" : ""}>
                    ${loadingSample ? "Loading..." : "✨ Try Sample Lesson"}
                  </button>
                </div>
              </div>

              ${
                errorList.length
                  ? `
                  <div class="validation-box error" role="alert" style="margin-top:14px;">
                    <strong>⚠️ Invalid Game Asset:</strong>
                    <ul>
                      ${errorList.map((err) => `<li>${esc(err)}</li>`).join("")}
                    </ul>
                  </div>
                `
                  : ""
              }
            </section>

            <!-- CREATE MODE CARD -->
            <section class="mode-card create-mode-card">
              <div class="mode-card-head">
                <span class="mode-icon">✨</span>
                <div>
                  <span class="stage-badge" style="background:var(--coral-soft);color:var(--coral-dark);">AI-Assisted Authoring</span>
                  <h2>Create Game Mode</h2>
                </div>
              </div>
              <p class="mode-desc">
                Build a brand-new interactive game from your textbook, vocabulary list, or grammar notes using <strong>Gemini, ChatGPT, or Claude</strong> — no coding required!
              </p>

              <div class="create-steps-preview">
                <div class="mini-step">
                  <span class="mini-step-num">1</span>
                  <div>
                    <strong>Copy the AI Guide &amp; Schema</strong>
                    <span>One-click prompt with all 8 activity templates</span>
                  </div>
                </div>
                <div class="mini-step">
                  <span class="mini-step-num">2</span>
                  <div>
                    <strong>Give Your Lesson to AI</strong>
                    <span>AI generates a complete <code>.p2l.json</code> asset</span>
                  </div>
                </div>
                <div class="mini-step">
                  <span class="mini-step-num">3</span>
                  <div>
                    <strong>Validate &amp; Launch</strong>
                    <span>Check JSON instantly &amp; start playing</span>
                  </div>
                </div>
              </div>

              <div style="display:flex;justify-content:center;margin:10px 0 14px;">
                ${ART.owl("happy", 64)}
              </div>

              <button class="btn btn-coral" style="width:100%;padding:14px 20px;font-size:1.05rem;" data-action="open-create-mode">
                🛠️ Open Create Mode &amp; AI Guide →
              </button>
            </section>
          </div>
        </div>
      `;
    }
  };
})();
