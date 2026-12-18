#!/bin/sh
# Refait villes.js et lib/ depuis leurs sources d'origine, puis les compare aux fichiers de ce dossier.
# Usage : sh outils/reconstruire.sh   (de n'importe où ; demande curl, tar et python3 ; rien n'est modifié)
set -e
cd "$(dirname "$0")/.."
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT

# Natural Earth, figé sur le commit utilisé (villes.js identique au 18/12/2026)
NE=ca96624a56bd078437bca8184e78163e5039ad19
curl -sSfL -o "$T/places.geojson" \
  "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/$NE/geojson/ne_50m_populated_places_simple.geojson"
python3 -I outils/construire_villes.py "$T/places.geojson" "$T/villes.js"

# MapLibre GL JS 5.24.1, paquet npm officiel
curl -sSfL -o "$T/maplibre.tgz" https://registry.npmjs.org/maplibre-gl/-/maplibre-gl-5.24.1.tgz
tar xzf "$T/maplibre.tgz" -C "$T"

R=0
comparer() {
  if cmp -s "$1" "$2"; then echo "identique : $2"; else echo "DIFFÉRENT : $2"; R=1; fi
}
comparer "$T/villes.js" villes.js
comparer "$T/package/dist/maplibre-gl.js" lib/maplibre-gl.js
comparer "$T/package/dist/maplibre-gl.css" lib/maplibre-gl.css
comparer "$T/package/LICENSE.txt" lib/LICENSE-maplibre.txt
exit $R
