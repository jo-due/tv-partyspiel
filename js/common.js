/* Gemeinsame Hilfsfunktionen für TV und Handy.
   Hinweis: Der TV (Samsung Q82R, Tizen 5.0) nutzt Chrome 63.
   Deshalb kein "?." und kein "??" verwenden. */

var PS = window.PS = {};

PS.PREFIX = 'tvpartyspiel-x7/';
PS.BROKERS = [
  { host: 'broker.hivemq.com',  port: 8884, path: '/mqtt' },
  { host: 'broker.emqx.io',     port: 8084, path: '/mqtt' },
  { host: 'test.mosquitto.org', port: 8081, path: '/' }
];

PS.$ = function (id) { return document.getElementById(id); };

PS.randomCode = function (n) {
  var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = '';
  for (var i = 0; i < n; i++) { s += chars.charAt(Math.floor(Math.random() * chars.length)); }
  return s;
};

PS.getParam = function (name) {
  var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(window.location.search);
  return m ? decodeURIComponent(m[1]) : null;
};

PS.esc = function (s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
};

PS.fmt = function (n) {
  // Ohne Tausender-Trennzeichen, mit Dezimalkomma: 384400, 42,195
  return String(Math.round(Number(n) * 1000) / 1000).replace('.', ',');
};

/* Deutsche Zahleneingabe: "1.234,5", "1234,5", "3.5", "12 000" */
PS.parseNumber = function (s) {
  s = String(s).replace(/\s/g, '');
  if (!s) { return NaN; }
  if (s.indexOf(',') >= 0) {
    s = s.replace(/\./g, '').replace(',', '.');
  } else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) {
    s = s.replace(/\./g, '');
  }
  return parseFloat(s);
};

PS.store = {
  get: function (k) { try { return window.sessionStorage.getItem(k); } catch (e) { return null; } },
  set: function (k, v) { try { window.sessionStorage.setItem(k, v); } catch (e) {} },
  getLocal: function (k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } },
  setLocal: function (k, v) { try { window.localStorage.setItem(k, v); } catch (e) {} }
};

/* MQTT-Verbindung mit automatischem Neuverbinden.
   opts: { onReady(send, host), onFail(text), onMessage(topic, data), subscribe: [topics] } */
PS.connect = function (opts) {
  var handle = { ensure: function () {} };
  if (typeof Paho === 'undefined') { opts.onFail('MQTT-Bibliothek konnte nicht geladen werden'); return handle; }
  var idx = 0;
  var current = null;
  var connecting = false;

  // Prüft die Verbindung (z. B. nach Rückkehr aus einer anderen App) und verbindet bei Bedarf neu
  handle.ensure = function () {
    if (connecting) { return; }
    var ok = false;
    try { ok = current && current.isConnected(); } catch (e) { ok = false; }
    if (!ok) { idx = 0; tryNext(); }
  };

  function tryNext() {
    connecting = true;
    if (idx >= PS.BROKERS.length) {
      opts.onFail('Kein Server erreichbar – neuer Versuch …');
      idx = 0;
      setTimeout(tryNext, 4000);
      return;
    }
    var b = PS.BROKERS[idx++];
    var client;
    try { client = new Paho.Client(b.host, b.port, b.path, 'tvps-' + PS.randomCode(10)); }
    catch (e) { tryNext(); return; }

    client.onMessageArrived = function (msg) {
      var data;
      try { data = JSON.parse(msg.payloadString); } catch (e) { return; }
      opts.onMessage(msg.destinationName, data);
    };
    client.onConnectionLost = function (resp) {
      if (client !== current) { return; }
      if (resp.errorCode !== 0) {
        opts.onFail('Verbindung verloren – verbinde neu …');
        idx = 0;
        setTimeout(tryNext, 1500);
      }
    };
    client.connect({
      useSSL: true,
      timeout: 8,
      keepAliveInterval: 20,
      onSuccess: function () {
        if (current && current !== client) { try { current.disconnect(); } catch (e) {} }
        current = client;
        connecting = false;
        for (var i = 0; i < opts.subscribe.length; i++) { client.subscribe(opts.subscribe[i]); }
        var send = function (topic, obj) {
          try {
            var m = new Paho.Message(JSON.stringify(obj));
            m.destinationName = topic;
            client.send(m);
          } catch (e) {}
        };
        opts.onReady(send, b.host);
      },
      onFailure: function () { tryNext(); }
    });
  }
  tryNext();
  return handle;
};

