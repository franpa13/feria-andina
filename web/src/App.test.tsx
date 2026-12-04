import { render, screen } from '@testing-library/react'
import { Provider } from 'react-redux'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { crearStore } from './app/store'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('App', () => {
  it('muestra el nombre de la feria y el catálogo', () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('[]', { status: 200 })))
    render(
      <Provider store={crearStore()}>
        <App />
      </Provider>,
    )
    expect(screen.getByRole('heading', { name: 'Feria Andina' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Catálogo' })).toBeInTheDocument()
  })
})
