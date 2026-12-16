import { useEffect } from 'react'
import { useAppDispatch, useAppSelector } from '../../app/hooks'
import { cargarProductos } from './catalogoSlice'
import estilos from './Catalogo.module.css'
import TarjetaProducto from './TarjetaProducto'

interface Props {
  cooperativaId: number
}

export default function Catalogo({ cooperativaId }: Props) {
  const dispatch = useAppDispatch()
  const { productos, estado, error } = useAppSelector((s) => s.catalogo)

  useEffect(() => {
    const pedido = dispatch(cargarProductos({ cooperativaId }))
    return () => pedido.abort()
  }, [dispatch, cooperativaId])

  if (estado === 'cargando' || estado === 'inactivo') {
    return <p className={estilos.mensaje}>Cargando productos…</p>
  }
  if (estado === 'error') {
    return (
      <p role="alert" className={estilos.error}>
        {error}
      </p>
    )
  }
  if (productos.length === 0) {
    return <p className={estilos.mensaje}>Esta cooperativa todavía no tiene productos.</p>
  }

  return (
    <ul className={estilos.grilla} aria-label="Catálogo de productos">
      {productos.map((producto) => (
        <li key={producto.id}>
          <TarjetaProducto producto={producto} />
        </li>
      ))}
    </ul>
  )
}
