/**
 * Play2Learn Platform — Fixed Component: Header, Quest Map Sidebar & Lesson Home
 */

(function () {
  window.P2L_SHELL = {
    renderHeader(ctx) {
      const { esc } = window.P2L_UTILS;
      const { state, asset, totalStars, maxTotalStars, getFlashcardCount } = ctx;
      const muted = window.SoundFX.isMuted();
      const allowTeam = asset.playConfig.allowTeamMode !== false;
      const allowSolo = asset.playConfig.allowSoloMode !== false;
      const fcCount = getFlashcardCount();

      return `
        <header class="app-header">
          <div class="header-inner">
            <button class="brand" data-action="go-home" aria-label="Go to Lesson Overview">
              <span class="brand-mark">🎮</span>
              <span>
                <div class="brand-title">${esc(asset.meta.title)}</div>
                <div class="brand-sub">${esc(asset.meta.book)}</div>
              </span>
            </button>

            <div class="header-controls">
              <span class="level-pill">📘 ${esc(asset.meta.unit)}</span>

              ${
                allowTeam && allowSolo
                  ? `
                  <div class="segmented" role="group" aria-label="Game Mode">
                    <button class="${state.playMode === "team" ? "active" : ""}" data-action="set-mode" data-mode="team">
                      🏆 2 Teams Race
                    </button>
                    <button class="${state.playMode === "solo" ? "active" : ""}" data-action="set-mode" data-mode="solo">
                      👤 Solo
                    </button>
                  </div>
                `
                  : allowTeam
                  ? `<span class="level-pill" style="background:var(--coral-soft);color:var(--coral-dark);">🏆 2 Teams Race</span>`
                  : `<span class="level-pill" style="background:var(--teal-soft);color:var(--teal-dark);">👤 Solo Mode</span>`
              }

              <button class="icon-pill-btn" data-action="toggle-mute" aria-label="Toggle sound">
                ${muted ? "🔇 Muted" : "🔊 Sound On"}
              </button>

              <button class="icon-pill-btn" data-action="open-answers" title="Teacher Answer Key">
                🔑 Answer Key
              </button>

              <div class="settings-menu-wrap">
                <button
                  class="icon-pill-btn settings-trigger ${state.settingsOpen ? "active" : ""}"
                  data-action="toggle-settings-menu"
                  aria-label="Game settings menu"
                  aria-expanded="${Boolean(state.settingsOpen)}"
                  title="Settings &amp; Save Game"
                >
                  ☰
                </button>
                ${
                  state.settingsOpen
                    ? `
                  <div class="settings-dropdown" role="menu">
                    <button class="settings-item" role="menuitem" data-action="save-current-game">
                      💾 Save Game File
                    </button>
                    <button class="settings-item" role="menuitem" data-action="reset-progress">
                      ↺ Reset Progress
                    </button>
                    <button class="settings-item" role="menuitem" data-action="switch-mode">
                      ⇄ Switch Mode / Asset
                    </button>
                  </div>
                `
                    : ""
                }
              </div>
            </div>
          </div>

          <div class="status-strip">
            ${
              state.playMode === "team" && allowTeam
                ? window.P2L_ARENA.renderRaceArena(ctx)
                : `
                <div class="solo-stats">
                  <span class="stat-chip stars">⭐ ${totalStars()} / ${maxTotalStars()} Stars</span>
                  <span class="stat-chip">⚡ ${state.xp} XP</span>
                  <span class="stat-chip streak">🔥 Streak: ${state.streak}</span>
                  ${
                    fcCount > 0
                      ? `<span class="stat-chip">🃏 Mastered: ${state.learnedCards.length}/${fcCount}</span>`
                      : ""
                  }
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
    },

    renderSidebar(ctx) {
      const { esc, starsHTML } = window.P2L_UTILS;
      const ART = window.P2L_ART;
      const { state, asset, totalStars, maxTotalStars, getFlashcardCount } = ctx;
      const maxS = maxTotalStars();
      const pct = maxS > 0 ? Math.round((totalStars() / maxS) * 100) : 0;
      const fcCount = getFlashcardCount();

      return `
        <aside class="desktop-sidebar" aria-label="Lesson Activities Map">
          <div class="sidebar-heading">Lesson Activities Map</div>
          <button class="sidebar-nav-btn ${state.view === "home" ? "active" : ""}" data-action="go-home">
            <span class="sidebar-nav-left">
              <span>🏠</span>
              <span class="sidebar-nav-label">Overview</span>
            </span>
          </button>
          ${asset.quests
            .map((q) => {
              const stars = !q.isWarmup ? state.stageStars[q.id] || 0 : null;
              const isCompleted = q.isWarmup
                ? fcCount > 0 && state.learnedCards.length >= fcCount
                : stars > 0;
              return `
                <button class="sidebar-nav-btn ${state.view === q.id ? "active" : ""}" data-action="open-stage" data-stage="${esc(q.id)}">
                  <span class="sidebar-nav-left">
                    <span>${esc(q.icon)}</span>
                    <span class="sidebar-nav-label">${esc(q.short || q.title)}</span>
                  </span>
                  <span class="sidebar-stars">
                    ${
                      q.isWarmup && q.type === "flashcards"
                        ? `${state.learnedCards.length}/${Array.isArray(q.data) ? q.data.length : 0}`
                        : isCompleted
                        ? starsHTML(stars)
                        : starsHTML(0)
                    }
                  </span>
                </button>
              `;
            })
            .join("")}

          <div class="sidebar-progress">
            <div class="sidebar-progress-label">
              <span>Lesson Mastery</span>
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
    },

    renderHome(ctx) {
      const { esc, starsHTML } = window.P2L_UTILS;
      const ART = window.P2L_ART;
      const { state, asset, totalStars, maxTotalStars } = ctx;
      const maxS = maxTotalStars();
      const pct = maxS > 0 ? Math.round((totalStars() / maxS) * 100) : 0;
      const allowTeam = asset.playConfig.allowTeamMode !== false;
      const allowSolo = asset.playConfig.allowSoloMode !== false;

      const firstPlayable = asset.quests.find((q) => !q.isWarmup) || asset.quests[0];
      const warmupQuest = asset.quests.find((q) => q.isWarmup);
      const bossQuest = asset.quests.find((q) => q.type === "boss_blitz");

      return `
        <section class="hero-banner">
          <div>
            <div class="hero-eyebrow">📘 ${esc(asset.meta.book)} · ${esc(asset.meta.unit)}</div>
            <h1>${esc(asset.meta.title)}</h1>
            <p>
              ${esc(asset.meta.introNote || asset.meta.subtitle)}
              ${
                allowTeam && allowSolo
                  ? ` Compete head-to-head in <strong>2-Team Race Mode</strong> (${esc(state.teams.a.name)} vs. ${esc(state.teams.b.name)}) or collect all ${maxS} stars in <strong>Solo Mode</strong>.`
                  : allowTeam
                  ? ` Compete head-to-head in <strong>2-Team Race Mode</strong> (${esc(state.teams.a.name)} vs. ${esc(state.teams.b.name)})!`
                  : ` Collect all ${maxS} stars in <strong>Solo Mode</strong>!`
              }
            </p>
            <div class="hero-actions">
              ${
                allowTeam && firstPlayable
                  ? `<button class="btn btn-coral" data-action="start-battle">🏁 Start 2-Team Battle!</button>`
                  : firstPlayable
                  ? `<button class="btn btn-coral" data-action="open-stage" data-stage="${esc(firstPlayable.id)}">🚀 Start First Activity!</button>`
                  : ""
              }
              ${
                warmupQuest
                  ? `<button class="btn btn-primary" data-action="open-stage" data-stage="${esc(warmupQuest.id)}">${esc(warmupQuest.icon)} ${esc(warmupQuest.short || warmupQuest.title)}</button>`
                  : ""
              }
              ${
                bossQuest
                  ? `<button class="btn btn-ghost" data-action="open-stage" data-stage="${esc(bossQuest.id)}">${esc(bossQuest.icon)} ${esc(bossQuest.short || bossQuest.title)}</button>`
                  : ""
              }
            </div>
          </div>

          <div class="hero-progress-card">
            ${ART.heroScene()}
            <div class="progress-row">
              <span>Lesson Stars</span>
              <span>${pct}% (${totalStars()}/${maxS} ⭐)</span>
            </div>
            <div class="progress-bar-track" style="margin-bottom:0;">
              <div class="progress-bar-fill" style="width:${pct}%"></div>
            </div>
          </div>
        </section>

        <div class="section-heading">
          <h2>Lesson Activities (${asset.quests.length})</h2>
          <span>${allowTeam ? "Every correct answer pushes your mascot closer to the finish line!" : "Complete each activity to earn 3 stars!"}</span>
        </div>

        <div class="stage-grid">
          ${asset.quests
            .map((q) => {
              const stars = !q.isWarmup ? state.stageStars[q.id] || 0 : null;
              const isBoss = q.type === "boss_blitz";
              return `
                <button class="stage-card ${isBoss ? "boss-card" : ""}" data-action="open-stage" data-stage="${esc(q.id)}">
                  <div class="stage-card-top">
                    <span class="stage-icon">${esc(q.icon)}</span>
                    <span class="stage-badge">${esc(q.badge || q.type)}</span>
                  </div>
                  <h3>${esc(q.title)}</h3>
                  <p>${esc(q.desc)}</p>
                  <div class="stage-card-foot">
                    <span class="stars-display">
                      ${
                        q.isWarmup && q.type === "flashcards"
                          ? `Mastered ${state.learnedCards.length}/${Array.isArray(q.data) ? q.data.length : 0}`
                          : starsHTML(stars)
                      }
                    </span>
                    <span class="stage-play-cta">Play →</span>
                  </div>
                </button>
              `;
            })
            .join("")}
        </div>
      `;
    }
  };
})();
