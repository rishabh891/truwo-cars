/**
 * Push notifications — registration + token persistence.
 *
 * **Status:** scaffolded but inert. Requires `expo-notifications`, which is
 * **not yet in the dev client**. Adding it requires a new dev-client build
 * (`expo prebuild` + `npx expo run:android|ios`). Until then,
 * `registerForPush()` is a no-op that returns null.
 *
 * To activate:
 *   1. `npx expo install expo-notifications`
 *   2. Add iOS push entitlements + Android FCM config in `app.json`.
 *   3. Replace the dynamic require with a static import.
 *   4. Rebuild the dev client.
 */
import { api } from '@/lib/api';

let expoNotifications: any = null;
function load(): any {
  if (expoNotifications) return expoNotifications;
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    expoNotifications = require('expo-notifications');
    return expoNotifications;
  } catch {
    return null;
  }
}

export function isPushAvailable(): boolean {
  return load() != null;
}

export async function registerForPush(): Promise<string | null> {
  const Notif = load();
  if (!Notif) return null;
  try {
    const perm = await Notif.getPermissionsAsync();
    let granted = perm.granted;
    if (!granted) {
      const ask = await Notif.requestPermissionsAsync();
      granted = ask.granted;
    }
    if (!granted) return null;
    const token = await Notif.getExpoPushTokenAsync();
    const value: string | undefined = token?.data;
    if (value) {
      // Fire-and-forget — backend can dedupe.
      api.post('/api/auth/push-token', { token: value }).catch(() => {});
    }
    return value ?? null;
  } catch {
    return null;
  }
}
