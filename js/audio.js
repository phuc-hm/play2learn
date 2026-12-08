/**
 * Audio & Celebration Engine for Play2Learn
 * - Zero external audio dependencies (Web Audio API synth SFX + Web Speech API TTS)
 * - Prefers en-GB voice for Cambridge Prepare pronunciation, falls back gracefully
 */

(function () {
  let audioCtx = null;
  let muted = false;
  let cachedVoices = [];

  function ensureContext() {
    if (muted) return null;
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        audioCtx = new AudioContextClass();
      }
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, duration, type = "sine", volume = 0.14, delay = 0) {
    const ctx = ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function loadVoices() {
    if (!("speechSynthesis" in window)) return;
    cachedVoices = window.speechSynthesis.getVoices() || [];
  }

  if ("speechSynthesis" in window) {
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }

  function pickEnglishVoice(preferredGenderIndex = 0) {
    if (!cachedVoices.length) loadVoices();
    const gbVoices = cachedVoices.filter((v) => /en[-_]GB/i.test(v.lang));
    if (gbVoices.length) {
      return gbVoices[preferredGenderIndex % gbVoices.length];
    }
    const enVoices = cachedVoices.filter((v) => /^en/i.test(v.lang));
    if (enVoices.length) {
      return enVoices[preferredGenderIndex % enVoices.length];
    }
    return null;
  }

  window.SoundFX = {
    isMuted() {
      return muted;
    },
    setMuted(val) {
      muted = Boolean(val);
      if (muted && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    },
    click() {
      playTone(540, 0.06, "triangle", 0.09);
    },
    correct() {
      playTone(523.25, 0.12, "triangle", 0.14, 0);
      playTone(659.25, 0.12, "triangle", 0.14, 0.08);
      playTone(783.99, 0.22, "triangle", 0.16, 0.16);
    },
    wrong() {
      playTone(260, 0.14, "sawtooth", 0.08, 0);
      playTone(215, 0.2, "sawtooth", 0.08, 0.11);
    },
    fanfare() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        playTone(n, i === 3 ? 0.42 : 0.14, "triangle", 0.16, i * 0.1);
      });
    },
    speak(text, options = {}) {
      if (muted || !("speechSynthesis" in window) || !text) return;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        const voice = pickEnglishVoice(options.voiceOffset || 0);
        if (voice) utter.voice = voice;
        utter.lang = voice ? voice.lang : "en-GB";
        utter.rate = options.rate || 0.92;
        utter.pitch = options.pitch || 1.0;
        if (options.onend) utter.onend = options.onend;
        window.speechSynthesis.speak(utter);
      } catch (e) {
        // Gracefully ignore speech errors in unsupported browsers
      }
    },
    speakSequence(lines, rate = 0.92, onLineStart, onFinish) {
      if (muted || !("speechSynthesis" in window) || !lines.length) {
        if (onFinish) onFinish();
        return;
      }
      window.speechSynthesis.cancel();
      let idx = 0;
      function next() {
        if (idx >= lines.length) {
          if (onFinish) onFinish();
          return;
        }
        const item = lines[idx];
        if (onLineStart) onLineStart(idx);
        const utter = new SpeechSynthesisUtterance(item.text);
        const voice = pickEnglishVoice(item.speaker === "B" ? 1 : 0);
        if (voice) utter.voice = voice;
        utter.lang = voice ? voice.lang : "en-GB";
        utter.rate = rate;
        utter.pitch = item.speaker === "B" ? 1.12 : 0.96;
        utter.onend = () => {
          idx += 1;
          next();
        };
        utter.onerror = () => {
          if (onFinish) onFinish();
        };
        window.speechSynthesis.speak(utter);
      }
      next();
    },
    stopSpeech() {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    }
  };

  // Lightweight Confetti Canvas
  window.Confetti = {
    burst(count = 42) {
      let canvas = document.getElementById("confetti-canvas");
      if (!canvas) {
        canvas = document.createElement("canvas");
        canvas.id = "confetti-canvas";
        canvas.className = "confetti-canvas";
        document.body.appendChild(canvas);
      }
      const ctx = canvas.getContext("2d");
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;

      const colors = ["#F97316", "#0E9F8B", "#F59E0B", "#0284C7", "#16A34A", "#EC4899"];
      const particles = Array.from({ length: count }, () => ({
        x: canvas.width * (0.25 + Math.random() * 0.5),
        y: canvas.height * 0.32,
        vx: (Math.random() - 0.5) * 14,
        vy: -Math.random() * 12 - 4,
        size: 6 + Math.random() * 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.25,
        life: 1
      }));

      let frame = 0;
      function draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        let alive = false;
        for (const p of particles) {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.34;
          p.rot += p.vrot;
          p.life -= 0.015;
          if (p.life > 0 && p.y < canvas.height + 30) {
            alive = true;
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
            ctx.restore();
          }
        }
        frame += 1;
        if (alive && frame < 120) {
          requestAnimationFrame(draw);
        } else {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
      }
      requestAnimationFrame(draw);
    }
  };
})();
