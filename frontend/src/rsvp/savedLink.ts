/**
 * Remembers the invitation opened in this tab, so the RSVP buttons on the other pages work for a
 * guest who has used their private link. Closing the tab forgets it, because the computer may be shared.
 */
const KEY = 'invitation'

// Some private browsing modes refuse storage. The link itself still works there.
export function savedCode() {
  try {
    return sessionStorage.getItem(KEY) ?? ''
  } catch {
    return ''
  }
}

export function saveCode(code: string) {
  try {
    sessionStorage.setItem(KEY, code)
  } catch {
    // Nothing to do.
  }
}

export function forgetCode() {
  try {
    sessionStorage.removeItem(KEY)
  } catch {
    // Nothing to do.
  }
}
