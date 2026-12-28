/* TV-Seite: Lobby, Modus-Menü, Spielleitung. */

// pts: true = Modus vergibt Punkte und kann im Spieleabend vorkommen
PS.MODES = [
  { id: 'schaetzen', name: 'Schätz-Duell', desc: 'Wer schätzt am nächsten dran?', ready: true, pts: true, def: 7,
    rounds: [{ n: 5, l: 'Kurz', s: '5 Fragen' }, { n: 7, l: 'Normal', s: '7 Fragen' }, { n: 10, l: 'Lang', s: '10 Fragen' }] },
  // x: true = nur im Einzelspiel wählbar (der Spieleabend nutzt nur Kurz/Normal/Lang)
  { id: 'bluff',     name: 'Bluff-Quiz',   desc: 'Erfinde Antworten, finde die echte.', ready: true, pts: true, def: 5, min: 3,
    rounds: [{ n: 3, l: 'Kurz', s: '3 Fragen' }, { n: 5, l: 'Normal', s: '5 Fragen' }, { n: 7, l: 'Lang', s: '7 Fragen' },
             { n: 10, l: 'Extra lang', s: '10 Fragen', x: true }] },
  { id: 'musik',     name: 'Musik-Raten',  desc: 'Erkenne den Song.', ready: false },
  // n = 0 heißt: jeder malt einmal
  { id: 'malen',     name: 'Mal-und-Rate', desc: 'Einer malt am Handy, alle raten laut.', ready: true, pts: true, def: 6,
    rounds: [{ n: 4, l: 'Kurz', s: '4 Züge' }, { n: 6, l: 'Normal', s: '6 Züge' }, { n: 0, l: 'Lang', s: 'Jeder 1×' }] },
  // n = 0 heißt: jeder ist einmal die Hauptperson
  { id: 'kennst',    name: 'Wie gut kennst du …?', short: 'Kennst du …?', desc: 'Einer antwortet über sich, alle raten mit.', ready: true, pts: true, def: 8, min: 2,
    rounds: [{ n: 5, l: 'Kurz', s: '5 Fragen' }, { n: 8, l: 'Normal', s: '8 Fragen' }, { n: 12, l: 'Lang', s: '12 Fragen' },
             { n: 0, l: 'Alle', s: 'Jeder 1×', x: true }] },
  // Einzelspiel endlos; im Spieleabend ist jeder (jedes Team) einmal Captain (abendS = Text dafür)
  { id: 'scheiss',   name: 'Heißer Scheiß', desc: 'Geheime Zahl, laute Antwort, der Captain sortiert.', ready: true, pts: true, def: 0, min: 4,
    abendS: 'Jeder 1× Captain', rounds: [{ n: 0, l: 'Endlos', s: 'bis Spielende' }] },
  // Eigene Fragen mit Quizmaster (spielt nicht mit); nur Einzelspiel, deshalb ohne pts
  { id: 'pub',       name: 'Pub-Quiz', desc: 'powered by Mufdi', ready: true, def: 0, min: 2,
    rounds: [{ n: 0, l: 'Alle', s: 'alle Runden' }] },
  // Trinkspiel, läuft endlos bis „Spiel beenden“
  { id: 'werwuerde', name: 'Wer würde am ehesten …?', short: 'Wer würde …?', desc: 'Trinkspiel: Alle stimmen ab, wer am ehesten …', ready: true, def: 0,
    rounds: [{ n: 0, l: 'Endlos', s: 'bis Spielende' }] },
  // Mehrere Punkte-Spiele hintereinander; n = welche Länge (0 Kurz, 1 Normal, 2 Lang) für alle Spiele gilt
  { id: 'abend',     name: 'Spieleabend',  desc: 'Mehrere Spiele hintereinander, ein Gesamtsieger.', ready: true, def: 1,
    rounds: [{ n: 0, l: 'Kurz', s: 'kurze Spiele' }, { n: 1, l: 'Normal', s: 'normale Spiele' }, { n: 2, l: 'Lang', s: 'lange Spiele' }] }
];
PS.PLACE_POINTS = [5, 3, 2, 1];   // Spieleabend: 1. bis 4. Platz, dahinter 0
PS.abendModes = function () {
  var r = [];
  for (var i = 0; i < PS.MODES.length; i++) { if (PS.MODES[i].ready && PS.MODES[i].pts) { r.push(PS.MODES[i]); } }
  return r;
};
// Nur gültige Spieleabend-Spiele, jedes höchstens einmal; leer → alle
PS.cleanSeq = function (seq) {
  var out = [];
  if (seq && seq.length) {
    for (var i = 0; i < seq.length; i++) {
      var m = PS.modeById(seq[i]);
      if (m.id === seq[i] && m.ready && m.pts && out.indexOf(m.id) < 0) { out.push(m.id); }
    }
  }
  if (!out.length) { var a = PS.abendModes(); for (var k = 0; k < a.length; k++) { out.push(a[k].id); } }
  return out;
};
// Plätze mit Gleichstand (1, 1, 3, …): list = [{ id, v }], höchster Wert vorn
PS.places = function (list) {
  var a = list.slice().sort(function (x, y) { return y.v - x.v; });
  for (var i = 0; i < a.length; i++) { a[i].place = (i > 0 && a[i].v === a[i - 1].v) ? a[i - 1].place : i + 1; }
  return a;
};
PS.modeById = function (id) {
  for (var i = 0; i < PS.MODES.length; i++) { if (PS.MODES[i].id === id) { return PS.MODES[i]; } }
  return PS.MODES[0];
};
// Einzelspiele (alles Fertige außer dem Spieleabend selbst)
PS.singleModes = function () {
  var r = [];
  for (var i = 0; i < PS.MODES.length; i++) { if (PS.MODES[i].ready && PS.MODES[i].id !== 'abend') { r.push(PS.MODES[i]); } }
  return r;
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
  var KENN_SECONDS = 30;     // Wie gut kennst du: Zeit zum Antworten und Tippen
  var BLUFF_WRITE = 120;     // Bluff-Quiz: Zeit zum Schreiben
  var BLUFF_VOTE = 45;       // Bluff-Quiz: Zeit zum Tippen auf die echte Antwort
  var BLUFF_STEP = 2400;     // Bluff-Quiz: Abstand beim Aufdecken (ms)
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
  var okSingle = savedMode && savedMode !== 'abend' && PS.modeById(savedMode).id === savedMode && PS.modeById(savedMode).ready;
  // kind: null = Spielart noch nicht gewählt, 'einzel' oder 'abend' (wird bei jedem Start neu gefragt)
  var state = { phase: 'lobby', kind: null, kindSel: 'einzel', cursor: 0,
                mode: okSingle ? savedMode : 'schaetzen', single: okSingle ? savedMode : 'schaetzen', roundsBy: {}, bots: false };
  for (var mi = 0; mi < PS.MODES.length; mi++) { if (PS.MODES[mi].ready) { state.roundsBy[PS.MODES[mi].id] = PS.MODES[mi].def; } }
  var game = null;
  var tick = null;
  // Spieleabend: gewählte Spiele (Reihenfolge) und der laufende Abend
  var savedSeq = PS.store.getLocal('ps_abend_seq');
  var abendSeq = PS.cleanSeq(savedSeq ? savedSeq.split(',') : null);
  var abend = null;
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
  function isBluff() { return game && game.mode === 'bluff'; }
  function isKennst() { return game && game.mode === 'kennst'; }
  function isScheiss() { return game && game.mode === 'scheiss'; }
  function isPub() { return game && game.mode === 'pub'; }
  function curRounds() { return state.roundsBy[state.mode]; }

  // ---------- Status an alle Handys ----------
  function broadcast() {
    if (!send) { return; }
    if (suspense) { return; }   // Ergebnis erst nach dem Trommelwirbel verraten
    var msg = {
      type: 'state', phase: state.phase, mode: game ? game.mode : state.mode, hostId: hostId(),
      players: playerList(), rounds: curRounds(), kind: state.kind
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
    if (isBluff()) {
      msg.round = game.idx + 1;
      msg.total = game.questions.length;
      var bq = game.questions[game.idx];
      if (state.phase === 'b-write') {
        msg.q = { text: bq.q };
        msg.endsIn = Math.max(0, game.endAt - Date.now());
        msg.answered = Object.keys(game.answers);
      }
      if (state.phase === 'b-vote') {
        msg.q = { text: bq.q };
        msg.endsIn = Math.max(0, game.endAt - Date.now());
        msg.answered = Object.keys(game.votes);   // nur WER schon getippt hat
        msg.options = [];
        for (var bo = 0; bo < game.options.length; bo++) { msg.options.push(game.options[bo].t); }
        msg.knows = game.knows;
      }
      if (state.phase === 'b-reveal') {
        var rv = game.reveal;
        msg.reveal = { done: rv.done, question: rv.question, answer: rv.done ? rv.answer : '', rows: rv.done ? rv.rows : [] };
      }
    }
    if (isKennst()) {
      msg.round = game.turn;
      msg.total = game.total;
      msg.starId = game.starId;
      if (state.phase === 'k-vote') {
        msg.q = { d: game.q.d, n: kennText(), o: game.q.o };
        msg.endsIn = Math.max(0, game.endAt - Date.now());
        msg.answered = Object.keys(game.votes);   // nur WER schon getippt hat, nicht was
      }
      if (state.phase === 'k-reveal') { msg.reveal = game.reveal; }
    }
    if (isScheiss()) { scheissMsg(msg); }
    if (isPub()) { pubMsg(msg); }
    if (state.phase === 'lobby') { msg.abendSeq = abendSeq; msg.bots = state.bots; }
    if (abend) {
      msg.abend = { seq: abend.seq, i: abend.i, len: abend.len, total: abend.total };
      if (state.phase === 'a-standing') { msg.abend.last = abend.last; }
      if (state.phase === 'a-final') { msg.abend.done = abend.done; if (abend.done) { msg.abend.stats = abend.final.stats; } }
    }
    send(T + '/all', msg);
    sendSecret();
  }

  // Den Begriff bekommt nur das Handy des Zeichners
  function sendSecret() {
    if (send && isBluff() && state.phase === 'b-vote') { sendBluffOwn(); return; }
    if (send && isPub()) { sendPub(); return; }
    if (send && isScheiss() && state.phase === 'h-play') { sendScheissNums(); return; }
    if (!send || !isMalen() || !game.drawerId) { return; }
    var to = T + '/p/' + game.drawerId;
    if (state.phase === 'm-choose') { send(to, { type: 'secret', turn: game.turn, options: game.options }); }
    if (state.phase === 'm-draw') { send(to, { type: 'secret', turn: game.turn, word: game.word }); }
  }

  // ---------- Spielablauf ----------
  function startGame() {
    if (order.length === 0) { flash('Erst muss mindestens ein Handy beitreten.'); return; }
    if (state.mode === 'abend') { startAbend(); return; }
    startMode(state.mode, curRounds());
  }

  function startMode(id, n) {
    if (id === 'malen') { startMalen(n); return; }
    if (id === 'werwuerde') { startWer(); return; }
    if (id === 'bluff') { startBluff(n); return; }
    if (id === 'kennst') { startKennst(n); return; }
    if (id === 'scheiss') { startScheiss(); return; }
    if (id === 'pub') { startPub(); return; }
    for (var i = 0; i < order.length; i++) { players[order[i]].score = 0; }
    game = { mode: 'schaetzen', questions: shuffle(SCHAETZFRAGEN).slice(0, n), idx: 0, answers: {}, times: {}, endAt: 0, reveal: null };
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
    if (!game.answers.hasOwnProperty(id)) {
      PS.sound.answer();
      game.times[id] = SECONDS * 1000 - Math.max(0, game.endAt - Date.now());   // für die Statistik
    }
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
      statAdd('spts', res[i].id, res[i].points);
      if (res[i].exact) { statAdd('exact', res[i].id, 1); }
      if (game.times.hasOwnProperty(res[i].id)) { statAdd('atime', res[i].id, game.times[res[i].id]); statAdd('acount', res[i].id, 1); }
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
  function startMalen(n) {
    if (order.length < 2) { flash('Für Mal-und-Rate braucht es mindestens 2 Spieler.'); return; }
    for (var i = 0; i < order.length; i++) { players[order[i]].score = 0; }
    game = { mode: 'malen', turn: 0, total: n || order.length, words: shuffle(MALBEGRIFFE), wi: 0,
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
    if (w) {
      w.score += 2; statAdd('guessed', w.id, 1);
      if (d) { d.score += 1; statAdd('drawn', d.id, 1); }
    }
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

  // ---------- Bluff-Quiz ----------
  // answers: id → erfundener Text, votes: id → Nummer der Antwort, knows: wer die echte Antwort getroffen hat
  var bluffTimer = null;
  function stopBluffTimer() { clearTimeout(bluffTimer); bluffTimer = null; }

  function startBluff(n) {
    if (order.length < 3) { flash('Für das Bluff-Quiz braucht es mindestens 3 Spieler.'); return; }
    for (var i = 0; i < order.length; i++) { players[order[i]].score = 0; }
    game = { mode: 'bluff', questions: shuffle(BLUFFFRAGEN).slice(0, n), idx: 0, answers: {}, votes: {},
             options: [], knows: [], endAt: 0, reveal: null };
    bluffWrite();
  }

  function bluffWrite() {
    stopBluffTimer();
    if (game.idx >= game.questions.length) { goFinal(); return; }
    game.answers = {}; game.votes = {}; game.options = []; game.knows = []; game.reveal = null;
    game.endAt = Date.now() + BLUFF_WRITE * 1000;
    state.phase = 'b-write';
    startTick(function () { bluffCollect(true); });
    update();
  }

  function onBluff(id, round, text) {
    if (state.phase !== 'b-write' || !isBluff() || round !== game.idx + 1 || !players[id]) { return; }
    text = String(text || '').replace(/\s+/g, ' ').replace(/^ | $/g, '').slice(0, 80);
    if (!text) { return; }
    if (!game.answers.hasOwnProperty(id)) { PS.sound.answer(); }
    game.answers[id] = text;
    if (Object.keys(game.answers).length >= order.length) { bluffCollect(false); }
    else { update(); }
  }

  function isTruth(q, text) {
    var list = [q.a].concat(q.alt || []);
    for (var i = 0; i < list.length; i++) { if (PS.sameAnswer(text, list[i])) { return true; } }
    return false;
  }

  // Schreibzeit vorbei: Bluffs einsammeln, gleiche zusammenlegen, echte Antwort dazumischen
  function bluffCollect(timeUp) {
    if (state.phase !== 'b-write') { return; }
    stopTick();
    var q = game.questions[game.idx], groups = [], i, k;
    for (i = 0; i < order.length; i++) {
      var id = order[i];
      if (!game.answers.hasOwnProperty(id)) { continue; }
      var t = game.answers[id];
      if (isTruth(q, t)) { game.knows.push(id); continue; }
      var g = null;
      for (k = 0; k < groups.length; k++) { if (PS.sameAnswer(groups[k].t, t)) { g = groups[k]; } }
      if (g) { g.authors.push(id); } else { groups.push({ t: t, authors: [id], real: false }); }
    }
    var noBluffs = !groups.length;
    groups.push({ t: q.a, authors: [], real: true });
    game.options = shuffle(groups);
    game.votes = {};
    if (timeUp) { PS.sound.gong(); }
    // Keiner hat geblufft (oder alle kennen die Antwort): gleich auflösen
    if (noBluffs || !bluffVoters().length) { state.phase = 'b-vote'; bluffReveal(false); return; }
    game.endAt = Date.now() + BLUFF_VOTE * 1000;
    state.phase = 'b-vote';
    startTick(function () { bluffReveal(true); });
    update();
  }

  // Wer die echte Antwort schon geschrieben hat, tippt nicht mehr mit
  function bluffVoters() {
    var v = [];
    for (var i = 0; i < order.length; i++) { if (game.knows.indexOf(order[i]) < 0) { v.push(order[i]); } }
    return v;
  }

  function ownOption(id) {
    for (var i = 0; i < game.options.length; i++) { if (game.options[i].authors.indexOf(id) >= 0) { return i; } }
    return -1;
  }

  // Jedes Handy erfährt nur, welche Antwort seine eigene ist
  function sendBluffOwn() {
    for (var i = 0; i < order.length; i++) {
      send(T + '/p/' + order[i], { type: 'bown', round: game.idx + 1, own: ownOption(order[i]), knows: game.knows.indexOf(order[i]) >= 0 });
    }
  }

  function onBluffVote(id, round, idx) {
    if (state.phase !== 'b-vote' || !isBluff() || round !== game.idx + 1 || !players[id]) { return; }
    if (game.knows.indexOf(id) >= 0 || !(idx >= 0 && idx < game.options.length)) { return; }
    if (game.options[idx].authors.indexOf(id) >= 0) { return; }   // eigene Antwort geht nicht
    if (!game.votes.hasOwnProperty(id)) { PS.sound.answer(); }
    game.votes[id] = idx;   // Umentscheiden erlaubt, solange getippt wird
    if (bluffAllVoted()) { bluffReveal(false); } else { update(); }
  }
  function bluffAllVoted() {
    var v = bluffVoters();
    for (var i = 0; i < v.length; i++) { if (!game.votes.hasOwnProperty(v[i])) { return false; } }
    return true;
  }

  // Punkte: echte gefunden +2, je reingefallenem Mitspieler +1, echte Antwort selbst geschrieben +2
  function bluffReveal(timeUp) {
    if (state.phase !== 'b-vote') { return; }
    stopTick();
    var q = game.questions[game.idx], opts = [], i, j, id;
    for (i = 0; i < game.options.length; i++) {
      var o = game.options[i], voters = [];
      for (id in game.votes) { if (game.votes.hasOwnProperty(id) && game.votes[id] === i && players[id]) { voters.push(id); } }
      opts.push({ t: o.t, authors: o.authors.slice(), voters: voters, real: o.real });
    }
    var rows = [];
    for (i = 0; i < order.length; i++) {
      id = order[i];
      var r = { id: id, pts: 0, fooled: 0, found: false, knows: game.knows.indexOf(id) >= 0,
                wrote: game.answers.hasOwnProperty(id), voted: game.votes.hasOwnProperty(id) };
      for (j = 0; j < opts.length; j++) {
        if (opts[j].real && opts[j].voters.indexOf(id) >= 0) { r.found = true; }
        if (!opts[j].real && opts[j].authors.indexOf(id) >= 0) { r.fooled += opts[j].voters.length; }
      }
      r.pts = (r.found ? 2 : 0) + r.fooled + (r.knows ? 2 : 0);
      players[id].score += r.pts;
      statAdd('bfool', id, r.fooled);
      if (r.found || r.knows) { statAdd('btruth', id, 1); }
      rows.push(r);
    }
    // Aufdeck-Reihenfolge: erst die Bluffs (wenig Stimmen zuerst), zum Schluss die echte Antwort
    var seq = [], real = -1;
    for (i = 0; i < opts.length; i++) { if (opts[i].real) { real = i; } else { seq.push(i); } }
    seq.sort(function (a, b) { return opts[a].voters.length - opts[b].voters.length; });
    seq.push(real);
    game.reveal = { question: q.q, answer: q.a, options: opts, seq: seq, step: 0, done: false, rows: rows, knows: game.knows.slice() };
    state.phase = 'b-reveal';
    update();
    var start = timeUp ? 1200 : 700;
    bluffTimer = setTimeout(bluffStep, start);
  }

  function bluffStep() {
    var r = game.reveal;
    if (!r || r.done) { return; }
    r.step++;
    var o = r.options[r.seq[r.step - 1]];
    if (r.step >= r.seq.length) { r.done = true; update(); PS.sound.fanfare(); return; }
    render();
    if (o.voters.length) { PS.sound.gong(); } else { PS.sound.join(); }
    bluffTimer = setTimeout(bluffStep, BLUFF_STEP);
  }

  function bluffShowAll() {
    stopBluffTimer();
    var r = game.reveal;
    r.step = r.seq.length; r.done = true;
    update();
    PS.sound.fanfare();
  }

  // ---------- Wie gut kennst du …? ----------
  // Eine Hauptperson beantwortet eine Frage über sich, alle anderen tippen gleichzeitig, was sie wählt.
  // votes: id → Nummer der Antwort (bei der Hauptperson: ihre echte Antwort)
  function startKennst(n) {
    if (order.length < 2) { flash('Für dieses Spiel braucht es mindestens 2 Spieler.'); return; }
    for (var i = 0; i < order.length; i++) { players[order[i]].score = 0; }
    game = { mode: 'kennst', list: shuffle(KENNSTFRAGEN), qi: 0, turn: 0, total: n || order.length, queue: [],
             starId: null, q: null, votes: {}, endAt: 0, reveal: null };
    kennNext();
  }

  // Zufällige Reihenfolge; niemand ist zweimal dran, bevor alle dran waren
  function kennStar() {
    while (game.queue.length) {
      var id = game.queue.shift();
      if (players[id]) { return id; }
    }
    game.queue = shuffle(order);
    if (game.queue.length > 1 && game.queue[0] === game.starId) { game.queue.push(game.queue.shift()); }
    return game.queue.shift();
  }

  function kennNext() {
    stopTick();
    if (game.turn >= game.total || order.length < 2) { goFinal(); return; }
    if (game.qi >= game.list.length) { game.list = shuffle(KENNSTFRAGEN); game.qi = 0; }
    game.q = game.list[game.qi++];
    game.turn++;
    game.starId = kennStar();
    game.votes = {};
    game.reveal = null;
    game.endAt = Date.now() + KENN_SECONDS * 1000;
    state.phase = 'k-vote';
    startTick(function () { kennReveal(true); });
    update();
  }

  function kennText() { return game.q.n.split('{n}').join(players[game.starId] ? players[game.starId].name : '…'); }

  function onKennVote(id, round, idx) {
    if (state.phase !== 'k-vote' || !isKennst() || round !== game.turn || !players[id]) { return; }
    if (!(idx >= 0 && idx < game.q.o.length)) { return; }
    if (!game.votes.hasOwnProperty(id)) { PS.sound.answer(); }
    game.votes[id] = idx;   // Umentscheiden erlaubt, solange noch jemand fehlt
    if (Object.keys(game.votes).length >= order.length) { kennReveal(false); } else { update(); }
  }

  // Punkte: richtig getippt +2; Hauptperson +1, wenn mindestens einer richtig lag
  function kennReveal(timeUp) {
    if (state.phase !== 'k-vote') { return; }
    stopTick();
    var star = game.starId, has = game.votes.hasOwnProperty(star), a = has ? game.votes[star] : -1;
    var opts = [], pts = {}, right = 0, tips = 0, i, id;
    for (i = 0; i < game.q.o.length; i++) { opts.push({ t: game.q.o[i], voters: [] }); }
    for (i = 0; i < order.length; i++) {
      id = order[i];
      if (id === star || !game.votes.hasOwnProperty(id)) { continue; }
      tips++;
      opts[game.votes[id]].voters.push(id);
      if (has && game.votes[id] === a) { right++; pts[id] = 2; players[id].score += 2; statAdd('kright', id, 1); }
    }
    if (right) { pts[star] = 1; players[star].score += 1; statAdd('kopen', star, right); }
    game.reveal = { starId: star, starName: players[star] ? players[star].name : '', question: kennText(), answer: a,
                    options: opts, right: right, tips: tips, pts: pts };
    state.phase = 'k-reveal';
    suspense = true;
    render();
    var delay = 0;
    if (timeUp) { PS.sound.gong(); delay = 0.9; }
    setTimeout(function () { PS.sound.drumroll(1.8); }, delay * 1000);
    suspenseTimer = setTimeout(function () {
      suspense = false;
      update();
      if (right) { PS.sound.fanfare(); } else { PS.sound.gong(); }
    }, (delay + 2.0) * 1000);
  }

  // ---------- Heißer Scheiß ----------
  // units = Teams oder Einzelspieler: { u: Kennung, ids: [1 oder 2 Spieler], score, cap: wie oft Captain }
  // Das erste Handy eines Teams (ids[0]) zeigt die Zahl bzw. sortiert als Captain.
  // rid = eindeutige Rundennummer, damit Handys nie eine alte Zahl anzeigen
  var TEAM_MIN = 8;

  // Virtuelle Spieler (nur Einzelspiel „Heißer Scheiß“): stehen in players, aber nicht in order.
  // Sie bekommen eine Zahl, ihre Antwort erscheint am TV; Captain werden sie nie.
  var BOTS = [{ id: 'bot-1', name: 'Robo-Rudi', av: '1f47d' }, { id: 'bot-2', name: 'Blech-Berta', av: '1f47b' }];
  function hBotsOn() { return state.bots && state.kind === 'einzel'; }
  function hCount() { return order.length + (hBotsOn() ? BOTS.length : 0); }
  function hAddBots() {
    hDropBots();
    if (!hBotsOn()) { return; }
    for (var i = 0; i < BOTS.length; i++) {
      players[BOTS[i].id] = { id: BOTS[i].id, name: BOTS[i].name, score: 0, avatar: freeAvatar(BOTS[i].av, BOTS[i].id), bot: true };
    }
  }
  function hDropBots() { for (var i = 0; i < BOTS.length; i++) { delete players[BOTS[i].id]; } }
  function hIsBot(unit) { var p = players[unit.ids[0]]; return !!(p && p.bot); }
  function hSetBots(on) { if (state.phase === 'lobby') { state.bots = !!on; update(); } }
  function startScheiss() {
    if (hCount() < 4) { flash('Für Heißer Scheiß braucht es mindestens 4 Spieler.'); return; }
    hAddBots();
    for (var i = 0; i < order.length; i++) { players[order[i]].score = 0; }
    game = { mode: 'scheiss', list: shuffle(SCHEISSTHEMEN), qi: 0, turn: 0, rid: Date.now() % 1000000000, teams: false, pairs: {},
             units: [], nextU: 1, cap: null, q: null, say: [], nums: {}, sort: [], reveal: null };
    state.phase = 'h-intro';
    update();
  }
  function hCanTeam() { return order.length >= TEAM_MIN; }
  function hSetTeams(on) {
    if (state.phase !== 'h-intro' || !isScheiss() || (on && !hCanTeam())) { return; }
    game.teams = !!on;
    update();
  }
  function hIntroDone() {
    if (hCount() < 4) { flash('Für Heißer Scheiß braucht es mindestens 4 Spieler.'); return; }
    if (game.teams && hCanTeam()) { state.phase = 'h-team'; update(); return; }
    game.teams = false;
    hBegin();
  }

  // Teamwahl: pairs[id] = Partner-ID, 'solo' oder nicht vorhanden (noch offen)
  function hRelease(id) {
    var p = game.pairs[id];
    if (p && p !== 'solo') { delete game.pairs[p]; }
    delete game.pairs[id];
  }
  function onPair(id, target) {
    if (state.phase !== 'h-team' || !isScheiss() || !players[id]) { return; }
    if (target === 'solo') { hRelease(id); game.pairs[id] = 'solo'; }
    else if (!target) { hRelease(id); }
    else {
      if (target === id || !players[target] || game.pairs[target]) { return; }   // schon vergeben
      hRelease(id);
      game.pairs[id] = target; game.pairs[target] = id;
      PS.sound.join();
    }
    update();
  }

  function hUnit(u) {
    for (var i = 0; i < game.units.length; i++) { if (game.units[i].u === u) { return game.units[i]; } }
    return null;
  }
  function hMinCap() {
    var m = null;
    for (var i = 0; i < game.units.length; i++) { if (!hIsBot(game.units[i]) && (m === null || game.units[i].cap < m)) { m = game.units[i].cap; } }
    return m || 0;
  }
  // Alle Spieler ohne Team bzw. neu Dazugekommene bekommen einen eigenen Platz
  function hSyncUnits() {
    var seen = {}, i, k, min = hMinCap();
    for (i = game.units.length - 1; i >= 0; i--) {
      var ids = game.units[i].ids;
      for (k = ids.length - 1; k >= 0; k--) { if (players[ids[k]]) { seen[ids[k]] = true; } else { ids.splice(k, 1); } }
      if (!ids.length) { game.units.splice(i, 1); }
    }
    for (i = 0; i < order.length; i++) {
      if (seen[order[i]]) { continue; }
      var mate = game.teams ? game.pairs[order[i]] : null, list = [order[i]];
      seen[order[i]] = true;
      if (mate && mate !== 'solo' && players[mate] && !seen[mate]) { list.push(mate); seen[mate] = true; }
      game.units.push({ u: 'u' + (game.nextU++), ids: list, score: 0, cap: min });
    }
    for (i = 0; i < BOTS.length; i++) {
      if (players[BOTS[i].id] && !seen[BOTS[i].id]) { game.units.push({ u: 'u' + (game.nextU++), ids: [BOTS[i].id], score: 0, cap: 0 }); }
    }
  }

  function hBegin() {
    hSyncUnits();
    game.pairs = {};
    game.units = shuffle(game.units);   // wer zuerst Captain ist, entscheidet der Zufall
    hNext();
  }
  // Spieleabend: Schluss, sobald alle einmal Captain waren
  function hLast() { return !!abend && hMinCap() >= 1; }

  function hNext() {
    stopBluffTimer();
    if (game.turn && hLast()) { goFinal(); return; }
    hSyncUnits();
    if (game.units.length < 3) { flash('Zu wenige Spieler für eine weitere Runde.'); goFinal(); return; }
    var c = null;
    for (var i = 0; i < game.units.length; i++) { if (!hIsBot(game.units[i]) && (!c || game.units[i].cap < c.cap)) { c = game.units[i]; } }
    if (!c) { goFinal(); return; }
    c.cap++;
    game.cap = c.u;
    game.turn++;
    hDeal();
  }
  // Neues Thema und neue Zahlen für die laufende Runde
  function hDeal() {
    if (game.qi >= game.list.length) { game.list = shuffle(SCHEISSTHEMEN); game.qi = 0; }
    game.q = game.list[game.qi++];
    game.rid++;
    var say = [], deck = [], i;
    for (i = 0; i < game.units.length; i++) { if (game.units[i].u !== game.cap) { say.push(game.units[i].u); } }
    game.say = shuffle(say);
    // Virtuelle Spieler haben je Thema nur 5 Antworten: neu verteilen, falls zwei die gleiche hätten
    for (var tries = 0; tries < 50; tries++) {
      game.nums = {}; game.botSay = {}; deck = [];
      var used = {}, clash = false;
      for (i = 0; i < say.length; i++) {
        if (!deck.length) { deck = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]); }   // über 10 Antworten: Zahlen doppelt
        game.nums[say[i]] = deck.pop();
        if (!hIsBot(hUnit(say[i]))) { continue; }
        var lv = Math.ceil(game.nums[say[i]] / 2) - 1;
        if (used[lv]) { clash = true; }
        used[lv] = true;
        game.botSay[say[i]] = game.q.r ? game.q.r[lv] : 'Piep.';
      }
      if (!clash) { break; }
    }
    game.sort = [];
    game.reveal = null;
    state.phase = 'h-play';
    update();
  }
  function hNewTopic() { if (state.phase === 'h-play' && isScheiss()) { hDeal(); } }

  // Der Captain schickt bei jeder Änderung seine ganze Reihenfolge (niedrig → hoch)
  function onSort(id, rid, list, done) {
    if (state.phase !== 'h-play' || !isScheiss() || rid !== game.rid) { return; }
    var c = hUnit(game.cap), out = [];
    if (!c || c.ids[0] !== id || !list) { return; }
    for (var i = 0; i < list.length; i++) { if (game.say.indexOf(list[i]) >= 0 && out.indexOf(list[i]) < 0) { out.push(list[i]); } }
    if (out.length > game.sort.length) { PS.sound.answer(); }
    game.sort = out;
    if (done && out.length === game.say.length) { hReveal(); } else { update(); }
  }

  function hAdd(unit, pts) {
    unit.score += pts;
    for (var i = 0; i < unit.ids.length; i++) { if (players[unit.ids[i]]) { players[unit.ids[i]].score += pts; } }
  }
  function hStat(key, unit, v) { for (var i = 0; i < unit.ids.length; i++) { statAdd(key, unit.ids[i], v); } }

  // Richtig = steht an dem Platz, an den die Zahl gehört. +1 für die Antwort, +1 für den Captain; alles richtig: Captain +2 extra
  function hReveal() {
    if (state.phase !== 'h-play') { return; }
    if (game.sort.length < game.say.length) { flash('Der Captain muss erst alle Antworten einsortieren.'); return; }
    var sorted = [], rows = [], right = 0, i;
    for (i = 0; i < game.sort.length; i++) { sorted.push(game.nums[game.sort[i]]); }
    sorted.sort(function (a, b) { return a - b; });
    for (i = 0; i < game.sort.length; i++) {
      var u = hUnit(game.sort[i]), ok = game.nums[u.u] === sorted[i];
      if (ok) { right++; hAdd(u, 1); hStat('hright', u, 1); }
      rows.push({ u: u.u, num: game.nums[u.u], ok: ok });
    }
    var c = hUnit(game.cap), all = right === rows.length, cp = right + (all ? 2 : 0);
    hAdd(c, cp);
    hStat('hcap', c, right);
    game.reveal = { rows: rows, right: right, all: all, capPts: cp, step: 0, done: false };
    state.phase = 'h-reveal';
    update();
    bluffTimer = setTimeout(hStep, 900);
  }
  function hStep() {
    var r = game && game.reveal;
    if (!r || r.done) { return; }
    r.step++;
    if (r.step >= r.rows.length) { hShowAll(); return; }
    render();
    if (r.rows[r.step - 1].ok) { PS.sound.join(); } else { PS.sound.gong(); }
    bluffTimer = setTimeout(hStep, r.rows.length > 7 ? 1000 : 1500);
  }
  function hShowAll() {
    stopBluffTimer();
    var r = game.reveal;
    r.step = r.rows.length; r.done = true;
    update();
    if (r.right) { PS.sound.fanfare(); } else { PS.sound.gong(); }
  }

  // Die Zahl erfährt nur das jeweilige Handy
  function sendScheissNums() {
    for (var i = 0; i < game.say.length; i++) {
      var u = hUnit(game.say[i]);
      if (u && !hIsBot(u)) { send(T + '/p/' + u.ids[0], { type: 'hnum', rid: game.rid, num: game.nums[u.u] }); }
    }
  }
  function scheissMsg(msg) {
    var ph = state.phase;
    msg.round = game.turn;
    msg.total = abend ? game.units.length : 0;
    msg.rid = game.rid;
    if (ph === 'h-intro') { msg.canTeam = hCanTeam(); msg.teams = game.teams && hCanTeam(); return; }
    if (ph === 'h-team') { msg.pairs = game.pairs; return; }
    msg.units = [];
    for (var b = 0; b < BOTS.length; b++) { if (players[BOTS[b].id]) { msg.players.push(players[BOTS[b].id]); } }
    for (var i = 0; i < game.units.length; i++) { msg.units.push({ u: game.units[i].u, ids: game.units[i].ids, score: game.units[i].score }); }
    msg.cap = game.cap;
    msg.q = game.q;
    if (ph === 'h-play') { msg.say = game.say; msg.sort = game.sort; msg.botSay = game.botSay; }
    if (ph === 'h-reveal') {
      var r = game.reveal;
      msg.last = hLast();
      msg.reveal = { done: r.done, rows: r.done ? r.rows : [], right: r.right, all: r.all, capPts: r.capPts };
      if (!r.done) { msg.units = msg.units.map(function (x) { return { u: x.u, ids: x.ids, score: 0 }; }); }
    }
  }
  // Handy neu geladen: neue Spieler-ID übernehmen
  function hRename(oldId, newId) {
    var p = game.pairs[oldId];
    if (p) { delete game.pairs[oldId]; game.pairs[newId] = p; if (p !== 'solo') { game.pairs[p] = newId; } }
    for (var i = 0; i < game.units.length; i++) {
      var k = game.units[i].ids.indexOf(oldId);
      if (k >= 0) { game.units[i].ids[k] = newId; }
    }
  }
  // Spieler weg: aus Team und laufender Runde nehmen; fehlt der Captain, beginnt eine neue Runde
  function hLeave(id) {
    hRelease(id);
    var ph = state.phase;
    if (ph === 'h-intro' || ph === 'h-team') { update(); return; }
    for (var i = game.units.length - 1; i >= 0; i--) {
      var un = game.units[i], k = un.ids.indexOf(id);
      if (k < 0) { continue; }
      un.ids.splice(k, 1);
      if (un.ids.length || ph !== 'h-play') { continue; }
      var a = game.say.indexOf(un.u), b = game.sort.indexOf(un.u);
      if (a >= 0) { game.say.splice(a, 1); }
      if (b >= 0) { game.sort.splice(b, 1); }
      if (un.u === game.cap || game.say.length < 2) { hNext(); return; }
    }
    update();
  }

  // ---------- Pub-Quiz ----------
  // units = Teams: { u: Kennung, name, solo, ids: [Spieler], score }. ids[0] ist das Handy, das tippt.
  // master = Handy des Quizmasters. Nur dort werden die Lösungen entschlüsselt; der TV erfährt
  // eine Lösung erst mit der Wertung (pubjudge), davor kennt er sie nicht.
  function startPub() {
    if (order.length < 2) { flash('Für das Pub-Quiz braucht es den Quizmaster und mindestens ein Team.'); return; }
    var list = [], R = PUBQUIZ.rounds;
    for (var r = 0; r < R.length; r++) {
      for (var i = 0; i < R[r].questions.length; i++) { list.push({ r: r, n: i + 1, of: R[r].questions.length, d: R[r].questions[i] }); }
    }
    for (var k = 0; k < order.length; k++) { players[order[k]].score = 0; }
    game = { mode: 'pub', list: list, idx: 0, master: null, units: [], nextU: 1, answers: {}, letters: [], reveal: null };
    state.phase = 'p-intro';
    update();
  }
  function pubQ() { return game.list[game.idx]; }
  function pubUnit(u) { for (var i = 0; i < game.units.length; i++) { if (game.units[i].u === u) { return game.units[i]; } } return null; }
  function pubUnitOf(id) { for (var i = 0; i < game.units.length; i++) { if (game.units[i].ids.indexOf(id) >= 0) { return game.units[i]; } } return null; }
  function pubDrop(id) {   // aus dem Team nehmen; leere Teams verschwinden nur, solange noch nicht gespielt wird
    var un = pubUnitOf(id);
    if (!un) { return; }
    un.ids.splice(un.ids.indexOf(id), 1);
    if (!un.ids.length && state.phase === 'p-team') { game.units.splice(game.units.indexOf(un), 1); }
  }
  function pubName(name) {
    var base = String(name || '').replace(/^\s+|\s+$/g, '').slice(0, 24) || 'Team', n = base, k = 2, i, dup = true;
    while (dup) {
      dup = false;
      for (i = 0; i < game.units.length; i++) { if (game.units[i].name.toLowerCase() === n.toLowerCase()) { dup = true; } }
      if (dup) { n = base + ' ' + (k++); }
    }
    return n;
  }
  function pubNewUnit(id, name, solo) { game.units.push({ u: 'p' + (game.nextU++), name: pubName(name), solo: !!solo, ids: [id], score: 0 }); }

  function onPub(d) {
    if (!isPub() || !players[d.id]) { return; }
    var ph = state.phase, un = pubUnitOf(d.id);
    if (ph.indexOf('p-') !== 0) { return; }
    if (d.type === 'pubmaster') {
      if (game.master === d.id) { return; }
      pubDrop(d.id);
      game.master = d.id;
      PS.sound.join();
      update();
    } else if (d.type === 'pubteam') {
      if (d.id === game.master || ph === 'p-intro') { return; }
      if (d.act === 'write') { if (un) { un.ids.splice(un.ids.indexOf(d.id), 1); un.ids.unshift(d.id); update(); } return; }
      if (un && ph !== 'p-team') { return; }   // Wechsel nur vor dem Start; Nachzügler dürfen jederzeit dazu
      var to = d.act === 'join' ? pubUnit(d.u) : null;
      if (d.act === 'join' && (!to || to === un || to.solo)) { return; }
      pubDrop(d.id);
      if (to) { to.ids.push(d.id); }
      if (d.act === 'new') { pubNewUnit(d.id, d.name || 'Team ' + players[d.id].name, false); }
      if (d.act === 'solo') { pubNewUnit(d.id, players[d.id].name, true); }
      PS.sound.join();
      update();
    } else if (d.type === 'pubanswer') {
      if (ph !== 'p-ask' || d.i !== game.idx || !un || un.ids[0] !== d.id) { return; }
      var t = String(d.text || '').replace(/^\s+|\s+$/g, '').slice(0, 160);
      if (!t) { return; }
      if (!game.answers.hasOwnProperty(un.u)) { PS.sound.answer(); }
      game.answers[un.u] = t;
      update();
    } else if (d.id === game.master) {
      // Quizmaster: phase und i verhindern, dass ein doppelter Druck gleich zwei Schritte auslöst
      if (suspense || d.ph !== ph || d.i !== game.idx) { return; }
      if (d.type === 'pubnext') { pubNext(); }
      if (d.type === 'pubjudge' && ph === 'p-judge') { pubJudge(d.pts || {}, String(d.answer || '')); }
      if (d.type === 'pubfix' && ph === 'p-reveal') { pubFix(); }
      if (d.type === 'pubend') { endGame(); }
    }
  }

  function pubNext() {
    var ph = state.phase, i;
    if (ph === 'p-intro') {
      if (!game.master) { flash('Erst muss sich der Quizmaster am Handy anmelden.'); return; }
      state.phase = 'p-team';
    } else if (ph === 'p-team') {
      if (!game.master) { flash('Erst muss sich der Quizmaster am Handy anmelden.'); return; }
      for (i = 0; i < order.length; i++) {
        if (order[i] !== game.master && !pubUnitOf(order[i])) { pubNewUnit(order[i], players[order[i]].name, true); }
      }
      if (!game.units.length) { flash('Es braucht mindestens ein Team.'); return; }
      state.phase = 'p-round';
      PS.sound.fanfare();
    } else if (ph === 'p-round') { pubAsk(); return; }
    else if (ph === 'p-ask') {
      // Reihenfolge der Antworten mischen (bei der Witz-Runde stehen sie ohne Namen am TV)
      game.letters = shuffle(Object.keys(game.answers));
      state.phase = 'p-judge';
      PS.sound.gong();
    } else if (ph === 'p-judge') { flash('Der Quizmaster wertet gerade am Handy.'); return; }
    else if (ph === 'p-reveal') {
      if (game.idx + 1 >= game.list.length) { goFinal(); return; }
      var r = pubQ().r;
      game.idx++;
      game.answers = {}; game.reveal = null;
      if (pubQ().r === r) { pubAsk(); return; }
      state.phase = 'p-round';
      PS.sound.fanfare();
    }
    update();
  }
  function pubAsk() {
    game.answers = {}; game.reveal = null; game.letters = [];
    state.phase = 'p-ask';
    PS.sound.join();
    update();
  }

  function pubJudge(pts, answer) {
    var rows = [], any = false;
    for (var i = 0; i < game.units.length; i++) {
      var un = game.units[i], has = game.answers.hasOwnProperty(un.u), p = has ? Math.floor(Number(pts[un.u])) : 0;
      if (!(p >= 0)) { p = 0; }
      p = Math.min(p, 20);
      un.score += p;
      if (p) { any = true; }
      rows.push({ u: un.u, text: has ? game.answers[un.u] : '', pts: p });
    }
    game.reveal = { kind: pubQ().d.k, answer: answer.slice(0, 300), rows: rows, any: any };
    state.phase = 'p-reveal';
    suspense = true;
    render();
    PS.sound.drumroll(1.8);
    suspenseTimer = setTimeout(function () {
      suspense = false;
      update();
      if (any) { PS.sound.fanfare(); } else { PS.sound.gong(); }
    }, 2000);
  }
  // Wertung noch einmal öffnen: Punkte dieser Frage zurücknehmen
  function pubFix() {
    for (var i = 0; i < game.reveal.rows.length; i++) {
      var un = pubUnit(game.reveal.rows[i].u);
      if (un) { un.score -= game.reveal.rows[i].pts; }
    }
    game.reveal = null;
    state.phase = 'p-judge';
    update();
  }

  function pubMsg(msg) {
    var q = pubQ(), ph = state.phase;
    msg.master = game.master;
    msg.i = game.idx;
    msg.total = game.list.length;
    msg.units = game.units;
    if (ph === 'p-intro' || ph === 'p-team' || ph === 'final') { return; }
    msg.rd = { r: q.r, n: q.n, of: q.of, rounds: PUBQUIZ.rounds.length, name: PUBQUIZ.rounds[q.r].name, hint: PUBQUIZ.rounds[q.r].hint };
    if (ph === 'p-round') { return; }
    msg.q = { text: q.d.q, k: q.d.k, unit: q.d.unit, hint: q.d.hint, pts: q.d.pts };
    msg.answered = Object.keys(game.answers);   // nur WER abgegeben hat
    if (ph === 'p-reveal') { msg.reveal = game.reveal; }
  }
  // Antworttexte: jedes Team bekommt nur die eigene, der Quizmaster alle
  function sendPub() {
    var ph = state.phase;
    if (ph !== 'p-ask' && ph !== 'p-judge') { return; }
    for (var i = 0; i < game.units.length; i++) {
      var un = game.units[i];
      if (!game.answers.hasOwnProperty(un.u)) { continue; }
      for (var k = 0; k < un.ids.length; k++) { send(T + '/p/' + un.ids[k], { type: 'pubown', i: game.idx, text: game.answers[un.u] }); }
    }
    if (game.master) { send(T + '/p/' + game.master, { type: 'puball', i: game.idx, answers: game.answers, letters: game.letters }); }
  }
  function pubRename(oldId, newId) {
    if (game.master === oldId) { game.master = newId; }
    for (var i = 0; i < game.units.length; i++) {
      var k = game.units[i].ids.indexOf(oldId);
      if (k >= 0) { game.units[i].ids[k] = newId; }
    }
  }
  function pubLeave(id) { if (game.master === id) { game.master = null; } else { pubDrop(id); } }

  // ---------- Spieleabend ----------
  function statAdd(key, id, v) {
    if (!abend || !id) { return; }
    var m = abend.stats[key];
    m[id] = (m[id] || 0) + v;
  }

  function startAbend() {
    if (order.length < 2) { flash('Für den Spieleabend braucht es mindestens 2 Spieler.'); return; }
    abend = { seq: abendSeq.slice(), len: curRounds(), i: 0, total: {}, last: null, final: null,
              podium: 0, done: false, timers: [],
              stats: { spts: {}, exact: {}, atime: {}, acount: {}, guessed: {}, drawn: {}, wins: {}, bfool: {}, btruth: {}, kright: {}, kopen: {}, hcap: {}, hright: {} } };
    for (var i = 0; i < order.length; i++) { abend.total[order[i]] = 0; players[order[i]].score = 0; }
    game = null;
    state.phase = 'a-intro';
    update();
  }

  function abendRoundsFor(id) {
    var m = PS.modeById(id);
    return m.rounds[Math.min(abend.len, m.rounds.length - 1)].n;
  }

  function abendPlay() {
    if (order.length < 2) { flash('Für den Spieleabend braucht es mindestens 2 Spieler.'); return; }
    var id = abend.seq[abend.i];
    // Spiele mit Mindestzahl (Bluff-Quiz 3, Heißer Scheiß 4) werden sonst übersprungen
    while (order.length < (PS.modeById(id).min || 0)) {
      flash(PS.modeById(id).name + ' übersprungen – es braucht mindestens ' + PS.modeById(id).min + ' Spieler.');
      abend.i++;
      if (abend.i >= abend.seq.length) { abendCeremony(); return; }
      id = abend.seq[abend.i];
    }
    startMode(id, abendRoundsFor(id));
  }

  // Ein Spiel des Abends ist vorbei: Platzpunkte vergeben, Zwischenstand zeigen
  function abendStanding() {
    var list = [], rows;
    for (var i = 0; i < order.length; i++) { list.push({ id: order[i], v: players[order[i]].score }); }
    rows = PS.places(list);
    if (isScheiss() && game.teams) { rows = hTeamPlaces(); }
    for (var k = 0; k < rows.length; k++) {
      rows[k].pp = PS.PLACE_POINTS[rows[k].place - 1] || 0;
      abend.total[rows[k].id] = (abend.total[rows[k].id] || 0) + rows[k].pp;
      if (rows[k].place === 1) { statAdd('wins', rows[k].id, 1); }
    }
    abend.last = { mode: game.mode, rows: rows };
    abend.i++;
    game = null;
    state.phase = 'a-standing';
    update();
    PS.sound.fanfare();
  }

  // Teams belegen zusammen einen Platz: beide bekommen die gleichen Platzpunkte
  function hTeamPlaces() {
    hSyncUnits();
    var list = [], out = [];
    for (var i = 0; i < game.units.length; i++) { list.push({ id: game.units[i].u, v: game.units[i].score }); }
    list = PS.places(list);
    for (i = 0; i < list.length; i++) {
      var ids = hUnit(list[i].id).ids;
      for (var k = 0; k < ids.length; k++) { out.push({ id: ids[k], v: list[i].v, place: list[i].place }); }
    }
    return out;
  }

  function totalRanking() {
    var list = [];
    for (var i = 0; i < order.length; i++) { list.push({ id: order[i], v: abend.total[order[i]] || 0 }); }
    return PS.places(list);
  }

  // Siegerehrung: Platz 3, dann 2, dann 1 aufdecken
  function abendCeremony() {
    var rk = totalRanking();
    abend.final = { rows: rk, stats: abendStats() };
    abend.podium = 0;
    abend.done = false;
    state.phase = 'a-final';
    update();
    var steps = [3, 2, 1], t = 600;
    for (var s = 0; s < steps.length; s++) {
      (function (place, at, last) {
        abend.timers.push(setTimeout(function () { PS.sound.drumroll(1.6); }, at));
        abend.timers.push(setTimeout(function () {
          abend.podium = 4 - place;
          if (last) { abend.done = true; update(); PS.sound.winner(); }
          else { render(); PS.sound.join(); }
        }, at + 1800));
      })(steps[s], t, s === steps.length - 1);
      t += 2600;
    }
  }

  // Auszeichnungen: nur, was in diesem Abend wirklich vorkam
  function abendStats() {
    var st = abend.stats, out = [];
    function best(map, lowWins, minVal) {
      var ids = [], val = null;
      for (var id in map) {
        if (!map.hasOwnProperty(id) || !players[id]) { continue; }
        var v = map[id];
        if (v < minVal) { continue; }
        if (val === null || (lowWins ? v < val : v > val)) { val = v; ids = [id]; }
        else if (v === val) { ids.push(id); }
      }
      return ids.length ? { ids: ids, v: val } : null;
    }
    // Teilen sich alle die Auszeichnung, ist sie nichts Besonderes → weglassen
    function add(title, b, txt) { if (b && !(b.ids.length > 1 && b.ids.length >= order.length)) { out.push({ title: title, ids: b.ids, text: txt(b.v) }); } }
    add('Bester Schätzer', best(st.spts, false, 1), function (v) { return v + ' Punkte im Schätz-Duell'; });
    add('Volltreffer-König', best(st.exact, false, 1), function (v) { return v + '× genau richtig'; });
    var avg = {};
    for (var a in st.atime) { if (st.atime.hasOwnProperty(a) && st.acount[a]) { avg[a] = Math.round(st.atime[a] / st.acount[a] / 100) / 10; } }
    add('Schnellste Finger', best(avg, true, 0), function (v) { return 'Ø ' + PS.fmt(v) + ' s pro Schätzung'; });
    add('Bester Rater', best(st.guessed, false, 1), function (v) { return v + '× erraten'; });
    add('Bester Zeichner', best(st.drawn, false, 1), function (v) { return v + ' Zeichnungen erraten'; });
    add('Bester Bluffer', best(st.bfool, false, 1), function (v) { return v + '× jemanden reingelegt'; });
    add('Lügendetektor', best(st.btruth, false, 1), function (v) { return v + '× die echte Antwort gefunden'; });
    add('Menschenkenner', best(st.kright, false, 1), function (v) { return v + '× richtig getippt'; });
    add('Offenes Buch', best(st.kopen, false, 1), function (v) { return v + '× durchschaut'; });
    add('Bester Captain', best(st.hcap, false, 1), function (v) { return v + '× richtig einsortiert'; });
    add('Klare Ansage', best(st.hright, false, 1), function (v) { return v + '× richtig verstanden worden'; });
    if (abend.seq.length > 1) { add('Meiste Spielsiege', best(st.wins, false, 1), function (v) { return v + (v === 1 ? ' Sieg' : ' Siege'); }); }
    return out;
  }

  function stopAbendTimers() {
    if (!abend) { return; }
    for (var i = 0; i < abend.timers.length; i++) { clearTimeout(abend.timers[i]); }
    abend.timers = [];
  }

  // Spieler-ID hat sich geändert (Handy neu geladen): Abend-Daten mitnehmen
  function abendRename(oldId, newId) {
    if (!abend) { return; }
    var maps = [abend.total];
    for (var k in abend.stats) { if (abend.stats.hasOwnProperty(k)) { maps.push(abend.stats[k]); } }
    for (var i = 0; i < maps.length; i++) {
      if (maps[i].hasOwnProperty(oldId)) { maps[i][newId] = maps[i][oldId]; delete maps[i][oldId]; }
    }
  }

  // ---------- Gemeinsam ----------
  function goFinal() {
    stopTick(); stopBluffTimer();
    clearTimeout(suspenseTimer); suspense = false;
    if (abend && game) { abendStanding(); return; }
    state.phase = 'final';
    update();
    PS.sound.winner();
  }

  function advance() {
    if (suspense) { return; }
    var ph = state.phase;
    if (ph === 'lobby') { if (state.kind) { startGame(); } else { setKind(state.kindSel); } }
    else if (ph === 'question') { reveal(false); }
    else if (ph === 'reveal') { game.idx++; nextQuestion(); }
    else if (ph === 'm-choose') { chooseWord(-1); }        // Zufallsbegriff
    else if (ph === 'm-draw') { endTurn(null, false); }     // Zug beenden, keiner hatte es
    else if (ph === 'm-reveal') { nextTurn(); }
    else if (ph === 'w-intro') { werNext(); }
    else if (ph === 'w-vote') { werReveal(false); }
    else if (ph === 'w-reveal') { werNext(); }
    else if (ph === 'k-vote') { kennReveal(false); }
    else if (ph === 'k-reveal') { kennNext(); }
    else if (ph === 'b-write') { bluffCollect(false); }
    else if (ph === 'b-vote') { bluffReveal(false); }
    else if (ph === 'b-reveal') { if (game.reveal.done) { game.idx++; bluffWrite(); } else { bluffShowAll(); } }
    else if (ph === 'h-intro') { hIntroDone(); }
    else if (ph === 'h-team') { hBegin(); }
    else if (ph === 'h-play') { hReveal(); }
    else if (ph === 'h-reveal') { if (game.reveal.done) { hNext(); } else { hShowAll(); } }
    else if (ph.indexOf('p-') === 0) { pubNext(); }
    else if (ph === 'final') { game = null; state.phase = 'lobby'; update(); }
    else if (ph === 'a-intro') { abendPlay(); }
    else if (ph === 'a-standing') { if (abend.i < abend.seq.length) { abendPlay(); } else { abendCeremony(); } }
    else if (ph === 'a-final') { if (abend.done) { toLobby(); } }
  }

  // Jederzeit zum Endstand springen (zählt nur die bisher vergebenen Punkte)
  function endGame() {
    var ph = state.phase;
    if (ph === 'lobby' || ph === 'final' || ph === 'a-final') { return; }
    if (ph === 'w-intro' || ph === 'a-intro') { toLobby(); return; }
    if (ph === 'p-intro' || ph === 'p-team') { toLobby(); return; }
    if ((ph === 'h-intro' || ph === 'h-team') && !abend) { toLobby(); return; }
    if (ph === 'a-standing') { abendCeremony(); return; }   // Abend vorzeitig beenden
    goFinal();
  }

  function toLobby() {
    stopTick(); stopBluffTimer(); clearTimeout(suspenseTimer); suspense = false;
    stopAbendTimers(); abend = null;
    game = null; state.phase = 'lobby'; update();
  }

  function setMode(id) {
    var m = PS.modeById(id);
    if (state.phase !== 'lobby' || state.kind !== 'einzel' || m.id !== id || !m.ready || id === 'abend') { return; }
    state.mode = id;
    state.single = id;
    PS.store.setLocal('ps_mode', id);
    update();
  }

  // Spielart wählen: 'einzel', 'abend' oder null (zurück zur Auswahl)
  function setKind(k) {
    if (state.phase !== 'lobby') { return; }
    if (k !== 'einzel' && k !== 'abend') { k = null; }
    if (k) { state.kindSel = k; }
    state.kind = k;
    state.cursor = 0;
    if (k === 'abend') { state.mode = 'abend'; }
    else { state.mode = state.single; }
    if (k === 'einzel') {   // Fernbedienung startet beim gerade gewählten Spiel
      var sm = PS.singleModes();
      for (var i = 0; i < sm.length; i++) { if (sm[i].id === state.mode) { state.cursor = i; } }
    }
    update();
  }

  // Spieleabend: Spiel dazu (hinten anhängen) oder weg; mindestens eins bleibt
  function toggleAbend(id) {
    var next = abendSeq.slice(), k = next.indexOf(id);
    if (k >= 0) { if (next.length < 2) { flash('Mindestens ein Spiel muss dabei sein.'); return; } next.splice(k, 1); }
    else { next.push(id); }
    abendSeq = PS.cleanSeq(next);
    PS.store.setLocal('ps_abend_seq', abendSeq.join(','));
    update();
  }
  function setRounds(n) {
    var opts = PS.modeById(state.mode).rounds;
    for (var k = 0; k < opts.length; k++) { if (opts[k].n === n) { state.roundsBy[state.mode] = n; update(); return; } }
  }

  // Was die Fernbedienung im Menü der Reihe nach ansteuert: Spiele, Längen, Start
  function menuItems() {
    var items = [], k;
    var games = state.kind === 'abend' ? PS.abendModes() : PS.singleModes();
    for (k = 0; k < games.length; k++) { items.push({ t: 'game', id: games[k].id }); }
    var opts = PS.modeById(state.mode).rounds;
    if (opts.length > 1) { for (k = 0; k < opts.length; k++) { items.push({ t: 'len', n: opts[k].n }); } }
    items.push({ t: 'go' });
    return items;
  }
  function pickGame(id) { if (state.kind === 'abend') { toggleAbend(id); } else { setMode(id); } }

  // Fernbedienung ◀ ▶ im Menü
  function stepMode(dir) {
    if (!state.kind) { state.kindSel = state.kindSel === 'einzel' ? 'abend' : 'einzel'; render(); return; }
    var n = menuItems().length;
    state.cursor = (Math.min(state.cursor, n - 1) + dir + n) % n;
    render();
  }

  // Fernbedienung OK im Menü
  function lobbyOk() {
    if (!state.kind) { setKind(state.kindSel); return; }
    var items = menuItems(), it = items[Math.min(state.cursor, items.length - 1)];
    if (it.t === 'game') { pickGame(it.id); return; }
    if (it.t === 'len') { setRounds(it.n); return; }
    startGame();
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

  function update() {
    if (state.phase === 'lobby') { hDropBots(); }
    render(); broadcast();
  }

  function render() {
    var ph = state.phase;
    PS.setTheme('tv', ph, game ? game.mode : state.mode);
    var screen = (ph.indexOf('m-') === 0) ? 'malen' : ph;
    if (ph.indexOf('w-') === 0) { screen = 'w' + ph.slice(2); }   // w-vote → wvote
    if (ph.indexOf('a-') === 0) { screen = 'a' + ph.slice(2); }   // a-standing → astanding
    if (ph.indexOf('k-') === 0) { screen = 'k' + ph.slice(2); }   // k-vote → kvote
    if (ph.indexOf('b-') === 0) { screen = 'b' + ph.slice(2); }   // b-write → bwrite
    if (ph.indexOf('h-') === 0) { screen = 'h' + ph.slice(2); }   // h-play → hplay
    if (ph.indexOf('p-') === 0) { screen = 'p' + ph.slice(2); }   // p-ask → pask
    var screens = ['lobby', 'question', 'reveal', 'final', 'malen', 'wintro', 'wvote', 'wreveal', 'aintro', 'astanding', 'afinal',
                   'bwrite', 'bvote', 'breveal', 'kvote', 'kreveal', 'hintro', 'hteam', 'hplay', 'hreveal',
                   'pintro', 'pteam', 'pround', 'pask', 'pjudge', 'preveal'];
    for (var i = 0; i < screens.length; i++) {
      $('tv-' + screens[i]).className = (screen === screens[i]) ? 'screen' : 'screen hidden';
    }
    // Kleiner Hinweis oben rechts, solange ein Spiel des Abends läuft
    if (abend && game) {
      $('tv-abend-badge').textContent = 'Spieleabend · Spiel ' + (abend.i + 1) + ' von ' + abend.seq.length;
      $('tv-abend-badge').className = 'a-badge';
    } else { $('tv-abend-badge').className = 'a-badge hidden'; }
    if (order.length > 7 && (ph === 'a-standing' || ph === 'a-final')) {   // viele Spieler: Tabellen kompakter
      $('tv-' + screen).className = 'screen compact' + (order.length > 14 ? ' tiny' : '');
    }
    if (ph === 'a-intro') { renderAbendIntro(); }
    if (ph === 'a-standing') { renderAbendStanding(); }
    if (ph === 'a-final') { renderAbendFinal(); }
    renderSticker(ph);
    if (ph === 'lobby') { renderLobby(); }
    if (ph === 'question') { renderQuestion(); }
    if (ph === 'reveal') { renderReveal(); }
    if (ph === 'final') { renderFinal(); }
    if (screen === 'malen') { renderMalen(); }
    if (ph === 'w-vote') { renderWerVote(); }
    if (ph === 'w-reveal') { renderWerReveal(); }
    if (ph === 'b-write') { renderBluffWrite(); }
    if (ph === 'b-vote') { renderBluffVote(); }
    if (ph === 'b-reveal') { renderBluffReveal(); }
    if (ph === 'k-vote') { renderKennVote(); }
    if (ph === 'k-reveal') { renderKennReveal(); }
    if (ph === 'h-intro') { renderHIntro(); }
    if (ph === 'h-team') { renderHTeam(); }
    if (ph === 'h-play') { renderHPlay(); }
    if (ph === 'h-reveal') { renderHReveal(); }
    if (ph.indexOf('p-') === 0) { renderPub(); }
  }

  function tile(cls, attr, name, desc) {
    return '<div class="mode' + cls + '" ' + attr + '><div class="mode-name">' + name + '</div><div class="mode-desc">' + desc + '</div></div>';
  }

  function renderLobby() {
    var html = '', i, kind = state.kind, items = kind ? menuItems() : [], cur = Math.min(state.cursor, items.length - 1);
    function focus(t, v) { var it = items[cur]; return (it && it.t === t && (it.id === v || it.n === v || t === 'go')) ? ' focus' : ''; }
    $('tv-step1').className = kind ? 'step' : 'hidden';
    $('tv-step2').className = (kind && PS.modeById(state.mode).rounds.length > 1) ? 'step' : 'hidden';
    $('tv-step3').className = kind ? 'step-num' : 'hidden';
    $('tv-order').className = kind === 'abend' ? 'order' : 'order hidden';
    $('tv-soon').className = kind ? 'soon-row' : 'soon-row hidden';
    if (!kind) {
      $('tv-lobby-title').textContent = 'Was wollt ihr spielen?';
      $('tv-lobby-title').className = 'lobby-title';
      html += tile(' kind' + (state.kindSel === 'einzel' ? ' selected' : ''), 'data-kind="einzel"', '🎲 Einzelspiel', 'Ein Spiel aussuchen und los.');
      html += tile(' kind' + (state.kindSel === 'abend' ? ' selected' : ''), 'data-kind="abend"', '🏆 Spieleabend',
                   'Mehrere Spiele hintereinander, Platzpunkte, Siegerehrung.');
      $('tv-start').textContent = 'Weiter';
      $('tv-lobby-hint').textContent = 'Wählen mit ◀ ▶ auf der Fernbedienung oder am Handy des Spielleiters (★), weiter mit OK.';
    } else {
      var abendKind = kind === 'abend';
      $('tv-lobby-title').textContent = abendKind ? 'Spieleabend' : 'Einzelspiel';
      $('tv-lobby-title').className = 'lobby-title tag ' + (abendKind ? 'tag-abend' : 'tag-einzel');
      $('tv-step1-title').textContent = abendKind ? 'Welche Spiele?' : 'Welches Spiel?';
      $('tv-step1-hint').textContent = abendKind ? 'OK = dazu oder weg' : 'eins auswählen';
      var games = abendKind ? PS.abendModes() : PS.singleModes();
      for (i = 0; i < games.length; i++) {
        var g = games[i], pos = abendSeq.indexOf(g.id);
        var on = abendKind ? pos >= 0 : g.id === state.mode;
        var num = (abendKind && on) ? '<span class="pick-num">' + (pos + 1) + '</span>' : '';
        html += tile((on ? ' selected' : (abendKind ? ' off' : '')) + focus('game', g.id), 'data-mode="' + g.id + '"',
                     num + PS.esc(g.short || g.name), abendKind ? (on ? 'dabei' : 'nicht dabei') : PS.esc(g.desc));
      }
      // Noch nicht fertige Spiele nur als kleiner Hinweis
      var soon = '';
      for (i = 0; i < PS.MODES.length; i++) {
        if (!PS.MODES[i].ready) { soon += '<span class="soon">' + PS.esc(PS.MODES[i].name) + ' · bald</span>'; }
      }
      $('tv-soon').innerHTML = soon;
      if (abendKind) {
        var names = [];
        for (i = 0; i < abendSeq.length; i++) { names.push(PS.esc(PS.modeById(abendSeq[i]).name)); }
        $('tv-order').innerHTML = 'Reihenfolge: <span class="order-box">' + names.join(' → ') + '</span>';
      }
      // Länge
      var opts = PS.modeById(state.mode).rounds, lh = '';
      for (i = 0; i < opts.length; i++) {
        lh += '<div class="len' + (opts[i].n === curRounds() ? ' selected' : '') + focus('len', opts[i].n) + '" data-len="' + opts[i].n + '">' +
              '<div class="len-name">' + opts[i].l + '</div><div class="len-sub">' + PS.esc(opts[i].s) + '</div></div>';
      }
      $('tv-lens').innerHTML = opts.length > 1 ? lh : '';
      $('tv-step2-hint').textContent = abendKind ? 'gilt für alle Spiele' : '';
      $('tv-start').textContent = abendKind ? 'Spieleabend starten!' : (PS.modeById(state.mode).short || PS.modeById(state.mode).name) + ' starten!';
      $('tv-lobby-hint').textContent = '◀ ▶ wählen · OK = antippen · Zurück-Taste = Spielart wechseln';
    }
    $('tv-start').className = 'big' + (kind ? focus('go') : '');
    if (!kind) { $('tv-lens').innerHTML = ''; }
    $('tv-modes').className = kind ? 'modes games' : 'modes';
    $('tv-modes').innerHTML = html;
    $('tv-back').className = kind ? '' : 'hidden';
    var tiles = $('tv-modes').querySelectorAll('.mode');
    for (var t = 0; t < tiles.length; t++) {
      tiles[t].onclick = function () {
        if (this.getAttribute('data-kind')) { setKind(this.getAttribute('data-kind')); }
        else if (this.getAttribute('data-mode')) { pickGame(this.getAttribute('data-mode')); }
      };
    }
    var lens = $('tv-lens').querySelectorAll('.len');
    for (var l = 0; l < lens.length; l++) {
      lens[l].onclick = function () { setRounds(parseInt(this.getAttribute('data-len'), 10)); };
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
    if (!state.kind) {
      $('tv-settings').textContent = '';
    } else if (state.mode === 'abend') {
      $('tv-settings').textContent = '';
    } else if (state.mode === 'bluff') {
      $('tv-settings').textContent = PS.modeById('bluff').name + ': ' + n + ' Fragen · 2 Minuten zum Schreiben · ab 3 Spielern';
    } else if (state.mode === 'kennst') {
      $('tv-settings').textContent = PS.modeById('kennst').name + ' ' + (n ? n + ' Fragen' : 'Jeder ist einmal dran') + ' · ' + KENN_SECONDS + ' Sekunden pro Frage';
    } else if (state.mode === 'scheiss') {
      $('tv-settings').textContent = 'Heißer Scheiß · endlos · ab 4 Spielern, ab ' + TEAM_MIN + ' auch in Teams · ab 18' + (state.bots ? ' · mit 2 virtuellen Spielern' : '');
    } else if (state.mode === 'pub') {
      $('tv-settings').textContent = 'Pub-Quiz · ' + PUBQUIZ.rounds.length + ' Runden · in Teams oder einzeln · ein Quizmaster wertet am Handy';
    } else if (state.mode === 'werwuerde') {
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
    if (isBluff()) {
      var w = state.phase === 'b-write', total = (w ? BLUFF_WRITE : BLUFF_VOTE) * 1000, pre = w ? 'tv-bw-' : 'tv-bv-';
      var sec = Math.ceil(left / 1000);
      $(pre + 'time').textContent = w && sec >= 60 ? Math.floor(sec / 60) + ':' + (sec % 60 < 10 ? '0' : '') + (sec % 60) : sec;
      $(pre + 'bar').style.width = (left / total * 100) + '%';
      return;
    }
    if (isKennst()) {
      $('tv-kv-time').textContent = Math.ceil(left / 1000);
      $('tv-kv-bar').style.width = (left / (KENN_SECONDS * 1000) * 100) + '%';
      return;
    }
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

  // Comic-Aufkleber oben rechts bei Auflösungen
  var lastSticker = '';
  function renderSticker(ph) {
    var t = '';
    if (!suspense && game && game.reveal) {
      if (ph === 'reveal') {
        t = 'BÄM!';
        for (var i = 0; i < game.reveal.results.length; i++) { if (game.reveal.results[i].exact) { t = 'VOLLTREFFER!'; } }
      }
      if (ph === 'm-reveal') { t = game.reveal.winnerId ? 'ERRATEN!' : 'UPS!'; }
      if (ph === 'w-reveal') { t = 'PROST!'; }
      if (ph === 'k-reveal') { t = !game.reveal.right ? 'HÄ?!' : (game.reveal.right * 2 >= game.reveal.tips ? 'DURCHSCHAUT!' : 'AHA!'); }
      if (ph === 'h-reveal' && game.reveal.done) { t = game.reveal.all ? 'VOLLTREFFER!' : (game.reveal.right ? 'HEISS!' : 'SCHEISSE!'); }
      if (ph === 'p-reveal') { t = game.reveal.kind === 'witz' ? 'APPLAUS!' : (game.reveal.any ? 'TREFFER!' : 'UPS!'); }
      if (ph === 'b-reveal' && game.reveal.done) { t = game.reveal.knows.length ? 'VOLLTREFFER!' : 'ERWISCHT!'; }
    }
    if (ph === 'a-standing') { t = 'ZACK!'; }
    if (ph === 'a-final' && abend && abend.done) { t = 'BOOM!'; }
    var el = $('tv-sticker');
    if (!t) { el.className = 'sticker hidden'; lastSticker = ''; return; }
    el.textContent = t;
    if (t !== lastSticker) { el.className = 'sticker'; void el.offsetWidth; el.className = 'sticker pop'; }
    lastSticker = t;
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
    $('tv-r-next').textContent = last ? (abend ? 'Zum Zwischenstand' : 'Zum Endstand') : 'Nächste Frage';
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
      $('tv-m-next').textContent = game.turn >= game.total ? (abend ? 'Zum Zwischenstand' : 'Zum Endstand') : 'Nächster Zug';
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

  // ---------- Darstellung Bluff-Quiz ----------
  var LETTERS = 'ABCDEFGHIJ';
  function bluffRound() { return 'Frage ' + (game.idx + 1) + ' von ' + game.questions.length; }
  function doneChips(map, skip) {
    var pl = playerList(), html = '';
    for (var i = 0; i < pl.length; i++) {
      if (skip && skip.indexOf(pl[i].id) >= 0) { continue; }
      var done = map.hasOwnProperty(pl[i].id);
      html += '<span class="chip' + (done ? ' done' : '') + '">' + av(pl[i]) + PS.esc(pl[i].name) + (done ? ' ✔' : '') + '</span>';
    }
    return html;
  }
  function avs(ids) {
    var h = '';
    for (var i = 0; i < ids.length; i++) { if (players[ids[i]]) { h += av(players[ids[i]], 'small'); } }
    return h;
  }

  function renderBluffWrite() {
    $('tv-bw-round').textContent = bluffRound();
    $('tv-bw-text').textContent = game.questions[game.idx].q;
    $('tv-bw-players').innerHTML = doneChips(game.answers);
    renderCountdown();
  }

  function renderBluffVote() {
    $('tv-bv-round').textContent = bluffRound();
    $('tv-bv-text').textContent = game.questions[game.idx].q;
    var html = '';
    for (var i = 0; i < game.options.length; i++) {
      html += '<div class="b-opt"><span class="b-let">' + LETTERS.charAt(i) + '</span><span class="b-txt">' + PS.esc(game.options[i].t) + '</span></div>';
    }
    $('tv-bv-opts').innerHTML = html;
    $('tv-bv-players').innerHTML = doneChips(game.votes, game.knows);
    $('tv-bv-knows').innerHTML = game.knows.length ? avs(game.knows) + ' ' + namesOf(game.knows) +
      (game.knows.length > 1 ? ' kennen' : ' kennt') + ' die echte Antwort schon (+2) und ' + (game.knows.length > 1 ? 'tippen' : 'tippt') + ' nicht mit.' : '';
    renderCountdown();
  }

  function renderBluffReveal() {
    var r = game.reveal, html = '', shown = {}, i;
    for (i = 0; i < r.step; i++) { shown[r.seq[i]] = true; }
    $('tv-br-round').textContent = bluffRound();
    $('tv-br-text').textContent = r.question;
    for (i = 0; i < r.options.length; i++) {
      var o = r.options[i], open = !!shown[i], info = '';
      if (open && o.real) {
        info = '<span class="b-tag b-real">ECHT!</span>' + (o.voters.length ? '<span class="b-who">gefunden: ' + avs(o.voters) + '</span>' :
               '<span class="b-who">keiner hat’s gefunden</span>');
      } else if (open) {
        info = '<span class="b-tag">BLUFF</span><span class="b-who">von ' + avs(o.authors) + namesOf(o.authors) + '</span>' +
               (o.voters.length ? '<span class="b-who b-fooled">reingefallen: ' + avs(o.voters) + '</span>' : '');
      }
      html += '<div class="b-opt' + (open ? (o.real ? ' real' : ' bluff') : '') + '"><span class="b-let">' + LETTERS.charAt(i) +
              '</span><span class="b-txt">' + PS.esc(o.t) + '</span><span class="b-info">' + info + '</span></div>';
    }
    $('tv-br-opts').innerHTML = html;
    $('tv-br-knows').innerHTML = r.knows.length ? avs(r.knows) + ' ' + namesOf(r.knows) + ' hatte' + (r.knows.length > 1 ? 'n' : '') +
      ' die echte Antwort geschrieben: +2' : '';
    $('tv-br-after').className = r.done ? '' : 'invisible';
    if (r.done) {
      // Eine Tabelle: Platz, Name, was in dieser Frage passiert ist, Punkte dieser Frage, Gesamt
      var ph = '<div class="row b-head"><span class="r-name">Punktestand</span><span class="r-val">diese Frage</span>' +
               '<span class="r-pts"></span><span class="r-tot">Gesamt</span></div>';
      var rows = r.rows.slice(), sc = {};
      for (i = 0; i < rows.length; i++) { sc[rows[i].id] = players[rows[i].id] ? players[rows[i].id].score : 0; }
      rows.sort(function (a, b) { return sc[b.id] - sc[a.id]; });
      for (i = 0; i < rows.length; i++) {
        var x = rows[i], p = players[x.id], parts = [];
        if (!p) { continue; }
        if (x.knows) { parts.push('echte geschrieben'); }
        if (x.found) { parts.push('echte gefunden'); }
        if (x.voted && !x.found) { parts.push('reingefallen'); }
        if (x.fooled) { parts.push(x.fooled + '× reingelegt'); }
        if (!x.wrote) { parts.push('kein Bluff'); }
        ph += '<div class="row' + (x.pts > 0 ? ' win' : '') + '"><span class="r-name">' + (i + 1) + '. ' + av(p, 'small') + PS.esc(p.name) +
              '</span><span class="r-val">' + PS.esc(parts.join(', ')) + '</span><span class="r-pts">' + (x.pts ? '+' + x.pts : '') +
              '</span><span class="r-tot">' + p.score + '</span></div>';
      }
      $('tv-br-results').innerHTML = ph;
    }
    var last = game.idx + 1 >= game.questions.length;
    $('tv-br-next').textContent = !r.done ? 'Alles aufdecken' : (last ? (abend ? 'Zum Zwischenstand' : 'Zum Endstand') : 'Nächste Frage');
    $('tv-br-end').className = (r.done && last) ? 'hidden' : '';
  }

  // ---------- Darstellung „Wie gut kennst du …?“ ----------
  function kennRound() { return 'Frage ' + game.turn + ' von ' + game.total; }

  function renderKennVote() {
    var s = players[game.starId], html = '';
    $('tv-kvote').className = order.length > 12 ? 'screen many' : 'screen';
    $('tv-kv-round').textContent = kennRound();
    $('tv-kv-star').innerHTML = s ? 'Wie gut kennt ihr ' + av(s) + PS.esc(s.name) + '?' : '';
    $('tv-kv-text').textContent = kennText();
    for (var i = 0; i < game.q.o.length; i++) {
      html += '<div class="b-opt"><span class="b-let">' + LETTERS.charAt(i) + '</span><span class="b-txt">' + PS.esc(game.q.o[i]) + '</span></div>';
    }
    $('tv-kv-opts').innerHTML = html;
    $('tv-kv-players').innerHTML = doneChips(game.votes);
    renderCountdown();
  }

  function renderKennReveal() {
    var r = game.reveal, html = '', i, s = players[r.starId];
    $('tv-kreveal').className = 'screen' + (suspense ? ' suspense' : '') + (order.length > 12 ? ' many' : '');
    $('tv-kr-round').textContent = kennRound();
    $('tv-kr-text').textContent = r.question;
    for (i = 0; i < r.options.length; i++) {
      var o = r.options[i], real = !suspense && r.answer === i;
      html += '<div class="b-opt' + (real ? ' real' : (suspense ? '' : ' nope')) + '"><span class="b-let">' + LETTERS.charAt(i) +
              '</span><span class="b-txt">' + PS.esc(o.t) + '</span><span class="b-info">' + (suspense ? '' : avs(o.voters)) + '</span></div>';
    }
    $('tv-kr-opts').innerHTML = html;
    if (suspense) { $('tv-kr-sum').innerHTML = 'Und die Antwort ist …'; $('tv-kr-score').innerHTML = ''; return; }
    var who = (s ? av(s, 'small') : '') + ' ' + PS.esc(r.starName), t;
    if (r.answer < 0) { t = who + ' hat nicht geantwortet – keine Punkte.'; }
    else if (!r.tips) { t = 'Niemand hat getippt.'; }
    else if (!r.right) { t = 'Keiner kennt ' + who + ' wirklich!'; }
    else { t = r.right + ' von ' + r.tips + (r.right === 1 ? ' lag' : ' lagen') + ' richtig: +2 · ' + who + ' bekommt +1'; }
    $('tv-kr-sum').innerHTML = t;
    var rk = PS.places(playerList().map(function (p) { return { id: p.id, v: p.score }; })), sh = '';
    for (i = 0; i < rk.length; i++) {
      var p = players[rk[i].id], pt = r.pts[p.id];
      sh += '<div class="k-cell' + (pt ? ' win' : '') + '"><span class="k-n">' + rk[i].place + '. ' + av(p, 'small') + PS.esc(p.name) +
            '</span><span class="k-p">' + (pt ? '+' + pt : '') + '</span><span>' + p.score + '</span></div>';
    }
    $('tv-kr-score').innerHTML = sh;
    var last = game.turn >= game.total;
    $('tv-kr-next').textContent = last ? (abend ? 'Zum Zwischenstand' : 'Zum Endstand') : 'Nächste Frage';
    $('tv-kr-end').className = last ? 'hidden' : '';
  }

  // ---------- Darstellung „Heißer Scheiß“ ----------
  function hWho(u, cls) {
    var h = '', n = [];
    for (var i = 0; i < u.ids.length; i++) { var p = players[u.ids[i]]; if (p) { h += av(p, cls); n.push(PS.esc(p.name)); } }
    return h + '<span class="h-names">' + n.join(' &amp; ') + '</span>';
  }
  function hRound() { return 'Runde ' + game.turn + (abend ? ' von ' + game.units.length : ''); }
  function hSize() { return game.units.length > 9 ? (game.units.length > 16 ? ' many huge' : ' many') : ''; }
  function hScale(pre) {
    $(pre + 'text').textContent = game.q.t;
    $(pre + 'low').textContent = game.q.a;
    $(pre + 'high').textContent = game.q.b;
  }

  function renderHIntro() {
    var can = hCanTeam(), team = can && game.teams;
    $('tv-hi-choice').className = can ? 'modes h-choice' : 'hidden';
    $('tv-hi-choice').innerHTML = can ?
      tile(' kind' + (team ? '' : ' selected'), 'data-team="0"', 'Einzeln', 'Jeder spielt für sich.') +
      tile(' kind' + (team ? ' selected' : ''), 'data-team="1"', 'In Teams', 'Zu zweit: eine Zahl, gemeinsame Punkte.') : '';
    var ts = $('tv-hi-choice').querySelectorAll('.mode');
    for (var i = 0; i < ts.length; i++) { ts[i].onclick = function () { hSetTeams(this.getAttribute('data-team') === '1'); }; }
    $('tv-hi-go').textContent = team ? 'Weiter zur Teamwahl' : 'Los geht’s';
    $('tv-hi-lobby').className = abend ? 'hidden' : '';
  }

  function renderHTeam() {
    var pl = playerList(), html = '', seen = {}, open = 0;
    for (var i = 0; i < pl.length; i++) {
      var p = pl[i], m = game.pairs[p.id];
      if (seen[p.id]) { continue; }
      if (m && m !== 'solo' && players[m]) {
        seen[m] = true;
        html += '<div class="h-cell ok">' + hWho({ ids: [p.id, m] }) + '</div>';
      } else {
        if (!m) { open++; }
        html += '<div class="h-cell' + (m ? ' ok' : ' open') + '">' + hWho({ ids: [p.id] }) + '<span class="h-tag">' + (m ? 'alleine' : 'sucht …') + '</span></div>';
      }
    }
    $('tv-ht-list').innerHTML = html;
    $('tv-hteam').className = order.length > 12 ? 'screen many' : 'screen';
    $('tv-ht-info').textContent = open ? 'Wer kein Team hat, spielt alleine.' : 'Alle sind bereit!';
  }

  function renderHPlay() {
    $('tv-hplay').className = 'screen' + hSize();
    $('tv-hp-round').textContent = hRound();
    hScale('tv-hp-');
    $('tv-hp-cap').innerHTML = 'Captain: ' + hWho(hUnit(game.cap));
    var html = '', i, open = 0;
    for (i = 0; i < game.say.length; i++) {
      if (game.botSay[game.say[i]]) { html += '<div class="h-bot">' + hWho(hUnit(game.say[i])) + '<span>' + PS.esc(game.botSay[game.say[i]]) + '</span></div>'; }
    }
    $('tv-hp-bots').innerHTML = html;
    if (html) { $('tv-hplay').className += ' bots'; }
    html = '';
    for (i = 0; i < game.say.length; i++) {
      if (game.sort.indexOf(game.say[i]) >= 0) { continue; }
      open++;
      html += '<div class="h-cell">' + hWho(hUnit(game.say[i])) + '</div>';
    }
    $('tv-hp-open').innerHTML = html;
    $('tv-hp-openbox').className = open ? '' : 'hidden';
    html = '';
    for (i = 0; i < game.sort.length; i++) {
      html += (i ? '<span class="h-lt">‹</span>' : '') + '<div class="h-cell placed">' + hWho(hUnit(game.sort[i])) + '</div>';
    }
    $('tv-hp-sort').innerHTML = html || '<div class="muted">Hier erscheint gleich, wie der Captain sortiert.</div>';
    $('tv-hp-next').className = open ? 'hidden' : 'big';
  }

  function renderHReveal() {
    var r = game.reveal, html = '', i;
    $('tv-hreveal').className = 'screen' + hSize();
    $('tv-hr-round').textContent = hRound();
    hScale('tv-hr-');
    for (i = 0; i < r.rows.length; i++) {
      var x = r.rows[i], open = i < r.step, un = hUnit(x.u);
      html += (i ? '<span class="h-lt">‹</span>' : '') + '<div class="h-cell' + (open ? (x.ok ? ' ok' : ' no') : '') + '"><span class="h-num">' +
              (open ? x.num : '?') + '</span>' + (un ? hWho(un) : '') + '</div>';
    }
    $('tv-hr-list').innerHTML = html;
    $('tv-hr-after').className = r.done ? '' : 'invisible';
    var c = hUnit(game.cap);
    $('tv-hr-sum').innerHTML = !r.done ? '' : 'Captain ' + (c ? hWho(c, 'small') : '') + ': ' + r.right + ' von ' + r.rows.length + ' richtig' +
      (r.all ? ' – alles richtig, +2 extra!' : '') + ' <b class="good">+' + r.capPts + '</b>';
    if (r.done) {
      var rk = hRanking(), got = {}, sh = '';
      for (i = 0; i < r.rows.length; i++) { got[r.rows[i].u] = r.rows[i].ok ? 1 : 0; }
      got[game.cap] = r.capPts;
      for (i = 0; i < rk.length; i++) {
        var un2 = hUnit(rk[i].id), g = got[rk[i].id];
        sh += '<div class="k-cell' + (g ? ' win' : '') + '"><span class="k-n">' + rk[i].place + '. ' + hWho(un2, 'small') +
              '</span><span class="k-p">' + (g ? '+' + g : '') + '</span><span>' + rk[i].v + '</span></div>';
      }
      $('tv-hr-score').innerHTML = sh;
    }
    var last = hLast();
    $('tv-hr-next').textContent = !r.done ? 'Alles aufdecken' : (last ? 'Zum Zwischenstand' : 'Nächste Runde');
    $('tv-hr-end').className = (r.done && last) ? 'hidden' : '';
  }
  function hRanking() {
    var list = [];
    for (var i = 0; i < game.units.length; i++) { if (game.units[i].ids.length) { list.push({ id: game.units[i].u, v: game.units[i].score }); } }
    return PS.places(list);
  }
  function renderHFinal() {
    var rk = hRanking(), html = '', win = [], n = 0, wide = rk.length > 6;   // viele Spieler: Endstand in Spalten
    for (var i = 0; i < rk.length; i++) {
      var un = hUnit(rk[i].id);
      if (rk[i].place === 1 && rk[i].v > 0) { win.push('<span class="h-win">' + hWho(un) + '</span>'); n += un.ids.length; }
      html += wide ? '<div class="k-cell"><span class="k-n">' + rk[i].place + '. ' + hWho(un, 'small') + '</span><span>' + rk[i].v + '</span></div>' :
        '<div class="row"><span class="r-name">' + rk[i].place + '. ' + hWho(un, 'small') + '</span><span class="r-pts">' + rk[i].v + '</span></div>';
    }
    $('tv-f-winner').innerHTML = !n ? 'Spiel beendet' : (win.length > 2 ? win.length + '-facher Gleichstand!' : win.join(' ') + (n > 1 ? ' gewinnen!' : ' gewinnt!'));
    $('tv-f-score').className = wide ? 'k-score' : 'table narrow';
    $('tv-f-score').innerHTML = html;
  }

  // ---------- Darstellung Pub-Quiz ----------
  function pubWho(un, cls, max) {
    var h = '';
    for (var i = 0; i < un.ids.length && i < (max || 4); i++) { if (players[un.ids[i]]) { h += av(players[un.ids[i]], cls); } }
    return h + '<span class="h-names">' + PS.esc(un.name) + '</span>';
  }
  function pubRanking() {
    var list = [];
    for (var i = 0; i < game.units.length; i++) { list.push({ id: game.units[i].u, v: game.units[i].score }); }
    return PS.places(list);
  }
  function pubTable() {
    var rk = pubRanking(), h = '';
    for (var i = 0; i < rk.length; i++) {
      h += '<div class="k-cell"><span class="k-n">' + rk[i].place + '. ' + pubWho(pubUnit(rk[i].id), 'small', 1) + '</span><span>' + rk[i].v + '</span></div>';
    }
    return h;
  }
  function pubLabel() {
    var q = pubQ();
    return 'Runde ' + (q.r + 1) + ': ' + PUBQUIZ.rounds[q.r].name + ' · Frage ' + q.n + ' von ' + q.of;
  }
  function pubSize() { return game.units.length > 6 ? ' many' : ''; }

  function renderPub() {
    var ph = state.phase, m = game.master ? players[game.master] : null, html = '', i, un;
    if (ph === 'p-intro') {
      $('tv-pi-master').innerHTML = m ? 'Quizmaster: ' + av(m) + PS.esc(m.name) : 'Quizmaster gesucht! Bitte am Handy anmelden.';
      $('tv-pi-master').className = m ? 'pub-master ok' : 'pub-master';
      $('tv-pi-go').className = m ? 'big' : 'hidden';
    }
    if (ph === 'p-team') {
      $('tv-pteam').className = 'screen' + pubSize();
      for (i = 0; i < game.units.length; i++) {
        un = game.units[i];
        var names = [];
        for (var k = 0; k < un.ids.length; k++) { if (players[un.ids[k]]) { names.push(players[un.ids[k]].name); } }
        html += '<div class="h-cell ok pub-team"><div>' + pubWho(un) + '</div>' + (un.solo ? '<small>spielt alleine</small>' : '<small>' + PS.esc(names.join(', ')) + '</small>') + '</div>';
      }
      $('tv-pt-list').innerHTML = html || '<div class="muted">Noch keine Teams.</div>';
      var open = [];
      for (i = 0; i < order.length; i++) { if (order[i] !== game.master && !pubUnitOf(order[i])) { open.push(order[i]); } }
      $('tv-pt-info').innerHTML = open.length ? 'Noch ohne Team: ' + namesOf(open) + '. Wer übrig bleibt, spielt alleine.' : 'Alle sind bereit!';
      $('tv-pt-go').className = 'big';
    }
    if (ph === 'p-round') {
      var R = PUBQUIZ.rounds[pubQ().r];
      $('tv-po-no').textContent = 'Runde ' + (pubQ().r + 1) + ' von ' + PUBQUIZ.rounds.length;
      $('tv-po-name').textContent = R.name;
      $('tv-po-hint').textContent = R.hint;
      $('tv-po-score').innerHTML = pubQ().r ? pubTable() : '';
      $('tv-po-title').className = pubQ().r ? 'h-sub' : 'hidden';
    }
    if (ph === 'p-ask') {
      $('tv-pa-round').textContent = pubLabel();
      $('tv-pa-text').textContent = pubQ().d.q;
      $('tv-pa-hint').textContent = pubQ().d.hint;
      for (i = 0; i < game.units.length; i++) {
        un = game.units[i];
        var done = game.answers.hasOwnProperty(un.u);
        html += '<span class="chip' + (done ? ' done' : '') + '">' + pubWho(un) + (done ? ' ✔' : '') + '</span>';
      }
      $('tv-pa-units').innerHTML = html;
    }
    if (ph === 'p-judge') {
      var witz = pubQ().d.k === 'witz';
      $('tv-pj-round').textContent = pubLabel();
      $('tv-pj-text').textContent = pubQ().d.q;
      if (witz) {
        for (i = 0; i < game.letters.length; i++) {
          html += '<div class="b-opt"><span class="b-let">' + LETTERS_LONG.charAt(i) + '</span><span class="b-txt">' + PS.esc(game.answers[game.letters[i]]) + '</span></div>';
        }
      }
      $('tv-pjudge').className = 'screen' + (game.letters.length > 5 ? ' many' : '');
      $('tv-pj-opts').innerHTML = html;
      $('tv-pj-info').textContent = witz ? (html ? 'Der lauteste Applaus gewinnt!' : 'Keine Antworten.') : 'Zeit ist um! Der Quizmaster wertet …';
    }
    if (ph === 'p-reveal') {
      var r = game.reveal, isW = r.kind === 'witz';
      $('tv-preveal').className = 'screen' + (suspense ? ' suspense' : '') + pubSize();
      $('tv-pr-round').textContent = pubLabel();
      $('tv-pr-text').textContent = pubQ().d.q;
      $('tv-pr-label').textContent = isW ? 'Der lauteste Applaus geht an …' : 'Richtige Antwort';
      if (suspense) { $('tv-pr-answer').textContent = '?'; $('tv-pr-table').innerHTML = ''; return; }
      var win = [], got = {}, rk = pubRanking();
      for (i = 0; i < r.rows.length; i++) { got[r.rows[i].u] = r.rows[i]; if (r.rows[i].pts && pubUnit(r.rows[i].u)) { win.push(pubUnit(r.rows[i].u).name); } }
      $('tv-pr-answer').textContent = isW ? (win.join(' & ') || 'niemanden') : r.answer;
      html = '<div class="row b-head"><span class="pub-c1">Team</span><span class="pub-c2">Antwort</span><span class="pub-c3"></span><span class="pub-c4">Gesamt</span></div>';
      for (i = 0; i < rk.length; i++) {
        var g = got[rk[i].id] || { text: '', pts: 0 };
        html += '<div class="row' + (g.pts ? ' win' : '') + '"><span class="pub-c1">' + rk[i].place + '. ' + pubWho(pubUnit(rk[i].id), 'small', 1) + '</span><span class="pub-c2">' +
                (g.text ? PS.esc(g.text) : '<span class="muted">keine Antwort</span>') + '</span><span class="pub-c3">' + (g.pts ? '+' + g.pts : '') +
                '</span><span class="pub-c4">' + rk[i].v + '</span></div>';
      }
      $('tv-pr-table').innerHTML = html;
      var end = game.idx + 1 >= game.list.length;
      $('tv-pr-next').textContent = end ? 'Zum Endstand' : (game.list[game.idx + 1].r !== pubQ().r ? 'Nächste Runde' : 'Nächste Frage');
      $('tv-pr-end').className = end ? 'hidden' : '';
    }
  }
  var LETTERS_LONG = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

  function renderPubFinal() {
    var rk = pubRanking(), html = '', win = [], n = 0, wide = rk.length > 6;
    for (var i = 0; i < rk.length; i++) {
      var un = pubUnit(rk[i].id);
      if (rk[i].place === 1 && rk[i].v > 0) { win.push('<span class="h-win">' + pubWho(un) + '</span>'); n++; }
      html += '<div class="row"><span class="r-name">' + rk[i].place + '. ' + pubWho(un, 'small', 2) + '</span><span class="r-pts">' + rk[i].v + '</span></div>';
    }
    $('tv-f-winner').innerHTML = !n ? 'Spiel beendet' : (n > 2 ? n + '-facher Gleichstand!' : win.join(' ') + (n > 1 ? ' gewinnen!' : ' gewinnt!'));
    $('tv-f-score').className = wide ? 'k-score' : 'table narrow';
    $('tv-f-score').innerHTML = wide ? pubTable() : html;
  }

  // ---------- Darstellung Spieleabend ----------
  function abendLenText(id) {
    var m = PS.modeById(id), r = m.rounds[Math.min(abend.len, m.rounds.length - 1)];
    return m.abendS || r.s;
  }

  function renderAbendIntro() {
    var html = '';
    for (var i = 0; i < abend.seq.length; i++) {
      html += '<div class="row"><span class="r-name">' + (i + 1) + '. ' + PS.esc(PS.modeById(abend.seq[i]).name) +
              '</span><span class="r-val muted">' + PS.esc(abendLenText(abend.seq[i])) + '</span></div>';
    }
    $('tv-ai-list').innerHTML = html;
  }

  // Tabelle mit Plätzen; extra(row) liefert die rechte Spalte
  function placeTable(rows, extra, val) {
    var html = '';
    for (var i = 0; i < rows.length; i++) {
      var p = players[rows[i].id];
      if (!p) { continue; }
      html += '<div class="row' + (rows[i].place === 1 ? ' win' : '') + '"><span class="r-name">' + rows[i].place + '. ' +
              av(p, 'small') + PS.esc(p.name) + '</span>' + (val ? '<span class="r-val">' + val(rows[i]) + '</span>' : '') +
              '<span class="r-pts">' + extra(rows[i]) + '</span></div>';
    }
    return html;
  }

  function renderAbendStanding() {
    var last = abend.last, m = PS.modeById(last.mode), more = abend.i < abend.seq.length;
    $('tv-as-round').textContent = 'Spieleabend · Spiel ' + abend.i + ' von ' + abend.seq.length + ' geschafft';
    $('tv-as-title').textContent = 'Zwischenstand';
    $('tv-as-mode').textContent = m.name;
    $('tv-as-results').innerHTML = placeTable(last.rows,
      function (r) { return '+' + r.pp; },
      function (r) { return r.v + (r.v === 1 ? ' Punkt' : ' Punkte'); });
    $('tv-as-total').innerHTML = placeTable(totalRanking(), function (r) { return r.v; });
    $('tv-as-next').textContent = more ? 'Weiter: ' + PS.modeById(abend.seq[abend.i]).name : 'Zur Siegerehrung';
    $('tv-as-end').className = more ? '' : 'hidden';
  }

  function renderAbendFinal() {
    var rows = abend.final.rows, cols = [2, 1, 3], html = '';
    for (var c = 0; c < cols.length; c++) {
      var place = cols[c], shown = abend.podium >= 4 - place, who = '';
      for (var i = 0; i < rows.length; i++) {
        var p = players[rows[i].id];
        if (rows[i].place === place && p) {
          who += '<div class="pd-who">' + av(p, 'big') + '<div>' + PS.esc(p.name) + '</div><div class="pd-pts">' + rows[i].v + ' P.</div></div>';
        }
      }
      html += '<div class="pd-col pd-' + place + (shown ? ' show' : '') + '"><div class="pd-people">' + (who || '') +
              '</div><div class="pd-step">' + place + '</div></div>';
    }
    $('tv-af-podium').innerHTML = html;
    $('tv-af-title').textContent = abend.done ? namesOf(winnerIds()) + (winnerIds().length > 1 ? ' gewinnen den Abend!' : ' gewinnt den Abend!') : 'Und der Sieg geht an …';
    $('tv-af-rest').className = abend.done ? 'a-cols' : 'a-cols invisible';
    $('tv-af-actions').className = abend.done ? 'tv-actions center' : 'tv-actions center invisible';
    $('tv-af-total').innerHTML = placeTable(rows, function (r) { return r.v; });
    var st = abend.final.stats, sh = '';
    for (var s = 0; s < st.length; s++) {
      var avs = '';
      for (var k = 0; k < st[s].ids.length; k++) { if (players[st[s].ids[k]]) { avs += av(players[st[s].ids[k]], 'small'); } }
      sh += '<div class="a-stat"><span class="a-stat-title">' + PS.esc(st[s].title) + ':</span> ' + avs + namesOf(st[s].ids) +
            ' <span class="muted">(' + PS.esc(st[s].text) + ')</span></div>';
    }
    $('tv-af-stats').innerHTML = sh || '<div class="muted">Keine besonderen Vorkommnisse.</div>';
  }
  function winnerIds() {
    var ids = [], rows = abend.final.rows;
    for (var i = 0; i < rows.length; i++) { if (rows[i].place === 1 && players[rows[i].id]) { ids.push(rows[i].id); } }
    return ids;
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
    if (isScheiss()) { renderHFinal(); return; }
    if (isPub()) { renderPubFinal(); return; }
    $('tv-f-score').className = 'table narrow';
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
    if (!data || !data.id || typeof data.type !== 'string') { return; }
    if (data.type === 'draw') { onDraw(data); return; }
    if (data.type === 'drawsync') { onDrawSync(data); return; }
    if (data.type === 'join') {
      var name = String(data.name || 'Spieler').slice(0, 20);
      if (!players[data.id]) {
        // Gleicher Name schon da (z. B. Handy hat neu geladen)? Dann Platz und Punkte übernehmen.
        var oldId = null;
        for (var pid in players) {
          if (players.hasOwnProperty(pid) && !players[pid].bot && players[pid].name.toLowerCase() === name.toLowerCase()) { oldId = pid; }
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
          if (game && game.times && game.times.hasOwnProperty(oldId)) { game.times[data.id] = game.times[oldId]; delete game.times[oldId]; }
          abendRename(oldId, data.id);
          if (isMalen() && game.drawerId === oldId) { game.drawerId = data.id; }
          if (isScheiss()) { hRename(oldId, data.id); }
          if (isPub()) { pubRename(oldId, data.id); }
          if (isKennst()) {
            if (game.votes.hasOwnProperty(oldId)) { game.votes[data.id] = game.votes[oldId]; delete game.votes[oldId]; }
            if (game.starId === oldId) { game.starId = data.id; }
            var kq = game.queue.indexOf(oldId); if (kq >= 0) { game.queue[kq] = data.id; }
            var kr = game.reveal;
            if (kr) {
              if (kr.starId === oldId) { kr.starId = data.id; }
              if (kr.pts[oldId]) { kr.pts[data.id] = kr.pts[oldId]; delete kr.pts[oldId]; }
              for (var ko = 0; ko < kr.options.length; ko++) {
                var kv = kr.options[ko].voters.indexOf(oldId); if (kv >= 0) { kr.options[ko].voters[kv] = data.id; }
              }
            }
          }
          if (isBluff()) {
            if (game.votes.hasOwnProperty(oldId)) { game.votes[data.id] = game.votes[oldId]; delete game.votes[oldId]; }
            var kn = game.knows.indexOf(oldId);
            if (kn >= 0) { game.knows[kn] = data.id; }
            var olist = game.options.concat(game.reveal ? game.reveal.options : []);
            for (var oi = 0; oi < olist.length; oi++) {
              var aa = olist[oi].authors.indexOf(oldId); if (aa >= 0) { olist[oi].authors[aa] = data.id; }
              if (olist[oi].voters) { var vv = olist[oi].voters.indexOf(oldId); if (vv >= 0) { olist[oi].voters[vv] = data.id; } }
            }
            if (game.reveal) {
              for (var ri = 0; ri < game.reveal.rows.length; ri++) { if (game.reveal.rows[ri].id === oldId) { game.reveal.rows[ri].id = data.id; } }
              var rk2 = game.reveal.knows.indexOf(oldId); if (rk2 >= 0) { game.reveal.knows[rk2] = data.id; }
            }
          }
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
    } else if (data.type === 'bluff') {
      onBluff(data.id, data.round, data.text);
    } else if (data.type === 'hpair') {
      onPair(data.id, data.target);
    } else if (data.type.indexOf('pub') === 0) {
      onPub(data);
    } else if (data.type === 'hsort') {
      onSort(data.id, data.rid, data.list, data.done);
    } else if (data.type === 'kvote') {
      onKennVote(data.id, data.round, data.idx);
    } else if (data.type === 'bvote') {
      onBluffVote(data.id, data.round, data.idx);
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
      if (data.action === 'hteams') { hSetTeams(!!data.n); }
      if (data.action === 'hbots') { hSetBots(!!data.n); }
      if (data.action === 'hnew') { hNewTopic(); }
      if (data.action === 'mode') { setMode(data.n); }
      if (data.action === 'kind') { setKind(data.n); }
      if (data.action === 'abendseq' && state.phase === 'lobby' && data.n && data.n.length) {
        abendSeq = PS.cleanSeq(data.n);
        PS.store.setLocal('ps_abend_seq', abendSeq.join(','));
        update();
      }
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
      if (isBluff()) {
        delete game.answers[data.id]; delete game.votes[data.id];
        var kx = game.knows.indexOf(data.id); if (kx >= 0) { game.knows.splice(kx, 1); }
      }
      if (isKennst()) { delete game.votes[data.id]; }
      if (isPub()) { pubLeave(data.id); }
      if (isScheiss() && state.phase !== 'final') { hLeave(data.id); }
      else if (state.phase === 'k-vote' && game.starId === data.id) { game.turn--; kennNext(); }   // Hauptperson weg → neue Frage
      else if (state.phase === 'k-vote' && order.length && Object.keys(game.votes).length >= order.length) { kennReveal(false); }
      else if (state.phase === 'b-write' && order.length && Object.keys(game.answers).length >= order.length) { bluffCollect(false); }
      else if (state.phase === 'b-vote' && order.length && bluffAllVoted()) { bluffReveal(false); }
      else if (state.phase === 'w-vote' && order.length && Object.keys(game.votes).length >= order.length) { werReveal(false); }
      else if (state.phase === 'question' && game && Object.keys(game.answers).length >= order.length && order.length) { reveal(false); }
      else if (wasDrawer && state.phase === 'm-choose') { game.turn--; nextTurn(); }
      else if (wasDrawer && state.phase === 'm-draw') { endTurn(null, false); }
      else { update(); }
    }
  }

  // Fernbedienung: OK = weiter, Zurück = Menü, ◀ ▶ = Spielmodus wählen
  document.addEventListener('keydown', function (e) {
    if (state.phase === 'lobby' && (e.keyCode === 37 || e.keyCode === 39)) { e.preventDefault(); stepMode(e.keyCode === 39 ? 1 : -1); return; }
    if (state.phase === 'h-intro' && (e.keyCode === 37 || e.keyCode === 39)) { e.preventDefault(); hSetTeams(!game.teams); return; }
    if (e.keyCode === 10009 || e.keyCode === 8) {
      if (state.phase !== 'lobby') { e.preventDefault(); toLobby(); }
      else if (state.kind) { e.preventDefault(); setKind(null); }   // Menü: zurück zur Spielart
      return;
    }
    if (e.target && e.target.tagName === 'BUTTON') { return; } // Klick erledigt das schon
    if (e.keyCode === 13) { e.preventDefault(); if (state.phase === 'lobby') { lobbyOk(); } else { advance(); } }
  });

  var btns = document.querySelectorAll('[data-act]');
  for (var b = 0; b < btns.length; b++) {
    btns[b].onclick = function () {
      var act = this.getAttribute('data-act');
      if (act === 'mute') { this.blur(); } // sonst würde OK danach den Ton umschalten
      if (act === 'next') { advance(); }
      if (act === 'lobby') { toLobby(); }
      if (act === 'kind-back') { this.blur(); setKind(null); }
      if (act === 'end') { endGame(); }
      if (act === 'hnew') { this.blur(); hNewTopic(); }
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
