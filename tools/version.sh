#!/bin/sh
# Tras el push a main: espera al workflow Build del commit actual y saca la versión y los enlaces para el usuario.
# Uso: sh tools/version.sh [sha]   (por defecto HEAD). Espera como mucho ~6 min.
# El enlace secreto de pruebas (?rico=<clave>) NO está aquí: la clave está en el doc del Proyecto claude/enlace-pruebas.md.
R=zeroping7/re-back
SHA=${1:-$(git rev-parse HEAD)}
for i in $(seq 1 72); do
  L=$(gh run list -R $R -w build.yml -L 10 --json number,headSha,status,conclusion \
      --jq ".[] | select(.headSha==\"$SHA\") | \"\(.number) \(.status) \(.conclusion)\"" | head -1)
  set -- $L
  if [ -n "$1" ] && [ "$2" = completed ]; then
    if [ "$3" = success ]; then
      echo "Versión v1.0.$1"
      echo "Web: https://zeroping7.github.io/Re-Back/"
      echo "APK: https://zeroping7.github.io/Re-Back/re-back.apk"
      echo "Pruebas: https://zeroping7.github.io/Re-Back/?rico=<clave del doc claude/enlace-pruebas.md>"
      exit 0
    fi
    echo "✗ Build #$1 terminó con: $3 — mira: gh run view $1 -R $R --log-failed | tail -40"; exit 1
  fi
  [ $i = 1 ] && echo "Esperando al Build de ${SHA%"${SHA#???????}"}${1:+ (v1.0.$1)}…"
  sleep 5
done
echo "✗ El Build no ha terminado tras 6 min"; exit 1
