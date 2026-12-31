import express from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { db } from '../db.js'
import { authMiddleware, AuthUser } from '../middleware.js'

export const authRouter = express.Router()

function sign(user: { id: number; username: string }) {
  return jwt.sign(user, process.env.JWT_SECRET ?? '', { expiresIn: '7d' })
}

authRouter.post(
  '/register',
  async (req, res) => {
    try {
      const username = String(req.body.username ?? '').trim()
      const password = String(req.body.password ?? '')

      if (username.length < 2) {
        res.status(400).json({ message: '用户名至少 2 个字符' })
        return
      }
      if (password.length < 6) {
        res.status(400).json({ message: '密码至少 6 位' })
        return
      }

      const [existing] = await db.query(
        'SELECT id FROM users WHERE username = ?',
        [username]
      )
      if ((existing as unknown[]).length > 0) {
        res.status(409).json({ message: '用户名已存在' })
        return
      }

      const hash = await bcrypt.hash(password, 10)
      const [result] = await db.query(
        'INSERT INTO users (username, password_hash) VALUES (?, ?)',
        [username, hash]
      )
      const user = { id: (result as { insertId: number }).insertId, username }
      res.status(201).json({ token: sign(user), user })
    } catch (e) {
      console.error(e)
      res.status(500).json({ message: '注册失败' })
    }
  }
)

authRouter.post(
  '/login',
  async (req, res) => {
    try {
      const username = String(req.body.username ?? '').trim()
      const password = String(req.body.password ?? '')

      const [rows] = await db.query(
        'SELECT * FROM users WHERE username = ?',
        [username]
      )
      const user = (rows as unknown[])[0] as
        | { id: number; username: string; password_hash: string }
        | undefined
      if (!user) {
        res.status(401).json({ message: '用户名或密码错误' })
        return
      }
      const ok = await bcrypt.compare(password, user.password_hash)
      if (!ok) {
        res.status(401).json({ message: '用户名或密码错误' })
        return
      }
      res.json({ token: sign(user), user: { id: user.id, username: user.username } })
    } catch (e) {
      console.error(e)
      res.status(500).json({ message: '登录失败' })
    }
  }
)

authRouter.get(
  '/me',
  authMiddleware,
  async (req: express.Request & { user?: AuthUser }, res) => {
    res.json({ user: req.user })
  }
)
