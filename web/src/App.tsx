import Catalogo from './features/catalogo/Catalogo'

// Por ahora mostramos la primera cooperativa; el selector llega con el login.
const COOPERATIVA_INICIAL = 1

export default function App() {
  return (
    <main className="contenedor">
      <h1>Feria Andina</h1>
      <p>Productos de cooperativas de la Quebrada.</p>
      <Catalogo cooperativaId={COOPERATIVA_INICIAL} />
    </main>
  )
}
