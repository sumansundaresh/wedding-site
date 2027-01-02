/**
 * Remembers the last invitation opened in this browser, so the RSVP buttons on the other pages
 * work for a guest who has already used their private link.
 */
const KEY = 'invitation'

// Some private browsing modes refuse storage. The link itself still works there.
export function savedCode() {
  try {
    return localStorage.getItem(KEY) ?? ''
  } catch {
    return ''
  }
}

export function saveCode(code: string) {
  try {
    localStorage.setItem(KEY, code)
  } catch {
    // Nothing to do.
  }
}

export function forgetCode() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // Nothing to do.
  }
}
