import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Minus, Plus, RotateCcw, ShieldCheck, ShoppingBag, Star, Truck, X } from 'lucide-react'
import { useDialog } from '../hooks/useDialog'
import { formatPrice, formatSales, normalizeSpecs } from '../lib/format'

export function ProductModal({ product, categories, imageUrl, onClose, onAddToCart }) {
  const [quantity, setQuantity] = useState(1)
  const open = Boolean(product)
  useDialog(open, onClose)

  useEffect(() => {
    if (product) setQuantity(1)
  }, [product])

  if (!product) return null

  const categoryName =
    categories.find((category) => category.slug === product.category_slug)?.name || '营地装备'
  const specs = normalizeSpecs(product.specs)
  const price = Number(product.price)
  const originalPrice = Number(product.original_price)
  const stock = Number(product.stock) || 0

  return createPortal(
    <div
      className="modal-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="product-modal" role="dialog" aria-modal="true" aria-labelledby="product-modal-title">
        <button type="button" className="modal-close light" aria-label="关闭商品详情" onClick={onClose}>
          <X size={20} />
        </button>

        <div className="product-modal-media">
          <img src={imageUrl || product.image_url} alt={product.name} draggable="false" />
          {product.badge && <span className="product-modal-badge">{product.badge}</span>}
          <span className="product-modal-caption">SHANYE SELECTED · 实地实测装备</span>
        </div>

        <div className="product-modal-content">
          <p className="product-modal-cat">
            {categoryName}
            <i aria-hidden="true">/</i>
            {product.subtitle}
          </p>
          <h2 id="product-modal-title">{product.name}</h2>

          <div className="product-modal-rating">
            <span className="stars" aria-label={`评分 ${Number(product.rating).toFixed(1)}`}>
              <Star size={15} fill="currentColor" aria-hidden="true" />
              {Number(product.rating).toFixed(1)}
            </span>
            <span>已售 {formatSales(product.sales)} 件</span>
            <span className="in-stock">
              <i aria-hidden="true" />
              {stock > 0 ? `现货 · 库存 ${stock} 件` : '暂时缺货'}
            </span>
          </div>

          <div className="product-modal-price">
            <span className="price-now">
              <small>¥</small>
              {formatPrice(price)}
            </span>
            {originalPrice > price && (
              <span className="price-was">¥{formatPrice(originalPrice)}</span>
            )}
            {originalPrice > price && (
              <span className="price-off">立省 ¥{formatPrice(originalPrice - price)}</span>
            )}
          </div>

          <p className="product-modal-desc">{product.description}</p>

          {specs.length > 0 && (
            <dl className="product-specs">
              {specs.map((spec) => (
                <div key={spec.label}>
                  <dt>{spec.label}</dt>
                  <dd>{spec.value}</dd>
                </div>
              ))}
            </dl>
          )}

          <div className="product-modal-buy">
            <div className="qty-stepper" aria-label="购买数量">
              <button
                type="button"
                aria-label="减少数量"
                disabled={quantity <= 1}
                onClick={() => setQuantity((value) => Math.max(1, value - 1))}
              >
                <Minus size={16} />
              </button>
              <span aria-live="polite">{quantity}</span>
              <button
                type="button"
                aria-label="增加数量"
                disabled={quantity >= Math.min(99, stock)}
                onClick={() => setQuantity((value) => Math.min(99, stock, value + 1))}
              >
                <Plus size={16} />
              </button>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-lg product-add-btn"
              disabled={stock <= 0}
              onClick={() => {
                onAddToCart(product, quantity)
                onClose()
              }}
            >
              <ShoppingBag size={18} aria-hidden="true" />
              {stock > 0 ? '加入购物袋' : '暂时缺货'}
            </button>
          </div>

          <div className="product-modal-services">
            <span>
              <ShieldCheck size={15} aria-hidden="true" /> 正品保障
            </span>
            <span>
              <Truck size={15} aria-hidden="true" /> 满 ¥399 包邮
            </span>
            <span>
              <RotateCcw size={15} aria-hidden="true" /> 30 天无忧退换
            </span>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
