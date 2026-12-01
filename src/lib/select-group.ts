import { useCallback, useSyncExternalStore } from "react";

export interface SelectGroup {
  /** The id of the select currently open in this group, or null. */
  openId(): string | null;
  /** Opens `id`, or closes it if it is the open one; other ids are left alone. */
  setOpen(id: string, open: boolean): void;
  /** Notified whenever the open id changes. Returns an unsubscribe function. */
  subscribe(listener: () => void): () => void;
}

/**
 * Exactly one open panel per page, without a page-level `openSelect` state.
 * That state re-renders the whole page on every open, which on the Display
 * settings page blocks the main thread for ~100 ms under the React dev build.
 * A group lives outside React; only the two selects whose open state changed
 * re-render (see `useSelectGroupOpen`).
 */
export function createSelectGroup(): SelectGroup {
  let current: string | null = null;
  const listeners = new Set<() => void>();
  return {
    openId: () => current,
    setOpen(id, open) {
      const next = open ? id : current === id ? null : current;
      if (next === current) return;
      current = next;
      for (const listener of listeners) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

const noopSubscribe = () => () => {};

/**
 * Whether this select is the open one in its group, or undefined when the
 * select is not in a group (so the caller falls back to its own open state).
 * The snapshot is this select's boolean only, so a different select opening
 * does not re-render this one.
 */
export function useSelectGroupOpen(
  group: SelectGroup | undefined,
  id: string | undefined
): boolean | undefined {
  const subscribe = group?.subscribe ?? noopSubscribe;
  const isOpen = useCallback(() => Boolean(group && id && group.openId() === id), [group, id]);
  const value = useSyncExternalStore(subscribe, isOpen, isOpen);
  return group && id ? value : undefined;
}
