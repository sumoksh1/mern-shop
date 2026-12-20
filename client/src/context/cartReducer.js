export const CART_KEY = 'shop_cart'

export function loadCart() {
  try {
    const items = JSON.parse(localStorage.getItem(CART_KEY))
    return Array.isArray(items) ? items : []
  } catch {
    return []
  }
}

export function cartReducer(state, action) {
  switch (action.type) {
    case 'add': {
      const { product, qty = 1 } = action
      const max = product.countInStock
      const existing = state.find((i) => i._id === product._id)
      if (existing) {
        return state.map((i) =>
          i._id === product._id ? { ...i, qty: Math.min(i.qty + qty, max), countInStock: max } : i
        )
      }
      return [
        ...state,
        {
          _id: product._id,
          name: product.name,
          price: product.price,
          image: product.image,
          countInStock: max,
          qty: Math.min(qty, max),
        },
      ]
    }
    case 'setQty':
      return state.map((i) =>
        i._id === action.id ? { ...i, qty: Math.max(1, Math.min(action.qty, i.countInStock)) } : i
      )
    case 'remove':
      return state.filter((i) => i._id !== action.id)
    case 'clear':
      return []
    default:
      return state
  }
}

export const cartCount = (items) => items.reduce((s, i) => s + i.qty, 0)
export const cartTotal = (items) => Math.round(items.reduce((s, i) => s + i.price * i.qty, 0) * 100) / 100
