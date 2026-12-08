export type DisplayRecord = Record<string, unknown>;

export function asRecord(value: unknown): DisplayRecord {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as DisplayRecord)
    : {};
}

export function firstValue(record: DisplayRecord, ...keys: string[]): unknown {
  for (const key of keys) {
    const value = record[key];
    if (value !== null && value !== undefined) return value;
  }
  return undefined;
}

export function recordsFrom(value: unknown): DisplayRecord[] {
  const rows = Array.isArray(value)
    ? value
    : firstValue(asRecord(value), 'content', 'data', 'items', 'records', 'results');

  return Array.isArray(rows)
    ? rows.filter(
        (row): row is DisplayRecord =>
          row !== null && typeof row === 'object' && !Array.isArray(row),
      )
    : [];
}

export function textValue(value: unknown, fallback = '—'): string {
  if (typeof value === 'string') return value.trim() || fallback;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  if (typeof value === 'boolean') return String(value);
  return fallback;
}

export function capacityFrom(value: unknown): number {
  return countFrom(
    firstValue(
      asRecord(value),
      'capacidad',
      'capacidadMaxima',
      'aforoMaximo',
      'maxCapacity',
      'capacity',
    ),
  ) ?? 0;
}

export function occupancyFrom(value: unknown): number | null {
  return countFrom(
    firstValue(
      asRecord(value),
      'ocupacionActual',
      'aforoActual',
      'personasPermitidas',
      'personasDentro',
      'totalPersonas',
      'occupancy',
      'currentOccupancy',
      'presentes',
    ),
  );
}

function countFrom(value: unknown): number | null {
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  if (typeof value === 'string' && !value.trim()) return null;

  const count = Number(value);
  return Number.isFinite(count) && count >= 0 ? count : null;
}
