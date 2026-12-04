import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { TarjetaProducto } from './TarjetaProducto'
import type { Producto } from './tipos'

const base: Producto = { id: 7, nombre: 'Poncho de llama', precioCentavos: 8500000, stock: 6 }

describe('TarjetaProducto', () => {
  it('muestra el nombre como encabezado, el precio en pesos y el stock', () => {
    render(<TarjetaProducto producto={base} />)

    expect(screen.getByRole('heading', { name: 'Poncho de llama' })).toBeInTheDocument()
    expect(screen.getByText(/\$\s?85\.000,00/)).toBeInTheDocument()
    expect(screen.getByText('Stock: 6')).toBeInTheDocument()
    expect(screen.queryByText('Sin stock')).not.toBeInTheDocument()
  })

  it('muestra «Sin stock» cuando el stock es 0', () => {
    render(<TarjetaProducto producto={{ ...base, stock: 0 }} />)

    expect(screen.getByText('Sin stock')).toBeInTheDocument()
    expect(screen.queryByText(/Stock:/)).not.toBeInTheDocument()
  })

  it('con stock 1 todavía muestra el stock y no «Sin stock»', () => {
    render(<TarjetaProducto producto={{ ...base, stock: 1 }} />)

    expect(screen.getByText('Stock: 1')).toBeInTheDocument()
    expect(screen.queryByText('Sin stock')).not.toBeInTheDocument()
  })

  it('se identifica como artículo con el nombre del producto', () => {
    render(<TarjetaProducto producto={base} />)

    expect(screen.getByRole('article', { name: 'Poncho de llama' })).toBeInTheDocument()
  })
})
