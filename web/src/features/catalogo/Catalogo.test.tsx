import { render, screen } from '@testing-library/react'
import { Provider } from 'react-redux'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { crearStore } from '../../app/store'
import Catalogo from './Catalogo'

function responder(status: number, cuerpo: unknown) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(JSON.stringify(cuerpo), { status, headers: { 'Content-Type': 'application/json' } })),
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('Catalogo', () => {
  it('muestra los productos que devuelve la API', async () => {
    responder(200, {
      productos: [
        { id: 1, nombre: 'Dulce de cayote', precioCentavos: 380000, stock: 30 },
        { id: 2, nombre: 'Gorro con orejeras', precioCentavos: 1200000, stock: 0 },
      ],
      pagina: 1,
      porPagina: 20,
      total: 2,
    })
    render(
      <Provider store={crearStore()}>
        <Catalogo cooperativaId={1} />
      </Provider>,
    )
    expect(await screen.findByRole('heading', { name: 'Dulce de cayote' })).toBeInTheDocument()
    expect(screen.getByText('Sin stock')).toBeInTheDocument()
    expect(fetch).toHaveBeenCalledWith('/api/productos?cooperativaId=1&pagina=1', expect.anything())
  })

  it('muestra el error de la API', async () => {
    responder(400, { error: 'cooperativaId tiene que ser un entero positivo' })
    render(
      <Provider store={crearStore()}>
        <Catalogo cooperativaId={1} />
      </Provider>,
    )
    expect(await screen.findByRole('alert')).toHaveTextContent('cooperativaId tiene que ser un entero positivo')
  })
})
