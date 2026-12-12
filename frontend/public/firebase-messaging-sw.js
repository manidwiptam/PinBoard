self.addEventListener("push", (event) => {
  if (!event.data) return;
  let payload = {};
  try {
    payload = event.data.json();
  } catch {
    payload = { notification: { title: "PinBoard Notice", body: event.data.text() } };
  }

  const title = payload.notification?.title || "PinBoard Notice";
  const body = payload.notification?.body || "A new campus notice has been posted.";
  const noticeId = payload.data?.notice_id;

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      data: { notice_id: noticeId },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ("focus" in client) {
          client.navigate("/#/notifications");
          return client.focus();
        }
      }
      return clients.openWindow("/#/notifications");
    })
  );
});
