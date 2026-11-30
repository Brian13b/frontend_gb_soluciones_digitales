import { useState, useEffect, useCallback } from "react"
import { pushService } from "../services/push.service"

function urlBase64ToUint8Array(base64) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4)
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"))
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)))
}

const isStandalone = () =>
  window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true

const isIOS = () => /iphone|ipad|ipod/i.test(window.navigator.userAgent)

export function usePush() {
  const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window
  // En iPhone solo funciona si la PWA está instalada en la pantalla de inicio
  const needsInstall = isIOS() && !isStandalone()

  const [permission, setPermission] = useState(() => ("Notification" in window ? Notification.permission : "denied"))
  const [subscribed, setSubscribed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!supported) return
    navigator.serviceWorker.ready
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => setSubscribed(!!sub))
      .catch(() => {})
  }, [supported])

  const enable = useCallback(async () => {
    setBusy(true)
    setError(null)
    try {
      const result = await Notification.requestPermission()
      setPermission(result)
      if (result !== "granted") throw new Error("Permiso de notificaciones denegado")

      const reg = await navigator.serviceWorker.ready
      const { public_key } = await pushService.getPublicKey()
      const sub =
        (await reg.pushManager.getSubscription()) ||
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(public_key),
        }))
      await pushService.subscribe(sub.toJSON())
      setSubscribed(true)
    } catch (err) {
      setError(err.message || "No se pudieron activar las notificaciones")
    } finally {
      setBusy(false)
    }
  }, [])

  const disable = useCallback(async () => {
    setBusy(true)
    setError(null)
    try {
      const reg = await navigator.serviceWorker.ready
      const sub = await reg.pushManager.getSubscription()
      if (sub) {
        await pushService.unsubscribe(sub.endpoint).catch(() => {})
        await sub.unsubscribe()
      }
      setSubscribed(false)
    } catch (err) {
      setError(err.message || "No se pudieron desactivar las notificaciones")
    } finally {
      setBusy(false)
    }
  }, [])

  return { supported, needsInstall, permission, subscribed, busy, error, enable, disable, sendTest: pushService.test }
}
