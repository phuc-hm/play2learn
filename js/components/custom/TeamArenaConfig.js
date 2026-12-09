/**
 * Play2Learn Platform — Custom Component: TeamArenaConfig
 * Configurable 2-Team Classroom Race Arena, Settings Modal, and Championship Podium.
 */

(function () {
  function drawMascot(mascot, mood, size, isTeamB) {
    const ART = window.P2L_ART;
    if (mascot === "dragon" || mascot === "nova" || (isTeamB && mascot !== "tiger" && mascot !== "spark")) {
      return ART.dragon(mood, size);
    }
    return ART.tiger(mood, size);
  }

  window.P2L_ARENA = {
    renderRaceArena(ctx) {
      const { esc } = window.P2L_UTILS;
      const { state } = ctx;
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
                  ${drawMascot(state.teams.a.mascot, state.teams.a.mood, 44, false)}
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
                  ${drawMascot(state.teams.b.mascot, state.teams.b.mood, 44, true)}
                </div>
                <span class="track-finish-flag">🏁</span>
              </div>
            </button>
          </div>
        </div>
      `;
    },

    renderTeamsModal(ctx) {
      const { esc } = window.P2L_UTILS;
      const { state } = ctx;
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
    },

    renderVictoryModal(ctx) {
      const { esc } = window.P2L_UTILS;
      const { state, asset } = ctx;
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
                ${drawMascot(a.mascot, aWins || isTie ? "winner" : "happy", 76, false)}
                <div class="podium-block ${aWins || isTie ? "first" : "second"}">
                  <div>${aWins || isTie ? "🥇 1st" : "🥈 2nd"}</div>
                  <div style="font-size:0.9rem;">${esc(a.name)}</div>
                  <div style="font-size:1.35rem;">${a.score} pts</div>
                </div>
              </div>

              <div class="podium-slot">
                ${drawMascot(b.mascot, !aWins || isTie ? "winner" : "happy", 76, true)}
                <div class="podium-block ${!aWins || isTie ? "first" : "second"}">
                  <div>${!aWins || isTie ? "🥇 1st" : "🥈 2nd"}</div>
                  <div style="font-size:0.9rem;">${esc(b.name)}</div>
                  <div style="font-size:1.35rem;">${b.score} pts</div>
                </div>
              </div>
            </div>

            <h3 style="font-family:var(--font-display);font-size:1.6rem;margin:0 0 8px;">${esc(headline)}</h3>
            <p style="color:var(--ink-soft);font-weight:600;margin:0 0 20px;">
              Amazing teamwork across ${esc(asset.meta.title)}!
            </p>
            <div class="summary-actions">
              <button class="btn btn-ghost" data-action="reset-team-scores">↺ Start New Race (0 - 0)</button>
              <button class="btn btn-primary" data-action="close-modal">Keep Playing →</button>
            </div>
          </div>
        </div>
      `;
    }
  };
})();
