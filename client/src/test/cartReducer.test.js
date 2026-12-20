import { cartCount, cartReducer, cartTotal, loadCart } from '../context/cartReducer'

const mug = { _id: 'a', name: 'Mug', price: 12.5, image: '', countInStock: 3 }
const pen = { _id: 'b', name: 'Pen', price: 1.25, image: '', countInStock: 10 }

describe('cartReducer', () => {
  it('adds new items and merges quantities for existing ones', () => {
    let s = cartReducer([], { type: 'add', product: mug, qty: 1 })
    s = cartReducer(s, { type: 'add', product: mug, qty: 1 })
    s = cartReducer(s, { type: 'add', product: pen, qty: 4 })
    expect(s).toHaveLength(2)
    expect(s.find((i) => i._id === 'a').qty).toBe(2)
    expect(cartCount(s)).toBe(6)
    expect(cartTotal(s)).toBe(30)
  })

  it('never exceeds available stock', () => {
    let s = cartReducer([], { type: 'add', product: mug, qty: 5 })
    expect(s[0].qty).toBe(3)
    s = cartReducer(s, { type: 'setQty', id: 'a', qty: 99 })
    expect(s[0].qty).toBe(3)
    s = cartReducer(s, { type: 'setQty', id: 'a', qty: 0 })
    expect(s[0].qty).toBe(1)
  })

  it('removes and clears items', () => {
    let s = cartReducer([], { type: 'add', product: mug })
    s = cartReducer(s, { type: 'add', product: pen })
    s = cartReducer(s, { type: 'remove', id: 'a' })
    expect(s.map((i) => i._id)).toEqual(['b'])
    expect(cartReducer(s, { type: 'clear' })).toEqual([])
  })

  it('recovers from corrupt localStorage', () => {
    localStorage.setItem('shop_cart', '{not json')
    expect(loadCart()).toEqual([])
  })
})
