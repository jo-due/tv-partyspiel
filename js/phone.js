/* Handy-Seite: Beitreten, Antworten, Spielleitung für den ersten Spieler. */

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
  var seenTv = false;

  $('p-name').value = myName;

  function show(id) {
    var s = ['p-join', 'p-wait', 'p-question', 'p-reveal', 'p-final'];
    for (var i = 0; i < s.length; i++) { $(s[i]).className = (s[i] === id) ? 'screen' : 'screen hidden'; }
  }
  function isHost() { return st && st.hostId === myId; }
  function me() {
    if (!st) { return null; }
    for (var i = 0; i < st.players.length; i++) { if (st.players[i].id === myId) { return st.players[i]; } }
    return null;
  }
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

  function render() {
    if (!joined) { show('p-join'); renderPicker(); return; }
    if (!st) { show('p-wait'); return; }
    if (!me()) { sendJoin(); }   // TV wurde neu geladen → neu anmelden
    var mine = me();
    if (mine && mine.avatar) { myAvatar = mine.avatar; PS.store.setLocal('ps_avatar', mine.avatar); }

    clearInterval(countdown);
    var ph = st.phase;

    if (ph === 'lobby') {
      show('p-wait');
      var names = [];
      for (var i = 0; i < st.players.length; i++) { names.push(st.players[i].name); }
      $('p-wait-text').innerHTML = 'Du bist dabei, <b>' + PS.esc(myName) + '</b>!<br><span class="muted">Mitspieler: ' +
        PS.esc(names.join(', ')) + '</span>';
      $('p-host').className = isHost() ? '' : 'hidden';
      $('p-me').innerHTML = mine ? PS.avatarHtml(mine.avatar, mine.name) : '';
      var segs = document.querySelectorAll('[data-rounds]');
      for (var r = 0; r < segs.length; r++) {
        segs[r].className = (parseInt(segs[r].getAttribute('data-rounds'), 10) === st.rounds) ? 'sel' : '';
        segs[r].onclick = function () { control('rounds', parseInt(this.getAttribute('data-rounds'), 10)); };
      }
      $('p-start').textContent = 'Schätz-Duell starten';
      $('p-start').onclick = function () { control('next'); };
      $('p-guest').className = isHost() ? 'muted hidden' : 'muted';
    }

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
      var end = Date.now() + (st.endsIn || 0);
      var upd = function () { $('p-q-time').textContent = Math.max(0, Math.ceil((end - Date.now()) / 1000)) + ' s'; };
      upd();
      countdown = setInterval(upd, 250);
    }

    if (ph === 'reveal') {
      show('p-reveal');
      var r = st.reveal;
      $('p-r-answer').textContent = PS.fmt(r.answer) + (r.unit ? ' ' + r.unit : '');
      var mine = null;
      for (var k = 0; k < r.results.length; k++) { if (r.results[k].id === myId) { mine = r.results[k]; } }
      if (mine) {
        $('p-r-mine').innerHTML = 'Deine Schätzung: <b>' + PS.fmt(mine.value) + '</b><br>' +
          (mine.points ? '<span class="good">+' + mine.points + ' Punkte' + (mine.exact ? ' – Volltreffer!' : '') + '</span>'
                       : '<span class="muted">Diesmal keine Punkte</span>');
      } else {
        $('p-r-mine').innerHTML = '<span class="muted">Keine Antwort abgegeben</span>';
      }
      var m = me();
      $('p-r-total').textContent = m ? 'Gesamt: ' + m.score + ' Punkte' : '';
      $('p-r-host').className = isHost() ? '' : 'hidden';
      $('p-r-next').textContent = st.round >= st.total ? 'Zum Endstand' : 'Nächste Frage';
      $('p-r-end').className = (isHost() && st.round < st.total) ? 'secondary' : 'hidden';
    }

    if (ph === 'final') {
      show('p-final');
      var rk = st.players.slice().sort(function (a, b) { return b.score - a.score; });
      var html = '';
      for (var j = 0; j < rk.length; j++) {
        html += '<div class="row' + (rk[j].id === myId ? ' me' : '') + '"><span>' + (j + 1) + '. ' +
                PS.avatarHtml(rk[j].avatar, rk[j].name) + PS.esc(rk[j].name) +
                '</span><span>' + rk[j].score + '</span></div>';
      }
      $('p-f-list').innerHTML = html;
      $('p-f-host').className = isHost() ? '' : 'hidden';
    }
  }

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
  $('p-f-lobby').onclick = function () { control('next'); };

  $('p-q-end').onclick = endGame;
  $('p-r-end').onclick = endGame;
  function endGame() {
    if (window.confirm('Spiel jetzt beenden und Endstand zeigen?')) { control('end'); }
  }

  render();

  var conn = PS.connect({
    subscribe: [T + '/all'],
    onReady: function (s) { send = s; setStatus('verbunden', 'good'); sendJoin(); },
    onFail: function (txt) { setStatus(txt, 'bad'); },
    onMessage: function (topic, data) {
      if (data.type !== 'state') { return; }
      seenTv = true;
      st = data;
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
