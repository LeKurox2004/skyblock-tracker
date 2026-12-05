# SkyBlock Coin Desk

Eine Seite für Hypixel SkyBlock, gebaut für LeKurox2004 und TimeskateHD. Sie lädt eure Profile über die Hypixel-API und zeigt:

- **Fortschritt:** Early-, Mid- oder End-Game und ein Fahrplan mit 60 Schritten, sortiert nach Skill oder Insel
- **HotM & HotF:** der Perk-Baum wie im Spiel, mit Zielen, Zwischenschritten und freien Tokens
- **Ausrüstung:** was ihr benutzen und worauf ihr upgraden solltet, mit Rezepten
- **Accessories:** fehlende Accessories, sortiert nach Coins pro Magical Power
- **Museum:** fehlende Spenden, sortiert nach Coins pro Museum-XP
- **Hunting Shards:** Checkliste aller 325 Shards mit Level, Fundort und Preis

## Benutzen

1. `dist/skyblock-coin-desk.html` herunterladen und im Browser öffnen (Chrome, Edge oder Firefox).
2. Einen API-Key auf [developer.hypixel.net](https://developer.hypixel.net) holen und auf der Seite eintragen. Ein Key reicht für beide Profile.
3. „Profil laden“ drücken.

Development-Keys laufen nach 3 Tagen ab. Danach im Dashboard einen neuen erzeugen. Der Key bleibt nur im eigenen Browser gespeichert und landet nie in einer Datei.

Im Spiel unter SkyBlock-Menü → Settings → API Settings alles aktivieren, sonst fehlen Skills, Collections, Inventar oder Museum.

## Was live ist und was nicht

| Daten | Quelle |
|---|---|
| Profile, Inventar, Museum | Hypixel-API, live mit Key |
| Bazaar-Preise | Hypixel-API, live (Snapshot als Fallback) |
| Auktionshaus-Preise | Snapshot vom Bauzeitpunkt |
| Rezepte, Perks, Accessories, Museum-Liste | NotEnoughUpdates-REPO |
| Shard-Fundorte, Token-Tabellen | Hypixel SkyBlock Wiki |
| Item-Icons | sky.coflnet.com |

## Ordner

- `dist/` – fertige Einzeldatei mit allen Daten eingebettet
- `site/` – dieselbe Seite als Einzeldateien (`index.html` lädt `static.json`, `icons.png` usw.)
- `build/` – Skripte, mit denen die Daten erzeugt wurden

## Neu bauen

Die Rohdaten sind nicht im Repo, weil sie groß sind. So entstehen sie:

```bash
# Rohdaten holen (in einen eigenen Ordner)
curl -o data/bazaar.json https://api.hypixel.net/v2/skyblock/bazaar
curl -o data/collections.json https://api.hypixel.net/v2/resources/skyblock/collections
curl -o data/skills.json https://api.hypixel.net/v2/resources/skyblock/skills
curl -o data/items.json https://api.hypixel.net/v2/resources/skyblock/items
# NEU-Repo als ZIP: github.com/NotEnoughUpdates/NotEnoughUpdates-REPO
# Auktionen: api.hypixel.net/v2/skyblock/auctions?page=0..N  → ah/p0.json …

node build/build.js data <neu>/items site            # Bazaar-Snapshot, Rezepte, Skills
node build/lbin.js ah data/lowestbin.json             # Lowest BIN aus den Auktionen
node build/trees.js <neu>/constants site/static.json  # HotM/HotF-Perks
node build/build-gear.js <neu> data site/static.json build/ids2.txt
node build/build-museum.js <neu> data site/static.json build/ids3.txt
node build/build-shards.js <neu> wiki/shards site/static.json
node build/fetch-pages.js <liste.json> wiki/mobs      # Wiki-Seiten (Mobs, Zonen, NPCs) langsam laden
node build/shard-islands.js wiki site/static.json     # Insel pro Shard (Shard → Mob/NPC → Zone → Insel)
python build/atlas.py icons build/ids-all.txt site/icons.png site/icons.json
node build/local.js site dist/skyblock-coin-desk.html # Einzeldatei
```

Die Icons kommen einzeln von `https://sky.coflnet.com/static/icon/<ITEM_ID>`. Die Wiki-Seiten der Shards holt `build/fetch-slow.js` langsam nach, weil das Wiki bei zu vielen Anfragen bremst.

## Hinweis

Privates Projekt. Item-Grafiken und Wiki-Texte gehören ihren jeweiligen Urhebern (Mojang, Hypixel, Wiki-Autoren). Deshalb das Repo nicht öffentlich stellen.
