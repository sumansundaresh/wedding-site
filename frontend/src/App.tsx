import AdminPage from './admin/AdminPage'
import HomePage from './home/HomePage'
import RegistryPage from './registry/RegistryPage'
import RsvpPage from './rsvp/RsvpPage'

export default function App() {
  switch (window.location.pathname) {
    case '/registry':
      return <RegistryPage />
    case '/rsvp':
      return <RsvpPage />
    case '/admin':
      return <AdminPage />
    default:
      return <HomePage />
  }
}
