import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { authRouter } from './routes/auth.js'
import { categoryRouter } from './routes/categories.js'
import { itemRouter } from './routes/items.js'
import { closeDb } from './db.js'

const app = express()
const PORT = Number(process.env.PORT ?? 3000)

app.use(cors())
app.use(express.json())

// health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'favorites-api' })
})

app.use('/api/auth', authRouter)
app.use('/api/categories', categoryRouter)
app.use('/api/items', itemRouter)

// 404 for unknown API routes
app.use('/api', (_req, res) => {
  res.status(404).json({ message: '接口不存在' })
})

// global error handler
app.use(
  (err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(err)
    res.status(500).json({ message: '服务器内部错误' })
  }
)

app.listen(PORT, () => {
  console.log(`✅ 收藏 API 已启动: http://localhost:${PORT}`)
})

// graceful shutdown
process.on('SIGINT', async () => {
  await closeDb()
  process.exit(0)
})