/* ---------- Zeichenfläche (Mal-und-Rate) ----------
   Ein Strich: { k: Nummer, c: Farbindex (-1 = Radierer), w: Stärke-Index, p: [x, y, x, y, ...] }
   Koordinaten 0..1000, unabhängig von der Bildschirmgröße. */
PS.MAL_COLORS = ['#111111', '#e53935', '#1e66f5', '#2e9e44', '#fbc02d', '#fb8c00', '#8d5524', '#8e44ad'];
PS.MAL_BG = '#ffffff';

/* Hintergrundfarbe je Spiel (Look „Comic-Knall“): gelb = Menü/Schätz-Duell, blau = Mal-und-Rate,
   pink = Trinkspiel, grün = Bluff-Quiz, lila = Wie gut kennst du, braun = Heißer Scheiß, türkis = Pub-Quiz, orange = Spieleabend-Zwischenstand und Siegerehrung */
PS.themeFor = function (phase, mode) {
  phase = phase || '';
  if (phase.indexOf('a-') === 0) { return 'orange'; }
  if (phase.indexOf('b-') === 0 || (phase === 'final' && mode === 'bluff')) { return 'gruen'; }
  if (phase.indexOf('k-') === 0 || (phase === 'final' && mode === 'kennst')) { return 'lila'; }
  if (phase.indexOf('m-') === 0 || (phase === 'final' && mode === 'malen')) { return 'blau'; }
  if (phase.indexOf('h-') === 0 || (phase === 'final' && mode === 'scheiss')) { return 'braun'; }
  if (phase.indexOf('p-') === 0 || (phase === 'final' && mode === 'pub')) { return 'tuerkis'; }
  if (phase.indexOf('w-') === 0 || (phase === 'final' && mode === 'werwuerde')) { return 'pink'; }
  return 'gelb';
};
PS.setTheme = function (side, phase, mode) {
  var cls = side + '-body th-' + PS.themeFor(phase, mode);
  if (document.body.className !== cls) { document.body.className = cls; }
  document.body.style.background = '';
};
/* ---------- Bluff-Quiz: Antworten vergleichen ----------
   Groß/Klein, Leerzeichen, Satzzeichen und kleine Tippfehler zählen nicht. */
PS.normText = function (s) {
  s = String(s || '').toLowerCase();
  s = s.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
       .replace(/[áàâ]/g, 'a').replace(/[éèê]/g, 'e').replace(/[óòôō]/g, 'o').replace(/[úùû]/g, 'u').replace(/[íìî]/g, 'i');
  return s.replace(/[^a-z0-9]/g, '');
};
PS.editDist = function (a, b) {
  var prev = [], cur, i, j;
  for (j = 0; j <= b.length; j++) { prev.push(j); }
  for (i = 1; i <= a.length; i++) {
    cur = [i];
    for (j = 1; j <= b.length; j++) {
      cur.push(Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1)));
    }
    prev = cur;
  }
  return prev[b.length];
};
// Erlaubte Tippfehler je nach Länge: kurze Wörter müssen genau stimmen (sonst wäre „Kopf“ = „Topf“)
PS.sameAnswer = function (x, y) {
  var a = PS.normText(x), b = PS.normText(y);
  if (!a || !b) { return false; }
  if (a === b) { return true; }
  var n = Math.min(a.length, b.length);
  var tol = n <= 5 ? 0 : (n <= 9 ? 1 : (n <= 15 ? 2 : 3));
  if (Math.abs(a.length - b.length) > tol) { return false; }
  return PS.editDist(a, b) <= tol;
};

PS.MAL_WIDTHS = [0.008, 0.022, 0.06];   // dünn, dick, Radierer (Anteil der Breite)

