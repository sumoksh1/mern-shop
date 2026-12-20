import { formatDate, formatPrice } from '../utils'

export default function OrderCard({ order, highlight, children }) {
  return (
    <article className={`card order ${highlight ? 'highlight' : ''}`}>
      <header className="order-head">
        <div>
          <strong>Order #{order._id.slice(-6).toUpperCase()}</strong>
          <span className="muted small"> · {formatDate(order.createdAt)}</span>
          {order.user?.email && <div className="muted small">{order.user.name} ({order.user.email})</div>}
        </div>
        <span className={`status status-${order.status}`}>{order.status}</span>
      </header>
      <ul className="order-items">
        {order.items.map((i) => (
          <li key={i.product}>
            <span>{i.name} × {i.qty}</span>
            <span>{formatPrice(i.price * i.qty)}</span>
          </li>
        ))}
      </ul>
      <footer className="order-foot">
        <span className="muted small">
          Ship to: {order.shippingAddress.address}, {order.shippingAddress.city} {order.shippingAddress.postalCode}, {order.shippingAddress.country}
        </span>
        <strong>{formatPrice(order.totalPrice)}</strong>
      </footer>
      {children}
    </article>
  )
}
