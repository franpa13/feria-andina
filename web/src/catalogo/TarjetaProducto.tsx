import type { ReactNode } from 'react'
import { formatearPesos } from './formato'
import type { Producto } from './tipos'
import estilos from './TarjetaProducto.module.css'

interface Props {
  producto: Producto
  /** Acciones opcionales (por ejemplo, agregar al pedido). */
  children?: ReactNode
}

export function TarjetaProducto({ producto, children }: Props) {
  const sinStock = producto.stock === 0
  const idTitulo = `producto-${producto.id}`

  return (
    <article className={`${estilos.tarjeta} ${sinStock ? estilos.agotado : ''}`} aria-labelledby={idTitulo}>
      <h3 id={idTitulo} className={estilos.nombre}>
        {producto.nombre}
      </h3>
      <p className={estilos.precio}>{formatearPesos(producto.precioCentavos)}</p>
      {sinStock ? (
        <p className={estilos.sinStock}>Sin stock</p>
      ) : (
        <p className={estilos.stock}>Stock: {producto.stock}</p>
      )}
      {children}
    </article>
  )
}
