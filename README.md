# TV-Partyspiel

Partyspiel für den Samsung Smart TV: Der TV ist das Spielbrett, die Handys sind die Controller.

- Spiel: https://jo-due.github.io/tv-partyspiel/
- Verbindungstest: https://jo-due.github.io/tv-partyspiel/test.html

## Spielmodi
- Schätz-Duell ✔
- Bluff-Quiz (geplant)
- Musik-Raten (geplant)
- Mal-und-Rate ✔

## Technik
- Reine Webseite (GitHub Pages), Kommunikation über öffentlichen MQTT-Broker (HiveMQ, Fallback EMQX/Mosquitto)
- TV-Browser ist Chrome 63 (Tizen 5.0): kein `?.` und kein `??` im Code
- Neue Schätzfragen: `js/fragen-schaetzen.js`
- Neue Malbegriffe: `js/begriffe-malen.js`

## Quellen
- Avatar-Grafiken: [Twemoji](https://github.com/jdecked/twemoji), © Twitter/X und weitere Mitwirkende, Lizenz [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/)
