const STORAGE_KEY = 'pixelquest:completedLevels';

function readCompletedIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function getCompletedIds(): string[] {
  return readCompletedIds();
}

export function isCompleted(levelId: string): boolean {
  return readCompletedIds().includes(levelId);
}

export function markCompleted(levelId: string): void {
  const ids = readCompletedIds();
  if (ids.includes(levelId)) return;
  ids.push(levelId);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
}
