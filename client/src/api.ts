import axios from 'axios'
import type { Category, FavoriteItem, ItemInput, User } from './types'

const http = axios.create({ baseURL: '/api' })

// Attach JWT if present
http.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export const api = {
  // auth
  register: (username: string, password: string) =>
    http.post('/auth/register', { username, password }).then((r) => r.data as { token: string; user: User }),
  login: (username: string, password: string) =>
    http.post('/auth/login', { username, password }).then((r) => r.data as { token: string; user: User }),
  me: () => http.get('/auth/me').then((r) => r.data as { user: User }),

  // categories
  listCategories: () => http.get('/categories').then((r) => r.data as Category[]),
  createCategory: (name: string) => http.post('/categories', { name }).then((r) => r.data as Category),
  deleteCategory: (id: number) => http.delete(`/categories/${id}`).then((r) => r.data),

  // items
  listItems: (categoryId?: number) =>
    http.get('/items', { params: categoryId ? { category_id: categoryId } : {} }).then((r) => r.data as FavoriteItem[]),
  createItem: (data: ItemInput) => http.post('/items', data).then((r) => r.data as FavoriteItem),
  updateItem: (id: number, data: Partial<ItemInput>) => http.put(`/items/${id}`, data).then((r) => r.data as FavoriteItem),
  deleteItem: (id: number) => http.delete(`/items/${id}`).then((r) => r.data),
}

export default http
