import { DESIGN_TREASURES } from '../content';

const KEY = 'pixelquest:designs:v1';
type Listener = (found: string[]) => void;
const listeners = new Set<Listener>();

export function getFoundDesigns(): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function isDesignFound(id: string): boolean {
  return getFoundDesigns().includes(id);
}

/** Returns true when the treasure was new. */
export function markDesignFound(id: string): boolean {
  const found = getFoundDesigns();
  if (found.includes(id)) return false;
  found.push(id);
  localStorage.setItem(KEY, JSON.stringify(found));
  listeners.forEach((fn) => fn(found));
  return true;
}

export function onDesignsChange(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export const TREASURE_TOTAL = DESIGN_TREASURES.length;
