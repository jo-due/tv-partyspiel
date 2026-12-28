# TV-Partyspiel

Partyspiel für den Samsung Smart TV: Der TV ist das Spielbrett, die Handys sind die Controller.

- Spiel: https://jo-due.github.io/tv-partyspiel/
- Verbindungstest: https://jo-due.github.io/tv-partyspiel/test.html

## Spielmodi
- Schätz-Duell ✔
- Bluff-Quiz ✔ (ab 3 Spielern; Extra lang nur im Einzelspiel)
- Musik-Raten (geplant)
- Mal-und-Rate ✔
- Wer würde am ehesten …? (Trinkspiel, ab 18) ✔
- Wie gut kennst du …? ✔ (ab 2 Spielern, mit vielen am lustigsten)
- Heißer Scheiß ✔ (ab 4 Spielern, ab 8 auch in Zweierteams; ab 18; zu zweit oder dritt mit 2 virtuellen Spielern)
- Pub-Quiz „powered by Mufdi“ ✔ (Teams oder einzeln; ein Quizmaster wertet am Handy; nur im Einzelspiel)
- Spieleabend: mehrere Punkte-Spiele hintereinander, Platzpunkte 5/3/2/1, Siegerehrung ✔

## Technik
- Reine Webseite (GitHub Pages), Kommunikation über öffentlichen MQTT-Broker (HiveMQ, Fallback EMQX/Mosquitto)
- TV-Browser ist Chrome 63 (Tizen 5.0): kein `?.` und kein `??` im Code
- Neue Schätzfragen: `js/fragen-schaetzen.js`
- Neue Malbegriffe: `js/begriffe-malen.js`
- Neue „Wer würde“-Fragen: `js/fragen-werwuerde.js`
- Neue Bluff-Fragen: `js/fragen-bluff.js`
- Neue „Wie gut kennst du“-Fragen: `js/fragen-kennst.js`
- Neue Themen für „Heißer Scheiß“: `js/themen-scheiss.js`
- Neues Pub-Quiz: `tools/pubquiz-packen.mjs` erzeugt `js/fragen-pub.js`; Lösungen liegen dort nur verschlüsselt, das Passwort hat nur der Quizmaster

## Quellen
- Avatar-Grafiken: [Twemoji](https://github.com/jdecked/twemoji), © Twitter/X und weitere Mitwirkende, Lizenz [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/)
