/* TV-Seite: Lobby, Modus-Menü, Spielleitung. */

PS.MODES = [
  { id: 'schaetzen', name: 'Schätz-Duell', desc: 'Wer schätzt am nächsten dran?', ready: true },
  { id: 'bluff',     name: 'Bluff-Quiz',   desc: 'Erfinde Antworten, finde die echte.', ready: false },
  { id: 'musik',     name: 'Musik-Raten',  desc: 'Erkenne den Song.', ready: false },
  { id: 'malen',     name: 'Mal-und-Rate', desc: 'Zeichnen am Handy, raten am TV.', ready: false }
];

PS.startTV = function () {
  var $ = PS.$;
  $('tv').className = 'tv';

  var SECONDS = 25;
  var ROUND_OPTIONS = [5, 7, 10];
  var room = PS.store.get('ps_tv_room');
  if (!room) { room = PS.randomCode(8); PS.store.set('ps_tv_room', room); }
  var base = window.location.href.split('?')[0].split('#')[0];
  var phoneUrl = base + '?room=' + room;
  var T = PS.PREFIX + room;

  var players = {};   // id -> { id, name, score }
  var order = [];     // Beitrittsreihenfolge, erster = Spielleiter
  var send = null;
  var connected = false;

  var state = { phase: 'lobby', mode: 'schaetzen', rounds: 7 };
  var game = null;
  var tick = null;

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

  // ---------- Status an alle Handys ----------
  function broadcast() {
    if (!send) { return; }
    if (suspense) { return; }   // Ergebnis erst nach dem Trommelwirbel verraten
    var msg = {
      type: 'state', phase: state.phase, mode: state.mode, hostId: hostId(),
      players: playerList(), rounds: state.rounds
    };
    if (game) {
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
    send(T + '/all', msg);
  }

  // ---------- Spielablauf ----------
  function startGame() {
    if (order.length === 0) { flash('Erst muss mindestens ein Handy beitreten.'); return; }
    for (var i = 0; i < order.length; i++) { players[order[i]].score = 0; }
    game = { questions: shuffle(SCHAETZFRAGEN).slice(0, state.rounds), idx: 0, answers: {}, endAt: 0, reveal: null };
    nextQuestion();
  }

  function nextQuestion() {
    if (game.idx >= game.questions.length) { goFinal(); return; }
    game.answers = {};
    game.reveal = null;
    game.endAt = Date.now() + SECONDS * 1000;
    state.phase = 'question';
    startTick();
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

  function goFinal() {
    stopTick();
    clearTimeout(suspenseTimer); suspense = false;
    state.phase = 'final';
    update();
    PS.sound.winner();
  }

  function advance() {
    if (suspense) { return; }
    if (state.phase === 'lobby') { startGame(); }
    else if (state.phase === 'question') { reveal(false); }
    else if (state.phase === 'reveal') { game.idx++; nextQuestion(); }
    else if (state.phase === 'final') { game = null; state.phase = 'lobby'; update(); }
  }

  // Jederzeit zum Endstand springen (zählt nur die bisher vergebenen Punkte)
  function endGame() {
    if (state.phase !== 'question' && state.phase !== 'reveal') { return; }
    goFinal();
  }

  function toLobby() { stopTick(); clearTimeout(suspenseTimer); suspense = false; game = null; state.phase = 'lobby'; update(); }

  function startTick() {
    stopTick();
    var lastSec = null;
    tick = setInterval(function () {
      if (state.phase !== 'question') { return; }
      if (Date.now() >= game.endAt) { reveal(true); return; }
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
    var screens = ['lobby', 'question', 'reveal', 'final'];
    for (var i = 0; i < screens.length; i++) {
      $('tv-' + screens[i]).className = (state.phase === screens[i]) ? 'screen' : 'screen hidden';
    }
    if (state.phase === 'lobby') { renderLobby(); }
    if (state.phase === 'question') { renderQuestion(); }
    if (state.phase === 'reveal') { renderReveal(); }
    if (state.phase === 'final') { renderFinal(); }
  }

  function renderLobby() {
    var html = '';
    for (var i = 0; i < PS.MODES.length; i++) {
      var m = PS.MODES[i];
      html += '<div class="mode' + (m.id === state.mode ? ' selected' : '') + (m.ready ? '' : ' soon') + '">' +
              '<div class="mode-name">' + PS.esc(m.name) + '</div>' +
              '<div class="mode-desc">' + (m.ready ? PS.esc(m.desc) : 'kommt bald') + '</div></div>';
    }
    $('tv-modes').innerHTML = html;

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
    $('tv-settings').textContent = state.rounds + ' Fragen · ' + SECONDS + ' Sekunden pro Frage';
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
    $('tv-f-winner').innerHTML = rk.length ? av(rk[0], 'big') + '<br>' + PS.esc(rk[0].name) + ' gewinnt!' : 'Spiel beendet';
    $('tv-f-score').innerHTML = scoreHtml();
  }

  // ---------- Eingaben ----------
  function onMessage(topic, data) {
    if (!data || !data.id) { return; }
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
          if (game && game.answers.hasOwnProperty(oldId)) {
            game.answers[data.id] = game.answers[oldId];
            delete game.answers[oldId];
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
    } else if (data.type === 'answer') {
      onAnswer(data.id, data.round, data.value);
    } else if (data.type === 'control' && data.id === hostId()) {
      if (data.action === 'next') { advance(); }
      if (data.action === 'lobby') { toLobby(); }
      if (data.action === 'end') { endGame(); }
      if (data.action === 'rounds' && state.phase === 'lobby' && ROUND_OPTIONS.indexOf(data.n) >= 0) {
        state.rounds = data.n; update();
      }
    } else if (data.type === 'leave' && players[data.id]) {
      delete players[data.id];
      order.splice(order.indexOf(data.id), 1);
      if (state.phase === 'question' && game && Object.keys(game.answers).length >= order.length && order.length) { reveal(false); }
      else { update(); }
    }
  }

  // Fernbedienung: OK = weiter, Zurück = Menü
  document.addEventListener('keydown', function (e) {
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
