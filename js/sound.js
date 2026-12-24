/**
 * SoundFX - Web Audio API による完全クライアント完結の軽量SEシンセサイザー
 */
window.PasswordGame = window.PasswordGame || {};

window.PasswordGame.Sound = (() => {
  let ctx = null;
  let muted = false;

  function getCtx() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        ctx = new AudioCtx();
      }
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, duration, type = 'sine', volume = 0.12, delay = 0, slideTo = null) {
    const c = getCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    isMuted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    click() {
      tone(680, 0.05, 'triangle', 0.08, 0, 420);
    },
    pop() {
      tone(420, 0.09, 'sine', 0.1, 0, 760);
    },
    type() {
      tone(520 + Math.random() * 140, 0.035, 'square', 0.035);
    },
    peel() {
      tone(340, 0.14, 'sawtooth', 0.05, 0, 110);
    },
    dodge() {
      tone(320, 0.08, 'sine', 0.08, 0, 620);
    },
    error() {
      tone(190, 0.14, 'sawtooth', 0.11, 0, 150);
      tone(150, 0.18, 'sawtooth', 0.11, 0.11, 115);
    },
    retroError() {
      // レトロOS風「ボーン」系
      tone(145, 0.22, 'square', 0.1, 0, 140);
      tone(215, 0.22, 'sawtooth', 0.07, 0, 210);
    },
    lockout() {
      tone(220, 0.15, 'sawtooth', 0.14, 0);
      tone(175, 0.15, 'sawtooth', 0.14, 0.14);
      tone(120, 0.38, 'sawtooth', 0.16, 0.28, 70);
    },
    success() {
      tone(523.25, 0.1, 'triangle', 0.11, 0);
      tone(659.25, 0.1, 'triangle', 0.11, 0.08);
      tone(783.99, 0.18, 'triangle', 0.12, 0.16);
    },
    killVirus() {
      tone(600, 0.06, 'square', 0.06, 0, 1200);
      tone(980, 0.09, 'triangle', 0.08, 0.05, 1420);
    },
    glitch() {
      tone(120 + Math.random() * 400, 0.05, 'sawtooth', 0.06);
      tone(80 + Math.random() * 200, 0.07, 'square', 0.05, 0.03);
    },
    spring() {
      tone(180, 0.25, 'sine', 0.09, 0, 480);
      tone(480, 0.2, 'sine', 0.07, 0.1, 150);
    },
    titleJingle() {
      const notes = [392, 523.25, 659.25, 783.99];
      notes.forEach((n, i) => tone(n, 0.22, 'triangle', 0.1, i * 0.09));
    },
    fanfare() {
      // 壮大（でちょっと大げさ）なクリアファンファーレ
      const seq = [
        [523.25, 0.18, 0.0],
        [659.25, 0.18, 0.16],
        [783.99, 0.18, 0.32],
        [1046.5, 0.55, 0.48],
        [783.99, 0.18, 0.92],
        [1046.5, 0.75, 1.1],
      ];
      seq.forEach(([f, d, t]) => {
        tone(f, d, 'triangle', 0.12, t);
        tone(f / 2, d, 'sine', 0.08, t);
      });
    },
  };
})();
