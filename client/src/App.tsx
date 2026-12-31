import { useState, useEffect, useCallback } from 'react'
import { api } from './api'
import type { Category, FavoriteItem, ItemInput, User } from './types'
import './app.css'

type FormState = Omit<ItemInput, 'date'> & { date?: string }

const emptyForm: FormState = {
  category_id: 0,
  title: '',
  author: '',
  rating: null,
  status: 'want',
  date: '',
  note: '',
  cover_url: '',
}

const STATUS_LABELS: Record<string, string> = {
  want: '想看/想读',
  in_progress: '进行中',
  done: '已完成',
}

export default function App() {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const raw = localStorage.getItem('user')
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  })

  const [categories, setCategories] = useState<Category[]>([])
  const [items, setItems] = useState<FavoriteItem[]>([])
  const [activeCat, setActiveCat] = useState<number | null>(null)

  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [editingId, setEditingId] = useState<number | null>(null)

  const [newCat, setNewCat] = useState('')
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login')
  const [auth, setAuth] = useState({ username: '', password: '' })
  const [error, setError] = useState('')

  const loadCategories = useCallback(async () => {
    try {
      const cats = await api.listCategories()
      setCategories(cats)
      if (cats.length > 0) {
        setActiveCat(cats[0].id)
      }
    } catch {
      setError('加载分类失败')
    }
  }, [])

  useEffect(() => {
    if (!user) return
    loadCategories()
  }, [user, loadCategories])

  useEffect(() => {
    if (!user) return
    api
      .listItems(activeCat ?? undefined)
      .then(setItems)
      .catch(() => setError('加载收藏失败'))
  }, [user, activeCat])

  // ---- auth ----
  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    try {
      const res =
        authTab === 'login'
          ? await api.login(auth.username, auth.password)
          : await api.register(auth.username, auth.password)
      localStorage.setItem('token', res.token)
      localStorage.setItem('user', JSON.stringify(res.user))
      setUser(res.user)
    } catch (e: unknown) {
      const msg =
        e instanceof Error
          ? (e as { response?: { data?: { message?: string } } }).response?.data?.message ?? e.message
          : '登录失败'
      setError(msg)
    }
  }

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setUser(null)
    setItems([])
    setCategories([])
  }

  // ---- category ----
  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newCat.trim()) return
    try {
      const cat = await api.createCategory(newCat.trim())
      setNewCat('')
      await loadCategories()
      setActiveCat(cat.id)
    } catch {
      setError('添加分类失败')
    }
  }

  const handleDeleteCategory = async (id: number) => {
    if (!confirm('删除该分类及其收藏？')) return
    try {
      await api.deleteCategory(id)
      await loadCategories()
      setItems([])
    } catch {
      setError('删除分类失败')
    }
  }

  // ---- item form ----
  const openAdd = () => {
    setForm({ ...emptyForm, category_id: activeCat ?? 0 })
    setEditingId(null)
    setShowForm(true)
    setError('')
  }

  const openEdit = (item: FavoriteItem) => {
    setForm({
      category_id: item.category_id,
      title: item.title,
      author: item.author ?? '',
      rating: item.rating,
      status: item.status,
      date: item.date ?? '',
      note: item.note ?? '',
      cover_url: item.cover_url ?? '',
    })
    setEditingId(item.id)
    setShowForm(true)
    setError('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.title.trim()) {
      setError('请填写名称')
      return
    }
    const payload: ItemInput = {
      category_id: form.category_id,
      title: form.title.trim(),
      author: form.author?.trim() || undefined,
      rating: form.rating ? Number(form.rating) : null,
      status: form.status,
      date: form.date || undefined,
      note: form.note?.trim() || undefined,
      cover_url: form.cover_url?.trim() || undefined,
    }
    try {
      if (editingId) {
        await api.updateItem(editingId, payload)
      } else {
        await api.createItem(payload)
      }
      setShowForm(false)
      const reloaded = await api.listItems(activeCat ?? undefined)
      setItems(reloaded)
    } catch (e: unknown) {
      setError(
        e instanceof Error
          ? (e as { response?: { data?: { message?: string } } }).response?.data?.message ?? e.message
          : '保存失败'
      )
    }
  }

  const handleDeleteItem = async (id: number) => {
    if (!confirm('确定删除？')) return
    try {
      await api.deleteItem(id)
      setItems((prev) => prev.filter((i) => i.id !== id))
    } catch {
      setError('删除失败')
    }
  }

  // ---- no auth: show login/register ----
  if (!user) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <h1>📚 我的收藏</h1>
          <div className="auth-tabs">
            <button
              className={authTab === 'login' ? 'tab active' : 'tab'}
              onClick={() => setAuthTab('login')}
              type="button"
            >
              登录
            </button>
            <button
              className={authTab === 'register' ? 'tab active' : 'tab'}
              onClick={() => setAuthTab('register')}
              type="button"
            >
              注册
            </button>
          </div>
          <form onSubmit={handleAuth} className="auth-form">
            <input
              value={auth.username}
              onChange={(e) => setAuth({ ...auth, username: e.target.value })}
              placeholder="用户名"
              required
            />
            <input
              type="password"
              value={auth.password}
              onChange={(e) => setAuth({ ...auth, password: e.target.value })}
              placeholder="密码（至少 6 位）"
              required
            />
            {error && <div className="error">{error}</div>}
            <button type="submit" className="primary-btn">
              {authTab === 'login' ? '登录' : '注册'}
            </button>
          </form>
        </div>
      </div>
    )
  }

  // ---- main app ----
  return (
    <div className="app">
      <header className="app-header">
        <h1>📚 我的收藏</h1>
        <div className="header-right">
          <span className="username">{user.username}</span>
          <button onClick={logout} className="ghost-btn">
            退出
          </button>
        </div>
      </header>

      <main className="app-main">
        <aside className="sidebar">
          <h3>分类</h3>
          <div className="cat-list">
            <button
              className={activeCat === null ? 'cat-item active' : 'cat-item'}
              onClick={() => setActiveCat(null)}
              type="button"
            >
              全部
            </button>
            {categories.map((c) => (
              <div key={c.id} className="cat-row">
                <button
                  className={activeCat === c.id ? 'cat-item active' : 'cat-item'}
                  onClick={() => setActiveCat(c.id)}
                  type="button"
                >
                  {c.name}
                </button>
                <button
                  onClick={() => handleDeleteCategory(c.id)}
                  className="del-btn"
                  title="删除分类"
                  type="button"
                >
                  ×
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddCategory} className="add-cat-form">
            <input
              value={newCat}
              onChange={(e) => setNewCat(e.target.value)}
              placeholder="新分类名称"
            />
            <button type="submit" className="ghost-btn">
              添加
            </button>
          </form>
        </aside>

        <section className="content">
          <div className="content-header">
            <h2>
              {activeCat === null
                ? '全部收藏'
                : categories.find((c) => c.id === activeCat)?.name ?? ''}
            </h2>
            <button onClick={openAdd} className="primary-btn">
              + 添加收藏
            </button>
          </div>

          {error && <div className="error banner">{error}</div>}

          {items.length === 0 ? (
            <div className="empty">暂无收藏，点击「添加收藏」开始记录吧</div>
          ) : (
            <div className="grid">
              {items.map((item) => {
                const cat = categories.find((c) => c.id === item.category_id)
                const stars = Math.round(item.rating ?? 0)
                return (
                  <div key={item.id} className="card">
                    {item.cover_url ? (
                      <img className="cover" src={item.cover_url} alt={item.title} />
                    ) : (
                      <div className="cover placeholder" />
                    )}
                    <div className="card-body">
                      <div className="card-top">
                        <h4 className="card-title">{item.title}</h4>
                        {cat && <span className="badge">{cat.name}</span>}
                      </div>
                      {item.author && <div className="meta">作者/导演：{item.author}</div>}
                      {item.date && <div className="meta">日期：{item.date}</div>}
                      {item.rating != null && (
                        <div className="rating">
                          {'★'.repeat(stars)}
                          {'☆'.repeat(5 - stars)}{' '}
                          <span className="rating-num">{item.rating}</span>
                        </div>
                      )}
                      <div className="status">
                        <span className={`status-pill ${item.status}`}>
                          {STATUS_LABELS[item.status] ?? item.status}
                        </span>
                      </div>
                      {item.note && <div className="note">{item.note}</div>}
                      <div className="card-actions">
                        <button onClick={() => openEdit(item)} className="ghost-btn sm">
                          编辑
                        </button>
                        <button onClick={() => handleDeleteItem(item.id)} className="danger-btn sm">
                          删除
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </main>

      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>{editingId ? '编辑收藏' : '添加收藏'}</h3>
            <form onSubmit={handleSubmit}>
              <label>
                分类
                <select
                  value={form.category_id}
                  onChange={(e) => setForm({ ...form, category_id: Number(e.target.value) })}
                  required
                >
                  <option value={0} disabled>
                    请选择
                  </option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                名称 *
                <input
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                />
              </label>

              <label>
                作者 / 导演
                <input
                  value={form.author ?? ''}
                  onChange={(e) => setForm({ ...form, author: e.target.value })}
                />
              </label>

              <div className="row">
                <label>
                  评分（0-5）
                  <input
                    type="number"
                    min={0}
                    max={5}
                    step={0.5}
                    value={form.rating ?? ''}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        rating: e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                  />
                </label>
                <label>
                  状态
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as FavoriteItem['status'] })}
                  >
                    <option value="want">想看/想读</option>
                    <option value="in_progress">进行中</option>
                    <option value="done">已完成</option>
                  </select>
                </label>
              </div>

              <label>
                日期
                <input
                  type="date"
                  value={form.date ?? ''}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                />
              </label>

              <label>
                封面 URL
                <input
                  value={form.cover_url ?? ''}
                  onChange={(e) => setForm({ ...form, cover_url: e.target.value })}
                  placeholder="https://..."
                />
              </label>

              <label>
                短评 / 笔记
                <textarea
                  value={form.note ?? ''}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                  rows={3}
                />
              </label>

              <div className="modal-actions">
                <button type="button" onClick={() => setShowForm(false)} className="ghost-btn">
                  取消
                </button>
                <button type="submit" className="primary-btn">
                  保存
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
