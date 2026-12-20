import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import api, { errorMessage } from '../api/client'
import ProductCard from '../components/ProductCard'
import Loader from '../components/Loader'
import Message from '../components/Message'

export default function Home() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') || ''
  const category = params.get('category') || ''
  const page = Number(params.get('page')) || 1

  const [search, setSearch] = useState(q)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    api
      .get('/products', { params: { q: q || undefined, category: category || undefined, page } })
      .then((res) => {
        if (cancelled) return
        setData(res.data)
        setError('')
      })
      .catch((err) => !cancelled && setError(errorMessage(err)))
    return () => {
      cancelled = true
    }
  }, [q, category, page])

  const update = (next) => {
    const merged = { q, category, page: 1, ...next }
    const clean = {}
    if (merged.q) clean.q = merged.q
    if (merged.category) clean.category = merged.category
    if (merged.page > 1) clean.page = String(merged.page)
    setParams(clean)
  }

  return (
    <div className="container">
      <section className="hero">
        <h1>Everything you need, delivered.</h1>
        <p>Browse our curated catalogue of electronics, clothing, books and more.</p>
        <form
          className="search"
          role="search"
          onSubmit={(e) => {
            e.preventDefault()
            update({ q: search.trim() })
          }}
        >
          <input
            type="search"
            placeholder="Search products…"
            aria-label="Search products"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button className="btn btn-primary">Search</button>
        </form>
      </section>

      {data && (
        <div className="chips">
          <button className={`chip ${!category ? 'active' : ''}`} onClick={() => update({ category: '' })}>All</button>
          {data.categories.map((c) => (
            <button key={c} className={`chip ${category === c ? 'active' : ''}`} onClick={() => update({ category: c })}>
              {c}
            </button>
          ))}
        </div>
      )}

      <Message>{error}</Message>
      {!data && !error && <Loader />}
      {data && data.products.length === 0 && <p className="muted center">No products found.</p>}
      {data && (
        <>
          <div className="grid">
            {data.products.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
          {data.pages > 1 && (
            <div className="pagination">
              {Array.from({ length: data.pages }, (_, i) => i + 1).map((n) => (
                <button key={n} className={`chip ${n === data.page ? 'active' : ''}`} onClick={() => update({ page: n })}>
                  {n}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
