import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { vi } from 'vitest'
import { AuthProvider } from '../context/AuthContext'
import { CartProvider, useCart } from '../context/CartContext'
import ProductCard from '../components/ProductCard'
import AuthForm from '../pages/AuthForm'
import api from '../api/client'

vi.mock('../api/client', async (orig) => {
  const mod = await orig()
  return { ...mod, default: { get: vi.fn(), post: vi.fn() } }
})

function CartCount() {
  return <span data-testid="count">{useCart().count}</span>
}

describe('ProductCard', () => {
  it('adds the product to the cart', async () => {
    const product = { _id: 'p1', name: 'Desk Lamp', price: 34.99, category: 'Home', countInStock: 2, image: '' }
    render(
      <MemoryRouter>
        <CartProvider>
          <ProductCard product={product} />
          <CartCount />
        </CartProvider>
      </MemoryRouter>
    )
    expect(screen.getByText('Desk Lamp')).toBeInTheDocument()
    expect(screen.getByText('$34.99')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Add to cart' }))
    expect(screen.getByTestId('count')).toHaveTextContent('1')
  })

  it('disables the button when sold out', () => {
    render(
      <MemoryRouter>
        <CartProvider>
          <ProductCard product={{ _id: 'p2', name: 'Pot', price: 5, category: 'Home', countInStock: 0 }} />
        </CartProvider>
      </MemoryRouter>
    )
    expect(screen.getByRole('button', { name: 'Sold out' })).toBeDisabled()
  })
})

describe('AuthForm', () => {
  function renderLogin() {
    render(
      <MemoryRouter initialEntries={['/login?redirect=/orders']}>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<AuthForm mode="login" />} />
            <Route path="/orders" element={<p>Orders page</p>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    )
  }

  it('logs in, stores the token and redirects', async () => {
    api.post.mockResolvedValueOnce({ data: { token: 'tok', user: { name: 'Al', email: 'al@x.com', isAdmin: false } } })
    renderLogin()
    await userEvent.type(screen.getByLabelText('Email'), 'al@x.com')
    await userEvent.type(screen.getByLabelText('Password'), 'secret123')
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
    expect(api.post).toHaveBeenCalledWith('/auth/login', { email: 'al@x.com', password: 'secret123' })
    expect(await screen.findByText('Orders page')).toBeInTheDocument()
    expect(localStorage.getItem('shop_token')).toBe('tok')
  })

  it('shows the server error message', async () => {
    api.post.mockRejectedValueOnce({ response: { data: { message: 'Invalid email or password' } } })
    renderLogin()
    await userEvent.type(screen.getByLabelText('Email'), 'al@x.com')
    await userEvent.type(screen.getByLabelText('Password'), 'wrong')
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password')
  })
})
