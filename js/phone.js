/* Handy-Seite: Beitreten, Antworten, Malen, Spielleitung für den ersten Spieler. */

PS.startPhone = function (room) {
  var $ = PS.$;
  $('phone').className = 'phone';

  var T = PS.PREFIX + room;
  // Dauerhaft gespeichert, damit man nach einem App-Wechsel nicht neu beitreten muss
  var myId = PS.store.getLocal('ps_id_' + room);
  if (!myId) { myId = PS.randomCode(10); PS.store.setLocal('ps_id_' + room, myId); }
  var myName = PS.store.getLocal('ps_name') || '';
  var joined = !!PS.store.getLocal('ps_joined_' + room) && !!myName;
  var myAvatar = PS.store.getLocal('ps_avatar') || null;

  var send = null;
  var st = null;             // letzter Status vom TV
  var sentRound = 0;         // Runde, in der ich schon geantwortet habe
  var sentValue = null;
  var countdown = null;
  var vote = { round: 0, target: null };   // Wer würde: meine Stimme in dieser Frage
  var bl = { round: 0, text: '', own: -1, knows: false, ownRound: 0, pick: -1, pickRound: 0, draft: '', draftRound: 0 };   // Bluff-Quiz
  var kn = { round: 0, star: null, text: '', pick: -1 };   // Wie gut kennst du: meine Wahl in dieser Frage
  var hn = { rid: 0, num: null };                   // Heißer Scheiß: meine geheime Zahl
  var hs = { rid: 0, list: [], sel: null };          // Heißer Scheiß: Reihenfolge des Captains
  // Pub-Quiz: i = Frage, zu der text/edit/pts gehören; sec = entschlüsselte Lösungen (nur Quizmaster)
  var pq = { i: -1, own: '', edit: true, all: {}, letters: [], pts: {}, touched: false, sec: null, asking: false, trying: false };
  var seenTv = false;

  // Mal-und-Rate
  var secret = null;         // { turn, options } oder { turn, word } – nur für den Zeichner
  var mal = { turn: -1, strokes: [], seq: 0, k: 0, pending: [], drawing: null, pick: null };
  var pen = { c: 0, w: 0, eraser: false };
  var pad = $('p-md-canvas');
  var padBoard = PS.board(pad);
  var padW = 0;          // zuletzt gesetzte Größe der Zeichenfläche

  $('p-name').value = myName;

  function show(id) {
    var s = ['p-join', 'p-wait', 'p-question', 'p-reveal', 'p-final', 'p-mchoose', 'p-mdraw', 'p-mguess', 'p-mreveal',
             'p-wintro', 'p-wvote', 'p-wreveal', 'p-aintro', 'p-astanding', 'p-afinal', 'p-bwrite', 'p-bvote', 'p-breveal', 'p-kvote', 'p-kreveal',
             'p-hintro', 'p-hteam', 'p-hnum', 'p-hcap', 'p-hreveal',
             'p-pintro', 'p-ppass', 'p-pteam', 'p-pask', 'p-pinfo', 'p-pmaster'];
    for (var i = 0; i < s.length; i++) { $(s[i]).className = (s[i] === id) ? 'screen' : 'screen hidden'; }
    $('phone').className = (id === 'p-mdraw') ? 'phone drawing' : 'phone';
  }
  function isHost() { return st && st.hostId === myId; }
  function amDrawer() { return st && st.drawerId === myId; }
  function playerById(id) {
    if (!st) { return null; }
    for (var i = 0; i < st.players.length; i++) { if (st.players[i].id === id) { return st.players[i]; } }
    return null;
  }
  function me() { return playerById(myId); }
  function setStatus(txt, cls) { $('p-status').textContent = txt; $('p-status').className = 'status ' + (cls || ''); }

  function join() {
    var n = $('p-name').value.replace(/^\s+|\s+$/g, '');
    if (!n) { $('p-name').focus(); return; }
    myName = n.slice(0, 20);
    PS.store.setLocal('ps_name', myName);
    PS.store.setLocal('ps_avatar', myAvatar);
    PS.store.setLocal('ps_joined_' + room, '1');
    joined = true;
    sendJoin();
    show('p-wait');
    $('p-wait-text').textContent = 'Verbinde mit dem TV …';
    setTimeout(function () {
      if (!seenTv) { $('p-wait-text').textContent = 'TV nicht gefunden. Ist das Spiel am TV geöffnet? QR-Code ggf. neu scannen.'; }
    }, 6000);
  }
  function sendJoin() {
    if (!send) { return; }
    if (joined) { send(T + '/tv', { type: 'join', id: myId, name: myName, avatar: myAvatar }); }
    else { send(T + '/tv', { type: 'hello', id: myId }); }
  }
  function control(action, n) { if (send) { send(T + '/tv', { type: 'control', id: myId, action: action, n: n }); } }
  function tv(obj) { if (send) { obj.id = myId; send(T + '/tv', obj); } }

  // ---------- Figurenauswahl ----------
  function takenByOthers() {
    var t = {};
    if (st) { for (var i = 0; i < st.players.length; i++) { if (st.players[i].id !== myId) { t[st.players[i].avatar] = true; } } }
    return t;
  }
  function renderPicker() {
    var taken = takenByOthers();
    if (!myAvatar || taken[myAvatar]) {
      var free = [];
      for (var i = 0; i < PS.AVATARS.length; i++) { if (!taken[PS.AVATARS[i].c]) { free.push(PS.AVATARS[i].c); } }
      myAvatar = free.length ? free[Math.floor(Math.random() * free.length)] : PS.AVATARS[0].c;
    }
    var html = '';
    for (var j = 0; j < PS.AVATARS.length; j++) {
      var a = PS.AVATARS[j];
      html += '<div class="av-pick' + (a.c === myAvatar ? ' sel' : '') + (taken[a.c] ? ' taken' : '') +
              '" data-av="' + a.c + '" title="' + a.n + '">' + PS.avatarHtml(a.c, a.n) + '</div>';
    }
    $('p-avatars').innerHTML = html;
    var els = $('p-avatars').querySelectorAll('.av-pick');
    for (var k = 0; k < els.length; k++) {
      els[k].onclick = function () {
        var c = this.getAttribute('data-av');
        if (takenByOthers()[c]) { return; }
        myAvatar = c;
        PS.store.setLocal('ps_avatar', c);
        renderPicker();
      };
    }
  }

  // mmss = true: ab einer Minute als „1:45“ anzeigen (Bluff-Quiz)
  function startCountdown(elId, mmss) {
    var end = Date.now() + (st.endsIn || 0);
    var upd = function () {
      var sec = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      $(elId).textContent = (mmss && sec >= 60) ? Math.floor(sec / 60) + ':' + (sec % 60 < 10 ? '0' : '') + (sec % 60) : sec + ' s';
    };
    upd();
    countdown = setInterval(upd, 250);
  }

  function render() {
    if (!joined) { show('p-join'); renderPicker(); return; }
    if (!st) { show('p-wait'); return; }
    if (!me()) { sendJoin(); }   // TV wurde neu geladen → neu anmelden
    var mine = me();
    if (mine && mine.avatar) { myAvatar = mine.avatar; PS.store.setLocal('ps_avatar', mine.avatar); }

    clearInterval(countdown);
    var ph = st.phase;
    PS.setTheme('phone', ph, st.mode);

    if (ph === 'lobby') { renderLobby(mine); }

    if (ph === 'question') {
      show('p-question');
      $('p-q-round').textContent = 'Frage ' + st.round + ' von ' + st.total;
      $('p-q-text').textContent = st.q.text;
      $('p-q-unit').textContent = st.q.unit ? 'in ' + st.q.unit : '';
      var answered = st.answered && st.answered.indexOf(myId) >= 0;
      if (answered || sentRound === st.round) {
        $('p-q-form').className = 'hidden';
        $('p-q-sent').className = '';
        $('p-q-sent').innerHTML = 'Deine Schätzung: <b>' + PS.fmt(sentValue) + '</b><br><span class="muted">Warte auf die anderen …</span>';
      } else {
        $('p-q-form').className = '';
        $('p-q-sent').className = 'hidden';
        $('p-q-err').textContent = '';
      }
      $('p-q-end').className = isHost() ? 'secondary' : 'hidden';
      startCountdown('p-q-time');
    }

    if (ph === 'reveal') {
      show('p-reveal');
      var r = st.reveal;
      $('p-r-answer').textContent = PS.fmt(r.answer) + (r.unit ? ' ' + r.unit : '');
      var res = null;
      for (var k = 0; k < r.results.length; k++) { if (r.results[k].id === myId) { res = r.results[k]; } }
      if (res) {
        $('p-r-mine').innerHTML = 'Deine Schätzung: <b>' + PS.fmt(res.value) + '</b><br>' +
          (res.points ? '<span class="good">+' + res.points + ' Punkte' + (res.exact ? ' – Volltreffer!' : '') + '</span>'
                      : '<span class="muted">Diesmal keine Punkte</span>');
      } else {
        $('p-r-mine').innerHTML = '<span class="muted">Keine Antwort abgegeben</span>';
      }
      $('p-r-total').textContent = mine ? 'Gesamt: ' + mine.score + ' Punkte' : '';
      $('p-r-host').className = isHost() ? '' : 'hidden';
      $('p-r-next').textContent = st.round >= st.total ? (st.abend ? 'Zum Zwischenstand' : 'Zum Endstand') : 'Nächste Frage';
      $('p-r-end').className = (isHost() && st.round < st.total) ? 'secondary' : 'hidden';
    }

    if (ph === 'm-choose') { renderChoose(); }
    if (ph === 'm-draw') { if (amDrawer()) { renderDraw(); } else { renderGuess(); } }
    if (ph === 'm-reveal') { renderMReveal(mine); }
    if (ph === 'w-intro') { renderWerIntro(); }
    if (ph === 'w-vote') { renderWerVote(); }
    if (ph === 'w-reveal') { renderWerReveal(mine); }
    if (ph === 'b-write') { renderBluffWrite(); }
    if (ph === 'b-vote') { renderBluffVote(); }
    if (ph === 'b-reveal') { renderBluffReveal(mine); }
    if (ph === 'k-vote') { renderKennVote(); } else { kn.round = 0; }
    if (ph === 'k-reveal') { renderKennReveal(mine); }
    if (ph === 'h-intro') { renderHIntro(); }
    if (ph === 'h-team') { renderHTeam(); }
    if (ph === 'h-play') { renderHPlay(); }
    if (ph === 'h-reveal') { renderHReveal(); }
    if (ph.indexOf('p-') === 0) { renderPub(); }
    if (ph === 'a-intro') { renderAbendIntro(); }
    if (ph === 'a-standing') { renderAbendStanding(); }
    if (ph === 'a-final') { renderAbendFinal(); }

    if (ph === 'final') {
      show('p-final');
      $('p-final').querySelector('h1').textContent = st.mode === 'werwuerde' ? 'Strichliste 🍺' : 'Endstand';
      var rk = st.players.slice().sort(function (a, b) { return b.score - a.score; });
      var html = '';
      for (var j = 0; j < rk.length; j++) {
        html += '<div class="row' + (rk[j].id === myId ? ' me' : '') + '"><span>' + (j + 1) + '. ' +
                PS.avatarHtml(rk[j].avatar, rk[j].name) + PS.esc(rk[j].name) +
                '</span><span>' + rk[j].score + '</span></div>';
      }
      if (st.mode === 'scheiss' && st.units) { html = hTable(); }
      if (st.mode === 'pub' && st.units) { html = pubTable(); }
      $('p-f-list').innerHTML = html;
      $('p-f-host').className = isHost() ? '' : 'hidden';
    }
  }

  function renderLobby(mine) {
    show('p-wait');
    var names = [];
    for (var i = 0; i < st.players.length; i++) { names.push(st.players[i].name); }
    var mode = PS.modeById(st.mode);
    var guestInfo = !st.kind ? 'Der Spielleiter wählt die Spielart …' :
      (st.kind === 'abend' ? 'Spielart: Spieleabend' : 'Spiel: ' + mode.name);
    $('p-wait-text').innerHTML = 'Du bist dabei, <b>' + PS.esc(myName) + '</b>!<br><span class="muted">Mitspieler: ' +
      PS.esc(names.join(', ')) + '</span>' + (isHost() ? '' : '<br><span class="muted">' + PS.esc(guestInfo) + '</span>');
    $('p-host').className = isHost() ? '' : 'hidden';
    $('p-me').innerHTML = mine ? PS.avatarHtml(mine.avatar, mine.name) : '';
    $('p-guest').className = isHost() ? 'muted hidden' : 'muted';
    if (!isHost()) { return; }

    // Schritt 1: Spielart
    $('p-kind').className = st.kind ? 'hidden' : '';
    $('p-setup').className = st.kind ? '' : 'hidden';
    if (!st.kind) { return; }
    $('p-setup-title').textContent = st.kind === 'abend' ? '🏆 Spieleabend' : '🎲 Einzelspiel';
    $('p-single').className = st.kind === 'einzel' ? '' : 'hidden';

    var rm = PS.singleModes(), h = '';
    for (var m = 0; m < rm.length; m++) {
      h += '<button data-mode="' + rm[m].id + '"' + (rm[m].id === st.mode ? ' class="sel"' : '') + '>' + PS.esc(rm[m].short || rm[m].name) + '</button>';
    }
    $('p-modes').innerHTML = h;
    var mb = $('p-modes').querySelectorAll('button');
    for (var a = 0; a < mb.length; a++) { mb[a].onclick = function () { control('mode', this.getAttribute('data-mode')); }; }

    h = '';
    for (var r = 0; r < mode.rounds.length; r++) {
      var o = mode.rounds[r];
      h += '<button data-n="' + o.n + '"' + (o.n === st.rounds ? ' class="sel"' : '') + '>' + o.l + '<br><small>' + o.s + '</small></button>';
    }
    $('p-rounds').innerHTML = h;
    // Nur eine Möglichkeit (z. B. endlos)? Dann Auswahl ausblenden
    $('p-rounds').className = mode.rounds.length > 1 ? 'seg' : 'hidden';
    $('p-rounds').previousElementSibling.className = mode.rounds.length > 1 ? 'muted' : 'hidden';
    var rb = $('p-rounds').querySelectorAll('button');
    for (var b = 0; b < rb.length; b++) { rb[b].onclick = function () { control('rounds', parseInt(this.getAttribute('data-n'), 10)); }; }

    renderAbendPicker();

    $('p-start').textContent = st.kind === 'abend' ? 'Spieleabend starten' : (mode.short || mode.name) + ' starten';
    $('p-start').onclick = function () { control('next'); };
    var need = mode.min ? mode.min : ((st.mode === 'malen' || st.mode === 'werwuerde' || st.mode === 'kennst' || st.mode === 'abend') ? 2 : 1);
    var bots = st.mode === 'scheiss' && st.bots;
    $('p-bots').className = st.mode === 'scheiss' ? 'secondary' : 'hidden';
    $('p-bots').textContent = bots ? '🤖 Virtuelle Spieler entfernen' : '🤖 Zwei virtuelle Spieler dazu';
    $('p-bots').onclick = function () { control('hbots', bots ? 0 : 1); };
    $('p-start-hint').textContent = st.players.length + (bots ? 2 : 0) < need ? mode.name + ' braucht mindestens ' + need + ' Spieler.' : '';
  }

  // ---------- Mal-und-Rate ----------
  function turnLabel() { return 'Zug ' + st.round + ' von ' + st.total; }
  function drawerName() { var d = playerById(st.drawerId); return d ? d.name : ''; }

  function renderChoose() {
    show('p-mchoose');
    $('p-mc-round').textContent = turnLabel();
    $('p-mc-end').className = isHost() ? 'secondary' : 'hidden';
    if (amDrawer()) {
      $('p-mc-me').className = '';
      $('p-mc-other').className = 'hidden';
      if (!secret || secret.turn !== st.round || !secret.options) {
        $('p-mc-opts').innerHTML = '<p class="muted">Begriffe werden geladen …</p>';
        return;
      }
      var h = '';
      for (var i = 0; i < secret.options.length; i++) {
        h += '<button class="m-opt" data-i="' + i + '">' + PS.esc(secret.options[i]) + '</button>';
      }
      $('p-mc-opts').innerHTML = h;
      var bs = $('p-mc-opts').querySelectorAll('button');
      for (var j = 0; j < bs.length; j++) {
        bs[j].onclick = function () {
          tv({ type: 'choose', turn: st.round, idx: parseInt(this.getAttribute('data-i'), 10) });
          $('p-mc-opts').innerHTML = '<p class="muted">Los geht’s …</p>';
        };
      }
    } else {
      $('p-mc-me').className = 'hidden';
      $('p-mc-other').className = '';
      var d = playerById(st.drawerId);
      $('p-mc-drawer').innerHTML = d ? PS.avatarHtml(d.avatar, d.name) : '';
      $('p-mc-text').innerHTML = '<b>' + PS.esc(drawerName()) + '</b> sucht sich einen Begriff aus …<br><span class="muted">Gleich auf den TV schauen und laut raten!</span>';
    }
  }

  function renderDraw() {
    show('p-mdraw');
    var newTurn = mal.turn !== st.round;
    if (newTurn) {
      // Neuer Zug: leere Fläche, beim TV nachfragen, falls dort schon etwas ist (z. B. nach Neuladen)
      mal = { turn: st.round, strokes: [], seq: 0, k: 0, pending: [], drawing: null, pick: null };
      padBoard.redraw(mal.strokes);
      tv({ type: 'getstrokes', turn: st.round });
    }
    $('p-md-word').textContent = (secret && secret.turn === st.round && secret.word) ? secret.word : '…';
    sizePad();
    if (newTurn && isLand()) { window.scrollTo(0, 0); }
    renderTools();
    renderGuessers();
    $('p-md-end').className = isHost() ? 'secondary' : 'hidden';
    startCountdown('p-md-time');
  }

  function renderGuess() {
    show('p-mguess');
    $('p-mg-round').textContent = turnLabel();
    var d = playerById(st.drawerId);
    $('p-mg-drawer').innerHTML = d ? PS.avatarHtml(d.avatar, d.name) : '';
    $('p-mg-text').innerHTML = '<b>' + PS.esc(drawerName()) + '</b> malt.<br>Schau auf den TV und ruf laut, was es ist!';
    $('p-mg-end').className = isHost() ? 'secondary' : 'hidden';
    startCountdown('p-mg-time');
  }

  function renderMReveal(mine) {
    show('p-mreveal');
    var r = st.reveal, t;
    $('p-mr-word').textContent = r.word;
    if (r.winnerId === myId) { t = '<span class="good">Du hast’s erraten! +2 Punkte</span>'; }
    else if (r.winnerId && r.drawerId === myId) { t = '<b>' + PS.esc(r.winnerName) + '</b> hat’s erraten.<br><span class="good">+1 Punkt für dich</span>'; }
    else if (r.winnerId) { t = '<b>' + PS.esc(r.winnerName) + '</b> hat’s erraten (+2),<br>' + PS.esc(r.drawerName) + ' hat gemalt (+1).'; }
    else { t = '<span class="muted">' + (r.timeUp ? 'Zeit abgelaufen – keiner hat’s erraten.' : 'Keiner hat’s erraten.') + '</span>'; }
    $('p-mr-text').innerHTML = t;
    $('p-mr-total').textContent = mine ? 'Gesamt: ' + mine.score + ' Punkte' : '';
    $('p-mr-host').className = isHost() ? '' : 'hidden';
    $('p-mr-next').textContent = st.round >= st.total ? (st.abend ? 'Zum Zwischenstand' : 'Zum Endstand') : 'Nächster Zug';
    $('p-mr-end').className = (isHost() && st.round < st.total) ? 'secondary' : 'hidden';
  }

  // Zeichenfläche: hochkant volle Breite, quer so groß wie die Bildschirmhöhe erlaubt (immer 4:3 wie am TV)
  var LAND = '(orientation: landscape) and (max-height: 600px)';
  function isLand() { return !!(window.matchMedia && window.matchMedia(LAND).matches); }
  function sizePad() {
    var w, h;
    if (isLand()) {
      var avW = pad.parentNode.clientWidth - $('p-md-toolbox').offsetWidth - 10;
      var avH = window.innerHeight - $('p-md-row').offsetHeight - 14;
      w = Math.max(120, Math.min(avW, Math.round(avH * 4 / 3)));
    } else {
      pad.style.width = '';
      w = pad.clientWidth;
    }
    if (!w) { return; }
    h = Math.round(w * 0.75);
    var key = w + 'x' + h;
    if (key === padW) { return; }
    padW = key;
    var dpr = window.devicePixelRatio || 1;
    if (isLand()) { pad.style.width = w + 'px'; }
    pad.style.height = h + 'px';
    pad.width = Math.round(w * dpr);
    pad.height = Math.round(h * dpr);
    padBoard.redraw(mal.strokes);
  }
  function onRotate() {
    padW = 0;
    if (st && st.phase === 'm-draw' && amDrawer()) { sizePad(); if (isLand()) { window.scrollTo(0, 0); } }
  }
  window.addEventListener('resize', onRotate);
  // iOS meldet die neue Höhe nach dem Drehen manchmal etwas später
  window.addEventListener('orientationchange', function () { setTimeout(onRotate, 300); setTimeout(onRotate, 800); });

  function renderTools() {
    var h = '';
    for (var i = 0; i < PS.MAL_COLORS.length; i++) {
      h += '<button class="m-color' + (!pen.eraser && pen.c === i ? ' sel' : '') + '" data-c="' + i +
           '" style="background:' + PS.MAL_COLORS[i] + '"></button>';
    }
    $('p-md-colors').innerHTML = h;
    var cs = $('p-md-colors').querySelectorAll('button');
    for (var j = 0; j < cs.length; j++) {
      cs[j].onclick = function () { pen.c = parseInt(this.getAttribute('data-c'), 10); pen.eraser = false; renderTools(); };
    }
    var ts = document.querySelectorAll('[data-tool]');
    for (var k = 0; k < ts.length; k++) {
      var tool = ts[k].getAttribute('data-tool');
      var sel = (tool === 'eraser' && pen.eraser) || (tool === 'w0' && !pen.eraser && pen.w === 0) || (tool === 'w1' && !pen.eraser && pen.w === 1);
      ts[k].className = 'm-tool' + (sel ? ' sel' : '');
    }
  }
  var toolBtns = document.querySelectorAll('[data-tool]');
  for (var tb = 0; tb < toolBtns.length; tb++) {
    toolBtns[tb].onclick = function () {
      var tool = this.getAttribute('data-tool');
      if (tool === 'w0') { pen.w = 0; pen.eraser = false; }
      if (tool === 'w1') { pen.w = 1; pen.eraser = false; }
      if (tool === 'eraser') { pen.eraser = true; }
      if (tool === 'undo' && mal.strokes.length) {
        var s = mal.strokes.pop();
        mal.pending.push(['u', s.k]);
        padBoard.redraw(mal.strokes);
        flush();
      }
      if (tool === 'clear' && mal.strokes.length) {
        mal.strokes = [];
        mal.pending.push(['c']);
        padBoard.redraw(mal.strokes);
        flush();
      }
      renderTools();
    };
  }

  function renderGuessers() {
    var h = '';
    for (var i = 0; i < st.players.length; i++) {
      var p = st.players[i];
      if (p.id === myId) { continue; }
      h += '<button class="m-guesser' + (mal.pick === p.id ? ' sel' : '') + '" data-id="' + p.id + '">' +
           PS.avatarHtml(p.avatar, p.name) + '<span>' + PS.esc(p.name) + '</span></button>';
    }
    $('p-md-guessers').innerHTML = h;
    var bs = $('p-md-guessers').querySelectorAll('button');
    for (var j = 0; j < bs.length; j++) {
      bs[j].onclick = function () {
        var id = this.getAttribute('data-id');
        mal.pick = (mal.pick === id) ? null : id;
        renderGuessers();
      };
    }
    var pk = mal.pick ? playerById(mal.pick) : null;
    if (!pk) { mal.pick = null; }
    $('p-md-confirm').className = pk ? 'm-confirm' : 'hidden';
    $('p-md-confirm').textContent = pk ? '✔ ' + pk.name + ' hat’s erraten' : '';
  }
  $('p-md-confirm').onclick = function () {
    if (!mal.pick) { return; }
    flush();
    tv({ type: 'guessed', turn: st.round, who: mal.pick });
    mal.pick = null;
  };
  $('p-md-none').onclick = function () {
    if (window.confirm('Zug beenden? Dann gibt es keine Punkte.')) { flush(); tv({ type: 'guessed', turn: st.round, who: null }); }
  };

  // ---------- Malen mit dem Finger ----------
  function pt(e) {
    var t = (e.touches && e.touches.length) ? e.touches[0] : ((e.changedTouches && e.changedTouches.length) ? e.changedTouches[0] : e);
    var r = pad.getBoundingClientRect();
    var x = Math.round((t.clientX - r.left) / r.width * 1000);
    var y = Math.round((t.clientY - r.top) / r.height * 1000);
    return [Math.max(0, Math.min(1000, x)), Math.max(0, Math.min(1000, y))];
  }
  function canDraw() { return st && st.phase === 'm-draw' && amDrawer() && mal.turn === st.round; }
  function down(e) {
    if (!canDraw()) { return; }
    e.preventDefault();
    var p = pt(e);
    var s = { k: ++mal.k, c: pen.eraser ? -1 : pen.c, w: pen.eraser ? 2 : pen.w, p: [p[0], p[1]] };
    mal.strokes.push(s);
    mal.drawing = s;
    padBoard.stroke(s, 0);
    mal.pending.push(['s', s.k, s.c, s.w, p[0], p[1]]);
  }
  function move(e) {
    if (!mal.drawing) { return; }
    e.preventDefault();
    var s = mal.drawing, p = pt(e), n = s.p.length;
    var dx = p[0] - s.p[n - 2], dy = p[1] - s.p[n - 1];
    if (dx * dx + dy * dy < 16) { return; }   // winzige Bewegungen weglassen
    s.p.push(p[0], p[1]);
    padBoard.stroke(s, s.p.length / 2 - 1);
    var last = mal.pending[mal.pending.length - 1];
    if (last && last[0] === 'p' && last[1] === s.k) { last.push(p[0], p[1]); }
    else { mal.pending.push(['p', s.k, p[0], p[1]]); }
  }
  function up(e) {
    if (!mal.drawing) { return; }
    if (e) { e.preventDefault(); }
    mal.drawing = null;
    flush();
  }
  pad.addEventListener('touchstart', down, { passive: false });
  pad.addEventListener('touchmove', move, { passive: false });
  pad.addEventListener('touchend', up, { passive: false });
  pad.addEventListener('touchcancel', up, { passive: false });
  pad.addEventListener('mousedown', down);
  window.addEventListener('mousemove', move);
  window.addEventListener('mouseup', function () { up(); });

  // Striche gebündelt an den TV schicken (ca. 12-mal pro Sekunde)
  function flush() {
    if (!mal.pending.length || !send || !canDraw()) { return; }
    mal.seq++;
    send(T + '/tv', { type: 'draw', id: myId, turn: mal.turn, seq: mal.seq, ops: mal.pending });
    mal.pending = [];
  }
  setInterval(flush, 80);

  function onPrivate(data) {
    if (data.type === 'secret') {
      secret = data;
      if (st && (st.phase === 'm-choose' || st.phase === 'm-draw') && amDrawer()) {
        if (st.phase === 'm-choose') { renderChoose(); } else { $('p-md-word').textContent = data.word || '…'; }
      }
    } else if (data.type === 'bown') {
      var changed = bl.ownRound !== data.round || bl.own !== data.own;
      bl.ownRound = data.round; bl.own = data.own; bl.knows = data.knows;
      if (changed && st && st.phase === 'b-vote') { renderBluffVote(); }
    } else if (data.type === 'hnum') {
      var fresh = hn.rid !== data.rid || hn.num !== data.num;
      hn = { rid: data.rid, num: data.num };
      if (fresh && st && st.phase === 'h-play' && st.rid === data.rid) { renderHPlay(); }
    } else if (data.type === 'pubown') {
      pubFresh(data.i);
      pq.own = data.text;
      if (st && st.phase === 'p-ask' && st.i === data.i) { renderPub(); }
    } else if (data.type === 'puball') {
      pubFresh(data.i);
      pq.all = data.answers || {}; pq.letters = data.letters || [];
      if (st && (st.phase === 'p-ask' || st.phase === 'p-judge') && st.i === data.i) { renderPub(); }
    } else if (data.type === 'needsync' && data.turn === mal.turn) {
      flush();
      tv({ type: 'drawsync', turn: mal.turn, seq: mal.seq, strokes: mal.strokes });
    } else if (data.type === 'strokes' && data.turn === mal.turn && !mal.strokes.length && mal.seq === 0 && data.strokes.length) {
      // Nach Neuladen: bisherige Zeichnung vom TV übernehmen
      mal.strokes = data.strokes;
      mal.seq = data.seq;
      for (var i = 0; i < mal.strokes.length; i++) { mal.k = Math.max(mal.k, mal.strokes[i].k); }
      padBoard.redraw(mal.strokes);
    }
  }

  // ---------- Wer würde am ehesten …? ----------
  function renderWerIntro() {
    show('p-wintro');
    $('p-wi-host').className = isHost() ? '' : 'hidden';
    $('p-wi-guest').className = isHost() ? 'muted hidden' : 'muted';
  }

  function renderWerVote() {
    show('p-wvote');
    if (vote.round !== st.round) { vote = { round: st.round, target: null }; }
    $('p-wv-round').textContent = 'Frage ' + st.round;
    $('p-wv-text').textContent = st.q.text;
    // Nach Neuladen weiß das Handy die eigene Wahl nicht mehr – dann zumindest „abgestimmt“ anzeigen
    var done = st.answered && st.answered.indexOf(myId) >= 0;
    var h = '';
    for (var i = 0; i < st.players.length; i++) {
      var p = st.players[i];
      h += '<button class="m-guesser' + (vote.target === p.id ? ' sel' : '') + '" data-id="' + p.id + '">' +
           PS.avatarHtml(p.avatar, p.name) + '<span>' + PS.esc(p.name) + (p.id === myId ? ' (ich)' : '') + '</span></button>';
    }
    $('p-wv-players').innerHTML = h;
    var bs = $('p-wv-players').querySelectorAll('button');
    for (var j = 0; j < bs.length; j++) {
      bs[j].onclick = function () {
        vote.target = this.getAttribute('data-id');
        tv({ type: 'vote', round: st.round, target: vote.target });
        renderWerVote();
      };
    }
    var t = vote.target ? playerById(vote.target) : null;
    $('p-wv-info').innerHTML = t ? 'Deine Stimme: <b>' + PS.esc(t.name) + '</b> – du kannst noch umentscheiden.' :
      (done ? 'Du hast abgestimmt.' : 'Tipp auf einen Namen. Wer nicht abstimmt, trinkt!');
    $('p-wv-end').className = isHost() ? 'secondary' : 'hidden';
    startCountdown('p-wv-time');
  }

  function renderWerReveal(mine) {
    show('p-wreveal');
    var r = st.reveal;
    var iDrink = r.drinkers.indexOf(myId) >= 0, iLazy = r.lazy.indexOf(myId) >= 0;
    var names = [];
    for (var i = 0; i < r.drinkers.length; i++) { var p = playerById(r.drinkers[i]); if (p) { names.push(p.name); } }
    $('p-wr-drink').textContent = iDrink || iLazy ? 'Trink! 🍺' : (names.length ? 'Prost!' : 'Glück gehabt');
    var mineRow = null;
    for (var k = 0; k < r.rows.length; k++) { if (r.rows[k].id === myId) { mineRow = r.rows[k]; } }
    var n = mineRow ? mineRow.votes.length : 0;
    var t = '';
    if (iDrink) { t = '<span class="bad">Die meisten Stimmen gingen an dich (' + n + ').</span>'; }
    else if (names.length) { t = 'Es trinkt: <b>' + PS.esc(names.join(', ')) + '</b>'; }
    else { t = '<span class="muted">Keiner hat abgestimmt.</span>'; }
    if (iLazy) { t += '<br><span class="bad">Du hast nicht abgestimmt – trink mit!</span>'; }
    if (!iDrink && n) { t += '<br><span class="muted">Du hattest ' + n + (n === 1 ? ' Stimme' : ' Stimmen') + '.</span>'; }
    $('p-wr-mine').innerHTML = t;
    $('p-wr-total').textContent = mine ? 'Strichliste: ' + mine.score + '× getrunken' : '';
    $('p-wr-host').className = isHost() ? '' : 'hidden';
    $('p-wr-end').className = isHost() ? 'secondary' : 'hidden';
  }

  // ---------- Bluff-Quiz ----------
  function bluffLabel() { return 'Frage ' + st.round + ' von ' + st.total; }

  function renderBluffWrite() {
    show('p-bwrite');
    $('p-bw-round').textContent = bluffLabel();
    $('p-bw-text').textContent = st.q.text;
    var done = (st.answered && st.answered.indexOf(myId) >= 0) || bl.round === st.round;
    if (done) {
      $('p-bw-form').className = 'hidden';
      $('p-bw-sent').className = 'big-text';
      $('p-bw-sent').innerHTML = (bl.round === st.round ? 'Deine Antwort: <b>' + PS.esc(bl.text) + '</b><br>' : 'Abgeschickt!<br>') +
        '<span class="muted">Warte auf die anderen …</span>';
    } else {
      $('p-bw-form').className = '';
      $('p-bw-sent').className = 'big-text hidden';
      if (bl.draftRound !== st.round) { bl.draftRound = st.round; $('p-bw-input').value = ''; }
    }
    $('p-bw-end').className = isHost() ? 'secondary' : 'hidden';
    startCountdown('p-bw-time', true);
  }
  function submitBluff() {
    var t = $('p-bw-input').value.replace(/^\s+|\s+$/g, '');
    if (!t || !st || st.phase !== 'b-write') { $('p-bw-input').focus(); return; }
    bl.round = st.round; bl.text = t.slice(0, 80);
    tv({ type: 'bluff', round: st.round, text: bl.text });
    $('p-bw-input').value = '';
    $('p-bw-input').blur();
    render();
  }

  function renderBluffVote() {
    show('p-bvote');
    $('p-bv-round').textContent = bluffLabel();
    $('p-bv-text').textContent = st.q.text;
    if (bl.pickRound !== st.round) { bl.pickRound = st.round; bl.pick = -1; }
    var mineKnown = bl.ownRound === st.round;
    var knows = st.knows && st.knows.indexOf(myId) >= 0;
    var h = '';
    if (!knows) {
      for (var i = 0; i < st.options.length; i++) {
        var own = mineKnown && bl.own === i;
        h += '<button class="b-opt-btn' + (bl.pick === i ? ' sel' : '') + (own ? ' own' : '') + '" data-i="' + i + '"><b>' +
             'ABCDEFGHIJ'.charAt(i) + '</b>' + PS.esc(st.options[i]) + (own ? ' <small>(deine)</small>' : '') + '</button>';
      }
    }
    $('p-bv-opts').innerHTML = h;
    var bs = $('p-bv-opts').querySelectorAll('button');
    for (var j = 0; j < bs.length; j++) {
      bs[j].onclick = function () {
        var i2 = parseInt(this.getAttribute('data-i'), 10);
        if (bl.ownRound === st.round && bl.own === i2) { $('p-bv-info').textContent = 'Das ist deine eigene Antwort – such die echte!'; return; }
        bl.pick = i2;
        tv({ type: 'bvote', round: st.round, idx: i2 });
        renderBluffVote();
      };
    }
    var done = st.answered && st.answered.indexOf(myId) >= 0;
    $('p-bv-info').innerHTML = knows ? '<span class="good">Du hast die echte Antwort geschrieben: +2!</span><br>Warte, bis die anderen getippt haben.' :
      (bl.pick >= 0 ? 'Getippt: <b>' + 'ABCDEFGHIJ'.charAt(bl.pick) + '</b> – du kannst noch umentscheiden.' :
      (done ? 'Du hast getippt.' : 'Welche ist die echte? Antippen!'));
    $('p-bv-end').className = isHost() ? 'secondary' : 'hidden';
    startCountdown('p-bv-time');
  }

  function renderBluffReveal(mine) {
    show('p-breveal');
    var r = st.reveal;
    if (!r.done) {
      $('p-br-answer').className = 'hidden';
      $('p-br-answer').previousElementSibling.className = 'hidden';
      $('p-br-mine').innerHTML = 'Schau auf den TV! 🥁';
      $('p-br-total').textContent = '';
      $('p-br-host').className = isHost() ? '' : 'hidden';
      $('p-br-next').textContent = 'Alles aufdecken';
      $('p-br-end').className = isHost() ? 'secondary' : 'hidden';
      return;
    }
    $('p-br-answer').className = 'big-text b-p-answer';
    $('p-br-answer').previousElementSibling.className = 'muted';
    $('p-br-answer').textContent = r.answer;
    var x = null;
    for (var i = 0; i < r.rows.length; i++) { if (r.rows[i].id === myId) { x = r.rows[i]; } }
    var t = [];
    if (x) {
      if (x.knows) { t.push('<span class="good">Echte Antwort selbst geschrieben: +2</span>'); }
      if (x.found) { t.push('<span class="good">Echte Antwort gefunden: +2</span>'); }
      else if (x.voted) { t.push('<span class="bad">Auf einen Bluff reingefallen!</span>'); }
      if (x.fooled) { t.push('<span class="good">' + x.fooled + (x.fooled === 1 ? ' Mitspieler' : ' Mitspieler') + ' reingelegt: +' + x.fooled + '</span>'); }
      else if (x.wrote && !x.knows) { t.push('<span class="muted">Auf deinen Bluff ist keiner reingefallen.</span>'); }
      if (!x.wrote) { t.push('<span class="muted">Keine Antwort geschrieben.</span>'); }
      if (!t.length) { t.push('<span class="muted">Diesmal keine Punkte.</span>'); }
    }
    $('p-br-mine').innerHTML = t.join('<br>');
    $('p-br-total').textContent = mine ? 'Gesamt: ' + mine.score + ' Punkte' : '';
    $('p-br-host').className = isHost() ? '' : 'hidden';
    $('p-br-next').textContent = st.round >= st.total ? (st.abend ? 'Zum Zwischenstand' : 'Zum Endstand') : 'Nächste Frage';
    $('p-br-end').className = (isHost() && st.round < st.total) ? 'secondary' : 'hidden';
  }

  // ---------- Wie gut kennst du …? ----------
  function renderKennVote() {
    show('p-kvote');
    if (kn.round !== st.round || kn.star !== st.starId || kn.text !== st.q.n) { kn = { round: st.round, star: st.starId, text: st.q.n, pick: -1 }; }
    var star = st.starId === myId, s = playerById(st.starId), name = s ? s.name : '';
    $('p-kv-round').textContent = 'Frage ' + st.round + ' von ' + st.total;
    $('p-kv-you').className = star ? 'k-you' : 'hidden';
    $('p-kv-you').textContent = '⭐ Es geht um dich! Antworte ehrlich und verrate nichts.';
    $('p-kv-text').textContent = star ? st.q.d : st.q.n;
    var h = '';
    for (var i = 0; i < st.q.o.length; i++) {
      h += '<button class="b-opt-btn' + (kn.pick === i ? ' sel' : '') + '" data-i="' + i + '"><b>' + 'ABCD'.charAt(i) + '</b>' + PS.esc(st.q.o[i]) + '</button>';
    }
    $('p-kv-opts').innerHTML = h;
    var bs = $('p-kv-opts').querySelectorAll('button');
    for (var j = 0; j < bs.length; j++) {
      bs[j].onclick = function () {
        kn.pick = parseInt(this.getAttribute('data-i'), 10);
        tv({ type: 'kvote', round: st.round, idx: kn.pick });
        clearInterval(countdown);
        renderKennVote();
      };
    }
    var done = st.answered && st.answered.indexOf(myId) >= 0;
    $('p-kv-info').innerHTML = kn.pick >= 0 ? 'Gewählt: <b>' + 'ABCD'.charAt(kn.pick) + '</b> – du kannst noch umentscheiden.' :
      (done ? 'Du hast schon gewählt.' : (star ? 'Was stimmt am ehesten?' : 'Was hat ' + PS.esc(name) + ' wohl gewählt?'));
    $('p-kv-end').className = isHost() ? 'secondary' : 'hidden';
    startCountdown('p-kv-time');
  }

  function renderKennReveal(mine) {
    show('p-kreveal');
    var r = st.reveal, star = r.starId === myId, t, tipped = false;
    for (var i = 0; i < r.options.length; i++) { if (r.options[i].voters.indexOf(myId) >= 0) { tipped = true; } }
    $('p-kr-label').textContent = star ? 'Deine Antwort' : 'Antwort von ' + r.starName;
    $('p-kr-answer').textContent = r.answer >= 0 ? r.options[r.answer].t : 'Keine Antwort';
    if (r.answer < 0) { t = '<span class="muted">Keine Punkte in dieser Runde.</span>'; }
    else if (star) {
      t = r.right ? '<span class="good">' + r.right + ' von ' + r.tips + ' kennen dich gut: +1</span>' : '<span class="bad">Keiner hat dich durchschaut!</span>';
    }
    else if (r.pts[myId]) { t = '<span class="good">Richtig getippt: +2</span>'; }
    else { t = tipped ? '<span class="bad">Leider daneben!</span>' : '<span class="muted">Du hast nicht getippt.</span>'; }
    $('p-kr-mine').innerHTML = t;
    $('p-kr-total').textContent = mine ? 'Gesamt: ' + mine.score + (mine.score === 1 ? ' Punkt' : ' Punkte') : '';
    $('p-kr-host').className = isHost() ? '' : 'hidden';
    $('p-kr-next').textContent = st.round >= st.total ? (st.abend ? 'Zum Zwischenstand' : 'Zum Endstand') : 'Nächste Frage';
    $('p-kr-end').className = (isHost() && st.round < st.total) ? 'secondary' : 'hidden';
  }

  // ---------- Heißer Scheiß ----------
  function hUnit(u) { for (var i = 0; i < st.units.length; i++) { if (st.units[i].u === u) { return st.units[i]; } } return null; }
  function hMine() { for (var i = 0; i < (st.units || []).length; i++) { if (st.units[i].ids.indexOf(myId) >= 0) { return st.units[i]; } } return null; }
  function hNames(un) {
    var n = [];
    for (var i = 0; un && i < un.ids.length; i++) { var p = playerById(un.ids[i]); if (p) { n.push(p.name); } }
    return PS.esc(n.join(' & '));
  }
  function hWho(un) {
    var h = '';
    for (var i = 0; un && i < un.ids.length; i++) { var p = playerById(un.ids[i]); if (p) { h += PS.avatarHtml(p.avatar, p.name); } }
    return h + hNames(un);
  }
  function hTable() {
    var list = [], h = '';
    for (var i = 0; i < st.units.length; i++) { if (st.units[i].ids.length) { list.push({ id: st.units[i].u, v: st.units[i].score }); } }
    list = PS.places(list);
    for (i = 0; i < list.length; i++) {
      var un = hUnit(list[i].id);
      h += '<div class="row' + (un.ids.indexOf(myId) >= 0 ? ' me' : '') + '"><span>' + list[i].place + '. ' + hWho(un) + '</span><span>' + list[i].v + '</span></div>';
    }
    return h;
  }
  function hLabel() { return 'Runde ' + st.round + (st.total ? ' von ' + st.total : ''); }
  function hTopic(id) {
    $(id).innerHTML = PS.esc(st.q.t) + '<div class="h-p-scale"><div><b>1</b> ' + PS.esc(st.q.a) + '</div><div><b>10</b> ' + PS.esc(st.q.b) + '</div></div>';
  }

  function renderHIntro() {
    show('p-hintro');
    var host = isHost();
    $('p-hi-host').className = host ? '' : 'hidden';
    $('p-hi-guest').className = host ? 'muted hidden' : 'muted';
    $('p-hi-choice').className = st.canTeam ? '' : 'hidden';
    $('p-hi-solo').className = st.teams ? '' : 'sel';
    $('p-hi-team').className = st.teams ? 'sel' : '';
    $('p-hi-go').textContent = st.teams ? 'Weiter zur Teamwahl' : 'Los geht’s';
  }

  function renderHTeam() {
    show('p-hteam');
    var mate = st.pairs[myId], h = '', open = 0, i;
    var mp = mate && mate !== 'solo' ? playerById(mate) : null;
    $('p-ht-me').innerHTML = mp ? 'Dein Team: <b>du &amp; ' + PS.esc(mp.name) + '</b>' :
      (mate === 'solo' ? 'Du spielst <b>alleine</b>.' : 'Tipp auf deinen Teampartner!');
    for (i = 0; i < st.players.length; i++) {
      var p = st.players[i], m = st.pairs[p.id];
      if (!m) { open++; }
      if (p.id === myId || p.id === mate) { continue; }
      var q = m && m !== 'solo' ? playerById(m) : null;
      h += '<button class="m-guesser' + (m ? ' taken' : '') + '" data-id="' + p.id + '"' + (m ? ' disabled' : '') + '>' + PS.avatarHtml(p.avatar, p.name) +
           '<span>' + PS.esc(p.name) + (q ? ' <small>mit ' + PS.esc(q.name) + '</small>' : (m ? ' <small>alleine</small>' : '')) + '</span></button>';
    }
    $('p-ht-list').innerHTML = h;
    var bs = $('p-ht-list').querySelectorAll('button');
    for (i = 0; i < bs.length; i++) { bs[i].onclick = function () { tv({ type: 'hpair', target: this.getAttribute('data-id') }); }; }
    $('p-ht-solo').textContent = mate ? (mp ? 'Team auflösen' : 'Doch einen Partner suchen') : 'Ich spiele alleine';
    $('p-ht-solo').onclick = function () { tv({ type: 'hpair', target: mate ? null : 'solo' }); };
    $('p-ht-host').className = isHost() ? '' : 'hidden';
    $('p-ht-open').textContent = open ? 'Noch ohne Team: ' + open + ' – wer übrig bleibt, spielt alleine.' : 'Alle sind bereit.';
  }

  function renderHPlay() {
    var un = hMine(), cap = hUnit(st.cap);
    if (un && un.u === st.cap && un.ids[0] === myId) { renderHCap(un); return; }
    show('p-hnum');
    $('p-hn-round').textContent = hLabel();
    hTopic('p-hn-topic');
    var first = un ? playerById(un.ids[0]) : null, box = '', txt;
    if (!un) { txt = 'Du bist ab der nächsten Runde dabei.'; }
    else if (un.u === st.cap) { txt = 'Ihr seid Captain! Sortiert zusammen auf dem Handy von <b>' + PS.esc(first ? first.name : '') + '</b>.'; }
    else if (un.ids[0] !== myId) { txt = 'Eure Zahl steht auf dem Handy von <b>' + PS.esc(first ? first.name : '') + '</b>. Denkt euch zusammen eine Antwort aus!'; }
    else {
      box = hn.rid === st.rid ? hn.num : '…';
      txt = 'Sag laut eine Antwort, die zu ' + (un.ids.length > 1 ? 'eurer' : 'deiner') + ' Zahl passt. Die Zahl nicht verraten!';
    }
    $('p-hn-numbox').className = box === '' ? 'hidden' : 'h-p-num';
    $('p-hn-num').textContent = box;
    $('p-hn-label').textContent = un && un.ids.length > 1 ? 'Eure geheime Zahl' : 'Deine geheime Zahl';
    $('p-hn-text').innerHTML = txt;
    $('p-hn-cap').innerHTML = 'Captain: ' + hWho(cap);
    $('p-hn-new').className = $('p-hn-end').className = isHost() ? 'secondary' : 'hidden';
  }

  // Captain: Namen antippen, dann die Stelle antippen, an die er gehört
  function renderHCap(un) {
    show('p-hcap');
    if (hs.rid !== st.rid) { hs = { rid: st.rid, list: (st.sort || []).slice(), sel: null }; }
    var open = [], i, h = '';
    hs.list = hs.list.filter(function (u) { return st.say.indexOf(u) >= 0; });
    for (i = 0; i < st.say.length; i++) { if (hs.list.indexOf(st.say[i]) < 0) { open.push(st.say[i]); } }
    if (hs.sel && st.say.indexOf(hs.sel) < 0) { hs.sel = null; }
    $('p-hc-round').textContent = hLabel();
    $('p-hc-you').textContent = '🎖 ' + (un.ids.length > 1 ? 'Ihr seid Captain! Hört euch die Antworten an und sortiert sie.' : 'Du bist Captain! Hör dir die Antworten an und sortiere sie.');
    hTopic('p-hc-topic');
    for (i = 0; i < open.length; i++) {
      h += '<button class="m-guesser' + (hs.sel === open[i] ? ' sel' : '') + '" data-u="' + open[i] + '">' + hWho(hUnit(open[i])) + '</button>';
    }
    $('p-hc-open').innerHTML = h;
    h = '';
    for (i = 0; i < st.say.length; i++) {
      if (st.botSay && st.botSay[st.say[i]]) { h += '<div><b>' + hNames(hUnit(st.say[i])) + ':</b> ' + PS.esc(st.botSay[st.say[i]]) + '</div>'; }
    }
    $('p-hc-bots').innerHTML = h;
    $('p-hc-openbox').className = open.length ? '' : 'hidden';
    var at = hs.sel ? hs.list.indexOf(hs.sel) : -1;
    function gap(k) { return hs.sel && !(at >= 0 && (k === at || k === at + 1)) ? '<button class="h-gap" data-k="' + k + '">hierhin</button>' : ''; }
    h = gap(0);
    for (i = 0; i < hs.list.length; i++) {
      h += '<button class="h-row' + (hs.sel === hs.list[i] ? ' sel' : '') + '" data-u="' + hs.list[i] + '"><b>' + (i + 1) + '.</b> ' + hWho(hUnit(hs.list[i])) + '</button>' + gap(i + 1);
    }
    $('p-hc-list').innerHTML = h || '<p class="muted">Noch leer</p>';
    $('p-hc-info').textContent = hs.sel ? 'Wohin damit? Stelle antippen.' :
      (open.length ? (hs.list.length ? 'Nächsten Namen antippen. Umsortieren geht jederzeit.' : 'Tipp auf einen Namen, sobald du die Antwort gehört hast.') :
      'Alle einsortiert. Zum Umsortieren einen Namen antippen.');
    var us = $('p-hcap').querySelectorAll('[data-u]');
    for (i = 0; i < us.length; i++) {
      us[i].onclick = function () {
        var u = this.getAttribute('data-u');
        if (!hs.list.length) { hs.list.push(u); hs.sel = null; sendSort(false); }   // der Erste braucht keine Stelle
        else { hs.sel = hs.sel === u ? null : u; }
        renderHCap(un);
      };
    }
    var gs = $('p-hc-list').querySelectorAll('.h-gap');
    for (i = 0; i < gs.length; i++) {
      gs[i].onclick = function () {
        var k = parseInt(this.getAttribute('data-k'), 10), old = hs.list.indexOf(hs.sel);
        if (old >= 0) { hs.list.splice(old, 1); if (old < k) { k--; } }
        hs.list.splice(k, 0, hs.sel);
        hs.sel = null;
        sendSort(false);
        renderHCap(un);
      };
    }
    $('p-hc-done').className = open.length || hs.sel ? 'hidden' : '';
    $('p-hc-new').className = $('p-hc-end').className = isHost() ? 'secondary' : 'hidden';
  }
  function sendSort(done) { tv({ type: 'hsort', rid: hs.rid, list: hs.list, done: done }); }

  function renderHReveal() {
    show('p-hreveal');
    var r = st.reveal, un = hMine(), t = '', num = '';
    if (!r.done) { t = 'Schau auf den TV! 🥁'; }
    else if (!un) { t = 'Du bist ab der nächsten Runde dabei.'; }
    else if (un.u === st.cap) {
      t = r.right + ' von ' + r.rows.length + ' richtig einsortiert' + (r.all ? ' – alles richtig!' : '.') + '<br>' +
          (r.capPts ? '<span class="good">+' + r.capPts + (r.capPts === 1 ? ' Punkt' : ' Punkte') + '</span>' : '<span class="muted">Diesmal keine Punkte</span>');
    } else {
      for (var i = 0; i < r.rows.length; i++) {
        if (r.rows[i].u !== un.u) { continue; }
        num = r.rows[i].num;
        t = r.rows[i].ok ? '<span class="good">Richtig einsortiert: +1</span>' : '<span class="bad">Der Captain hat’s falsch einsortiert.</span>';
      }
    }
    $('p-hr-num').className = num === '' ? 'hidden' : 'p-answer';
    $('p-hr-num').textContent = num;
    $('p-hr-mine').innerHTML = t;
    $('p-hr-total').textContent = r.done && un ? (un.ids.length > 1 ? 'Euer Team: ' : 'Gesamt: ') + un.score + (un.score === 1 ? ' Punkt' : ' Punkte') : '';
    $('p-hr-host').className = isHost() ? '' : 'hidden';
    $('p-hr-next').textContent = !r.done ? 'Alles aufdecken' : (st.last ? 'Zum Zwischenstand' : 'Nächste Runde');
    $('p-hr-end').className = isHost() && !(r.done && st.last) ? 'secondary' : 'hidden';
  }

  // ---------- Pub-Quiz ----------
  function pubFresh(i) { if (pq.i !== i) { pq.i = i; pq.own = ''; pq.edit = false; pq.all = {}; pq.letters = []; pq.pts = {}; pq.touched = false; $('p-pa-input').value = ''; $('p-pa-num').value = ''; $('p-pa-err').textContent = ''; } }
  function pubMine() { for (var i = 0; i < (st.units || []).length; i++) { if (st.units[i].ids.indexOf(myId) >= 0) { return st.units[i]; } } return null; }
  function pubWho(un) {
    var h = '';
    for (var i = 0; i < un.ids.length && i < 4; i++) { var p = playerById(un.ids[i]); if (p) { h += PS.avatarHtml(p.avatar, p.name); } }
    return h + PS.esc(un.name);
  }
  function pubTable() {
    var list = [], h = '', by = {}, i;
    for (i = 0; i < st.units.length; i++) { list.push({ id: st.units[i].u, v: st.units[i].score }); by[st.units[i].u] = st.units[i]; }
    list = PS.places(list);
    for (i = 0; i < list.length; i++) {
      var un = by[list[i].id];
      h += '<div class="row' + (un.ids.indexOf(myId) >= 0 ? ' me' : '') + '"><span>' + list[i].place + '. ' + pubWho(un) + '</span><span>' + list[i].v + '</span></div>';
    }
    return h;
  }
  function pubLabel() { return 'Runde ' + (st.rd.r + 1) + ': ' + st.rd.name + ' · Frage ' + st.rd.n + ' von ' + st.rd.of; }

  function renderPub() {
    var ph = st.phase, un = pubMine(), amMaster = st.master === myId;
    if (ph === 'p-intro' || ph === 'p-team') { pq.i = -1; }   // neues Spiel: nichts vom letzten übernehmen
    else { pubFresh(st.i); }
    // Quizmaster-Handy neu geladen: mit gespeichertem Passwort still wieder aufschließen
    if (amMaster && !pq.sec) {
      var saved = PS.store.getLocal('ps_pub_pw');
      if (!pq.trying && saved) { pubUnlock(saved, function (ok) { if (!ok) { pq.asking = true; } if (st && st.phase.indexOf('p-') === 0) { renderPub(); } }); }
      if (!saved || pq.asking) { show('p-ppass'); } else { show('p-pmaster'); $('p-pm-info').textContent = 'Lösungen werden geladen …'; $('p-pm-go').className = 'hidden'; }
      return;
    }
    if (pq.asking && !amMaster) { show('p-ppass'); return; }
    if (ph === 'p-intro') { renderPubIntro(amMaster); return; }
    if (amMaster) { renderPubMaster(); return; }
    if (ph === 'p-team' || !un) { renderPubTeam(un); return; }
    if (ph === 'p-ask') { renderPubAsk(un); return; }
    renderPubInfo(un);
  }

  function renderPubIntro(amMaster) {
    show('p-pintro');
    var m = st.master ? playerById(st.master) : null;
    $('p-pi-text').innerHTML = amMaster ? '<b>Du bist Quizmaster.</b> Wenn alle angemeldet sind, geht’s an die Teams.' :
      (m ? 'Quizmaster: <b>' + PS.esc(m.name) + '</b><br>Gleich bildet ihr Teams.' : 'Der Quizmaster meldet sich jetzt an seinem Handy an.');
    $('p-pi-go').className = m && (amMaster || isHost()) ? '' : 'hidden';
    $('p-pi-master').className = m ? 'hidden' : 'secondary';
  }

  function renderPubTeam(un) {
    show('p-pteam');
    var h = '', i, names = [];
    if (un) { for (i = 0; i < un.ids.length; i++) { var p = playerById(un.ids[i]); if (p) { names.push(p.name); } } }
    $('p-pt-me').innerHTML = !un ? 'Such dir ein Team aus!' : (un.solo ? 'Du spielst <b>alleine</b>.' :
      'Dein Team: <b>' + PS.esc(un.name) + '</b><br><span class="muted">' + PS.esc(names.join(', ')) + '</span>');
    $('p-pt-pick').className = un ? 'hidden' : '';
    $('p-pt-leave').className = un ? 'secondary' : 'hidden';
    $('p-pt-leave').textContent = un && un.solo ? 'Doch in ein Team' : 'Team wechseln';
    for (i = 0; i < st.units.length; i++) {
      if (!st.units[i].solo) { h += '<button class="h-row" data-u="' + st.units[i].u + '">' + pubWho(st.units[i]) + '</button>'; }
    }
    $('p-pt-joinbox').className = h ? '' : 'hidden';
    $('p-pt-list').innerHTML = h;
    var bs = $('p-pt-list').querySelectorAll('button');
    for (i = 0; i < bs.length; i++) { bs[i].onclick = function () { tv({ type: 'pubteam', act: 'join', u: this.getAttribute('data-u') }); }; }
    // Ersatz-Handy für den Quizmaster (z. B. Akku leer): Nachzügler ohne Team dürfen sich mit Passwort anmelden
    $('p-pt-master').className = !un ? 'secondary' : 'hidden';
  }

  function renderPubAsk(un) {
    show('p-pask');
    var writer = un.ids[0] === myId, sent = st.answered.indexOf(un.u) >= 0, num = st.q.k === 'zahl', w = playerById(un.ids[0]);
    var form = writer && (!sent || pq.edit);
    $('p-pa-round').textContent = pubLabel();
    $('p-pa-text').textContent = st.q.text;
    $('p-pa-hint').textContent = st.q.hint;
    $('p-pa-form').className = form ? '' : 'hidden';
    $('p-pa-input').className = num ? 'hidden' : '';
    $('p-pa-num').className = num ? '' : 'hidden';
    $('p-pa-num').placeholder = un.solo ? 'Deine Schätzung' : 'Eure Schätzung';
    $('p-pa-input').placeholder = un.solo ? 'Deine Antwort' : 'Eure Antwort';
    $('p-pa-unit').textContent = num ? 'in ' + st.q.unit : '';
    $('p-pa-sent').className = form ? 'big-text hidden' : 'big-text';
    $('p-pa-sent').innerHTML = sent ? (un.solo ? 'Deine' : 'Eure') + ' Antwort: <b>' + PS.esc(pq.own || '…') + '</b><br><span class="muted">Ändern geht, bis der Quizmaster die Zeit beendet.</span>' :
      'Beratet euch! Es tippt: <b>' + PS.esc(w ? w.name : '') + '</b>';
    $('p-pa-edit').className = writer && sent && !form ? 'secondary' : 'hidden';
    $('p-pa-write').className = writer ? 'hidden' : 'secondary';
    $('p-pa-end').className = isHost() ? 'secondary' : 'hidden';
  }
  function submitPub() {
    if (!st || st.phase !== 'p-ask') { return; }
    var num = st.q.k === 'zahl', el = $(num ? 'p-pa-num' : 'p-pa-input'), t = el.value.replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '');
    if (!t) { el.focus(); return; }
    if (num) {
      var v = PS.parseNumber(t);
      if (isNaN(v)) { $('p-pa-err').textContent = 'Bitte eine Zahl eingeben.'; return; }
      t = PS.fmt(v) + ' ' + st.q.unit;
    }
    $('p-pa-err').textContent = '';
    pq.own = t; pq.edit = false;
    tv({ type: 'pubanswer', i: st.i, text: t });
    el.blur();
  }

  function renderPubInfo(un) {
    show('p-pinfo');
    var ph = st.phase, t = '', ans = '';
    $('p-pn-round').textContent = ph === 'p-round' ? 'Runde ' + (st.rd.r + 1) + ' von ' + st.rd.rounds : pubLabel();
    if (ph === 'p-round') { t = '<b>' + PS.esc(st.rd.name) + '</b>' + (st.rd.hint ? '<br><span class="muted">' + PS.esc(st.rd.hint) + '</span>' : ''); }
    if (ph === 'p-judge') { t = st.q.k === 'witz' ? 'Schaut auf den TV und applaudiert für eure Lieblingsantwort!' : 'Zeit ist um! Der Quizmaster wertet …'; }
    if (ph === 'p-reveal') {
      var r = st.reveal, mine = null;
      for (var i = 0; i < r.rows.length; i++) { if (r.rows[i].u === un.u) { mine = r.rows[i]; } }
      ans = r.kind === 'witz' ? '' : r.answer;
      t = (mine && mine.text ? (un.solo ? 'Deine' : 'Eure') + ' Antwort: <b>' + PS.esc(mine.text) + '</b><br>' : '') +
          (mine && mine.pts ? '<span class="good">+' + mine.pts + (mine.pts === 1 ? ' Punkt' : ' Punkte') + '</span>' : '<span class="muted">Diesmal keine Punkte</span>');
    }
    $('p-pn-answer').textContent = ans;
    $('p-pn-text').innerHTML = t;
    $('p-pn-table').innerHTML = ph === 'p-reveal' || (ph === 'p-round' && st.rd.r) ? pubTable() : '';
    $('p-pn-end').className = isHost() ? 'secondary' : 'hidden';
  }

  // Handy des Quizmasters: Lösung, Antworten der Teams, Wertung, Weiter
  function renderPubMaster() {
    show('p-pmaster');
    var ph = st.phase, k = st.q ? st.q.k : '', sec = st.q ? pq.sec[st.i] : null, h = '', go = '', info = '', i, un, open = 0;
    $('p-pm-round').textContent = st.rd ? (ph === 'p-round' ? 'Runde ' + (st.rd.r + 1) + ' von ' + st.rd.rounds : pubLabel()) : '';
    $('p-pm-text').textContent = st.q ? st.q.text : (ph === 'p-team' ? 'Die Teams finden sich gerade.' : st.rd.name + (st.rd.hint ? ' – ' + st.rd.hint : ''));
    $('p-pm-answer').textContent = sec && k !== 'witz' ? 'Lösung: ' + sec.a : '';
    if (ph === 'p-team') { go = 'Quiz starten'; info = st.units.length ? 'Teams bisher: ' + st.units.map(function (u) { return u.name; }).join(', ') : 'Noch keine Teams.'; }
    if (ph === 'p-round') { go = 'Erste Frage zeigen'; }
    if (ph === 'p-ask') {
      go = 'Zeit ist um';
      info = st.answered.length + ' von ' + st.units.length + ' haben geantwortet.';
    }
    if (ph === 'p-ask' || ph === 'p-judge') {
      var list = st.units.slice();
      if (ph === 'p-judge' && k === 'witz') { list.sort(function (a, b) { return pq.letters.indexOf(a.u) - pq.letters.indexOf(b.u); }); }
      if (ph === 'p-judge' && k === 'zahl' && !pq.touched) { pubNearest(sec.v); }
      for (i = 0; i < list.length; i++) {
        un = list[i];
        var has = pq.all.hasOwnProperty(un.u), let_ = k === 'witz' && ph === 'p-judge' && has ? '<b class="pub-let">' + 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.charAt(pq.letters.indexOf(un.u)) + '</b> ' : '';
        h += '<div class="pub-row"><div class="pub-team-name">' + let_ + pubWho(un) + '</div><div class="pub-ans">' + (has ? PS.esc(pq.all[un.u]) : '<span class="muted">' + (ph === 'p-ask' ? 'tippt noch …' : 'keine Antwort') + '</span>') + '</div>';
        if (ph === 'p-judge' && has) {
          var opts = k === 'liste' ? sec.max : 1, step = k === 'witz' ? st.q.pts : 1;
          if (!pq.pts.hasOwnProperty(un.u)) { open++; }
          h += '<div class="pub-pts">';
          for (var o = 0; o <= opts; o++) {
            var label = opts > 1 ? o : (k === 'witz' ? (o ? '👏 +' + step : '–') : (o ? '✓' : '✗'));
            h += '<button class="pub-pt' + (pq.pts[un.u] === o * step ? ' sel' + (o ? '' : ' zero') : '') + '" data-u="' + un.u + '" data-p="' + (o * step) + '">' + label + '</button>';
          }
          h += '</div>';
        }
        h += '</div>';
      }
    }
    if (ph === 'p-judge') {
      if (k === 'witz') {
        var any = false;
        for (var a in pq.pts) { if (pq.pts.hasOwnProperty(a) && pq.pts[a]) { any = true; } }
        open = any || !st.answered.length ? 0 : 1;
        info = 'Lies die Antworten vor. Tipp dann beim lautesten Applaus auf 👏.';
      } else {
        info = open ? 'Noch zu werten: ' + open : 'Alles gewertet.';
        if (k === 'zahl') { info = 'Das nächste Team ist schon vorgeschlagen. Du kannst es ändern.'; }
      }
      go = open ? '' : 'Auflösen';
    }
    if (ph === 'p-reveal') { go = st.i + 1 >= st.total ? 'Zum Endstand' : (st.rd.n >= st.rd.of ? 'Nächste Runde' : 'Nächste Frage'); info = 'Der TV zeigt die Auflösung.'; }
    $('p-pm-list').innerHTML = h;
    $('p-pm-info').textContent = info;
    $('p-pm-go').textContent = go;
    $('p-pm-go').className = go ? '' : 'hidden';
    $('p-pm-fix').className = ph === 'p-reveal' ? 'secondary' : 'hidden';
    $('p-pm-end').className = ph === 'p-team' ? 'hidden' : 'secondary';
    var bs = $('p-pm-list').querySelectorAll('button');
    for (i = 0; i < bs.length; i++) {
      bs[i].onclick = function () { pq.touched = true; pq.pts[this.getAttribute('data-u')] = parseInt(this.getAttribute('data-p'), 10); renderPubMaster(); };
    }
  }
  // Schätzfrage: kleinster Abstand bekommt den Punkt, Gleichstand = alle
  function pubNearest(v) {
    var best = null, u, d = {};
    for (u in pq.all) {
      if (!pq.all.hasOwnProperty(u)) { continue; }
      d[u] = Math.abs(PS.parseNumber(String(pq.all[u]).split(' ')[0]) - v);
      if (best === null || d[u] < best) { best = d[u]; }
    }
    pq.pts = {};
    for (u in d) { if (d.hasOwnProperty(u)) { pq.pts[u] = d[u] - best < 1e-9 ? 1 : 0; } }
  }
  function pubGo() {
    if (!st || !pq.sec) { return; }
    if (st.phase === 'p-judge') { tv({ type: 'pubjudge', ph: st.phase, i: st.i, pts: pq.pts, answer: pq.sec[st.i].a }); }
    else { tv({ type: 'pubnext', ph: st.phase, i: st.i }); }
  }

  // Lösungen entschlüsseln; das Passwort verlässt das Handy nicht
  function pubUnlock(text, cb) {
    var pw = String(text).toUpperCase().replace(/[^A-Z0-9]/g, ''), e = PUBQUIZ.enc, cr = window.crypto && window.crypto.subtle;
    function bytes(b) { var s2 = window.atob(b), a = new Uint8Array(s2.length); for (var i = 0; i < s2.length; i++) { a[i] = s2.charCodeAt(i); } return a; }
    if (!cr) { cb(false, 'Dieser Browser kann die Lösungen nicht öffnen.'); return; }
    if (!pw) { cb(false, 'Bitte das Passwort eingeben.'); return; }
    pq.trying = true;
    cr.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']).then(function (base) {
      return cr.deriveKey({ name: 'PBKDF2', salt: bytes(e.salt), iterations: e.iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    }).then(function (key) { return cr.decrypt({ name: 'AES-GCM', iv: bytes(e.iv) }, key, bytes(e.data)); })
      .then(function (buf) {
        pq.sec = JSON.parse(new TextDecoder().decode(buf));
        pq.trying = false; pq.asking = false;
        PS.store.setLocal('ps_pub_pw', pw);
        return true;
      }, function () { pq.trying = false; return false; })
      .then(function (ok) { cb(ok, ok ? '' : 'Das Passwort stimmt nicht.'); });
  }
  function pubLogin() {
    if (pq.trying) { return; }
    $('p-pp-err').textContent = '';
    pubUnlock($('p-pp-input').value, function (ok, err) {
      if (!ok) { $('p-pp-err').textContent = err; return; }
      $('p-pp-input').value = '';
      tv({ type: 'pubmaster' });
      render();
    });
  }

  // ---------- Spieleabend ----------
  // Spielleiter: Spiele antippen = dazu (hinten anhängen) oder weg
  function renderAbendPicker() {
    if (st.mode !== 'abend') { $('p-abend').className = 'hidden'; return; }
    $('p-abend').className = '';
    var seq = st.abendSeq || [], am = PS.abendModes(), h = '';
    for (var i = 0; i < am.length; i++) {
      var pos = seq.indexOf(am[i].id);
      h += '<button class="a-pick' + (pos >= 0 ? ' sel' : '') + '" data-id="' + am[i].id + '"><span class="a-num">' +
           (pos >= 0 ? pos + 1 : '–') + '</span>' + PS.esc(am[i].name) + '</button>';
    }
    $('p-abend-modes').innerHTML = h;
    var bs = $('p-abend-modes').querySelectorAll('button');
    for (var j = 0; j < bs.length; j++) {
      bs[j].onclick = function () {
        var id = this.getAttribute('data-id'), next = seq.slice(), k = next.indexOf(id);
        if (k >= 0) { next.splice(k, 1); } else { next.push(id); }
        if (!next.length) { $('p-start-hint').textContent = 'Mindestens ein Spiel muss dabei sein.'; return; }
        control('abendseq', next);
      };
    }
  }

  // Plätze mit Gleichstand aus der Gesamtwertung
  function abendRows() {
    var list = [];
    for (var i = 0; i < st.players.length; i++) { list.push({ id: st.players[i].id, v: st.abend.total[st.players[i].id] || 0 }); }
    return PS.places(list);
  }
  function abendTable(rows) {
    var html = '';
    for (var i = 0; i < rows.length; i++) {
      var p = playerById(rows[i].id);
      if (!p) { continue; }
      html += '<div class="row' + (rows[i].id === myId ? ' me' : '') + '"><span>' + rows[i].place + '. ' +
              PS.avatarHtml(p.avatar, p.name) + PS.esc(p.name) + '</span><span>' + rows[i].v + '</span></div>';
    }
    return html;
  }
  function myRow(rows) {
    for (var i = 0; i < rows.length; i++) { if (rows[i].id === myId) { return rows[i]; } }
    return null;
  }

  function renderAbendIntro() {
    show('p-aintro');
    var a = st.abend, h = '';
    for (var i = 0; i < a.seq.length; i++) {
      h += '<div class="row"><span>' + (i + 1) + '. ' + PS.esc(PS.modeById(a.seq[i]).name) + '</span></div>';
    }
    $('p-ai-list').innerHTML = h;
    $('p-ai-host').className = isHost() ? '' : 'hidden';
    $('p-ai-guest').className = isHost() ? 'muted hidden' : 'muted';
  }

  function renderAbendStanding() {
    show('p-astanding');
    var a = st.abend, last = a.last, more = a.i < a.seq.length;
    $('p-as-round').textContent = 'Spieleabend · Spiel ' + a.i + ' von ' + a.seq.length;
    var mine = myRow(last.rows);
    $('p-as-mine').innerHTML = PS.esc(PS.modeById(last.mode).name) + ' vorbei!<br>' +
      (mine ? 'Du bist <b>' + mine.place + '.</b> geworden: <span class="good">+' + mine.pp + ' Platzpunkte</span>'
            : '<span class="muted">Du warst nicht dabei.</span>');
    $('p-as-total').innerHTML = abendTable(abendRows());
    $('p-as-host').className = isHost() ? '' : 'hidden';
    $('p-as-next').textContent = more ? 'Weiter: ' + PS.modeById(a.seq[a.i]).name : 'Zur Siegerehrung';
    $('p-as-end').className = (isHost() && more) ? 'secondary' : 'hidden';
  }

  function renderAbendFinal() {
    show('p-afinal');
    var a = st.abend;
    if (!a.done) {
      $('p-af-mine').innerHTML = 'Schau auf den TV! 🥁';
      $('p-af-total').innerHTML = '';
      $('p-af-stats').innerHTML = '';
      $('p-af-host').className = 'hidden';
      return;
    }
    var rows = abendRows(), mine = myRow(rows);
    $('p-af-mine').innerHTML = mine ? (mine.place === 1 ? '<span class="good">🏆 Du hast den Abend gewonnen!</span>' :
      'Du bist <b>' + mine.place + '.</b> geworden.') : '';
    $('p-af-total').innerHTML = abendTable(rows);
    var sh = '', stats = a.stats || [];
    for (var i = 0; i < stats.length; i++) {
      var names = [];
      for (var k = 0; k < stats[i].ids.length; k++) { var p = playerById(stats[i].ids[k]); if (p) { names.push(p.name); } }
      sh += '<div class="p-stat"><b>' + PS.esc(stats[i].title) + ':</b> ' + PS.esc(names.join(', ')) +
            ' <span class="muted">(' + PS.esc(stats[i].text) + ')</span></div>';
    }
    $('p-af-stats').innerHTML = sh;
    $('p-af-host').className = isHost() ? '' : 'hidden';
  }

  // ---------- Schätz-Duell ----------
  function submitAnswer() {
    var v = PS.parseNumber($('p-q-input').value);
    if (isNaN(v)) { $('p-q-err').textContent = 'Bitte eine Zahl eingeben.'; return; }
    sentRound = st.round;
    sentValue = v;
    send(T + '/tv', { type: 'answer', id: myId, round: st.round, value: v });
    $('p-q-input').value = '';
    render();
  }

  $('p-join-btn').onclick = join;
  $('p-name').onkeydown = function (e) { if (e.keyCode === 13) { join(); } };
  $('p-q-btn').onclick = submitAnswer;
  $('p-q-input').onkeydown = function (e) { if (e.keyCode === 13) { submitAnswer(); } };
  $('p-r-next').onclick = function () { control('next'); };
  $('p-bw-btn').onclick = submitBluff;
  $('p-bw-input').onkeydown = function (e) { if (e.keyCode === 13) { submitBluff(); } };
  $('p-br-next').onclick = function () { control('next'); };
  $('p-kr-next').onclick = function () { control('next'); };
  $('p-hr-next').onclick = function () { control('next'); };
  $('p-hi-go').onclick = function () { control('next'); };
  $('p-ht-go').onclick = function () { control('next'); };
  $('p-hi-solo').onclick = function () { control('hteams', 0); };
  $('p-hi-team').onclick = function () { control('hteams', 1); };
  $('p-hc-done').onclick = function () { sendSort(true); };
  $('p-hn-new').onclick = $('p-hc-new').onclick = function () {
    if (window.confirm('Anderes Thema? Alle bekommen neue Zahlen.')) { control('hnew'); }
  };
  $('p-pi-go').onclick = function () { if (st.master === myId) { pubGo(); } else { control('next'); } };
  $('p-pi-master').onclick = $('p-pt-master').onclick = function () { pq.asking = true; $('p-pp-err').textContent = ''; renderPub(); };
  $('p-pp-back').onclick = function () { pq.asking = false; renderPub(); };
  $('p-pp-btn').onclick = pubLogin;
  $('p-pp-input').onkeydown = function (e) { if (e.keyCode === 13) { pubLogin(); } };
  $('p-pt-new').onclick = function () { tv({ type: 'pubteam', act: 'new', name: $('p-pt-name').value }); $('p-pt-name').value = ''; $('p-pt-name').blur(); };
  $('p-pt-solo').onclick = function () { tv({ type: 'pubteam', act: 'solo' }); };
  $('p-pt-leave').onclick = function () { tv({ type: 'pubteam', act: 'leave' }); };
  $('p-pa-btn').onclick = submitPub;
  $('p-pa-num').onkeydown = function (e) { if (e.keyCode === 13) { submitPub(); } };
  $('p-pa-edit').onclick = function () { pq.edit = true; if (st.q.k !== 'zahl' && !$('p-pa-input').value) { $('p-pa-input').value = pq.own; } renderPub(); };
  $('p-pa-write').onclick = function () { tv({ type: 'pubteam', act: 'write' }); };
  $('p-pm-go').onclick = pubGo;
  $('p-pm-fix').onclick = function () { tv({ type: 'pubfix', ph: st.phase, i: st.i }); };
  $('p-pm-end').onclick = function () { if (window.confirm('Quiz jetzt beenden und Endstand zeigen?')) { tv({ type: 'pubend', ph: st.phase, i: st.i }); } };
  $('p-mr-next').onclick = function () { control('next'); };
  $('p-wi-go').onclick = function () { control('next'); };
  $('p-wr-next').onclick = function () { control('next'); };
  $('p-f-lobby').onclick = function () { control('next'); };
  $('p-ai-go').onclick = function () { control('next'); };
  $('p-kind-einzel').onclick = function () { control('kind', 'einzel'); };
  $('p-kind-abend').onclick = function () { control('kind', 'abend'); };
  $('p-kind-back').onclick = function () { control('kind', null); };
  $('p-as-next').onclick = function () { control('next'); };
  $('p-af-lobby').onclick = function () { control('next'); };
  $('p-as-end').onclick = function () {
    if (window.confirm('Abend jetzt beenden und zur Siegerehrung?')) { control('end'); }
  };

  var endBtns = ['p-q-end', 'p-r-end', 'p-mc-end', 'p-md-end', 'p-mg-end', 'p-mr-end', 'p-wv-end', 'p-wr-end', 'p-bw-end', 'p-bv-end', 'p-br-end', 'p-kv-end', 'p-kr-end', 'p-hn-end', 'p-hc-end', 'p-hr-end', 'p-pa-end', 'p-pn-end'];
  for (var eb = 0; eb < endBtns.length; eb++) { $(endBtns[eb]).onclick = endGame; }
  function endGame() {
    if (window.confirm('Spiel jetzt beenden und Endstand zeigen?')) { control('end'); }
  }

  render();

  var conn = PS.connect({
    subscribe: [T + '/all', T + '/p/' + myId],
    onReady: function (s) { send = s; setStatus('verbunden', 'good'); sendJoin(); },
    onFail: function (txt) { setStatus(txt, 'bad'); },
    onMessage: function (topic, data) {
      if (topic !== T + '/all') { onPrivate(data); return; }
      if (data.type !== 'state') { return; }
      seenTv = true;
      st = data;
      // Neuer Zug oder neues Spiel: alte Zeichnung und alte Begriffe vergessen
      if (st.phase !== 'm-choose' && st.phase !== 'm-draw') { secret = null; }
      if (st.phase === 'm-choose') { mal.turn = -1; }
      render();
    }
  });

  // Zurück aus einer anderen App: Verbindung prüfen und beim TV melden
  function onResume() {
    if (document.hidden) { return; }
    conn.ensure();
    sendJoin();
  }
  document.addEventListener('visibilitychange', onResume);
  window.addEventListener('pageshow', onResume);
  window.addEventListener('focus', onResume);
};
