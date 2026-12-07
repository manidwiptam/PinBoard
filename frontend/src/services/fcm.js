export function isFirebaseConfigured() {
  return Boolean(
    import.meta.env.VITE_FIREBASE_API_KEY &&
      import.meta.env.VITE_FIREBASE_PROJECT_ID &&
      import.meta.env.VITE_FIREBASE_VAPID_KEY
  );
}

export async function requestBrowserNotificationPermission() {
  if (!("Notification" in window)) {
    return { supported: false, permission: "denied" };
  }
  const permission = await Notification.requestPermission();
  return { supported: true, permission };
}
