import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import type { PaginaProductos, Producto } from './tipos'

export type EstadoCarga = 'inactivo' | 'cargando' | 'exito' | 'error'

export interface CatalogoState {
  productos: Producto[]
  pagina: number
  total: number
  estado: EstadoCarga
  error: string | null
}

const estadoInicial: CatalogoState = {
  productos: [],
  pagina: 1,
  total: 0,
  estado: 'inactivo',
  error: null,
}

export const cargarProductos = createAsyncThunk<
  PaginaProductos,
  { cooperativaId: number; pagina?: number },
  { rejectValue: string }
>('catalogo/cargarProductos', async ({ cooperativaId, pagina = 1 }, { rejectWithValue, signal }) => {
  const parametros = new URLSearchParams({ cooperativaId: String(cooperativaId), pagina: String(pagina) })
  try {
    const respuesta = await fetch(`/api/productos?${parametros}`, { signal })
    const cuerpo: unknown = await respuesta.json()
    if (!respuesta.ok) {
      const mensaje =
        typeof cuerpo === 'object' && cuerpo !== null && 'error' in cuerpo && typeof cuerpo.error === 'string'
          ? cuerpo.error
          : 'No se pudo cargar el catálogo'
      return rejectWithValue(mensaje)
    }
    return cuerpo as PaginaProductos
  } catch {
    return rejectWithValue('No se pudo conectar con el servidor')
  }
})

const catalogoSlice = createSlice({
  name: 'catalogo',
  initialState: estadoInicial,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(cargarProductos.pending, (estado) => {
        estado.estado = 'cargando'
        estado.error = null
      })
      .addCase(cargarProductos.fulfilled, (estado, accion) => {
        estado.estado = 'exito'
        estado.productos = accion.payload.productos
        estado.pagina = accion.payload.pagina
        estado.total = accion.payload.total
      })
      .addCase(cargarProductos.rejected, (estado, accion) => {
        // Si se abortó (el componente se desmontó), no mostramos error.
        if (accion.meta.aborted) return
        estado.estado = 'error'
        estado.error = accion.payload ?? 'No se pudo cargar el catálogo'
      })
  },
})

export default catalogoSlice.reducer
