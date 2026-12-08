#!/bin/sh
# Web de pruebas de una rama (para publicarla como artifact en Claude): build con dinero infinito y sin archivos .bin
# Uso: sh tools/preview-web.sh <nombre> <carpeta-salida>
set -e
NAME=${1:-rama}; OUT=${2:-/tmp/web-$NAME}
VERSION_NAME=$NAME PREVIEW_RICO=1 npm run build
rm -rf "$OUT"; cp -r dist "$OUT"
for f in "$OUT"/assets/*.bin; do
  b=$(basename "$f" .bin)
  python3 - "$f" "$OUT/assets/$b.wav" <<'PY'
import sys, struct
d = open(sys.argv[1], 'rb').read()
h = b'RIFF' + struct.pack('<I', 36 + len(d)) + b'WAVEfmt ' + struct.pack('<IHHIIHH', 16, 7, 1, 8000, 8000, 1, 8) + b'data' + struct.pack('<I', len(d))
open(sys.argv[2], 'wb').write(h + d)
PY
  rm "$f"
  sed -i "s/$b\.bin/$b.wav/g" "$OUT"/assets/*.js
done
sed -i "s#<title>Re-Back</title>#<title>Re-Back $NAME</title>\n  <meta name=\"claude:search\" content=\"Versión de pruebas del juego de carreras de coches teledirigidos Re-Back. Se conduce con controles táctiles por circuitos 3D a escala de juguete.\" />#" "$OUT/index.html"
echo "$OUT"
