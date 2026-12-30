"use client"

import { useEffect } from "react"

const EVERY_MS = 30_000

/**
 * Sends an open workspace tab to the sign-in page as soon as the operator's
 * session has ended (expired, signed out in another tab, or revoked), checking
 * every 30 seconds and whenever the tab comes back into view. An unreachable
 * service leaves the page as it is.
 */
export function SessionWatch() {
  useEffect(() => {
    let leaving = false
    let busy = false

    const check = async () => {
      if (leaving || busy) return
      busy = true
      try {
        const res = await fetch("/admin/session", {
          cache: "no-store",
          credentials: "same-origin",
        })
        if (res.status === 401) {
          leaving = true
          window.location.replace("/admin/login?expired=1")
        }
      } catch {
        /* Offline or unreachable: try again on the next tick. */
      } finally {
        busy = false
      }
    }

    const onVisible = () => {
      if (document.visibilityState === "visible") void check()
    }
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void check()
    }, EVERY_MS)
    window.addEventListener("focus", check)
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener("focus", check)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [])

  return null
}
