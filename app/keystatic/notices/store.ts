// The toasts the CMS shows, outside React so the fetch watcher (which runs
// before any component mounts) can raise them too.

export type Tone = "info" | "success" | "warning" | "error" | "progress";

export type ToastAction = { label: string; href?: string; onClick?: () => void };

export type Toast = {
  id: string;
  tone: Tone;
  title: string;
  /** Lines of plain text; each becomes its own line. */
  body?: string[];
  actions?: ToastAction[];
  /** Stays until closed or replaced. Errors and progress are always sticky. */
  sticky?: boolean;
};

const AUTO_CLOSE: Record<Tone, number> = {
  success: 7000,
  info: 9000,
  warning: 14000,
  error: 0,
  progress: 0,
};

let toasts: Toast[] = [];
const listeners = new Set<() => void>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();
let seq = 0;

const emit = () => listeners.forEach((l) => l());

export const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const getToasts = () => toasts;

/** Shows a toast, or replaces the one with the same id in place. */
export function show(t: Omit<Toast, "id"> & { id?: string }): string {
  const id = t.id ?? `t${++seq}`;
  const next: Toast = { ...t, id };
  const at = toasts.findIndex((x) => x.id === id);
  toasts = at >= 0 ? toasts.map((x, i) => (i === at ? next : x)) : [...toasts, next].slice(-5);

  clearTimeout(timers.get(id));
  const ms = next.sticky ? 0 : AUTO_CLOSE[next.tone];
  if (ms) timers.set(id, setTimeout(() => dismiss(id), ms));
  emit();
  return id;
}

export function dismiss(id: string) {
  clearTimeout(timers.get(id));
  timers.delete(id);
  if (!toasts.some((t) => t.id === id)) return;
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}
