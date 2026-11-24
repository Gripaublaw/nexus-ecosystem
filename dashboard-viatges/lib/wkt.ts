export type LatLng = [number, number];

export type WktGeometry =
  | { type: "Point"; coordinates: LatLng }
  | { type: "LineString"; coordinates: LatLng[] }
  | { type: "Polygon"; coordinates: LatLng[][] };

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

function extractRings(value: string): string[] {
  return [...value.matchAll(/\(([^()]*)\)/g)].map((match) => match[1]);
}

export function parseWkt(value: string | null | undefined): WktGeometry | null {
  if (!value) return null;

  const clean = value.replace(/^\s*SRID=\d+;/i, "").trim();
  const type = clean.match(/^(POINT|LINESTRING|POLYGON)\b/i)?.[1]
    ?.toUpperCase();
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

  const rings = extractRings(body)
    .map(parsePositions)
    .filter((ring) => ring.length >= 3);

  return rings.length > 0 ? { type: "Polygon", coordinates: rings } : null;
}
