import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import api, { errorMessage } from '../api/client'
import { useCart } from '../context/CartContext'
import Loader from '../components/Loader'
import Message from '../components/Message'
import { formatPrice } from '../utils'

export default function ProductDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { add } = useCart()
  const [product, setProduct] = useState(null)
  const [error, setError] = useState('')
  const [qty, setQty] = useState(1)

  useEffect(() => {
    api
      .get(`/products/${id}`)
      .then((res) => setProduct(res.data))
      .catch((err) => setError(errorMessage(err)))
  }, [id])

  if (error) return <div className="container"><Message>{error}</Message><Link to="/">← Back to shop</Link></div>
  if (!product) return <Loader />

  const out = product.countInStock <= 0
  return (
    <div className="container">
      <Link to="/" className="back">← Back to shop</Link>
      <div className="detail">
        <div className="detail-img">
          {product.image ? <img src={product.image} alt={product.name} /> : <div className="img-placeholder" />}
        </div>
        <div className="detail-info">
          <span className="tag">{product.category}</span>
          <h1>{product.name}</h1>
          <p className="price">{formatPrice(product.price)}</p>
          <p>{product.description}</p>
          <p className={out ? 'stock out' : 'stock'}>{out ? 'Out of stock' : `${product.countInStock} in stock`}</p>
          {!out && (
            <div className="buy-row">
              <label>
                Qty{' '}
                <select value={qty} onChange={(e) => setQty(Number(e.target.value))}>
                  {Array.from({ length: Math.min(product.countInStock, 10) }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </label>
              <button
                className="btn btn-primary"
                onClick={() => {
                  add(product, qty)
                  navigate('/cart')
                }}
              >
                Add to cart
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
