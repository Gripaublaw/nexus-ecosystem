#!/usr/bin/env bash
# scripts/import-natural-earth.sh
# Importa el shapefile de països de Natural Earth (1:110m) a la taula
# regions_base de la base de dades nexus_template mitjançant ogr2ogr.

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
ENV_FILE="${ENV_FILE:-$PROJECT_DIR/.env}"

DATA_DIR="${DATA_DIR:-$HOME/dev/Projectes_OCD/dades-sig}"
SHP_FILE="${1:-$DATA_DIR/ne_110m_admin_0_countries.shp}"
DB_NAME="${DB_NAME:-nexus_template}"
TABLE_NAME="${TABLE_NAME:-regions_base}"

if ! command -v ogr2ogr >/dev/null 2>&1; then
  echo "Error: ogr2ogr no està instal·lat. Cal instal·lar el paquet gdal-bin." >&2
  exit 1
fi

if [[ ! -f "$SHP_FILE" ]]; then
  echo "Error: no s'ha trobat el shapefile: $SHP_FILE" >&2
  exit 1
fi

if [[ -f "$ENV_FILE" ]]; then
  set -a
  # shellcheck disable=SC1090
  source "$ENV_FILE"
  set +a
fi

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "Error: falta DATABASE_URL. Defineix-la o comprova $ENV_FILE." >&2
  exit 1
fi

# Reutilitza host, port i credencials de DATABASE_URL, però canvia la BD.
DB_URL="${DATABASE_URL%/*}/${DB_NAME}"

echo "Importació Natural Earth:"
echo "  Shapefile:  $SHP_FILE"
echo "  Destinació: $DB_NAME.$TABLE_NAME"

ogr2ogr \
  -f PostgreSQL \
  "PG:${DB_URL}" \
  "$SHP_FILE" \
  -nln "$TABLE_NAME" \
  -nlt PROMOTE_TO_MULTI \
  -lco GEOMETRY_NAME=geom \
  -lco FID=gid \
  -lco PRECISION=NO \
  -t_srs EPSG:4326 \
  -overwrite \
  -progress

echo "Importació completada."
