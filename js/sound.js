(function () {
  var STORAGE_KEY = 'latih_hitung_muted';
  var muted = false;
  var audioCtx = null;

  try {
    muted = localStorage.getItem(STORAGE_KEY) === '1';
  } catch (e) {
    muted = false;
  }

  function getContext() {
    if (audioCtx) return audioCtx;
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(function () {});
      }
      return audioCtx;
    } catch (e) {
      return null;
    }
  }

  function playTone(freq, duration, type, volume, delay) {
    if (muted) return;
    try {
      var ctx = getContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(function () {});
      }
      var start = ctx.currentTime + (delay || 0);
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume || 0.12, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    } catch (e) {
      // Ignore audio errors silently
    }
  }

  window.SoundFX = {
    isMuted: function () {
      return muted;
    },
    toggleMute: function () {
      muted = !muted;
      try {
        localStorage.setItem(STORAGE_KEY, muted ? '1' : '0');
      } catch (e) {}
      if (!muted) {
        playTone(520, 0.08, 'triangle', 0.08, 0);
      }
      return muted;
    },
    click: function () {
      playTone(480, 0.05, 'triangle', 0.06, 0);
    },
    correct: function () {
      playTone(523.25, 0.12, 'triangle', 0.12, 0);
      playTone(659.25, 0.16, 'triangle', 0.12, 0.07);
    },
    wrong: function () {
      playTone(230, 0.16, 'sawtooth', 0.07, 0);
      playTone(180, 0.22, 'sawtooth', 0.06, 0.09);
    },
    finish: function () {
      playTone(523.25, 0.12, 'triangle', 0.11, 0);
      playTone(659.25, 0.12, 'triangle', 0.11, 0.1);
      playTone(783.99, 0.24, 'triangle', 0.12, 0.2);
    }
  };
})();
