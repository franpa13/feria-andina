import { useEffect, type ReactNode } from 'react'
import { useAppDispatch, useAppSelector } from '../app/hooks'
import { cargarCooperativas, cargarProductos } from './catalogoSlice'
import estilos from './Catalogo.module.css'
import { TarjetaProducto } from './TarjetaProducto'
import type { Producto } from './tipos'

interface Props {
  /** Render opcional de acciones por producto (lo usa el pedido del comprador). */
  acciones?: (producto: Producto) => ReactNode
}

export function Catalogo({ acciones }: Props) {
  const dispatch = useAppDispatch()
  const { cooperativas, cooperativaId, productos, pagina, total, porPagina, estado, error } = useAppSelector(
    (state) => state.catalogo,
  )

  useEffect(() => {
    void dispatch(cargarCooperativas())
  }, [dispatch])

  useEffect(() => {
    if (cooperativaId === null && cooperativas[0]) {
      void dispatch(cargarProductos({ cooperativaId: cooperativas[0].id }))
    }
  }, [dispatch, cooperativaId, cooperativas])

  const ultimaPagina = Math.max(1, Math.ceil(total / porPagina))

  return (
    <section className={estilos.catalogo} aria-labelledby="titulo-catalogo">
      <h2 id="titulo-catalogo">Catálogo</h2>

      <label className={estilos.filtro}>
        Cooperativa
        <select
          value={cooperativaId ?? ''}
          onChange={(evento) => void dispatch(cargarProductos({ cooperativaId: Number(evento.target.value) }))}
        >
          {cooperativas.map((cooperativa) => (
            <option key={cooperativa.id} value={cooperativa.id}>
              {cooperativa.nombre} · {cooperativa.localidad}
            </option>
          ))}
        </select>
      </label>

      {estado === 'cargando' && <p className={estilos.mensaje}>Cargando productos…</p>}
      {estado === 'error' && (
        <p role="alert" className={estilos.error}>
          {error}
        </p>
      )}
      {estado === 'listo' && productos.length === 0 && (
        <p className={estilos.mensaje}>Esta cooperativa todavía no publicó productos.</p>
      )}

      {productos.length > 0 && estado !== 'error' && (
        <ul className={estilos.grilla}>
          {productos.map((producto) => (
            <li key={producto.id}>
              <TarjetaProducto producto={producto}>{acciones?.(producto)}</TarjetaProducto>
            </li>
          ))}
        </ul>
      )}

      {ultimaPagina > 1 && cooperativaId !== null && (
        <nav className={estilos.paginado} aria-label="Páginas del catálogo">
          <button
            disabled={pagina <= 1}
            onClick={() => void dispatch(cargarProductos({ cooperativaId, pagina: pagina - 1 }))}
          >
            Anterior
          </button>
          <span>
            Página {pagina} de {ultimaPagina}
          </span>
          <button
            disabled={pagina >= ultimaPagina}
            onClick={() => void dispatch(cargarProductos({ cooperativaId, pagina: pagina + 1 }))}
          >
            Siguiente
          </button>
        </nav>
      )}
    </section>
  )
}
