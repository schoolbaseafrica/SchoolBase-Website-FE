"use client"

import { useEffect } from "react"

/** Tells the early form guard (early-form-guard.tsx) that the page has loaded. */
export function FormsReady() {
  useEffect(() => {
    ;(window as unknown as { __sbFormsReady?: () => void }).__sbFormsReady?.()
  }, [])
  return null
}
