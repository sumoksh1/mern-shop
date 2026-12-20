import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { formatPrice } from '../utils'

export default function Cart() {
  const { items, total, count, setQty, remove } = useCart()
  const navigate = useNavigate()

  if (items.length === 0) {
    return (
      <div className="container narrow center">
        <h1>Your cart is empty</h1>
        <Link to="/" className="btn btn-primary">Start shopping</Link>
      </div>
    )
  }

  return (
    <div className="container">
      <h1>Shopping cart</h1>
      <div className="cart-layout">
        <ul className="cart-list">
          {items.map((i) => (
            <li key={i._id} className="card cart-item">
              {i.image ? <img src={i.image} alt="" /> : <div className="img-placeholder" />}
              <div className="cart-item-info">
                <Link to={`/product/${i._id}`}>{i.name}</Link>
                <span className="muted">{formatPrice(i.price)} each</span>
              </div>
              <input
                type="number"
                min="1"
                max={i.countInStock}
                value={i.qty}
                aria-label={`Quantity of ${i.name}`}
                onChange={(e) => setQty(i._id, Number(e.target.value) || 1)}
              />
              <strong>{formatPrice(i.price * i.qty)}</strong>
              <button className="btn btn-ghost" onClick={() => remove(i._id)} aria-label={`Remove ${i.name}`}>✕</button>
            </li>
          ))}
        </ul>
        <aside className="card summary">
          <h2>Summary</h2>
          <div className="row"><span>Items</span><span>{count}</span></div>
          <div className="row total"><span>Total</span><span>{formatPrice(total)}</span></div>
          <button className="btn btn-primary btn-block" onClick={() => navigate('/checkout')}>Proceed to checkout</button>
        </aside>
      </div>
    </div>
  )
}
