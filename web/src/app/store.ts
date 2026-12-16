import { combineReducers, configureStore } from '@reduxjs/toolkit'
import catalogo from '../features/catalogo/catalogoSlice'

export const reducerRaiz = combineReducers({ catalogo })

export function crearStore(estadoInicial?: Partial<ReturnType<typeof reducerRaiz>>) {
  return configureStore({ reducer: reducerRaiz, preloadedState: estadoInicial })
}

export const store = crearStore()

export type AppStore = ReturnType<typeof crearStore>
export type RootState = ReturnType<typeof reducerRaiz>
export type AppDispatch = AppStore['dispatch']
