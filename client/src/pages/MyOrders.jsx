import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api, { errorMessage } from '../api/client'
import Loader from '../components/Loader'
import Message from '../components/Message'
import OrderCard from '../components/OrderCard'

export default function MyOrders() {
  const [params] = useSearchParams()
  const placed = params.get('placed')
  const [orders, setOrders] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get('/orders/mine')
      .then((res) => setOrders(res.data))
      .catch((err) => setError(errorMessage(err)))
  }, [])

  return (
    <div className="container narrow-wide">
      <h1>My orders</h1>
      {placed && <Message type="success">Thanks! Your order was placed successfully.</Message>}
      <Message>{error}</Message>
      {!orders && !error && <Loader />}
      {orders?.length === 0 && (
        <p className="muted">
          You haven&apos;t placed any orders yet. <Link to="/">Start shopping</Link>
        </p>
      )}
      {orders?.map((o) => (
        <OrderCard key={o._id} order={o} highlight={o._id === placed} />
      ))}
    </div>
  )
}
