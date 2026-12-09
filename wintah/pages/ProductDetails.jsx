import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import axios from 'axios'

export default function ProductDetails() {
  const { id } = useParams()
  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    axios
      .get(`https://fakestoreapi.com/products/${id}`)
      .then((response) => {
        if (!active) return
        setProduct(response.data || null)
        setError('')
      })
      .catch(() => {
        if (active) setError('Could not load product details.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [id])

  return (
    <section className="products-page">
      <Link className="back-link" to="/products">
        ← Back to products
      </Link>

      {loading && (
        <p className="task-empty" role="status">
          Loading product details...
        </p>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {!loading && !error && product && (
        <article className="product-detail-card">
          <div className="product-detail-media">
            <img src={product.image} alt={product.title} />
          </div>
          <div className="product-detail-info">
            <p className="eyebrow">
              <span /> {product.category || 'Product'}
            </p>
            <h1>{product.title}</h1>
            <p className="product-detail-price">${Number(product.price || 0).toFixed(2)}</p>
            <p className="product-detail-desc">{product.description}</p>
          </div>
        </article>
      )}
    </section>
  )
}
