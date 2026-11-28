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
