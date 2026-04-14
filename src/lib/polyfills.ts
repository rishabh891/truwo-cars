/**
 * Polyfills required before any LiveKit / WebRTC module is imported.
 *
 * Hermes (React Native's JS engine) doesn't define `DOMException`, but
 * `livekit-client` references it at module-load time (inside
 * `DeferrableMapAbortError`). Importing anything from `@livekit/react-native`
 * triggers that load, which throws `ReferenceError: Property 'DOMException'
 * doesn't exist` and tears down the whole JS bundle.
 *
 * This file MUST be imported before `@livekit/react-native` / `livekit-client`
 * anywhere in the app. Because ES module imports are hoisted and evaluated in
 * source order, keeping this as the very first import in `app/_layout.tsx`
 * guarantees the shim runs first.
 */

type AnyGlobal = typeof globalThis & { DOMException?: unknown };
const g = globalThis as AnyGlobal;

if (typeof g.DOMException === 'undefined') {
  class DOMExceptionShim extends Error {
    code: number;
    constructor(message?: string, name?: string) {
      super(message);
      this.name = name ?? 'Error';
      this.code = 0;
    }
  }
  (g as { DOMException: unknown }).DOMException = DOMExceptionShim;
}
