"""Fabrique villes.js à partir des villes de Natural Earth (domaine public).

Usage : python3 -I outils/construire_villes.py <ne_50m_populated_places_simple.geojson> villes.js
(depuis _design/globe-maplibre ; outils/reconstruire.sh le fait avec la source exacte)
Source : https://github.com/nvkelso/natural-earth-vector (geojson/ne_50m_populated_places_simple.geojson)
Chaque ville : [nom, code pays ISO à deux lettres, longitude, latitude, population].
"""
import json
import sys

src, dest = sys.argv[1], sys.argv[2]
villes = []
for f in json.load(open(src, encoding="utf-8"))["features"]:
    p = f["properties"]
    iso = p.get("iso_a2") or ""
    if len(iso) != 2 or not iso.isalpha():
        iso = ""
    pop = int(p.get("pop_max") or 0)
    if pop <= 0:
        continue
    villes.append([p["name"], iso, round(p["longitude"], 3), round(p["latitude"], 3), pop])

villes.sort(key=lambda v: -v[4])
with open(dest, "w", encoding="utf-8") as out:
    out.write("// Villes de Natural Earth (domaine public), fabriqué par outils/construire_villes.py\n")
    out.write("window.VILLES=" + json.dumps(villes, ensure_ascii=False, separators=(",", ":")) + ";\n")
print(len(villes), "villes")
