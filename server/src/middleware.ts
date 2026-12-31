import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'

export interface AuthUser {
  id: number
  username: string
}

// Attach req.user when a valid Bearer token is present.
export function authMiddleware(
  req: Request & { user?: AuthUser },
  res: Response,
  next: NextFunction
) {
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ message: '未登录' })
    return
  }
  const token = header.slice(7)
  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET ?? ''
    ) as AuthUser
    req.user = decoded
    next()
  } catch {
    res.status(401).json({ message: '登录已失效，请重新登录' })
  }
}
