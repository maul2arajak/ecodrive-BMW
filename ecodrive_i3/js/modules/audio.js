(function (global) {
  'use strict';

  const EcoDrive = (global.EcoDrive = global.EcoDrive || {});

  let audioCtx = null;
  let isMuted = false;

  function ensureAudio() {
    if (isMuted) return null;
    if (!audioCtx) {
      const Ctor = global.AudioContext || global.webkitAudioContext;
      if (Ctor) audioCtx = new Ctor();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(function () {});
    }
    return audioCtx;
  }

  function playTone(freq, dur, type, vol) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(vol || 0.05, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (dur || 0.09));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + (dur || 0.09));
  }

  function playWin() {
    playTone(523.25, 0.1, 'square', 0.06);
    setTimeout(function () { playTone(659.25, 0.1, 'square', 0.06); }, 90);
    setTimeout(function () { playTone(783.99, 0.12, 'square', 0.06); }, 180);
    setTimeout(function () { playTone(1046.5, 0.22, 'square', 0.07); }, 280);
  }

  function playCrash() {
    playTone(140, 0.15, 'sawtooth', 0.09);
    setTimeout(function () { playTone(82, 0.22, 'square', 0.08); }, 85);
  }

  function playPickup() {
    playTone(660, 0.06, 'square', 0.05);
    setTimeout(function () { playTone(990, 0.1, 'square', 0.06); }, 55);
  }

  function init() {
    const btnMute = document.getElementById('btn-mute');
    if (!btnMute) return;
    btnMute.addEventListener('click', function () {
      isMuted = !isMuted;
      btnMute.textContent = isMuted ? 'SFX: OFF' : 'SFX: ON';
      if (!isMuted) playTone(520, 0.06, 'square', 0.05);
    });
  }

  EcoDrive.audio = {
    init: init,
    ensureAudio: ensureAudio,
    playTone: playTone,
    playWin: playWin,
    playCrash: playCrash,
    playPickup: playPickup
  };
})(window);
