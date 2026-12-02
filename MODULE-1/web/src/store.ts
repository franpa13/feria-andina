import { configureStore, createSlice } from '@reduxjs/toolkit'

interface EstadoApp {
  nombre: string
}

const estadoInicial: EstadoApp = {
  nombre: 'Feria Andina',
}

const appSlice = createSlice({
  name: 'app',
  initialState: estadoInicial,
  reducers: {},
})

export const store = configureStore({
  reducer: {
    app: appSlice.reducer,
  },
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
