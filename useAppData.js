import { useEffect, useMemo, useRef, useState } from 'react'
import { db } from '../lib/db'
import { auth } from '../lib/auth'
import { useLive } from '../lib/useLive'
import { DEFAULT_TYPES, CURRENCY_DEFAULT } from './calc'

// Ask the person to sign in (no-op when already signed in).
// Returns true when there is a real account behind the writes.
export async function ensureSignedIn() {
  if (auth.isAuthenticated()) return true
  try {
    const user = await auth.signIn()
    return !!user || auth.isAuthenticated()
  } catch {
    return false
  }
}

export function useAppData() {
  const typesQ = useLive('pointTypes', { order: 'order' })
  const projectsQ = useLive('projects', { order: '-createdAt' })
  const roomsQ = useLive('rooms', { order: 'createdAt' })
  const prefsQ = useLive('prefs')

  const [user, setUser] = useState(() => auth.getCurrentUser())
  useEffect(() => auth.onAuthChange((u) => setUser(u)), [])

  // Seed the default point types once per identity, after a load that succeeded.
  const identity = user?.id || 'guest'
  const seededFor = useRef(null)
  useEffect(() => {
    if (typesQ.loading || typesQ.error) return
    if (seededFor.current === identity) return
    if (typesQ.data.length > 0) {
      seededFor.current = identity
      return
    }
    seededFor.current = identity
    // Explicit ids keep every room's counts (keyed by type id) valid forever.
    DEFAULT_TYPES.reduce(
      (chain, t) => chain.then(() => db.upsert('pointTypes', { ...t }, t.id)).catch(() => {}),
      Promise.resolve()
    )
  }, [identity, typesQ.loading, typesQ.error, typesQ.data.length])

  const types = useMemo(() => {
    const list = typesQ.data.length ? typesQ.data : DEFAULT_TYPES
    return [...list].sort((a, b) => (Number(a.order) || 99) - (Number(b.order) || 99))
  }, [typesQ.data])

  const typeMap = useMemo(() => Object.fromEntries(types.map((t) => [t.id, t])), [types])

  const prefs = prefsQ.data[0] || {}
  const currency = prefs.currency || CURRENCY_DEFAULT
  const ownerName = typeof prefs.ownerName === 'string' ? prefs.ownerName : ''
  const dialCode = typeof prefs.dialCode === 'string' ? prefs.dialCode : ''
  // The electrician's own WhatsApp Business number (international digits).
  const waNumber = typeof prefs.waNumber === 'string' ? prefs.waNumber : ''

  return {
    types,
    typeMap,
    projects: projectsQ.data,
    rooms: roomsQ.data,
    currency,
    ownerName,
    dialCode,
    waNumber,
    user,
    loading: typesQ.loading || projectsQ.loading || roomsQ.loading,
  }
}
