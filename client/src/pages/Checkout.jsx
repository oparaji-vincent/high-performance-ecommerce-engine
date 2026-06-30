import { useState } from 'react'
import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

export default function Checkout({ items, user, onBack, onSuccess }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [formData, setFormData] = useState({
    cardNumber: '',
    cardExpiry: '',
    cardCVC: '',
    billingName: '',
    billingEmail: '',
    billingAddress: '',
  })

  const total = items.reduce((sum, item) => sum + (item.price * item.quantity), 0)
  const taxAmount = total * 0.1
  const finalTotal = total + taxAmount

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      // Create order
      const orderResponse = await axios.post(`${API_URL}/orders`, {
        user_id: user.id,
        items: items.map(item => ({
          product_id: item.id,
          quantity: item.quantity,
        })),
      })

      const orderId = orderResponse.data.order.id

      // Create payment intent
      const paymentResponse = await axios.post(`${API_URL}/payments/create-intent`, {
        order_id: orderId,
        amount: finalTotal,
        currency: 'usd',
      })

      // In a real app, you would use Stripe.js here
      // For now, we'll simulate payment confirmation
      await new Promise(resolve => setTimeout(resolve, 1000))

      // Confirm payment
      await axios.post(`${API_URL}/payments/confirm`, {
        payment_intent_id: paymentResponse.data.paymentIntentId,
        order_id: orderId,
      })

      alert('✅ Order placed successfully!')
      onSuccess()
    } catch (err) {
      setError(err.response?.data?.error || 'Payment failed. Please try again.')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="checkout-page">
      <button className="back-btn" onClick={onBack}>← Back to Cart</button>

      <div className="checkout-container">
        <div className="checkout-form">
          <h2>Checkout</h2>

          {error && <div className="error-message">{error}</div>}

          <form onSubmit={handleSubmit}>
            <fieldset>
              <legend>Billing Information</legend>
              <input
                type="text"
                name="billingName"
                placeholder="Full Name"
                value={formData.billingName}
                onChange={handleInputChange}
                required
              />
              <input
                type="email"
                name="billingEmail"
                placeholder="Email"
                value={formData.billingEmail}
                onChange={handleInputChange}
                required
              />
              <input
                type="text"
                name="billingAddress"
                placeholder="Address"
                value={formData.billingAddress}
                onChange={handleInputChange}
                required
              />
            </fieldset>

            <fieldset>
              <legend>Payment Information</legend>
              <input
                type="text"
                name="cardNumber"
                placeholder="Card Number"
                value={formData.cardNumber}
                onChange={handleInputChange}
                required
              />
              <div className="card-row">
                <input
                  type="text"
                  name="cardExpiry"
                  placeholder="MM/YY"
                  value={formData.cardExpiry}
                  onChange={handleInputChange}
                  required
                />
                <input
                  type="text"
                  name="cardCVC"
                  placeholder="CVC"
                  value={formData.cardCVC}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </fieldset>

            <button
              type="submit"
              className="submit-btn"
              disabled={loading}
            >
              {loading ? 'Processing...' : `Pay $${finalTotal.toFixed(2)}`}
            </button>
          </form>
        </div>

        <div className="order-summary">
          <h3>Order Summary</h3>
          {items.map(item => (
            <div key={item.id} className="summary-item">
              <span>{item.name} x {item.quantity}</span>
              <span>${(item.price * item.quantity).toFixed(2)}</span>
            </div>
          ))}
          <div className="summary-divider"></div>
          <div className="summary-row">
            <span>Subtotal:</span>
            <span>${total.toFixed(2)}</span>
          </div>
          <div className="summary-row">
            <span>Tax (10%):</span>
            <span>${taxAmount.toFixed(2)}</span>
          </div>
          <div className="summary-row total">
            <span>Total:</span>
            <span>${finalTotal.toFixed(2)}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
