const PAGES = [
  { path: '/', name: 'Home' },
  { path: '/registry', name: 'Registry' },
  { path: '/rsvp', name: 'RSVP' },
]

/** The menu at the top of the public pages. */
export default function SiteNav() {
  return (
    <nav aria-label="Main">
      {PAGES.map(({ path, name }) => (
        <a key={path} href={path} aria-current={path === window.location.pathname ? 'page' : undefined}>
          {name}
        </a>
      ))}
    </nav>
  )
}
