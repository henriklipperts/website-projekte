# Ice & More – DEMO-Version (Beispieldaten und Stock-Fotos)

**Nur zur Ansicht.** Sorten, Texte, Toppings-Preis sowie Ort und Zeiten sind erfunden; Fotos stammen von Pexels (Quellen im Impressum). Die echte Seite ohne Beispieldaten liegt in `../ice-and-more/`.


Statische Website: nur HTML, CSS, JavaScript. Kein Build, keine Cookies, kein Tracking,
Schriften lokal (`fonts/`, SIL Open Font License – Lizenztexte in `fonts/licenses/`).

## Lokal ansehen
```bash
cd ice-and-more && python3 -m http.server 8765
# dann im Browser: http://localhost:8765
```
(`ice-and-more/index.html` lässt sich auch direkt per Doppelklick öffnen.)

## Aufbau
| Datei | Inhalt |
|---|---|
| `index.html` | Start, Sorten, Preise, Verkauf, Weihnachtswunder, Instagram |
| `impressum.html`, `datenschutz.html` | Rechtstexte mit Platzhaltern |
| `css/style.css` | Farben/Tokens ganz oben unter `:root` |
| `js/main.js` | Menü, Einblend-Effekt, Zählanimation |
| `assets/logo.png` | Logo, rund zugeschnitten (Original: Logo mit Rand) |

## Platzhalter finden und ausfüllen
Alle fehlenden Angaben stehen sichtbar in `[eckigen Klammern]` mit gestrichelter Karamell-Umrandung
(CSS-Klasse `ph`). Beim Ausfüllen den `<span class="ph">…</span>`-Rahmen entfernen.
Suche nach Platzhaltern: `grep -n 'class="ph' *.html`
