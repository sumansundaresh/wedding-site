const onThisComputer = ['localhost', '127.0.0.1'].includes(window.location.hostname)

/** Always the real address, even if an admin opened the site at its DigitalOcean address. */
const site = onThisComputer ? window.location.origin : 'https://wedding.sumanandpaul.com'

export const guestLink = (linkCode: string) => `${site}/rsvp#${linkCode}`
