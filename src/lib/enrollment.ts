'use client';

import { useEffect, useSyncExternalStore } from 'react';

/**
 * The study load lives outside React so that the load bar, the cards and the
 * landing page can all read the same state without prop drilling or a context
 * tree. Subscribers are notified through a revision counter, which is what
 * `useSyncExternalStore` needs to know when to re-render.
 *
 * Persistence is synchronous and happens on the user's action, never in an
 * effect: writing from an effect is how loads get wiped on first paint.
 */

const STORAGE_KEY = 'clp.study-load.v1';

type Listener = () => void;

let selected: ReadonlySet<string> = new Set();
let revision = 0;
let hydrated = false;
const listeners = new Set<Listener>();

export type LoadAction =
  | { type: 'add'; id: string }
  | { type: 'remove'; id: string }
  | { type: 'clear'; ids: string[] }
  | { type: 'restore'; ids: string[] };

let lastAction: LoadAction | null = null;

export function getLastAction(): LoadAction | null {
  return lastAction;
}

function emit(): void {
  revision += 1;
  for (const listener of listeners) listener();
}

function readStorage(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string');
  } catch {
    // Corrupt JSON or blocked storage (private mode): start clean, never crash.
    return [];
  }
}

function writeStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...selected]));
  } catch {
    // A failed write must not break enrollment; the session keeps working.
  }
}

export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getRevision(): number {
  return revision;
}

/** The server has no storage, so both routes render an empty load first. */
export function getServerRevision(): number {
  return 0;
}

/** Read the saved load once per session. Safe to call on every mount. */
export function hydrate(): void {
  if (hydrated || typeof window === 'undefined') return;
  hydrated = true;

  const stored = readStorage();
  if (stored.length === 0) return;

  selected = new Set(stored);
  emit();
}

export function getSelected(): ReadonlySet<string> {
  return selected;
}

export function isSelected(id: string): boolean {
  return selected.has(id);
}

export function setCourse(id: string, enrolled: boolean): void {
  hydrate();
  if (isSelected(id) === enrolled) return;

  const next = new Set(selected);
  if (enrolled) next.add(id);
  else next.delete(id);

  lastAction = enrolled ? { type: 'add', id } : { type: 'remove', id };
  selected = next;
  writeStorage();
  emit();
}

export function clearLoad(): void {
  hydrate();
  if (selected.size === 0) return;

  lastAction = { type: 'clear', ids: [...selected] };
  selected = new Set();
  writeStorage();
  emit();
}

/**
 * Put courses back, keeping anything enrolled since. Used by "Undo" after a
 * clear, so it merges rather than overwrites.
 */
export function restoreLoad(ids: ReadonlySet<string>): void {
  hydrate();
  const next = new Set(selected);
  for (const id of ids) next.add(id);
  if (next.size === selected.size) return;

  lastAction = { type: 'restore', ids: [...ids] };
  selected = next;
  writeStorage();
  emit();
}

export interface StudyLoad {
  ids: ReadonlySet<string>;
  revision: number;
}

export function useStudyLoad(): StudyLoad {
  const currentRevision = useSyncExternalStore(subscribe, getRevision, getServerRevision);

  useEffect(() => {
    hydrate();
  }, []);

  return { ids: selected, revision: currentRevision };
}
