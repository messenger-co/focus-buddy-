/** System notifications for the end of a focus session or a break.
 * They are optional, only shown while the tab is in the background, and
 * never contain the student's goal or notes. */
export function notificationsSupported(): boolean {
  return typeof window !== "undefined" && "Notification" in window;
}

export function notificationPermission(): NotificationPermission | "unsupported" {
  return notificationsSupported() ? Notification.permission : "unsupported";
}

/** Ask for permission; resolves true only when notifications may be shown. */
export async function enableNotifications(): Promise<boolean> {
  if (!notificationsSupported()) return false;
  if (Notification.permission === "granted") return true;
  if (Notification.permission === "denied") return false;
  try {
    return (await Notification.requestPermission()) === "granted";
  } catch {
    return false;
  }
}

export function notifyTimeUp(title: string, body: string) {
  if (
    !notificationsSupported() ||
    Notification.permission !== "granted" ||
    document.visibilityState === "visible"
  )
    return;
  try {
    const note = new Notification(title, {
      body,
      tag: "focus-buddy-timer",
      icon: import.meta.env.BASE_URL + "favicon.svg",
    });
    note.onclick = () => {
      window.focus();
      note.close();
    };
  } catch {
    /* Some mobile browsers only allow notifications from a service worker. */
  }
  try {
    navigator.vibrate?.([120, 80, 120]);
  } catch {
    /* Vibration is optional. */
  }
}
