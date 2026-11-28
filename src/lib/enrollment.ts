'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';

/**
 * Saved plans, one per academic term.
 *
 * The load lives outside React so the load bar, the cards, the hero preview and
 * the splash can all read the same state without prop drilling or a context
 * tree. Subscribers are notified through a revision counter, which is what
 * `useSyncExternalStore` needs to know when to re-render.
 *
 * Persistence is synchronous and happens on the user's action, never in an
 * effect: writing from an effect is how loads get wiped on first paint.
 *
 * This module deliberately imports nothing from `@/data`. `npm run check` loads
 * it straight through Node, which cannot resolve that alias, so the active term
 * is always handed in by the component rather than defaulted here.
 */

const TERM_KEY = 'clp:term';
const LOAD_PREFIX = 'clp:load:';
/** The single-key format used before plans were split per term. */
const LEGACY_KEY = 'clp.study-load.v1';

type Listener = () => void;

let termId = '';
let selected: ReadonlySet<string> = new Set();
let revision = 0;
let hydrated = false;
let migrated = false;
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

function readArray(key: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string');
  } catch {
    // Corrupt JSON or blocked storage (private mode): start clean, never crash.
    return [];
  }
}

function writeArray(key: string, ids: Iterable<string>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify([...ids]));
  } catch {
    // A failed write must not break enrollment; the session keeps working.
  }
}

function removeKey(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Nothing useful to do if removal fails.
  }
}

/**
 * Move a plan saved under the old single key into the active term, once, then
 * delete the old key. Codes that do not exist in that term are dropped later by
 * the caller's term scoping, so nothing invalid can survive the move.
 */
function migrateLegacyKey(): void {
  if (migrated || typeof window === 'undefined' || !termId) return;
  migrated = true;

  let legacy: string | null = null;
  try {
    legacy = window.localStorage.getItem(LEGACY_KEY);
  } catch {
    return;
  }
  if (legacy === null) return;

  const target = `${LOAD_PREFIX}${termId}`;
  if (readArray(target).length === 0) {
    const ids = readArray(LEGACY_KEY);
    if (ids.length > 0) writeArray(target, ids);
  }
  removeKey(LEGACY_KEY);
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

/** The server has no storage, so every route renders an empty load first. */
export function getServerRevision(): number {
  return 0;
}

/** The term whose plan is currently loaded. */
export function getActiveTerm(): string {
  return termId;
}

/** Read the saved load for a term once per session. Safe to call on every mount. */
export function hydrate(nextTermId?: string): void {
  if (typeof window === 'undefined') return;

  if (hydrated && (nextTermId === undefined || nextTermId === termId)) return;

  if (nextTermId !== undefined) termId = nextTermId;
  hydrated = true;
  migrateLegacyKey();
  if (!termId) return;

  selected = new Set(readArray(`${LOAD_PREFIX}${termId}`));
  emit();
}

function writeStorage(): void {
  if (!termId) return;
  writeArray(`${LOAD_PREFIX}${termId}`, selected);
}

/**
 * Switch to another term's plan. Each term keeps its own selection, so moving
 * between terms never loses work.
 */
export function setActiveTerm(nextTermId: string): void {
  if (typeof window === 'undefined' || !nextTermId) return;
  if (hydrated && nextTermId === termId) return;

  termId = nextTermId;
  hydrated = true;
  migrateLegacyKey();
  selected = new Set(readArray(`${LOAD_PREFIX}${nextTermId}`));
  lastAction = null;
  emit();
}

/** The last term the student chose, or null on a first visit. */
export function getStoredTerm(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const stored = window.localStorage.getItem(TERM_KEY);
    return stored && stored.trim() ? stored : null;
  } catch {
    return null;
  }
}

/** Remember the chosen term. A failed write is not an error. */
export function saveTerm(nextTermId: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TERM_KEY, nextTermId);
  } catch {
    // Blocked storage: the session still works, the choice just is not kept.
  }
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
 * Put courses back, keeping anything added since. Used by "Undo" after a clear
 * or a remove, so it merges rather than overwrites.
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
  /** False until the stored plan has been read on the client. */
  hydrated: boolean;
}

/**
 * The plan for one term. `termId` comes from the caller — usually the default
 * term on the first render so the server and client markup match, then the
 * stored choice once an effect has read it.
 */
export function useStudyLoad(termId: string): StudyLoad {
  const currentRevision = useSyncExternalStore(subscribe, getRevision, getServerRevision);
  /* Seeded from the module flag so a component mounting late (after another has
   * already hydrated the store) starts true instead of flashing its skeleton. */
  const [ready, setReady] = useState(isHydrated);

  useEffect(() => {
    hydrate(termId);
    setReady(true);
  }, [termId]);

  return { ids: selected, revision: currentRevision, hydrated: ready };
}

/** Whether the stored plan has been read yet. */
export function isHydrated(): boolean {
  return hydrated;
}

/**
 * The term to plan, resolved on the client.
 *
 * The server has no storage, so the first render always uses `fallback` and the
 * stored choice arrives in an effect. A stored id that is not in `validIds` is
 * ignored rather than producing an empty term.
 */
export function useActiveTerm(validIds: string[], fallback: string): string {
  const [termId, setTermId] = useState(fallback);

  useEffect(() => {
    const saved = getStoredTerm();
    if (saved && validIds.includes(saved)) setTermId(saved);
    // Read once on mount. `validIds` is a constant array built from the data
    // module, so there is nothing to re-run when it "changes".
  }, []);

  return termId;
}
