import { useEffect, useState } from 'react';
import api from '@/services/api';

const VAPID_PUBLIC_KEY = 'BOf3qwN8cV7I09VdJApAEM_t8JbhMgOsdfFMV7ZjXE-0pfoSXypgDYFkGYuujbfusB_Zjw-l44zrzCyi5oH-pyc';

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding)
    .replace(/\-/g, '+')
    .replace(/_/g, '/');

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function usePushNotifications() {
  const [isSupported, setIsSupported] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [isSubscribed, setIsSubscribed] = useState(false);

  useEffect(() => {
    let isMounted = true;
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window) {
      setIsSupported(true);
      setPermission(Notification.permission);
      
      // Register service worker if not already registered
      navigator.serviceWorker.register('/sw.js')
        .then((reg) => {
          console.log('Service worker registered successfully', reg);
          return reg.pushManager.getSubscription();
        })
        .then((sub) => {
          if (isMounted) setIsSubscribed(!!sub);
        })
        .catch((err) => {
          console.error('Service worker registration failed', err);
        });
    }
    return () => { isMounted = false; };
  }, []);

  const subscribeUser = async () => {
    if (!isSupported) return false;

    try {
      // 1. Request permission
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result !== 'granted') {
        console.warn('Notification permission not granted.');
        return false;
      }

      // 2. Get active service worker registration
      const registration = await navigator.serviceWorker.ready;
      
      // 3. Subscribe
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
      });

      // 4. Send subscription keys to backend
      const rawKey = subscription.getKey('p256dh');
      const rawAuth = subscription.getKey('auth');
      const p256dh = rawKey ? btoa(String.fromCharCode(...(new Uint8Array(rawKey) as any))) : '';
      const auth = rawAuth ? btoa(String.fromCharCode(...(new Uint8Array(rawAuth) as any))) : '';

      await api.post('/notifications/subscribe', {
        endpoint: subscription.endpoint,
        p256dh,
        auth,
      });

      setIsSubscribed(true);
      console.log('User successfully subscribed to push notifications');
      return true;
    } catch (error) {
      console.error('Failed to subscribe user to push notifications', error);
      return false;
    }
  };

  return {
    isSupported,
    permission,
    isSubscribed,
    subscribeUser,
  };
}
