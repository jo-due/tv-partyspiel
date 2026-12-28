/* Packt ein Pub-Quiz: Fragen offen, Lösungen verschlüsselt (AES-GCM, Schlüssel per PBKDF2 aus einem Zufallspasswort).
   Aufruf: node tools/pubquiz-packen.mjs quiz.json passwort.txt
   quiz.json und passwort.txt enthalten Geheimes und gehören NICHT ins Repository.
   quiz.json: { rounds: [{ name, hint, questions: [{ q, k, unit, hint, pts, a, v, max }] }] }
     k: 'text' | 'zahl' (Schätzfrage) | 'liste' (1 Punkt je Nennung) | 'witz' (Applaus entscheidet, pts Punkte)
     geheim: a = Lösung, v = Zahlenwert bei 'zahl', max = höchste Punktzahl bei 'liste' */
import { webcrypto as c, randomInt } from 'node:crypto';
import fs from 'node:fs';
const [, , src, pwFile] = process.argv;
const quiz = JSON.parse(fs.readFileSync(src, 'utf8'));
const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
let pw = '';
for (let i = 0; i < 12; i++) { pw += chars[randomInt(chars.length)]; }
const ITER = 300000;
const salt = c.getRandomValues(new Uint8Array(16)), iv = c.getRandomValues(new Uint8Array(12));
const base = await c.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
const key = await c.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const secret = [], rounds = [];
for (const r of quiz.rounds) {
  const qs = [];
  for (const q of r.questions) {
    secret.push({ a: q.a, v: q.v, max: q.max });
    qs.push({ q: q.q, k: q.k || 'text', unit: q.unit || '', hint: q.hint || '', pts: q.pts || 1 });
  }
  rounds.push({ name: r.name, hint: r.hint || '', questions: qs });
}
let plain = JSON.stringify(secret);
plain += ' '.repeat(4096 - (new TextEncoder().encode(plain).length % 4096));   // Länge verrät nichts
const data = await c.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(plain));
const b64 = (x) => Buffer.from(x).toString('base64');
const out = { rounds, enc: { iter: ITER, salt: b64(salt), iv: b64(iv), data: b64(data) } };
fs.writeFileSync('js/fragen-pub.js', '/* Pub-Quiz „powered by Mufdi“: Fragen offen, Lösungen nur verschlüsselt (enc).\n' +
  '   Nicht von Hand ändern – erzeugt mit tools/pubquiz-packen.mjs. */\nvar PUBQUIZ = ' + JSON.stringify(out, null, 1) + ';\n');
fs.writeFileSync(pwFile, pw.replace(/(.{4})(?=.)/g, '$1-') + '\n');
