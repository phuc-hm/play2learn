/**
 * Play2Learn — Animated Cartoon SVG Illustrations & Mascots
 * Zero external image dependencies — crisp vector art with CSS animations for GitHub Pages.
 */

window.P2L_ART = {
  /**
   * Cute Cartoon Mascot: Team A — Tiger Spark (Red/Orange)
   * mood: "idle" | "happy" | "oops" | "winner"
   */
  tiger(mood = "idle", size = 56) {
    const eyes =
      mood === "happy" || mood === "winner"
        ? `<path d="M25 36 Q29 31 33 36" fill="none" stroke="#1e293b" stroke-width="3" stroke-linecap="round"/>
           <path d="M47 36 Q51 31 55 36" fill="none" stroke="#1e293b" stroke-width="3" stroke-linecap="round"/>`
        : mood === "oops"
        ? `<path d="M25 32 L33 38 M33 32 L25 38" stroke="#1e293b" stroke-width="2.8" stroke-linecap="round"/>
           <path d="M47 32 L55 38 M55 32 L47 38" stroke="#1e293b" stroke-width="2.8" stroke-linecap="round"/>`
        : `<circle cx="29" cy="35" r="4.2" fill="#1e293b"/><circle cx="30.5" cy="33.5" r="1.4" fill="#fff"/>
           <circle cx="51" cy="35" r="4.2" fill="#1e293b"/><circle cx="52.5" cy="33.5" r="1.4" fill="#fff"/>`;

    const mouth =
      mood === "happy" || mood === "winner"
        ? `<path d="M33 47 Q40 55 47 47 Z" fill="#e11d48" stroke="#1e293b" stroke-width="2.2" stroke-linejoin="round"/>`
        : mood === "oops"
        ? `<circle cx="40" cy="49" r="3.6" fill="#1e293b"/>`
        : `<path d="M35 47 Q40 52 45 47" fill="none" stroke="#1e293b" stroke-width="2.5" stroke-linecap="round"/>`;

    const crown =
      mood === "winner"
        ? `<polygon points="27,13 33,4 40,11 47,4 53,13" fill="#facc15" stroke="#b45309" stroke-width="2" stroke-linejoin="round"/>`
        : "";

    return `
      <svg width="${size}" height="${size}" viewBox="0 0 80 80" class="mascot-svg mood-${mood}" aria-hidden="true">
        <!-- Ears -->
        <circle cx="19" cy="22" r="10" fill="#fb923c" stroke="#9a3412" stroke-width="2.5"/>
        <circle cx="19" cy="22" r="5" fill="#fed7aa"/>
        <circle cx="61" cy="22" r="10" fill="#fb923c" stroke="#9a3412" stroke-width="2.5"/>
        <circle cx="61" cy="22" r="5" fill="#fed7aa"/>
        <!-- Headband / Cape Accent -->
        <path d="M16 56 Q40 72 64 56 L68 74 Q40 80 12 74 Z" fill="#dc2626" stroke="#991b1b" stroke-width="2.2"/>
        <!-- Head -->
        <circle cx="40" cy="40" r="24" fill="#fb923c" stroke="#9a3412" stroke-width="2.6"/>
        <!-- Tiger Stripes -->
        <path d="M36 16 L40 24 L44 16" fill="#9a3412"/>
        <path d="M17 34 L24 36 L17 39" fill="#9a3412"/>
        <path d="M63 34 L56 36 L63 39" fill="#9a3412"/>
        <!-- Muzzle -->
        <ellipse cx="40" cy="46" rx="13" ry="10" fill="#fff7ed"/>
        <polygon points="36,41 44,41 40,45.5" fill="#ea580c"/>
        <!-- Cheeks -->
        <circle cx="24" cy="44" r="3.5" fill="#fda4af" opacity="0.75"/>
        <circle cx="56" cy="44" r="3.5" fill="#fda4af" opacity="0.75"/>
        ${eyes}
        ${mouth}
        ${crown}
      </svg>
    `;
  },

  /**
   * Cute Cartoon Mascot: Team B — Dragon Dash (Blue/Teal)
   * mood: "idle" | "happy" | "oops" | "winner"
   */
  dragon(mood = "idle", size = 56) {
    const eyes =
      mood === "happy" || mood === "winner"
        ? `<path d="M25 37 Q29 32 33 37" fill="none" stroke="#1e293b" stroke-width="3" stroke-linecap="round"/>
           <path d="M47 37 Q51 32 55 37" fill="none" stroke="#1e293b" stroke-width="3" stroke-linecap="round"/>`
        : mood === "oops"
        ? `<path d="M25 33 L33 39 M33 33 L25 39" stroke="#1e293b" stroke-width="2.8" stroke-linecap="round"/>
           <path d="M47 33 L55 39 M55 33 L47 39" stroke="#1e293b" stroke-width="2.8" stroke-linecap="round"/>`
        : `<circle cx="29" cy="36" r="4.2" fill="#1e293b"/><circle cx="30.5" cy="34.5" r="1.4" fill="#fff"/>
           <circle cx="51" cy="36" r="4.2" fill="#1e293b"/><circle cx="52.5" cy="34.5" r="1.4" fill="#fff"/>`;

    const mouth =
      mood === "happy" || mood === "winner"
        ? `<path d="M33 48 Q40 56 47 48 Z" fill="#f97316" stroke="#1e293b" stroke-width="2.2" stroke-linejoin="round"/>`
        : mood === "oops"
        ? `<ellipse cx="40" cy="50" rx="4" ry="3" fill="#1e293b"/>`
        : `<path d="M34 48 Q40 53 46 48" fill="none" stroke="#1e293b" stroke-width="2.5" stroke-linecap="round"/>`;

    const crown =
      mood === "winner"
        ? `<polygon points="27,13 33,4 40,11 47,4 53,13" fill="#facc15" stroke="#b45309" stroke-width="2" stroke-linejoin="round"/>`
        : "";

    return `
      <svg width="${size}" height="${size}" viewBox="0 0 80 80" class="mascot-svg mood-${mood}" aria-hidden="true">
        <!-- Little Wings -->
        <path class="wing-left" d="M16 44 Q2 32 8 54 Q13 56 18 52 Z" fill="#38bdf8" stroke="#0369a1" stroke-width="2.2"/>
        <path class="wing-right" d="M64 44 Q78 32 72 54 Q67 56 62 52 Z" fill="#38bdf8" stroke="#0369a1" stroke-width="2.2"/>
        <!-- Horns -->
        <path d="M25 22 L19 10 L31 18 Z" fill="#facc15" stroke="#b45309" stroke-width="2" stroke-linejoin="round"/>
        <path d="M55 22 L61 10 L49 18 Z" fill="#facc15" stroke="#b45309" stroke-width="2" stroke-linejoin="round"/>
        <!-- Body -->
        <path d="M18 57 Q40 72 62 57 L66 74 Q40 80 14 74 Z" fill="#2563eb" stroke="#1e40af" stroke-width="2.2"/>
        <!-- Head -->
        <circle cx="40" cy="41" r="23.5" fill="#38bdf8" stroke="#0369a1" stroke-width="2.6"/>
        <!-- Belly/Snout Patch -->
        <ellipse cx="40" cy="48" rx="14" ry="9.5" fill="#e0f2fe"/>
        <circle cx="35.5" cy="43.5" r="1.6" fill="#0369a1"/>
        <circle cx="44.5" cy="43.5" r="1.6" fill="#0369a1"/>
        <!-- Cheeks -->
        <circle cx="24" cy="45" r="3.4" fill="#93c5fd" opacity="0.8"/>
        <circle cx="56" cy="45" r="3.4" fill="#93c5fd" opacity="0.8"/>
        ${eyes}
        ${mouth}
        ${crown}
      </svg>
    `;
  },

  /**
   * Cute Solo Coach Mascot: Ollie the Owl
   */
  owl(mood = "idle", size = 54) {
    const eyes =
      mood === "happy"
        ? `<path d="M24 35 Q29 30 34 35" fill="none" stroke="#1e293b" stroke-width="3" stroke-linecap="round"/>
           <path d="M46 35 Q51 30 56 35" fill="none" stroke="#1e293b" stroke-width="3" stroke-linecap="round"/>`
        : `<circle cx="29" cy="35" r="4.2" fill="#1e293b"/><circle cx="30.5" cy="33.5" r="1.4" fill="#fff"/>
           <circle cx="51" cy="35" r="4.2" fill="#1e293b"/><circle cx="52.5" cy="33.5" r="1.4" fill="#fff"/>`;

    return `
      <svg width="${size}" height="${size}" viewBox="0 0 80 80" class="mascot-svg mood-${mood}" aria-hidden="true">
        <path d="M18 24 L25 14 L32 22 Z" fill="#0d9488" stroke="#0f766e" stroke-width="2"/>
        <path d="M62 24 L55 14 L48 22 Z" fill="#0d9488" stroke="#0f766e" stroke-width="2"/>
        <ellipse cx="40" cy="45" rx="25" ry="26" fill="#14b8a6" stroke="#0f766e" stroke-width="2.6"/>
        <ellipse cx="40" cy="54" rx="15" ry="13" fill="#fef3c7"/>
        <circle cx="29" cy="35" r="10.5" fill="#fff" stroke="#0f766e" stroke-width="2.2"/>
        <circle cx="51" cy="35" r="10.5" fill="#fff" stroke="#0f766e" stroke-width="2.2"/>
        ${eyes}
        <polygon points="36,41 44,41 40,48" fill="#f59e0b" stroke="#b45309" stroke-width="1.8" stroke-linejoin="round"/>
        <!-- Graduation cap tassel -->
        <rect x="26" y="13" width="28" height="5" rx="2.5" fill="#1e293b"/>
      </svg>
    `;
  },

  /**
   * Animated Hero Scene for Overview — Tiger vs Dragon Race to the Trophy!
   */
  heroScene() {
    return `
      <div class="hero-cartoon-stage" aria-hidden="true">
        <div class="cloud cloud-1">☁️</div>
        <div class="cloud cloud-2">☁️</div>
        <div class="sparkle sp-1">✨</div>
        <div class="sparkle sp-2">⭐</div>
        <div class="hero-racers">
          <div class="hero-racer racer-a">
            <div class="speech-chip chip-a">Let's go! 🔥</div>
            ${this.tiger("happy", 68)}
          </div>
          <div class="hero-vs-badge">VS</div>
          <div class="hero-racer racer-b">
            <div class="speech-chip chip-b">Catch us! ⚡</div>
            ${this.dragon("happy", 68)}
          </div>
        </div>
        <div class="hero-track-ground">
          <span class="track-dash"></span>
          <span class="track-flag">🏁 🏆</span>
        </div>
      </div>
    `;
  },

  /**
   * Animated Cartoon Avatars for Exercise 6 (Sally & Cathy)
   */
  avatar(speaker) {
    if (speaker === "A") {
      return `
        <svg width="44" height="44" viewBox="0 0 64 64" class="chat-avatar-svg" aria-hidden="true">
          <circle cx="32" cy="32" r="30" fill="#fef3c7" stroke="#f59e0b" stroke-width="2.5"/>
          <path d="M14 28 Q16 10 32 10 Q48 10 50 28 Q42 20 32 22 Q22 20 14 28 Z" fill="#92400e"/>
          <circle cx="32" cy="35" r="14" fill="#fde68a" stroke="#b45309" stroke-width="2"/>
          <circle cx="27" cy="34" r="2.2" fill="#1e293b"/>
          <circle cx="37" cy="34" r="2.2" fill="#1e293b"/>
          <path d="M27 40 Q32 45 37 40" fill="none" stroke="#be123c" stroke-width="2.2" stroke-linecap="round"/>
          <path d="M18 57 Q32 48 46 57" fill="#0d9488"/>
        </svg>
      `;
    }
    return `
      <svg width="44" height="44" viewBox="0 0 64 64" class="chat-avatar-svg" aria-hidden="true">
        <circle cx="32" cy="32" r="30" fill="#e0f2fe" stroke="#0284c7" stroke-width="2.5"/>
        <path d="M15 30 Q16 11 32 11 Q48 11 49 30 L47 40 L17 40 Z" fill="#1e293b"/>
        <circle cx="32" cy="35" r="14" fill="#fed7aa" stroke="#9a3412" stroke-width="2"/>
        <circle cx="27" cy="34" r="2.2" fill="#1e293b"/>
        <circle cx="37" cy="34" r="2.2" fill="#1e293b"/>
        <path d="M27 40 Q32 45 37 40" fill="none" stroke="#be123c" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M18 57 Q32 48 46 57" fill="#f97316"/>
      </svg>
    `;
  },

  /**
   * Animated Stage Mini-Mascots (Bug, Train, Equalizer)
   */
  bugBadge(fixed = false) {
    if (fixed) {
      return `<span class="mini-anim-badge anim-pop">✨ Bug Fixed!</span>`;
    }
    return `
      <span class="mini-anim-badge bug-wiggle" aria-hidden="true">
        <svg width="24" height="24" viewBox="0 0 36 36">
          <ellipse cx="18" cy="20" rx="10" ry="11" fill="#e11d48" stroke="#881337" stroke-width="2"/>
          <circle cx="18" cy="9" r="5.5" fill="#1e293b"/>
          <line x1="18" y1="10" x2="18" y2="31" stroke="#1e293b" stroke-width="2"/>
          <circle cx="13" cy="18" r="2" fill="#1e293b"/><circle cx="23" cy="18" r="2" fill="#1e293b"/>
          <circle cx="14" cy="25" r="1.8" fill="#1e293b"/><circle cx="22" cy="25" r="1.8" fill="#1e293b"/>
        </svg>
      </span>
    `;
  },

  soundWaves() {
    return `
      <span class="sound-eq" aria-hidden="true">
        <span></span><span></span><span></span><span></span>
      </span>
    `;
  }
};
