import express from 'express'

const app = express()
const puerto = Number(process.env.PORT ?? 3001)

app.use(express.json())

app.get('/api/salud', (_solicitud, respuesta) => {
  respuesta.json({ estado: 'ok' })
})

app.listen(puerto, () => {
  console.log(`API disponible en http://localhost:${puerto}`)
})

export default app
