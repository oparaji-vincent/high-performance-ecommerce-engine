import { useState, useEffect } from 'react'
import './App.css'
import ProductList from './pages/ProductList'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'

function App() {
  const [currentPage, setCurrentPage] = useState('products')
  const [cart, setCart] = useState([])
  const [user, setUser] = useState(null)

  useEffect(() => {
    // Initialize user (in production, this would be from auth)
    setUser({ id: 1, name: 'Customer', email: 'customer@example.com' })
  }, [])

  const addToCart = (product) => {
    const existingItem = cart.find(item => item.id === product.id)
    if (existingItem) {
      setCart(cart.map(item =>
        item.id === product.id
          ? { ...item, quantity: item.quantity + 1 }
          : item
      ))
    } else {
      setCart([...cart, { ...product, quantity: 1 }])
    }
  }

  const removeFromCart = (productId) => {
    setCart(cart.filter(item => item.id !== productId))
  }

  const updateQuantity = (productId, quantity) => {
    if (quantity <= 0) {
      removeFromCart(productId)
    } else {
      setCart(cart.map(item =>
        item.id === productId
          ? { ...item, quantity }
          : item
      ))
    }
  }

  return (
    <div className="App">
      <nav className="navbar">
        <div className="nav-container">
          <h1 className="logo">🛍️ E-Commerce Engine</h1>
          <div className="nav-links">
            <button
              className={`nav-btn ${currentPage === 'products' ? 'active' : ''}`}
              onClick={() => setCurrentPage('products')}
            >
              Products
            </button>
            <button
              className={`nav-btn ${currentPage === 'cart' ? 'active' : ''}`}
              onClick={() => setCurrentPage('cart')}
            >
              Cart ({cart.length})
            </button>
          </div>
        </div>
      </nav>

      <main className="main-content">
        {currentPage === 'products' && (
          <ProductList onAddToCart={addToCart} />
        )}
        {currentPage === 'cart' && (
          <Cart
            items={cart}
            onUpdateQuantity={updateQuantity}
            onRemove={removeFromCart}
            onCheckout={() => setCurrentPage('checkout')}
          />
        )}
        {currentPage === 'checkout' && (
          <Checkout
            items={cart}
            user={user}
            onBack={() => setCurrentPage('cart')}
            onSuccess={() => {
              setCart([])
              setCurrentPage('products')
            }}
          />
        )}
      </main>

      <footer className="footer">
        <p>&copy; 2024 E-Commerce Engine by Vincent Akachukwu Oparaji. All rights reserved.</p>
      </footer>
    </div>
  )
}

export default App
