import { RouterProvider } from 'react-router-dom'
import { router } from './app/router'
import { UserProvider } from './features/profile/UserContext'

export default function App() {
  return <UserProvider><RouterProvider router={router} /></UserProvider>
}
