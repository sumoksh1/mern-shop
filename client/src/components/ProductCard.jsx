import { Link } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { formatPrice } from '../utils'

export default function ProductCard({ product }) {
  const { add } = useCart()
  const out = product.countInStock <= 0
  return (
    <article className="card product-card">
      <Link to={`/product/${product._id}`} className="product-img">
        {product.image ? <img src={product.image} alt={product.name} loading="lazy" /> : <div className="img-placeholder" />}
      </Link>
      <div className="product-body">
        <span className="tag">{product.category}</span>
        <Link to={`/product/${product._id}`} className="product-name">{product.name}</Link>
        <div className="product-footer">
          <strong>{formatPrice(product.price)}</strong>
          <button className="btn btn-primary btn-sm" disabled={out} onClick={() => add(product, 1)}>
            {out ? 'Sold out' : 'Add to cart'}
          </button>
        </div>
      </div>
    </article>
  )
}
