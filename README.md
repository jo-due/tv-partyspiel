# TV-Partyspiel

Partyspiel für den Samsung Smart TV: Der TV ist das Spielbrett, die Handys sind die Controller.

- Spiel: https://jo-due.github.io/tv-partyspiel/
- Verbindungstest: https://jo-due.github.io/tv-partyspiel/test.html

## Spielmodi
- Schätz-Duell ✔
- Bluff-Quiz (geplant)
- Musik-Raten (geplant)
- Mal-und-Rate (geplant)

## Technik
- Reine Webseite (GitHub Pages), Kommunikation über öffentlichen MQTT-Broker (HiveMQ, Fallback EMQX/Mosquitto)
- TV-Browser ist Chrome 63 (Tizen 5.0): kein `?.` und kein `??` im Code
- Neue Schätzfragen: `js/fragen-schaetzen.js`
