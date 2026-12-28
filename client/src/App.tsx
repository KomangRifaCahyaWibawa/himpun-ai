import { useEffect } from 'react'
import { RouterProvider } from 'react-router/dom'
import { router } from './routes/router'
import { AppProvider } from './store/AppContext'
import { PageTransitionOverlay } from './transitions/PageTransitionOverlay'
import { installPageTransitionLinks } from './transitions/pageTransition'

function App() {
  useEffect(() => installPageTransitionLinks(), [])

  return (
    <AppProvider>
      <PageTransitionOverlay />
      <div id="pt-page">
        <RouterProvider router={router} />
      </div>
    </AppProvider>
  )
}

export default App
