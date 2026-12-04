import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { crearStore } from '../app/store'
import { Catalogo } from './Catalogo'

const cooperativas = [
  { id: 1, nombre: 'Tejedoras', localidad: 'Tilcara' },
  { id: 2, nombre: 'Productores', localidad: 'Maimará' },
]

function respuesta(cuerpo: unknown, estado = 200) {
  return Promise.resolve(new Response(JSON.stringify(cuerpo), { status: estado }))
}

/** Simula solo la red (servicio externo); el slice y los componentes son reales. */
function simularApi(productosPorCooperativa: Record<number, unknown>) {
  const fetchFalso = vi.fn((url: string) => {
    if (url === '/api/cooperativas') return respuesta(cooperativas)
    const id = Number(new URL(url, 'http://x').searchParams.get('cooperativaId'))
    const cuerpo = productosPorCooperativa[id]
    if (cuerpo instanceof Error) return respuesta({ error: cuerpo.message }, 500)
    return respuesta(cuerpo)
  })
  vi.stubGlobal('fetch', fetchFalso)
  return fetchFalso
}

function renderizar() {
  render(
    <Provider store={crearStore()}>
      <Catalogo />
    </Provider>,
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('Catalogo', () => {
  it('carga los productos de la primera cooperativa', async () => {
    simularApi({
      1: { productos: [{ id: 10, nombre: 'Poncho', precioCentavos: 100000, stock: 0 }], pagina: 1, porPagina: 20, total: 1 },
    })
    renderizar()

    expect(await screen.findByRole('heading', { name: 'Poncho' })).toBeInTheDocument()
    expect(screen.getByText('Sin stock')).toBeInTheDocument()
  })

  it('cambia de cooperativa y muestra sus productos', async () => {
    simularApi({
      1: { productos: [{ id: 10, nombre: 'Poncho', precioCentavos: 100000, stock: 3 }], pagina: 1, porPagina: 20, total: 1 },
      2: { productos: [{ id: 20, nombre: 'Dulce de cayote', precioCentavos: 380000, stock: 5 }], pagina: 1, porPagina: 20, total: 1 },
    })
    renderizar()
    await screen.findByRole('heading', { name: 'Poncho' })

    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Cooperativa' }), '2')

    expect(await screen.findByRole('heading', { name: 'Dulce de cayote' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Poncho' })).not.toBeInTheDocument()
  })

  it('muestra el error que devuelve la API', async () => {
    simularApi({ 1: new Error('No se pudo conectar con la base') })
    renderizar()

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo conectar con la base')
  })
})
