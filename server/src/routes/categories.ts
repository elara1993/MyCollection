import express from 'express'
import { db } from '../db.js'
import { authMiddleware, AuthUser } from '../middleware.js'

export const categoryRouter = express.Router()

// All category routes require auth
categoryRouter.use(authMiddleware)

// GET /api/categories
categoryRouter.get(
  '/',
  async (req: express.Request & { user?: AuthUser }, res) => {
    try {
      const [rows] = await db.query(
        'SELECT id, name FROM categories WHERE user_id = ? ORDER BY created_at ASC',
        [req.user!.id]
      )
      res.json(rows as unknown[])
    } catch (e) {
      console.error(e)
      res.status(500).json({ message: '获取分类失败' })
    }
  }
)

// POST /api/categories
categoryRouter.post(
  '/',
  async (req: express.Request & { user?: AuthUser }, res) => {
    try {
      const name = String(req.body.name ?? '').trim()
      if (!name) {
        res.status(400).json({ message: '分类名称不能为空' })
        return
      }
      const [dup] = await db.query(
        'SELECT id FROM categories WHERE user_id = ? AND name = ?',
        [req.user!.id, name]
      )
      if ((dup as unknown[]).length > 0) {
        res.status(409).json({ message: '该分类已存在' })
        return
      }
      const [result] = await db.query(
        'INSERT INTO categories (user_id, name) VALUES (?, ?)',
        [req.user!.id, name]
      )
      res.status(201).json({ id: (result as { insertId: number }).insertId, name })
    } catch (e) {
      console.error(e)
      res.status(500).json({ message: '创建分类失败' })
    }
  }
)

// DELETE /api/categories/:id
categoryRouter.delete(
  '/:id',
  async (req: express.Request & { user?: AuthUser }, res) => {
    try {
      const id = Number(req.params.id)
      // Only delete if the category belongs to the user
      const [result] = await db.query(
        'DELETE FROM categories WHERE id = ? AND user_id = ?',
        [id, req.user!.id]
      )
      const affected = (result as { affectedRows: number }).affectedRows
      if (affected === 0) {
        res.status(404).json({ message: '分类不存在或无权限' })
        return
      }
      res.json({ message: '已删除' })
    } catch (e) {
      console.error(e)
      res.status(500).json({ message: '删除分类失败' })
    }
  }
)
