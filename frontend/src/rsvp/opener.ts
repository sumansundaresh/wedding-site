import type { Invitation, WeddingEvent } from './api'

export type Opened = { code: string; invitation: Invitation; events: WeddingEvent[] }

export type OpenState = { loading: boolean; opened?: Opened; error?: string }

type Dependencies = {
  load: (code: string) => Promise<{ invitation: Invitation | null; events: WeddingEvent[] }>
  show: (state: OpenState) => void
  save: (code: string) => void
  forget: () => void
}

/**
 * Opens invitations one at a time. Starting a new one hides the one on screen straight away, and a
 * slow answer for an earlier link is ignored, so a guest never sees another party's reply.
 */
export function createOpener({ load, show, save, forget }: Dependencies) {
  let latest = 0

  return async function open(code: string) {
    const request = ++latest
    show({ loading: true })
    try {
      const { invitation, events } = await load(code)
      if (request !== latest) return
      if (invitation) {
        save(code)
        show({ loading: false, opened: { code, invitation, events } })
      } else {
        forget()
        show({
          loading: false,
          error: "That invitation wasn't found. Please check the link, or ask the hosts to send it again.",
        })
      }
    } catch {
      if (request !== latest) return
      forget()
      show({ loading: false, error: "The invitation couldn't be opened. Please try again." })
    }
  }
}
