import { useCallback, useEffect, useState } from 'react'
import api, { errorMessage } from '../../api/client'
import Loader from '../../components/Loader'
import Message from '../../components/Message'
import { formatPrice } from '../../utils'
import AdminNav from './AdminNav'

const EMPTY = { name: '', description: '', price: '', image: '', category: '', countInStock: '' }

export default function AdminProducts() {
  const [products, setProducts] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [editingId, setEditingId] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => {
    api
      .get('/products', { params: { limit: 50 } })
      .then((res) => setProducts(res.data.products))
      .catch((err) => setError(errorMessage(err)))
  }, [])

  useEffect(load, [load])

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  function startEdit(p) {
    setEditingId(p._id)
    setForm({
      name: p.name,
      description: p.description,
      price: String(p.price),
      image: p.image,
      category: p.category,
      countInStock: String(p.countInStock),
    })
    setNotice('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function reset() {
    setEditingId(null)
    setForm(EMPTY)
  }

  async function onSubmit(e) {
    e.preventDefault()
    setError('')
    setNotice('')
    setBusy(true)
    const body = {
      ...form,
      price: Number(form.price),
      countInStock: Number(form.countInStock) || 0,
      category: form.category || 'General',
    }
    try {
      if (editingId) await api.put(`/products/${editingId}`, body)
      else await api.post('/products', body)
      setNotice(editingId ? 'Product updated.' : 'Product created.')
      reset()
      load()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  async function onDelete(p) {
    if (!window.confirm(`Delete "${p.name}"?`)) return
    setError('')
    try {
      await api.delete(`/products/${p._id}`)
      if (editingId === p._id) reset()
      setNotice('Product deleted.')
      load()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <div className="container">
      <h1>Admin dashboard</h1>
      <AdminNav />
      <Message>{error}</Message>
      <Message type="success">{notice}</Message>

      <form className="card form admin-form" onSubmit={onSubmit}>
        <h2>{editingId ? 'Edit product' : 'Add product'}</h2>
        <div className="form-grid">
          <label>Name<input name="name" value={form.name} onChange={onChange} required /></label>
          <label>Category<input name="category" value={form.category} onChange={onChange} placeholder="General" /></label>
          <label>Price (USD)<input name="price" type="number" min="0" step="0.01" value={form.price} onChange={onChange} required /></label>
          <label>Stock<input name="countInStock" type="number" min="0" step="1" value={form.countInStock} onChange={onChange} /></label>
          <label className="span-2">Image URL<input name="image" value={form.image} onChange={onChange} placeholder="https://… or /products/name.svg" /></label>
          <label className="span-2">Description<textarea name="description" rows="3" value={form.description} onChange={onChange} /></label>
        </div>
        <div className="form-actions">
          <button className="btn btn-primary" disabled={busy}>{editingId ? 'Save changes' : 'Add product'}</button>
          {editingId && <button type="button" className="btn btn-ghost" onClick={reset}>Cancel</button>}
        </div>
      </form>

      {!products && !error && <Loader />}
      {products && (
        <div className="table-wrap card">
          <table>
            <thead>
              <tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th /></tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p._id}>
                  <td>{p.name}</td>
                  <td>{p.category}</td>
                  <td>{formatPrice(p.price)}</td>
                  <td className={p.countInStock === 0 ? 'stock out' : ''}>{p.countInStock}</td>
                  <td className="actions">
                    <button className="btn btn-ghost btn-sm" onClick={() => startEdit(p)}>Edit</button>
                    <button className="btn btn-danger btn-sm" onClick={() => onDelete(p)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
