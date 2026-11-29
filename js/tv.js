/* TV-Seite: Lobby, Modus-Menü, Spielleitung. */

PS.MODES = [
  { id: 'schaetzen', name: 'Schätz-Duell', desc: 'Wer schätzt am nächsten dran?', ready: true, def: 7,
    rounds: [{ n: 5, l: 'Kurz', s: '5 Fragen' }, { n: 7, l: 'Normal', s: '7 Fragen' }, { n: 10, l: 'Lang', s: '10 Fragen' }] },
  { id: 'bluff',     name: 'Bluff-Quiz',   desc: 'Erfinde Antworten, finde die echte.', ready: false },
  { id: 'musik',     name: 'Musik-Raten',  desc: 'Erkenne den Song.', ready: false },
  // n = 0 heißt: jeder malt einmal
  { id: 'malen',     name: 'Mal-und-Rate', desc: 'Einer malt am Handy, alle raten laut.', ready: true, def: 6,
    rounds: [{ n: 4, l: 'Kurz', s: '4 Züge' }, { n: 6, l: 'Normal', s: '6 Züge' }, { n: 0, l: 'Lang', s: 'Jeder 1×' }] },
  // Trinkspiel, läuft endlos bis „Spiel beenden“
  { id: 'werwuerde', name: 'Wer würde am ehesten …?', short: 'Wer würde …?', desc: 'Trinkspiel: Alle stimmen ab, wer am ehesten …', ready: true, def: 0,
    rounds: [{ n: 0, l: 'Endlos', s: 'bis Spielende' }] }
];
PS.modeById = function (id) {
  for (var i = 0; i < PS.MODES.length; i++) { if (PS.MODES[i].id === id) { return PS.MODES[i]; } }
  return PS.MODES[0];
};
PS.readyModes = function () {
  var r = [];
  for (var i = 0; i < PS.MODES.length; i++) { if (PS.MODES[i].ready) { r.push(PS.MODES[i]); } }
  return r;
};

