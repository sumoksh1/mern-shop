import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api, { errorMessage } from '../api/client'
import { useCart } from '../context/CartContext'
import Message from '../components/Message'
import { formatPrice } from '../utils'

export default function Checkout() {
  const { items, total, clear } = useCart()
  const navigate = useNavigate()
  const [addr, setAddr] = useState({ address: '', city: '', postalCode: '', country: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (items.length === 0) {
    return (
      <div className="container narrow center">
        <p>Your cart is empty.</p>
        <Link to="/">Back to shop</Link>
      </div>
    )
  }

  const onChange = (e) => setAddr({ ...addr, [e.target.name]: e.target.value })

  async function placeOrder(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const { data } = await api.post('/orders', {
        items: items.map((i) => ({ product: i._id, qty: i.qty })),
        shippingAddress: addr,
      })
      clear()
      navigate(`/orders?placed=${data._id}`)
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <div className="container">
      <h1>Checkout</h1>
      <div className="cart-layout">
        <form className="card form" onSubmit={placeOrder}>
          <h2>Shipping address</h2>
          <Message>{error}</Message>
          {[
            ['address', 'Address'],
            ['city', 'City'],
            ['postalCode', 'Postal code'],
            ['country', 'Country'],
          ].map(([name, label]) => (
            <label key={name}>
              {label}
              <input name={name} value={addr[name]} onChange={onChange} required />
            </label>
          ))}
          <button className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Placing order…' : `Place order · ${formatPrice(total)}`}
          </button>
          <p className="muted small">Demo store: no payment is taken.</p>
        </form>
        <aside className="card summary">
          <h2>Order summary</h2>
          {items.map((i) => (
            <div className="row" key={i._id}>
              <span>{i.name} × {i.qty}</span>
              <span>{formatPrice(i.price * i.qty)}</span>
            </div>
          ))}
          <div className="row total"><span>Total</span><span>{formatPrice(total)}</span></div>
        </aside>
      </div>
    </div>
  )
}
