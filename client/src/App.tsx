import { RouterProvider } from 'react-router/dom'
import { router } from './routes/router'
import { AppProvider } from './store/AppContext'

function App() {
  return (
    <AppProvider>
      <RouterProvider router={router} />
    </AppProvider>
  )
}

export default App
