import { useEffect, useState } from 'react'
import Landing from './pages/Landing'
import Studio from './pages/Studio'

type Route = 'home' | 'studio'

function readRoute(): Route {
  return window.location.hash === '#studio' ? 'studio' : 'home'
}

export default function App() {
  const [route, setRoute] = useState<Route>(readRoute)

  useEffect(() => {
    const onHash = () => setRoute(readRoute())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  if (route === 'studio') return <Studio />
  return <Landing />
}
