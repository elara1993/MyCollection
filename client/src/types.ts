export interface Category {
  id: number
  name: string
}

export type ItemStatus = 'want' | 'in_progress' | 'done'

export interface FavoriteItem {
  id: number
  category_id: number
  title: string
  author: string | null
  rating: number | null
  status: ItemStatus
  date: string | null
  note: string | null
  cover_url: string | null
  created_at: string
  updated_at: string
}

export interface User {
  id: number
  username: string
}

export interface ItemInput {
  category_id: number
  title: string
  author?: string
  rating?: number | null
  status: ItemStatus
  date?: string
  note?: string
  cover_url?: string
}
