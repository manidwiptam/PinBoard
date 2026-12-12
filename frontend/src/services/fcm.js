import { initializeApp, getApps } from "firebase/app";
import { getMessaging, getToken, onMessage } from "firebase/messaging";
import { apiRequest } from "../api/client";

let _foregroundListenerAttached = false;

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

function attachForegroundListener(messaging) {
  if (_foregroundListenerAttached || !messaging) return;
  _foregroundListenerAttached = true;

  onMessage(messaging, (payload) => {
    const title = payload.notification?.title || "PinBoard Notice";
    const body = payload.notification?.body || "A new notice has been published.";
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification(title, { body });
    }
  });
}

export async function registerFcmPushToken({ askPermission = true } = {}) {
  if (!("Notification" in window)) {
    return { supported: false, permission: "denied", registered: false, error: "Browser does not support notifications." };
  }

  let permission = Notification.permission;
  if (permission !== "granted" && askPermission) {
    permission = await Notification.requestPermission();
  }
  if (permission !== "granted") {
    return { supported: true, permission, registered: false, error: "" };
  }

  if (!isFirebaseConfigured()) {
    return { supported: true, permission, registered: false, error: "Firebase Web config is not set." };
  }
  if (!("serviceWorker" in navigator)) {
    return { supported: true, permission, registered: false, error: "Service workers are not supported in this browser." };
  }

  try {
    const registration = await navigator.serviceWorker.register("/firebase-messaging-sw.js");
    const messaging = getFirebaseMessagingInstance();
    if (!messaging) {
      return { supported: true, permission, registered: false, error: "Firebase messaging failed to initialize." };
    }

    const fcmToken = await getToken(messaging, {
      vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY,
      serviceWorkerRegistration: registration,
    });

    if (!fcmToken) {
      return { supported: true, permission, registered: false, error: "Could not obtain FCM token." };
    }

    await apiRequest("/notifications/fcm-token", {
      method: "POST",
      body: JSON.stringify({ fcm_token: fcmToken }),
    });
    attachForegroundListener(messaging);
    return { supported: true, permission, registered: true, error: "" };
  } catch (err) {
    return { supported: true, permission, registered: false, error: err.message || "Failed to register push notifications." };
  }
}

export async function syncFcmIfGranted() {
  if (!("Notification" in window) || Notification.permission !== "granted") {
    return null;
  }
  return registerFcmPushToken({ askPermission: false });
}