PS.startTV = function () {
  var $ = PS.$;
  $('tv').className = 'tv';

  var SECONDS = 25;          // Schätz-Duell: Zeit pro Frage
  var DRAW_SECONDS = 120;    // Mal-und-Rate: Zeit pro Zeichnung
  var VOTE_SECONDS = 20;     // Wer würde am ehesten: Zeit zum Abstimmen
  var room = PS.store.get('ps_tv_room');
  if (!room) { room = PS.randomCode(8); PS.store.set('ps_tv_room', room); }
  var base = window.location.href.split('?')[0].split('#')[0];
  var phoneUrl = base + '?room=' + room;
  var T = PS.PREFIX + room;

  var players = {};   // id -> { id, name, score }
  var order = [];     // Beitrittsreihenfolge, erster = Spielleiter
  var send = null;
  var connected = false;

  var savedMode = PS.store.getLocal('ps_mode');
  var state = { phase: 'lobby', mode: (savedMode && PS.modeById(savedMode).id === savedMode && PS.modeById(savedMode).ready) ? savedMode : 'schaetzen', roundsBy: {} };
  for (var mi = 0; mi < PS.MODES.length; mi++) { if (PS.MODES[mi].ready) { state.roundsBy[PS.MODES[mi].id] = PS.MODES[mi].def; } }
  var game = null;
  var tick = null;
  var board = PS.board($('tv-m-canvas'));

  // ---------- Hilfen ----------
  function av(p, cls) { return PS.avatarHtml(p.avatar, p.name, cls); }
  function avatarTaken(code, exceptId) {
    for (var k in players) {
      if (players.hasOwnProperty(k) && k !== exceptId && players[k].avatar === code) { return true; }
    }
    return false;
  }
  function freeAvatar(wish, exceptId) {
    if (wish && PS.avatarIndex(wish) >= 0 && !avatarTaken(wish, exceptId)) { return wish; }
    var start = Math.floor(Math.random() * PS.AVATARS.length);
    for (var i = 0; i < PS.AVATARS.length; i++) {
      var c = PS.AVATARS[(start + i) % PS.AVATARS.length].c;
      if (!avatarTaken(c, exceptId)) { return c; }
    }
    return PS.AVATARS[0].c;
  }

  function hostId() { return order.length ? order[0] : null; }
  function playerList() {
    var arr = [];
    for (var i = 0; i < order.length; i++) { arr.push(players[order[i]]); }
    return arr;
  }
  function ranking() {
    return playerList().slice().sort(function (a, b) { return b.score - a.score; });
  }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function isMalen() { return game && game.mode === 'malen'; }
  function isWer() { return game && game.mode === 'werwuerde'; }
  function curRounds() { return state.roundsBy[state.mode]; }

  // ---------- Status an alle Handys ----------
  function broadcast() {
    if (!send) { return; }
    if (suspense) { return; }   // Ergebnis erst nach dem Trommelwirbel verraten
    var msg = {
      type: 'state', phase: state.phase, mode: game ? game.mode : state.mode, hostId: hostId(),
      players: playerList(), rounds: curRounds()
    };
    if (game && game.mode === 'schaetzen') {
      msg.round = game.idx + 1;
      msg.total = game.questions.length;
      if (state.phase === 'question') {
        var q = game.questions[game.idx];
        msg.q = { text: q.q, unit: q.unit };
        msg.endsIn = Math.max(0, game.endAt - Date.now());
        msg.answered = Object.keys(game.answers);
      }
      if (state.phase === 'reveal') { msg.reveal = game.reveal; }
    }
    if (isMalen()) {
      msg.round = game.turn;
      msg.total = game.total;
      msg.drawerId = game.drawerId;
      if (state.phase === 'm-draw') { msg.endsIn = Math.max(0, game.endAt - Date.now()); }
      if (state.phase === 'm-reveal') { msg.reveal = game.reveal; }
    }
    if (isWer()) {
      msg.round = game.n;
      if (state.phase === 'w-vote') {
        msg.q = { text: game.q };
        msg.endsIn = Math.max(0, game.endAt - Date.now());
        msg.answered = Object.keys(game.votes);   // nur WER schon abgestimmt hat, nicht für wen
      }
      if (state.phase === 'w-reveal') { msg.reveal = game.reveal; }
    }
    send(T + '/all', msg);
    sendSecret();
  }

  // Den Begriff bekommt nur das Handy des Zeichners
  function sendSecret() {
    if (!send || !isMalen() || !game.drawerId) { return; }
    var to = T + '/p/' + game.drawerId;
    if (state.phase === 'm-choose') { send(to, { type: 'secret', turn: game.turn, options: game.options }); }
    if (state.phase === 'm-draw') { send(to, { type: 'secret', turn: game.turn, word: game.word }); }
  }

  // ---------- Spielablauf ----------
  function startGame() {
    if (order.length === 0) { flash('Erst muss mindestens ein Handy beitreten.'); return; }
    if (state.mode === 'malen') { startMalen(); return; }
    if (state.mode === 'werwuerde') { startWer(); return; }
    for (var i = 0; i < order.length; i++) { players[order[i]].score = 0; }
    game = { mode: 'schaetzen', questions: shuffle(SCHAETZFRAGEN).slice(0, curRounds()), idx: 0, answers: {}, endAt: 0, reveal: null };
    nextQuestion();
  }

  function nextQuestion() {
    if (game.idx >= game.questions.length) { goFinal(); return; }
    game.answers = {};
    game.reveal = null;
    game.endAt = Date.now() + SECONDS * 1000;
    state.phase = 'question';
    startTick(function () { reveal(true); });
    update();
  }

  function onAnswer(id, round, value) {
    if (state.phase !== 'question' || !game || round !== game.idx + 1) { return; }
    if (!players[id] || typeof value !== 'number' || isNaN(value)) { return; }
    if (!game.answers.hasOwnProperty(id)) { PS.sound.answer(); }
    game.answers[id] = value;
    if (Object.keys(game.answers).length >= order.length) { reveal(false); }
    else { update(); }
  }

  // Auflösung mit Spannung: erst Trommelwirbel (bei Zeitende vorher Gong), dann Ergebnis
  var suspense = false, suspenseTimer = null;
  function reveal(timeUp) {
    if (state.phase !== 'question') { return; }
    stopTick();
    var q = game.questions[game.idx];
    var res = [];
    for (var id in game.answers) {
      if (game.answers.hasOwnProperty(id) && players[id]) {
        res.push({ id: id, name: players[id].name, value: game.answers[id],
                   dist: Math.abs(game.answers[id] - q.a), points: 0 });
      }
    }
    res.sort(function (a, b) { return a.dist - b.dist; });
    // 3/2/1 Punkte für die drei besten Abstände (Gleichstand = gleiche Punkte), Volltreffer +2
    var group = -1, lastDist = null;
    for (var i = 0; i < res.length; i++) {
      if (res[i].dist !== lastDist) { group++; lastDist = res[i].dist; }
      res[i].points = group < 3 ? 3 - group : 0;
      if (res[i].dist === 0) { res[i].points += 2; res[i].exact = true; }
      players[res[i].id].score += res[i].points;
    }
    game.reveal = { answer: q.a, unit: q.unit, question: q.q, results: res };
    state.phase = 'reveal';
    suspense = true;
    render();
    var hasExact = false;
    for (var k = 0; k < res.length; k++) { if (res[k].exact) { hasExact = true; } }
    var delay = 0;
    if (timeUp) { PS.sound.gong(); delay = 0.9; }
    setTimeout(function () { PS.sound.drumroll(1.8); }, delay * 1000);
    suspenseTimer = setTimeout(function () {
      suspense = false;
      update();
      if (hasExact) { PS.sound.fanfare(); }
    }, (delay + 2.0) * 1000);
  }

  // ---------- Mal-und-Rate ----------
  function startMalen() {
    if (order.length < 2) { flash('Für Mal-und-Rate braucht es mindestens 2 Spieler.'); return; }
    for (var i = 0; i < order.length; i++) { players[order[i]].score = 0; }
    game = { mode: 'malen', turn: 0, total: curRounds() || order.length, words: shuffle(MALBEGRIFFE), wi: 0,
             drawerId: null, options: [], word: null, endAt: 0, strokes: [], seq: 0, reveal: null, lastSyncAsk: 0 };
    nextTurn();
  }

  function takeWord() {
    if (game.wi >= game.words.length) { game.words = shuffle(MALBEGRIFFE); game.wi = 0; }
    return game.words[game.wi++];
  }

  function nextTurn() {
    stopTick();
    if (game.turn >= game.total) { goFinal(); return; }
    game.turn++;
    game.drawerId = order[(game.turn - 1) % order.length];
    game.options = [];
    while (game.options.length < 3) {
      var w = takeWord();
      if (game.options.indexOf(w) < 0) { game.options.push(w); }
    }
    game.word = null; game.strokes = []; game.seq = 0; game.reveal = null;
    state.phase = 'm-choose';
    update();
  }

  function chooseWord(idx) {
    if (state.phase !== 'm-choose') { return; }
    if (!(idx >= 0 && idx < game.options.length)) { idx = Math.floor(Math.random() * game.options.length); }
    game.word = game.options[idx];
    game.strokes = []; game.seq = 0;
    game.endAt = Date.now() + DRAW_SECONDS * 1000;
    state.phase = 'm-draw';
    startTick(function () { endTurn(null, true); });
    PS.sound.join();
    update();
  }

  // winnerId = wer es erraten hat (null = keiner)
  function endTurn(winnerId, timeUp) {
    if (state.phase !== 'm-draw') { return; }
    stopTick();
    var d = players[game.drawerId];
    var w = (winnerId && winnerId !== game.drawerId) ? players[winnerId] : null;
    if (w) { w.score += 2; if (d) { d.score += 1; } }
    game.reveal = { word: game.word, winnerId: w ? w.id : null, winnerName: w ? w.name : '',
                    drawerId: game.drawerId, drawerName: d ? d.name : '', timeUp: !!timeUp };
    state.phase = 'm-reveal';
    if (w) { PS.sound.fanfare(); } else { PS.sound.gong(); }
    update();
  }

  // Striche vom Handy des Zeichners
  function onDraw(data) {
    if (!isMalen() || state.phase !== 'm-draw' || data.id !== game.drawerId || data.turn !== game.turn) { return; }
    if (data.seq <= game.seq) { return; }                 // doppelt
    if (data.seq !== game.seq + 1) { askSync(); return; } // etwas fehlt → alles neu anfordern
    game.seq = data.seq;
    var ops = data.ops || [], full = false;
    for (var i = 0; i < ops.length; i++) {
      var o = ops[i];
      if (o[0] === 's') {
        var s = { k: o[1], c: o[2], w: o[3], p: [o[4], o[5]] };
        game.strokes.push(s);
        if (!full) { board.stroke(s, 0); }
      } else if (o[0] === 'p') {
        var st = findStroke(o[1]);
        if (!st) { continue; }
        var from = st.p.length / 2;
        for (var j = 2; j + 1 < o.length; j += 2) { st.p.push(o[j], o[j + 1]); }
        if (!full) { board.stroke(st, from); }
      } else if (o[0] === 'u') {
        for (var u = game.strokes.length - 1; u >= 0; u--) {
          if (game.strokes[u].k === o[1]) { game.strokes.splice(u, 1); break; }
        }
        full = true;
      } else if (o[0] === 'c') {
        game.strokes = []; full = true;
      }
    }
    if (full) { board.redraw(game.strokes); }
  }
  function findStroke(k) {
    for (var i = game.strokes.length - 1; i >= 0; i--) { if (game.strokes[i].k === k) { return game.strokes[i]; } }
    return null;
  }
  function askSync() {
    if (Date.now() - game.lastSyncAsk < 1000) { return; }
    game.lastSyncAsk = Date.now();
    send(T + '/p/' + game.drawerId, { type: 'needsync', turn: game.turn });
  }
  function onDrawSync(data) {
    if (!isMalen() || state.phase !== 'm-draw' || data.id !== game.drawerId || data.turn !== game.turn) { return; }
    if (!data.strokes || data.seq < game.seq) { return; }
    game.strokes = data.strokes; game.seq = data.seq;
    board.redraw(game.strokes);
  }

  // ---------- Wer würde am ehesten …? (Trinkspiel) ----------
  // score = wie oft jemand trinken musste (Strichliste)
  function startWer() {
    if (order.length < 2) { flash('Für dieses Spiel braucht es mindestens 2 Spieler.'); return; }
    for (var i = 0; i < order.length; i++) { players[order[i]].score = 0; }
    game = { mode: 'werwuerde', list: shuffle(WERWUERDE), qi: 0, n: 0, q: '', votes: {}, endAt: 0, reveal: null };
    state.phase = 'w-intro';
    update();
  }

  function werNext() {
    if (game.qi >= game.list.length) { game.list = shuffle(WERWUERDE); game.qi = 0; }  // alle durch → neu mischen
    game.q = game.list[game.qi++];
    game.n++;
    game.votes = {};
    game.reveal = null;
    game.endAt = Date.now() + VOTE_SECONDS * 1000;
    state.phase = 'w-vote';
    startTick(function () { werReveal(true); });
    update();
  }

  function onVote(id, round, target) {
    if (state.phase !== 'w-vote' || !isWer() || round !== game.n) { return; }
    if (!players[id] || !players[target]) { return; }
    if (!game.votes.hasOwnProperty(id)) { PS.sound.answer(); }
    game.votes[id] = target;   // Umentscheiden ist erlaubt, solange abgestimmt wird
    if (Object.keys(game.votes).length >= order.length) { werReveal(false); }
    else { update(); }
  }

  function werReveal(timeUp) {
    if (state.phase !== 'w-vote') { return; }
    stopTick();
    var count = {}, max = 0, id;
    for (id in game.votes) {
      if (game.votes.hasOwnProperty(id) && players[id] && players[game.votes[id]]) {
        var t = game.votes[id];
        count[t] = (count[t] || 0) + 1;
        if (count[t] > max) { max = count[t]; }
      }
    }
    var rows = [], drinkers = [], lazy = [];
    for (var i = 0; i < order.length; i++) {
      var p = players[order[i]], from = [];
      for (id in game.votes) {
        if (game.votes.hasOwnProperty(id) && game.votes[id] === p.id && players[id]) { from.push(id); }
      }
      var top = max > 0 && from.length === max;
      if (top) { drinkers.push(p.id); }
      if (!game.votes.hasOwnProperty(p.id)) { lazy.push(p.id); }
      rows.push({ id: p.id, votes: from, top: top });
    }
    rows.sort(function (a, b) { return b.votes.length - a.votes.length; });
    // Strichliste: jeder, der trinken muss, bekommt einen Strich (auch doppelt erwischt = 1 Strich)
    var all = drinkers.slice();
    for (var l = 0; l < lazy.length; l++) { if (all.indexOf(lazy[l]) < 0) { all.push(lazy[l]); } }
    for (var k = 0; k < all.length; k++) { players[all[k]].score += 1; }
    game.reveal = { question: game.q, rows: rows, drinkers: drinkers, lazy: lazy, max: max };
    state.phase = 'w-reveal';
    suspense = true;
    render();
    var delay = 0;
    if (timeUp) { PS.sound.gong(); delay = 0.9; }
    setTimeout(function () { PS.sound.drumroll(1.8); }, delay * 1000);
    suspenseTimer = setTimeout(function () {
      suspense = false;
      update();
      PS.sound.fanfare();
    }, (delay + 2.0) * 1000);
  }

  // ---------- Gemeinsam ----------
  function goFinal() {
    stopTick();
    clearTimeout(suspenseTimer); suspense = false;
    state.phase = 'final';
    update();
    PS.sound.winner();
  }

  function advance() {
    if (suspense) { return; }
    var ph = state.phase;
    if (ph === 'lobby') { startGame(); }
    else if (ph === 'question') { reveal(false); }
    else if (ph === 'reveal') { game.idx++; nextQuestion(); }
    else if (ph === 'm-choose') { chooseWord(-1); }        // Zufallsbegriff
    else if (ph === 'm-draw') { endTurn(null, false); }     // Zug beenden, keiner hatte es
    else if (ph === 'm-reveal') { nextTurn(); }
    else if (ph === 'w-intro') { werNext(); }
    else if (ph === 'w-vote') { werReveal(false); }
    else if (ph === 'w-reveal') { werNext(); }
    else if (ph === 'final') { game = null; state.phase = 'lobby'; update(); }
  }

  // Jederzeit zum Endstand springen (zählt nur die bisher vergebenen Punkte)
  function endGame() {
    var ph = state.phase;
    if (ph === 'lobby' || ph === 'final') { return; }
    if (ph === 'w-intro') { toLobby(); return; }
    goFinal();
  }

  function toLobby() { stopTick(); clearTimeout(suspenseTimer); suspense = false; game = null; state.phase = 'lobby'; update(); }

  function setMode(id) {
    var m = PS.modeById(id);
    if (state.phase !== 'lobby' || m.id !== id || !m.ready) { return; }
    state.mode = id;
    PS.store.setLocal('ps_mode', id);
    update();
  }
  function stepMode(dir) {
    var r = PS.readyModes(), i = 0;
    for (var k = 0; k < r.length; k++) { if (r[k].id === state.mode) { i = k; } }
    setMode(r[(i + dir + r.length) % r.length].id);
  }

  function startTick(onTimeUp) {
    stopTick();
    var lastSec = null;
    tick = setInterval(function () {
      if (!game) { return; }
      if (Date.now() >= game.endAt) { stopTick(); onTimeUp(); return; }
      renderCountdown();
      var sec = Math.ceil((game.endAt - Date.now()) / 1000);
      if (sec !== lastSec && sec <= 5) { PS.sound.tick(sec <= 3); }
      lastSec = sec;
    }, 100);
  }
  function stopTick() { if (tick) { clearInterval(tick); tick = null; } }

  // ---------- Darstellung ----------
  var flashTimer = null;
  function flash(text) {
    $('tv-flash').textContent = text;
    $('tv-flash').className = 'flash';
    clearTimeout(flashTimer);
    flashTimer = setTimeout(function () { $('tv-flash').className = 'flash hidden'; }, 3000);
  }

  function update() { render(); broadcast(); }

  function render() {
    var ph = state.phase;
    var screen = (ph.indexOf('m-') === 0) ? 'malen' : ph;
    if (ph.indexOf('w-') === 0) { screen = 'w' + ph.slice(2); }   // w-vote → wvote
    var screens = ['lobby', 'question', 'reveal', 'final', 'malen', 'wintro', 'wvote', 'wreveal'];
    for (var i = 0; i < screens.length; i++) {
      $('tv-' + screens[i]).className = (screen === screens[i]) ? 'screen' : 'screen hidden';
    }
    if (ph === 'lobby') { renderLobby(); }
    if (ph === 'question') { renderQuestion(); }
    if (ph === 'reveal') { renderReveal(); }
    if (ph === 'final') { renderFinal(); }
    if (screen === 'malen') { renderMalen(); }
    if (ph === 'w-vote') { renderWerVote(); }
    if (ph === 'w-reveal') { renderWerReveal(); }
  }

  function renderLobby() {
    var html = '';
    for (var i = 0; i < PS.MODES.length; i++) {
      var m = PS.MODES[i];
      html += '<div class="mode' + (m.id === state.mode ? ' selected' : '') + (m.ready ? '' : ' soon') + '" data-mode="' + m.id + '">' +
              '<div class="mode-name">' + PS.esc(m.short || m.name) + '</div>' +
              '<div class="mode-desc">' + (m.ready ? PS.esc(m.desc) : 'kommt bald') + '</div></div>';
    }
    $('tv-modes').innerHTML = html;
    var tiles = $('tv-modes').querySelectorAll('.mode');
    for (var t = 0; t < tiles.length; t++) {
      tiles[t].onclick = function () { setMode(this.getAttribute('data-mode')); };
    }

    var pl = playerList();
    if (!pl.length) {
      $('tv-players').innerHTML = '<div class="muted">Noch niemand da. QR-Code scannen!</div>';
    } else {
      var p = '';
      for (var j = 0; j < pl.length; j++) {
        p += '<span class="chip">' + av(pl[j]) + PS.esc(pl[j].name) + (j === 0 ? ' ★' : '') + '</span>';
      }
      $('tv-players').innerHTML = p;
    }
    $('tv-conn').textContent = connected ? '' : 'Verbinde mit dem Server …';
    var n = curRounds();
    if (state.mode === 'werwuerde') {
      $('tv-settings').textContent = 'Trinkspiel · endlos · ' + VOTE_SECONDS + ' Sekunden zum Abstimmen · ab 18';
    } else if (state.mode === 'malen') {
      $('tv-settings').textContent = PS.modeById('malen').name + ': ' + (n ? n + ' Züge' : 'Jeder malt einmal') +
        ' · ' + DRAW_SECONDS + ' Sekunden pro Zeichnung';
    } else {
      $('tv-settings').textContent = PS.modeById('schaetzen').name + ': ' + n + ' Fragen · ' + SECONDS + ' Sekunden pro Frage';
    }
  }

  function renderQuestion() {
    var q = game.questions[game.idx];
    $('tv-q-round').textContent = 'Frage ' + (game.idx + 1) + ' von ' + game.questions.length;
    $('tv-q-text').textContent = q.q;
    $('tv-q-unit').textContent = q.unit ? 'Antwort in ' + q.unit : '';
    var pl = playerList(), html = '';
    for (var i = 0; i < pl.length; i++) {
      var done = game.answers.hasOwnProperty(pl[i].id);
      html += '<span class="chip' + (done ? ' done' : '') + '">' + av(pl[i]) + PS.esc(pl[i].name) + (done ? ' ✔' : '') + '</span>';
    }
    $('tv-q-players').innerHTML = html;
    renderCountdown();
  }

  function renderCountdown() {
    var left = Math.max(0, game.endAt - Date.now());
    if (isWer()) {
      $('tv-w-time').textContent = Math.ceil(left / 1000);
      $('tv-w-bar').style.width = (left / (VOTE_SECONDS * 1000) * 100) + '%';
      return;
    }
    if (isMalen()) {
      $('tv-m-time').textContent = Math.ceil(left / 1000);
      $('tv-m-bar').style.width = (left / (DRAW_SECONDS * 1000) * 100) + '%';
      return;
    }
    $('tv-q-time').textContent = Math.ceil(left / 1000);
    $('tv-q-bar').style.width = (left / (SECONDS * 1000) * 100) + '%';
  }

  function renderReveal() {
    var r = game.reveal;
    $('tv-reveal').className = suspense ? 'screen suspense' : 'screen';
    if (suspense) {
      $('tv-r-round').textContent = 'Frage ' + (game.idx + 1) + ' von ' + game.questions.length;
      $('tv-r-question').textContent = r.question;
      $('tv-r-answer').textContent = '?';
      return;
    }
    $('tv-r-round').textContent = 'Frage ' + (game.idx + 1) + ' von ' + game.questions.length;
    $('tv-r-question').textContent = r.question;
    $('tv-r-answer').textContent = PS.fmt(r.answer) + (r.unit ? ' ' + r.unit : '');
    var html = '';
    if (!r.results.length) { html = '<div class="muted">Niemand hat geantwortet.</div>'; }
    for (var i = 0; i < r.results.length; i++) {
      var x = r.results[i];
      html += '<div class="row' + (x.points > 0 ? ' win' : '') + '">' +
              '<span class="r-name">' + (players[x.id] ? av(players[x.id], 'small') : '') + PS.esc(x.name) + '</span>' +
              '<span class="r-val">' + PS.fmt(x.value) + '</span>' +
              '<span class="r-pts">' + (x.exact ? 'Volltreffer! ' : '') + (x.points ? '+' + x.points : '') + '</span></div>';
    }
    $('tv-r-results').innerHTML = html;
    $('tv-r-score').innerHTML = scoreHtml();
    var last = game.idx + 1 >= game.questions.length;
    $('tv-r-next').textContent = last ? 'Zum Endstand' : 'Nächste Frage';
    $('tv-r-end').className = last ? 'hidden' : '';
  }

  function renderMalen() {
    var ph = state.phase, d = players[game.drawerId];
    var dName = d ? d.name : (game.reveal ? game.reveal.drawerName : '');
    $('tv-m-round').textContent = 'Zug ' + game.turn + ' von ' + game.total;
    $('tv-m-drawer').innerHTML = (d ? av(d) : '') + '<b>' + PS.esc(dName) + '</b> ' +
      (ph === 'm-choose' ? 'sucht aus …' : (ph === 'm-draw' ? 'malt' : 'hat gemalt'));
    $('tv-m-live').className = ph === 'm-draw' ? '' : 'hidden';
    $('tv-m-result').className = ph === 'm-reveal' ? 'm-result' : 'hidden';

    if (ph === 'm-choose') {
      board.clear();
      $('tv-m-overlay').className = 'm-overlay';
      $('tv-m-overlay').innerHTML = (d ? av(d, 'big') + '<br>' : '') + PS.esc(dName) + ' sucht sich einen Begriff aus …';
      $('tv-m-next').textContent = 'Zufälliger Begriff';
    } else {
      $('tv-m-overlay').className = 'm-overlay hidden';
      board.redraw(game.strokes);
    }
    if (ph === 'm-draw') {
      $('tv-m-next').textContent = 'Zug beenden';
      renderCountdown();
    }
    if (ph === 'm-reveal') {
      var r = game.reveal, txt;
      if (r.winnerId) {
        var w = players[r.winnerId];
        txt = (w ? av(w) : '') + '<b>' + PS.esc(r.winnerName) + '</b> hat’s erraten!' +
              '<div class="m-pts">+2 ' + PS.esc(r.winnerName) + ' · +1 ' + PS.esc(r.drawerName) + '</div>';
      } else {
        txt = r.timeUp ? 'Zeit abgelaufen – keiner hat’s erraten.' : 'Keiner hat’s erraten.';
      }
      $('tv-m-result').innerHTML = '<div class="answer-label">Gesucht war</div><div class="m-word">' + PS.esc(r.word) +
        '</div><div class="m-res-text">' + txt + '</div>';
      $('tv-m-next').textContent = game.turn >= game.total ? 'Zum Endstand' : 'Nächster Zug';
    }
    $('tv-m-end').className = (ph === 'm-reveal' && game.turn >= game.total) ? 'hidden' : '';
    $('tv-m-score').innerHTML = scoreHtml();
  }

  function renderWerVote() {
    $('tv-w-round').textContent = 'Frage ' + game.n;
    $('tv-w-text').textContent = game.q;
    var pl = playerList(), html = '';
    for (var i = 0; i < pl.length; i++) {
      var done = game.votes.hasOwnProperty(pl[i].id);
      html += '<span class="chip' + (done ? ' done' : '') + '">' + av(pl[i]) + PS.esc(pl[i].name) + (done ? ' ✔' : '') + '</span>';
    }
    $('tv-w-players').innerHTML = html;
    renderCountdown();
  }

  function namesOf(ids) {
    var n = [];
    for (var i = 0; i < ids.length; i++) { if (players[ids[i]]) { n.push(PS.esc(players[ids[i]].name)); } }
    if (n.length < 2) { return n.join(''); }
    return n.slice(0, -1).join(', ') + ' und ' + n[n.length - 1];
  }

  function renderWerReveal() {
    var r = game.reveal;
    $('tv-wreveal').className = suspense ? 'screen suspense' : 'screen';
    $('tv-wr-round').textContent = 'Frage ' + game.n;
    $('tv-wr-question').textContent = 'Wer würde am ehesten ' + r.question;
    if (suspense) { $('tv-wr-drink').innerHTML = '<span class="w-q">?</span>'; return; }

    var d = '';
    if (r.drinkers.length) {
      var avs = '';
      for (var a = 0; a < r.drinkers.length; a++) { if (players[r.drinkers[a]]) { avs += av(players[r.drinkers[a]]); } }
      d = avs + ' ' + namesOf(r.drinkers) + (r.drinkers.length > 1 ? ' trinken!' : ' trinkt!') +
          ' <span class="w-sub">(' + r.max + (r.max === 1 ? ' Stimme' : ' Stimmen') + ')</span>';
    } else {
      d = 'Keiner hat abgestimmt';
    }
    if (r.lazy.length) {
      d += '<div class="w-lazy">Nicht abgestimmt – trinkt auch: ' + namesOf(r.lazy) + '</div>';
    }
    $('tv-wr-drink').innerHTML = d;

    var html = '';
    for (var i = 0; i < r.rows.length; i++) {
      var x = r.rows[i], p = players[x.id];
      if (!p) { continue; }
      var from = '';
      for (var j = 0; j < x.votes.length; j++) { if (players[x.votes[j]]) { from += av(players[x.votes[j]], 'small'); } }
      html += '<div class="row' + (x.top ? ' w-top' : '') + '"><span class="w-from">' + (from || '<span class="muted">–</span>') +
              '</span><span class="w-arrow">→</span><span class="r-name">' + av(p, 'small') + PS.esc(p.name) +
              '</span><span class="r-pts">' + x.votes.length + '</span></div>';
    }
    $('tv-wr-votes').innerHTML = html;
    $('tv-wr-score').innerHTML = scoreHtml();
  }

  function scoreHtml() {
    var rk = ranking(), html = '';
    for (var i = 0; i < rk.length; i++) {
      html += '<div class="row"><span class="r-name">' + (i + 1) + '. ' + av(rk[i], 'small') + PS.esc(rk[i].name) +
              '</span><span class="r-pts">' + rk[i].score + '</span></div>';
    }
    return html;
  }

  function renderFinal() {
    var rk = ranking();
    if (isWer()) {
      // Ehrung: wer am häufigsten trinken musste (bei Gleichstand alle)
      var top = [], best = rk.length ? rk[0].score : 0, avs = '';
      for (var i = 0; i < rk.length; i++) { if (rk[i].score === best) { top.push(rk[i].id); avs += av(rk[i], 'big'); } }
      $('tv-f-winner').innerHTML = (best > 0) ?
        '<div class="w-title">Größter Säufer</div>' + avs + '<br>' + namesOf(top) + ' <span class="w-sub">(' + best + '×)</span>' :
        'Keiner musste trinken';
      $('tv-f-score').innerHTML = scoreHtml();
      return;
    }
    $('tv-f-winner').innerHTML = rk.length ? av(rk[0], 'big') + '<br>' + PS.esc(rk[0].name) + ' gewinnt!' : 'Spiel beendet';
    $('tv-f-score').innerHTML = scoreHtml();
  }

  // ---------- Eingaben ----------
  function onMessage(topic, data) {
    if (!data || !data.id) { return; }
    if (data.type === 'draw') { onDraw(data); return; }
    if (data.type === 'drawsync') { onDrawSync(data); return; }
    if (data.type === 'join') {
      var name = String(data.name || 'Spieler').slice(0, 20);
      if (!players[data.id]) {
        // Gleicher Name schon da (z. B. Handy hat neu geladen)? Dann Platz und Punkte übernehmen.
        var oldId = null;
        for (var pid in players) {
          if (players.hasOwnProperty(pid) && players[pid].name.toLowerCase() === name.toLowerCase()) { oldId = pid; }
        }
        if (oldId) {
          var p = players[oldId];
          delete players[oldId];
          p.id = data.id;
          p.avatar = freeAvatar(data.avatar || p.avatar, data.id);
          players[data.id] = p;
          order[order.indexOf(oldId)] = data.id;
          if (game && game.answers && game.answers.hasOwnProperty(oldId)) {
            game.answers[data.id] = game.answers[oldId];
            delete game.answers[oldId];
          }
          if (isMalen() && game.drawerId === oldId) { game.drawerId = data.id; }
          if (isWer() && game.votes) {
            if (game.votes.hasOwnProperty(oldId)) { game.votes[data.id] = game.votes[oldId]; delete game.votes[oldId]; }
            for (var vk in game.votes) { if (game.votes.hasOwnProperty(vk) && game.votes[vk] === oldId) { game.votes[vk] = data.id; } }
          }
        } else {
          players[data.id] = { id: data.id, name: name, score: 0, avatar: freeAvatar(data.avatar, data.id) };
          order.push(data.id);
          PS.sound.join();
        }
      } else {
        players[data.id].name = name;
        if (data.avatar && data.avatar !== players[data.id].avatar) {
          players[data.id].avatar = freeAvatar(data.avatar, data.id);
        }
      }
      update();
    } else if (data.type === 'hello') {
      broadcast();   // neues Handy möchte wissen, welche Avatare schon vergeben sind
    } else if (data.type === 'vote') {
      onVote(data.id, data.round, data.target);
    } else if (data.type === 'answer') {
      onAnswer(data.id, data.round, data.value);
    } else if (data.type === 'choose') {
      if (isMalen() && data.id === game.drawerId && data.turn === game.turn) { chooseWord(data.idx); }
    } else if (data.type === 'guessed') {
      if (isMalen() && data.id === game.drawerId && data.turn === game.turn) { endTurn(data.who || null, false); }
    } else if (data.type === 'getstrokes') {
      if (isMalen() && data.id === game.drawerId && data.turn === game.turn) {
        send(T + '/p/' + data.id, { type: 'strokes', turn: game.turn, seq: game.seq, strokes: game.strokes });
      }
    } else if (data.type === 'control' && data.id === hostId()) {
      if (data.action === 'next') { advance(); }
      if (data.action === 'lobby') { toLobby(); }
      if (data.action === 'end') { endGame(); }
      if (data.action === 'mode') { setMode(data.n); }
      if (data.action === 'rounds' && state.phase === 'lobby') {
        var opts = PS.modeById(state.mode).rounds;
        for (var o = 0; o < opts.length; o++) {
          if (opts[o].n === data.n) { state.roundsBy[state.mode] = data.n; update(); }
        }
      }
    } else if (data.type === 'leave' && players[data.id]) {
      var wasDrawer = isMalen() && game.drawerId === data.id;
      delete players[data.id];
      order.splice(order.indexOf(data.id), 1);
      if (isWer() && game.votes) {
        delete game.votes[data.id];
        for (var vk2 in game.votes) { if (game.votes.hasOwnProperty(vk2) && game.votes[vk2] === data.id) { delete game.votes[vk2]; } }
      }
      if (state.phase === 'w-vote' && order.length && Object.keys(game.votes).length >= order.length) { werReveal(false); }
      else if (state.phase === 'question' && game && Object.keys(game.answers).length >= order.length && order.length) { reveal(false); }
      else if (wasDrawer && state.phase === 'm-choose') { game.turn--; nextTurn(); }
      else if (wasDrawer && state.phase === 'm-draw') { endTurn(null, false); }
      else { update(); }
    }
  }

  // Fernbedienung: OK = weiter, Zurück = Menü, ◀ ▶ = Spielmodus wählen
  document.addEventListener('keydown', function (e) {
    if (state.phase === 'lobby' && (e.keyCode === 37 || e.keyCode === 39)) { stepMode(e.keyCode === 39 ? 1 : -1); return; }
    if (e.target && e.target.tagName === 'BUTTON') { return; } // Klick erledigt das schon
    if (e.keyCode === 13) { e.preventDefault(); advance(); }
    if (e.keyCode === 10009 || e.keyCode === 8) { if (state.phase !== 'lobby') { e.preventDefault(); toLobby(); } }
  });

  var btns = document.querySelectorAll('[data-act]');
  for (var b = 0; b < btns.length; b++) {
    btns[b].onclick = function () {
      var act = this.getAttribute('data-act');
      if (act === 'mute') { this.blur(); } // sonst würde OK danach den Ton umschalten
      if (act === 'next') { advance(); }
      if (act === 'lobby') { toLobby(); }
      if (act === 'end') { endGame(); }
      if (act === 'mute') { PS.sound.toggle(); renderMute(); }
      if (act === 'full') {
        var el = document.documentElement;
        var fn = el.requestFullscreen || el.webkitRequestFullscreen;
        if (fn) { try { fn.call(el); } catch (e) {} }
      }
    };
  }

  function renderMute() { $('tv-mute').className = PS.sound.isMuted() ? 'mute off' : 'mute on'; }
  renderMute();
  document.addEventListener('click', function () { PS.sound.unlock(); });
  document.addEventListener('keydown', function () { PS.sound.unlock(); });

  // QR-Code
  $('tv-room').textContent = 'Raumcode: ' + room;
  if (typeof QRCode !== 'undefined') {
    new QRCode($('tv-qr'), { text: phoneUrl, width: 360, height: 360 });
  } else {
    $('tv-qr').textContent = phoneUrl;
  }

  render();

  PS.connect({
    subscribe: [T + '/tv'],
    onReady: function (s) { send = s; connected = true; update(); },
    onFail: function (txt) { connected = false; $('tv-conn').textContent = txt; },
    onMessage: onMessage
  });
};
