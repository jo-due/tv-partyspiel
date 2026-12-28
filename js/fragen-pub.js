/* Pub-Quiz „powered by Mufdi“: Fragen offen, Lösungen nur verschlüsselt (enc).
   Nicht von Hand ändern – erzeugt mit tools/pubquiz-packen.mjs. */
var PUBQUIZ = {
 "rounds": [
  {
   "name": "Lokales Kleines Wiesental",
   "hint": "",
   "questions": [
    {
     "q": "Wer ist 1. Vorstand des TuS Kleines Wiesental?",
     "k": "text",
     "unit": "",
     "hint": "",
     "pts": 1
    },
    {
     "q": "Seit wann gibt es die WKG Weitenau-Wieslet?",
     "k": "text",
     "unit": "",
     "hint": "",
     "pts": 1
    },
    {
     "q": "Wie viele Einwohner hat die Gemeinde Kleines Wiesental?",
     "k": "zahl",
     "unit": "Einwohner",
     "hint": "Schätzfrage: Wer am nächsten dran ist, bekommt den Punkt.",
     "pts": 1
    }
   ]
  },
  {
   "name": "Geografie",
   "hint": "",
   "questions": [
    {
     "q": "Nenne die direkten Nachbarländer von Kasachstan.",
     "k": "liste",
     "unit": "",
     "hint": "1 Punkt pro richtiger Nennung",
     "pts": 1
    },
    {
     "q": "In welchem Land liegt der zweithöchste Berg der Welt?",
     "k": "text",
     "unit": "",
     "hint": "",
     "pts": 1
    },
    {
     "q": "Welcher ist der längste Fluss Europas?",
     "k": "text",
     "unit": "",
     "hint": "",
     "pts": 1
    }
   ]
  },
  {
   "name": "Schätzfragen",
   "hint": "Wer am nächsten dran ist, bekommt den Punkt.",
   "questions": [
    {
     "q": "Wie viele Tonnen Getreide (ohne Körnermais) wurden 2026 in Deutschland im Schnitt pro Hektar geerntet?",
     "k": "zahl",
     "unit": "Tonnen",
     "hint": "Schätzfrage: Wer am nächsten dran ist, bekommt den Punkt.",
     "pts": 1
    },
    {
     "q": "Wie alt wurde der älteste Mann der Welt, dessen Alter belegt ist?",
     "k": "zahl",
     "unit": "Jahre",
     "hint": "Schätzfrage: Wer am nächsten dran ist, bekommt den Punkt.",
     "pts": 1
    },
    {
     "q": "Wie viele Kilogramm Milch gab eine Milchkuh in Deutschland 2025 im Schnitt?",
     "k": "zahl",
     "unit": "kg",
     "hint": "Schätzfrage: Wer am nächsten dran ist, bekommt den Punkt.",
     "pts": 1
    }
   ]
  },
  {
   "name": "MINT",
   "hint": "",
   "questions": [
    {
     "q": "Welche Teilchen lässt man am LHC des CERN zusammenstoßen?",
     "k": "text",
     "unit": "",
     "hint": "",
     "pts": 1
    },
    {
     "q": "Nenne die Farben des Regenbogens von innen nach außen.",
     "k": "liste",
     "unit": "",
     "hint": "1 Punkt pro richtiger Nennung",
     "pts": 1
    },
    {
     "q": "Welches ist pro Kilogramm das stärkste bekannte Treibhausgas?",
     "k": "text",
     "unit": "",
     "hint": "",
     "pts": 1
    }
   ]
  },
  {
   "name": "Sport & Ernährung",
   "hint": "",
   "questions": [
    {
     "q": "Proteine bestehen aus kleinen Bausteinen. Wie heißen sie, und wie viele der 20 wichtigsten davon muss ein Erwachsener mit der Nahrung aufnehmen?",
     "k": "liste",
     "unit": "",
     "hint": "1 Punkt je Teilantwort",
     "pts": 1
    },
    {
     "q": "Wie lang ist ein Marathon (3 Nachkommastellen)?",
     "k": "text",
     "unit": "",
     "hint": "",
     "pts": 1
    },
    {
     "q": "Gegen welchen Verein verlor der SC Freiburg 2026 das Finale der Europa League?",
     "k": "text",
     "unit": "",
     "hint": "",
     "pts": 1
    }
   ]
  },
  {
   "name": "Witzigste Antwort gewinnt",
   "hint": "Jedes Team gibt eine Antwort ab. Alle werden vorgelesen, der lauteste Applaus gewinnt 2 Punkte.",
   "questions": [
    {
     "q": "Der Belchen bekommt einen neuen Werbeslogan. Wie lautet er?",
     "k": "witz",
     "unit": "",
     "hint": "Der lauteste Applaus gewinnt 2 Punkte.",
     "pts": 2
    },
    {
     "q": "Das Kleine Wiesental wird ein eigener Staat. Wie lautet das erste Gesetz?",
     "k": "witz",
     "unit": "",
     "hint": "Der lauteste Applaus gewinnt 2 Punkte.",
     "pts": 2
    },
    {
     "q": "Erfinde eine olympische Disziplin, in der das Kleine Wiesental garantiert Gold holt.",
     "k": "witz",
     "unit": "",
     "hint": "Der lauteste Applaus gewinnt 2 Punkte.",
     "pts": 2
    }
   ]
  }
 ],
 "enc": {
  "iter": 300000,
  "salt": "3uzflJfQOs3A9Prd1ejHMw==",
  "iv": "k/AzwgMyINnqchsg",
  "data": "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"
 }
};
