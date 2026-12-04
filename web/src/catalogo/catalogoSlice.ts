import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { pedirApi } from '../app/api'
import type { Cooperativa, PaginaProductos, Producto } from './tipos'

export type EstadoCarga = 'inactivo' | 'cargando' | 'listo' | 'error'

export interface EstadoCatalogo {
  cooperativas: Cooperativa[]
  cooperativaId: number | null
  productos: Producto[]
  pagina: number
  total: number
  porPagina: number
  estado: EstadoCarga
  error: string | null
}

export const estadoInicialCatalogo: EstadoCatalogo = {
  cooperativas: [],
  cooperativaId: null,
  productos: [],
  pagina: 1,
  total: 0,
  porPagina: 20,
  estado: 'inactivo',
  error: null,
}

export const cargarCooperativas = createAsyncThunk('catalogo/cargarCooperativas', () =>
  pedirApi<Cooperativa[]>('/cooperativas'),
)

export const cargarProductos = createAsyncThunk(
  'catalogo/cargarProductos',
  ({ cooperativaId, pagina = 1 }: { cooperativaId: number; pagina?: number }) =>
    pedirApi<PaginaProductos>(`/productos?cooperativaId=${cooperativaId}&pagina=${pagina}`),
)

const catalogoSlice = createSlice({
  name: 'catalogo',
  initialState: estadoInicialCatalogo,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(cargarCooperativas.fulfilled, (state, action) => {
        state.cooperativas = action.payload
      })
      .addCase(cargarCooperativas.rejected, (state, action) => {
        state.estado = 'error'
        state.error = `No se pudieron cargar las cooperativas: ${action.error.message ?? 'error desconocido'}`
      })
      .addCase(cargarProductos.pending, (state, action) => {
        state.estado = 'cargando'
        state.error = null
        state.cooperativaId = action.meta.arg.cooperativaId
      })
      .addCase(cargarProductos.fulfilled, (state, action) => {
        // Si el usuario ya cambió de cooperativa, ignoramos una respuesta vieja.
        if (state.cooperativaId !== action.meta.arg.cooperativaId) return
        state.estado = 'listo'
        state.productos = action.payload.productos
        state.pagina = action.payload.pagina
        state.total = action.payload.total
        state.porPagina = action.payload.porPagina
      })
      .addCase(cargarProductos.rejected, (state, action) => {
        if (state.cooperativaId !== action.meta.arg.cooperativaId) return
        state.estado = 'error'
        state.error = action.error.message ?? 'No se pudo cargar el catálogo'
      })
  },
})

export default catalogoSlice.reducer
