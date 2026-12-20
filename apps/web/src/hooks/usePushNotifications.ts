import { useCallback, useEffect, useState } from 'react';
import * as api from '../api/client';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export type PushState = {
  supported: boolean;
  permission: NotificationPermission | 'unsupported';
  subscribed: boolean;
  busy: boolean;
  error: string | null;
};

export function usePushNotifications(enabled: boolean) {
  const [state, setState] = useState<PushState>({
    supported: false,
    permission: 'unsupported',
    subscribed: false,
    busy: false,
    error: null,
  });

  const refresh = useCallback(async () => {
    const supported =
      typeof window !== 'undefined' &&
      'serviceWorker' in navigator &&
      'PushManager' in window &&
      'Notification' in window;
    if (!supported) {
      setState((s) => ({ ...s, supported: false, permission: 'unsupported' }));
      return;
    }
    try {
      const st = await api.pushStatus();
      setState((s) => ({
        ...s,
        supported: st.enabled,
        permission: Notification.permission,
        subscribed: st.subscribed,
        error: st.enabled ? null : 'disabled',
      }));
    } catch {
      setState((s) => ({
        ...s,
        supported: true,
        permission: Notification.permission,
      }));
    }
  }, []);

  useEffect(() => {
    if (enabled) void refresh();
  }, [enabled, refresh]);

  const subscribe = useCallback(async () => {
    setState((s) => ({ ...s, busy: true, error: null }));
    try {
      const { enabled: on, publicKey } = await api.pushVapidKey();
      if (!on || !publicKey) throw new Error('push_disabled');

      const reg = await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;

      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setState((s) => ({ ...s, busy: false, permission, error: 'denied' }));
        return false;
      }

      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey) as unknown as BufferSource,
        });
      }

      const json = sub.toJSON();
      await api.pushSubscribe({
        endpoint: json.endpoint!,
        keys: { p256dh: json.keys!.p256dh!, auth: json.keys!.auth! },
      });
      setState((s) => ({ ...s, busy: false, permission: 'granted', subscribed: true }));
      return true;
    } catch (e) {
      setState((s) => ({ ...s, busy: false, error: (e as Error).message || 'failed' }));
      return false;
    }
  }, []);

  const unsubscribe = useCallback(async () => {
    setState((s) => ({ ...s, busy: true, error: null }));
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await api.pushUnsubscribe(sub.endpoint);
        await sub.unsubscribe();
      }
      setState((s) => ({ ...s, busy: false, subscribed: false }));
      return true;
    } catch (e) {
      setState((s) => ({ ...s, busy: false, error: (e as Error).message || 'failed' }));
      return false;
    }
  }, []);

  return { ...state, refresh, subscribe, unsubscribe };
}
