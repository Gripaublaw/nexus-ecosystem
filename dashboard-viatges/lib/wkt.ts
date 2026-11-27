export type LatLng = [number, number];

export type WktGeometry =
  | { type: "Point"; coordinates: LatLng }
  | { type: "LineString"; coordinates: LatLng[] }
  | { type: "MultiLineString"; coordinates: LatLng[][] }
  | { type: "Polygon"; coordinates: LatLng[][] }
  | { type: "MultiPolygon"; coordinates: LatLng[][][] };

function parsePosition(value: string): LatLng | null {
  const parts = value.trim().split(/\s+/);
  if (parts.length < 2) return null;

  const lng = Number(parts[0]);
  const lat = Number(parts[1]);
  if (
    !Number.isFinite(lat) || !Number.isFinite(lng) ||
    lat < -90 || lat > 90 || lng < -180 || lng > 180
  ) {
    return null;
  }

  return [lat, lng];
}

function parsePositions(value: string): LatLng[] {
  const positions: LatLng[] = [];
  for (const pair of value.split(",")) {
    const position = parsePosition(pair);
    if (position) positions.push(position);
  }
  return positions;
}

function splitTopLevel(value: string): string[] {
  const inner = value.slice(1, -1);
  const parts: string[] = [];
  let depth = 0;
  let start = 0;

  for (let index = 0; index < inner.length; index++) {
    const char = inner[index];
    if (char === "(") depth++;
    else if (char === ")") depth--;
    else if (char === "," && depth === 0) {
      parts.push(inner.slice(start, index).trim());
      start = index + 1;
    }
  }

  parts.push(inner.slice(start).trim());
  return parts.filter((part) => part !== "");
}

function formatPosition([lat, lng]: LatLng): string {
  return `${lng} ${lat}`;
}

function formatRing(ring: LatLng[]): string {
  const closed = [...ring];
  const first = closed[0];
  const last = closed[closed.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) closed.push(first);
  return `(${closed.map(formatPosition).join(", ")})`;
}

export function toWkt(
  geometry: WktGeometry | null | undefined,
): string | null {
  if (!geometry) return null;

  if (geometry.type === "Point") {
    return `POINT (${formatPosition(geometry.coordinates)})`;
  }

  if (geometry.type === "LineString") {
    if (geometry.coordinates.length < 2) return null;
    return `LINESTRING (${
      geometry.coordinates.map(formatPosition).join(", ")
    })`;
  }

  if (geometry.type === "MultiLineString") {
    const lines = geometry.coordinates.filter((line) => line.length >= 2);
    return lines.length > 0
      ? `MULTILINESTRING (${
        lines
          .map((line) => `(${line.map(formatPosition).join(", ")})`)
          .join(", ")
      })`
      : null;
  }

  if (geometry.type === "MultiPolygon") {
    const polygons = geometry.coordinates
      .map((rings) => rings.filter((ring) => ring.length >= 3).map(formatRing))
      .filter((rings) => rings.length > 0);

    return polygons.length > 0
      ? `MULTIPOLYGON (${
        polygons.map((rings) => `(${rings.join(", ")})`).join(", ")
      })`
      : null;
  }

  const rings = geometry.coordinates
    .filter((ring) => ring.length >= 3)
    .map(formatRing);

  return rings.length > 0 ? `POLYGON (${rings.join(", ")})` : null;
}

export function parseWkt(value: string | null | undefined): WktGeometry | null {
  if (!value) return null;

  const clean = value.replace(/^\s*SRID=\d+;/i, "").trim();
  const type = clean
    .match(/^(MULTILINESTRING|MULTIPOLYGON|POINT|LINESTRING|POLYGON)\b/i)
    ?.[1]?.toUpperCase();
  const open = clean.indexOf("(");
  if (!type || open === -1) return null;

  const body = clean.slice(open).trim();
  if (/\bEMPTY\b/i.test(body)) return null;

  if (type === "POINT") {
    const position = parsePosition(body.slice(1, -1));
    return position ? { type: "Point", coordinates: position } : null;
  }

  if (type === "LINESTRING") {
    const positions = parsePositions(body.slice(1, -1));
    return positions.length >= 2
      ? { type: "LineString", coordinates: positions }
      : null;
  }

  if (type === "MULTILINESTRING") {
    const lines = splitTopLevel(body)
      .map((group) => parsePositions(group.slice(1, -1)))
      .filter((line) => line.length >= 2);
    return lines.length > 0
      ? { type: "MultiLineString", coordinates: lines }
      : null;
  }

  if (type === "MULTIPOLYGON") {
    const polygons = splitTopLevel(body)
      .map((polygon) =>
        splitTopLevel(polygon)
          .map((ring) => parsePositions(ring.slice(1, -1)))
          .filter((ring) => ring.length >= 3)
      )
      .filter((rings) => rings.length > 0);
    return polygons.length > 0
      ? { type: "MultiPolygon", coordinates: polygons }
      : null;
  }

  const rings = splitTopLevel(body)
    .map((ring) => parsePositions(ring.slice(1, -1)))
    .filter((ring) => ring.length >= 3);

  return rings.length > 0 ? { type: "Polygon", coordinates: rings } : null;
}
