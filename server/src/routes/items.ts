import express from 'express'
import { db } from '../db.js'
import { authMiddleware, AuthUser } from '../middleware.js'

export const itemRouter = express.Router()

// All item routes require auth
itemRouter.use(authMiddleware)

type ItemInput = {
  category_id?: number
  title?: string
  author?: string
  rating?: number | null
  status?: 'want' | 'in_progress' | 'done'
  date?: string
  note?: string
  cover_url?: string
}

// GET /api/items?category_id=1
itemRouter.get(
  '/',
  async (req: express.Request & { user?: AuthUser }, res) => {
    try {
      const catId = req.query.category_id ? Number(req.query.category_id) : null
      let sql = `
        SELECT items.id, items.category_id, items.title, items.author,
               items.rating, items.status, items.date, items.note,
               items.cover_url, items.created_at, items.updated_at
        FROM items
        JOIN categories c ON c.id = items.category_id
        WHERE c.user_id = ?
      `
      const params: unknown[] = [req.user!.id]
      if (catId) {
        sql += ' AND items.category_id = ?'
        params.push(catId)
      }
      sql += ' ORDER BY items.created_at DESC'
      const [rows] = await db.query(sql, params)
      res.json(rows as unknown[])
    } catch (e) {
      console.error(e)
      res.status(500).json({ message: '获取收藏失败' })
    }
  }
)

// POST /api/items
itemRouter.post(
  '/',
  async (req: express.Request & { user?: AuthUser }, res) => {
    try {
      const input: ItemInput = req.body ?? {}
      if (!input.title?.trim()) {
        res.status(400).json({ message: '名称不能为空' })
        return
      }
      if (!input.category_id) {
        res.status(400).json({ message: '请选择分类' })
        return
      }

      // verify category belongs to user
      const [cats] = await db.query(
        'SELECT id FROM categories WHERE id = ? AND user_id = ?',
        [input.category_id, req.user!.id]
      )
      if ((cats as unknown[]).length === 0) {
        res.status(400).json({ message: '分类不存在或无权限' })
        return
      }

      const [result] = await db.query(
        `INSERT INTO items
         (category_id, title, author, rating, status, date, note, cover_url)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          input.category_id,
          input.title.trim(),
          input.author?.trim() || null,
          input.rating ?? null,
          input.status ?? 'want',
          input.date || null,
          input.note?.trim() || null,
          input.cover_url?.trim() || null,
        ]
      )
      res.status(201).json({ id: (result as { insertId: number }).insertId })
    } catch (e) {
      console.error(e)
      res.status(500).json({ message: '创建收藏失败' })
    }
  }
)

// PUT /api/items/:id
itemRouter.put(
  '/:id',
  async (req: express.Request & { user?: AuthUser }, res) => {
    try {
      const id = Number(req.params.id)
      const input: ItemInput = req.body ?? {}

      // verify ownership
      const [owned] = await db.query(
        `SELECT items.id FROM items
         JOIN categories c ON c.id = items.category_id
         WHERE items.id = ? AND c.user_id = ?`,
        [id, req.user!.id]
      )
      if ((owned as unknown[]).length === 0) {
        res.status(404).json({ message: '收藏不存在或无权限' })
        return
      }

      const fields: string[] = []
      const params: unknown[] = []
      if (input.category_id) {
        fields.push('category_id = ?')
        params.push(input.category_id)
      }
      if (input.title !== undefined) {
        fields.push('title = ?')
        params.push(input.title.trim())
      }
      if (input.author !== undefined) {
        fields.push('author = ?')
        params.push(input.author?.trim() || null)
      }
      if (input.rating !== undefined) {
        fields.push('rating = ?')
        params.push(input.rating ?? null)
      }
      if (input.status !== undefined) {
        fields.push('status = ?')
        params.push(input.status)
      }
      if (input.date !== undefined) {
        fields.push('date = ?')
        params.push(input.date || null)
      }
      if (input.note !== undefined) {
        fields.push('note = ?')
        params.push(input.note?.trim() || null)
      }
      if (input.cover_url !== undefined) {
        fields.push('cover_url = ?')
        params.push(input.cover_url?.trim() || null)
      }

      if (fields.length === 0) {
        res.status(400).json({ message: '没有可更新的字段' })
        return
      }

      params.push(id, req.user!.id)
      await db.query(
        `UPDATE items SET ${fields.join(', ')}
         WHERE id = ? AND id IN (
           SELECT items.id FROM items
           JOIN categories c ON c.id = items.category_id
           WHERE c.user_id = ?
         )`,
        params
      )
      res.json({ message: '已更新' })
    } catch (e) {
      console.error(e)
      res.status(500).json({ message: '更新收藏失败' })
    }
  }
)

// DELETE /api/items/:id
itemRouter.delete(
  '/:id',
  async (req: express.Request & { user?: AuthUser }, res) => {
    try {
      const id = Number(req.params.id)
      const [result] = await db.query(
        `DELETE items FROM items
         JOIN categories c ON c.id = items.category_id
         WHERE items.id = ? AND c.user_id = ?`,
        [id, req.user!.id]
      )
      const affected = (result as { affectedRows: number }).affectedRows
      if (affected === 0) {
        res.status(404).json({ message: '收藏不存在或无权限' })
        return
      }
      res.json({ message: '已删除' })
    } catch (e) {
      console.error(e)
      res.status(500).json({ message: '删除收藏失败' })
    }
  }
)