PS.board = function (canvas) {
  var ctx = canvas.getContext('2d');
  function style(s) {
    var col = s.c < 0 ? PS.MAL_BG : (PS.MAL_COLORS[s.c] || '#111111');
    ctx.strokeStyle = col; ctx.fillStyle = col;
    ctx.lineWidth = Math.max(1, (PS.MAL_WIDTHS[s.w] || PS.MAL_WIDTHS[0]) * canvas.width);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  }
  function X(v) { return v / 1000 * canvas.width; }
  function Y(v) { return v / 1000 * canvas.height; }
  var b = {
    clear: function () { ctx.fillStyle = PS.MAL_BG; ctx.fillRect(0, 0, canvas.width, canvas.height); },
    // Zeichnet einen Strich ab Punkt Nr. "from" (0 = ganzer Strich)
    stroke: function (s, from) {
      var p = s.p, n = p.length / 2;
      if (n < 1) { return; }
      style(s);
      if (n === 1) {
        ctx.beginPath(); ctx.arc(X(p[0]), Y(p[1]), ctx.lineWidth / 2, 0, Math.PI * 2); ctx.fill();
        return;
      }
      var i0 = Math.max(0, (from || 0) - 1);
      ctx.beginPath();
      ctx.moveTo(X(p[2 * i0]), Y(p[2 * i0 + 1]));
      for (var i = i0 + 1; i < n; i++) { ctx.lineTo(X(p[2 * i]), Y(p[2 * i + 1])); }
      ctx.stroke();
    },
    redraw: function (strokes) {
      b.clear();
      for (var i = 0; i < strokes.length; i++) { b.stroke(strokes[i], 0); }
    }
  };
  return b;
};

/* ---------- Spieler-Avatare (Grafiken: Twemoji, CC-BY 4.0) ---------- */
PS.AVATARS = [
  { c: '1f346', n: 'Aubergine' }, { c: '1f437', n: 'Schweinchen' }, { c: '1f42e', n: 'Kuh' },
  { c: '1f98a', n: 'Fuchs' },     { c: '1f9a5', n: 'Faultier' },    { c: '1f355', n: 'Pizza' },
  { c: '1f680', n: 'Rakete' },    { c: '1f951', n: 'Avocado' },     { c: '1f984', n: 'Einhorn' },
  { c: '1f335', n: 'Kaktus' },    { c: '1f419', n: 'Krake' },       { c: '1f32d', n: 'Hotdog' },
  { c: '1f427', n: 'Pinguin' },   { c: '1f34c', n: 'Banane' },      { c: '1f438', n: 'Frosch' },
  { c: '1f648', n: 'Affe' },      { c: '1f968', n: 'Brezel' },      { c: '1f37a', n: 'Bier' },
  { c: '1f47b', n: 'Geist' },     { c: '1f47d', n: 'Alien' },       { c: '1f996', n: 'Dino' },
  { c: '1f988', n: 'Hai' },       { c: '1f999', n: 'Lama' },        { c: '1f369', n: 'Donut' }
];
PS.AV_COLORS = ['#5b6cff', '#ff7a59', '#2bb673', '#e0457b', '#f2b134', '#3fb7d9', '#9b5de5', '#8bc34a'];
PS.AV_URL = 'https://cdn.jsdelivr.net/gh/jdecked/twemoji@15.1.0/assets/svg/';

PS.avatarIndex = function (code) {
  for (var i = 0; i < PS.AVATARS.length; i++) { if (PS.AVATARS[i].c === code) { return i; } }
  return -1;
};

/* HTML für einen runden Avatar. Fällt das Bild aus, erscheint der Anfangsbuchstabe des Namens. */
PS.avatarHtml = function (code, name, cls) {
  var i = PS.avatarIndex(code);
  var color = PS.AV_COLORS[(i < 0 ? 0 : i) % PS.AV_COLORS.length];
  var letter = String(name || '?').charAt(0).toUpperCase();
  if (!/^[A-Z0-9ÄÖÜ]$/.test(letter)) { letter = '?'; }
  var img = i < 0 ? '' :
    '<img src="' + PS.AV_URL + code + '.svg" alt="" onerror="this.parentNode.innerHTML=\'' + letter + '\'">';
  return '<span class="av ' + (cls || '') + '" style="background:' + color + '">' + (img || letter) + '</span>';
};
