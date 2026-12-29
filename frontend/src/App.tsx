import AdminPage from './admin/AdminPage'
import HomePage from './home/HomePage'
import RsvpPage from './rsvp/RsvpPage'

export default function App() {
  switch (window.location.pathname) {
    case '/rsvp':
      return <RsvpPage />
    case '/admin':
      return <AdminPage />
    default:
      return <HomePage />
  }
}
