import { initializeApp, getApps } from "firebase/app";
import { getMessaging, getToken, onMessage } from "firebase/messaging";
import { apiRequest } from "../api/client";

export function isFirebaseConfigured() {
  return Boolean(
    import.meta.env.VITE_FIREBASE_API_KEY &&
      import.meta.env.VITE_FIREBASE_PROJECT_ID &&
      import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID &&
      import.meta.env.VITE_FIREBASE_APP_ID &&
      import.meta.env.VITE_FIREBASE_VAPID_KEY
  );
}

function getFirebaseMessagingInstance() {
  if (!isFirebaseConfigured()) return null;

  const config = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
  };

  const app = getApps().length ? getApps()[0] : initializeApp(config);
  return getMessaging(app);
}

export async function registerFcmPushToken() {
  if (!("Notification" in window)) {
    return { supported: false, permission: "denied", registered: false };
  }

  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    return { supported: true, permission, registered: false };
  }

  if (!isFirebaseConfigured() || !("serviceWorker" in navigator)) {
    return { supported: true, permission, registered: false };
  }

  const registration = await navigator.serviceWorker.register("/firebase-messaging-sw.js");
  const messaging = getFirebaseMessagingInstance();
  if (!messaging) {
    return { supported: true, permission, registered: false };
  }

  const fcmToken = await getToken(messaging, {
    vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY,
    serviceWorkerRegistration: registration,
  });

  if (fcmToken) {
    await apiRequest("/notifications/fcm-token", {
      method: "POST",
      body: JSON.stringify({ fcm_token: fcmToken }),
    });
    onMessage(messaging, (payload) => {
      const title = payload.notification?.title || "PinBoard Notice";
      const body = payload.notification?.body || "";
      if (Notification.permission === "granted") {
        new Notification(title, { body });
      }
    });
    return { supported: true, permission, registered: true };
  }

  return { supported: true, permission, registered: false };
}
