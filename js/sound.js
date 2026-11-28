/* Soundeffekte für den TV – alles im Browser erzeugt, keine Audiodateien. */

PS.sound = (function () {
  var ctx = null, master = null;
  var muted = PS.store.getLocal('ps_muted') === '1';

  function ac() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) { return null; }
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended' && ctx.resume) { ctx.resume(); }
    return ctx;
  }

  // Einzelner Ton mit kurzer Hüllkurve
  function tone(freq, start, dur, type, vol, freqEnd) {
    var c = ac(); if (!c || muted) { return; }
    var t = c.currentTime + start;
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (freqEnd) { o.frequency.exponentialRampToValueAtTime(freqEnd, t + dur); }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.3, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.05);
  }

  // Rauschen (für Trommelwirbel)
  var noiseBuf = null;
  function noise(start, dur, vol) {
    var c = ac(); if (!c || muted) { return; }
    if (!noiseBuf) {
      noiseBuf = c.createBuffer(1, c.sampleRate * 0.2, c.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) { d[i] = Math.random() * 2 - 1; }
    }
    var t = c.currentTime + start;
    var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = noiseBuf;
    f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 0.7;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t); s.stop(t + dur + 0.02);
  }

  return {
    isMuted: function () { return muted; },
    toggle: function () {
      muted = !muted;
      PS.store.setLocal('ps_muted', muted ? '1' : '0');
      if (!muted) { ac(); tone(880, 0, 0.12, 'sine', 0.2); }
      return muted;
    },
    unlock: function () { ac(); },

    join: function () { tone(500, 0, 0.14, 'sine', 0.35, 950); },
    answer: function () { tone(1300, 0, 0.04, 'square', 0.08); },
    tick: function (urgent) {
      tone(urgent ? 1500 : 1100, 0, 0.06, 'triangle', 0.3);
      if (urgent) { tone(1500, 0.18, 0.06, 'triangle', 0.25); }
    },
    gong: function () {
      tone(196, 0, 2.0, 'sine', 0.5);
      tone(392, 0, 1.4, 'sine', 0.2);
      tone(523, 0, 1.0, 'sine', 0.1);
    },
    drumroll: function (dur) {
      var n = Math.floor(dur / 0.045);
      for (var i = 0; i < n; i++) { noise(i * 0.045, 0.06, 0.08 + 0.25 * (i / n)); }
      noise(n * 0.045, 0.35, 0.45);              // Schlussschlag
      tone(90, n * 0.045, 0.3, 'sine', 0.5, 50);
    },
    fanfare: function () {
      var notes = [523, 659, 784, 1047];
      for (var i = 0; i < notes.length; i++) { tone(notes[i], i * 0.11, 0.2, 'square', 0.12); }
      tone(523, 0.48, 0.8, 'triangle', 0.25);
      tone(659, 0.48, 0.8, 'triangle', 0.2);
      tone(784, 0.48, 0.8, 'triangle', 0.2);
      tone(1047, 0.48, 0.8, 'square', 0.1);
    },
    winner: function () {
      var mel = [[392, 0, 0.15], [523, 0.16, 0.15], [659, 0.32, 0.15], [784, 0.48, 0.35],
                 [659, 0.86, 0.15], [784, 1.02, 0.9]];
      for (var i = 0; i < mel.length; i++) {
        tone(mel[i][0], mel[i][1], mel[i][2], 'square', 0.12);
        tone(mel[i][0] / 2, mel[i][1], mel[i][2], 'triangle', 0.2);
      }
    }
  };
})();
