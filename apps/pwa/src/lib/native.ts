/**
 * Whether the app runs inside the native shell (apps/native, Tauri) and not in a
 * browser. The shell puts its bridge on `window` before any script of the page runs.
 */
export function isNative(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window
}
