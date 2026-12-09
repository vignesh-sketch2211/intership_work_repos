import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'

const productsUrl = 'https://fakestoreapi.com/products'

export default function Products() {
  const [products, setProducts] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    axios
      .get(productsUrl)
      .then((response) => {
        if (!active) return
        setProducts(Array.isArray(response.data) ? response.data : [])
      })
      .catch((requestError) => {
        console.error('Failed to load products:', requestError)
        if (active) setError('Could not load products.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  return (
    <section className="products-page">
      <div className="inner-hero">
        <p className="eyebrow">
          <span /> Catalog
        </p>
        <h1>
          Curated <em>products.</em>
        </h1>
      </div>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {loading && (
        <p className="task-empty" role="status">
          Loading products...
        </p>
      )}
      {!loading && !error && products.length === 0 && (
        <p className="task-empty">No products found.</p>
      )}

      <ul className="products-list">
        {products.map((product) => (
          <li className="product-item" key={product.id}>
            <Link to={`/products/${product.id}`}>
              <img src={product.image} alt={product.title} />
              <h2>{product.title}</h2>
            </Link>
            <strong>${Number(product.price).toFixed(2)}</strong>
          </li>
        ))}
      </ul>
    </section>
  )
}
