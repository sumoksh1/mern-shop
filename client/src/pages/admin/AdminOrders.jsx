import { useEffect, useState } from 'react'
import api, { errorMessage } from '../../api/client'
import Loader from '../../components/Loader'
import Message from '../../components/Message'
import OrderCard from '../../components/OrderCard'
import AdminNav from './AdminNav'

const STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled']

export default function AdminOrders() {
  const [orders, setOrders] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get('/orders')
      .then((res) => setOrders(res.data))
      .catch((err) => setError(errorMessage(err)))
  }, [])

  async function changeStatus(order, status) {
    if (status === 'cancelled' && !window.confirm('Cancel this order and return its items to stock?')) return
    setError('')
    try {
      const { data } = await api.put(`/orders/${order._id}/status`, { status })
      setOrders((list) => list.map((o) => (o._id === data._id ? { ...data, user: o.user } : o)))
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <div className="container">
      <h1>Admin dashboard</h1>
      <AdminNav />
      <Message>{error}</Message>
      {!orders && !error && <Loader />}
      {orders?.length === 0 && <p className="muted">No orders yet.</p>}
      {orders?.map((o) => (
        <OrderCard key={o._id} order={o}>
          <div className="order-admin">
            <label>
              Status{' '}
              <select
                value={o.status}
                disabled={o.status === 'cancelled'}
                onChange={(e) => changeStatus(o, e.target.value)}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
          </div>
        </OrderCard>
      ))}
    </div>
  )
}
