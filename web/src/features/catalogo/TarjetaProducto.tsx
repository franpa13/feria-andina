import { formatearPesos } from './formato'
import type { Producto } from './tipos'
import estilos from './TarjetaProducto.module.css'

interface Props {
  producto: Producto
}

export default function TarjetaProducto({ producto }: Props) {
  return (
    <article className={estilos.tarjeta} aria-labelledby={`producto-${producto.id}`}>
      <h3 id={`producto-${producto.id}`} className={estilos.nombre}>
        {producto.nombre}
      </h3>
      <p className={estilos.precio}>{formatearPesos(producto.precioCentavos)}</p>
      {producto.stock > 0 ? (
        <p className={estilos.stock}>Stock: {producto.stock}</p>
      ) : (
        <p className={estilos.sinStock}>Sin stock</p>
      )}
    </article>
  )
}
