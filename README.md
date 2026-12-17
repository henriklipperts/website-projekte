# Website-Projekte

Jedes Projekt liegt in einem eigenen Ordner und ist eine eigenständige statische Seite (kein Build).
Die Startseite `index.html` ist nur eine Übersicht mit Links.

| Ordner | Projekt |
|---|---|
| `ice-and-more/` | Ice & More – Schülerfirma 26/27, Kreisgymnasium Heinsberg |
| `ice-and-more-demo/` | Ice & More – Demo mit Beispieldaten und Stock-Fotos (Pexels), noindex |
| `prime-vintage/` | Prime Vintage – Demo-Shop |
| `wiki-suche/` | Wikipedia-Suche |
| `pi-bloecke/` | π-Stöße – Simulator |

## Neues Projekt hinzufügen
Neuen Ordner anlegen (alle Pfade **relativ** schreiben, nicht mit `/` beginnen) und in `index.html` verlinken.

## Lokal ansehen
```bash
python3 -m http.server 8765    # dann http://localhost:8765
```

## GitHub Pages
Quelle: Branch `main`, Ordner `/ (root)`. Adressen: `…github.io/website-projekte/<ordner>/`.
`prompt.txt` und die READMEs werden über `_config.yml` nicht ausgeliefert.
