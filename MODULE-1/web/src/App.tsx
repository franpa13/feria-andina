import { useSelector } from 'react-redux'
import './App.css'
import type { RootState } from './store'

function App() {
  const nombre = useSelector((estado: RootState) => estado.app.nombre)

  return (
    <main className="app">
      <h1>{nombre}</h1>
      <p>Proyecto inicializado con React, Redux Toolkit y Express.</p>
    </main>
  )
}

export default App
