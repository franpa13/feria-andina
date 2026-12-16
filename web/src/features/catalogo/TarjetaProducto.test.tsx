import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import TarjetaProducto from './TarjetaProducto'

const base = { id: 1, nombre: 'Poncho de llama', precioCentavos: 8500000, stock: 6 }

describe('TarjetaProducto', () => {
  it('muestra nombre, precio en pesos y stock', () => {
    render(<TarjetaProducto producto={base} />)
    expect(screen.getByRole('heading', { name: 'Poncho de llama' })).toBeInTheDocument()
    expect(screen.getByText(/85\.000,00/)).toBeInTheDocument()
    expect(screen.getByText('Stock: 6')).toBeInTheDocument()
    expect(screen.queryByText('Sin stock')).not.toBeInTheDocument()
  })

  it('muestra «Sin stock» cuando el stock es 0', () => {
    render(<TarjetaProducto producto={{ ...base, stock: 0 }} />)
    expect(screen.getByText('Sin stock')).toBeInTheDocument()
    expect(screen.queryByText(/Stock:/)).not.toBeInTheDocument()
  })

  it('convierte bien los centavos sueltos', () => {
    render(<TarjetaProducto producto={{ ...base, precioCentavos: 380050 }} />)
    expect(screen.getByText(/3\.800,50/)).toBeInTheDocument()
  })
})
