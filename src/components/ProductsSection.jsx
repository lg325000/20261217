import { useMemo, useState } from 'react'
import { ArrowRight, Heart, Plus, SearchX, Star } from 'lucide-react'
import { cn, formatPrice, formatSales } from '../lib/format'
import { SectionHeading } from './SectionHeading'

function badgeTone(badge = '') {
  if (badge.includes('TOP') || badge.includes('热卖')) return 'hot'
  if (badge.includes('直降')) return 'sale'
  if (badge.includes('新品')) return 'new'
  return 'soft'
}

export function ProductsSection({
  products,
  categories,
  loading,
  activeCategory,
  onCategoryChange,
  searchQuery,
  onClearSearch,
  imageFor,
  onOpenProduct,
  onQuickAdd,
}) {
  const [favorites, setFavorites] = useState(() => new Set())

  const categoryNameBySlug = useMemo(() => {
    const map = new Map()
    categories.forEach((category) => map.set(category.slug, category.name))
    return map
  }, [categories])

  const keyword = searchQuery.trim().toLowerCase()
  const filtered = useMemo(() => {
    return products.filter((product) => {
      const matchesCategory = activeCategory === 'all' || product.category_slug === activeCategory
      if (!matchesCategory) return false
      if (!keyword) return true
      const haystack = `${product.name} ${product.subtitle} ${product.description} ${categoryNameBySlug.get(product.category_slug) || ''}`.toLowerCase()
      return haystack.includes(keyword)
    })
  }, [products, activeCategory, keyword, categoryNameBySlug])

  const toggleFavorite = (id) => {
    setFavorites((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const activeCategoryName = categoryNameBySlug.get(activeCategory)
  const hasFilter = activeCategory !== 'all' || Boolean(keyword)

  return (
    <section id="products" className="section products-section">
      <div className="container">
        <SectionHeading
          index="02"
          eyebrow="THIS WEEK'S PICKS"
          title={
            <>
              本周<em>热销装备</em>
            </>
          }
          description="没有噱头，只有被山友反复加购的硬核好物。每周按真实销量与口碑更新，闭眼入也不容易出错。"
        />

        <div className="products-toolbar">
          <div className="filter-pills" role="group" aria-label="按分类筛选商品">
            <button
              type="button"
              className={cn('filter-pill', activeCategory === 'all' && 'is-active')}
              aria-pressed={activeCategory === 'all'}
              onClick={() => onCategoryChange('all')}
            >
              全部装备
            </button>
            {categories.map((category) => (
              <button
                key={category.slug}
                type="button"
                className={cn('filter-pill', activeCategory === category.slug && 'is-active')}
                aria-pressed={activeCategory === category.slug}
                onClick={() => onCategoryChange(category.slug)}
              >
                {category.name}
              </button>
            ))}
          </div>
          <p className="products-meta" aria-live="polite">
            {loading ? '正在整理货架…' : `共 ${filtered.length} 件装备`}
            {!loading && hasFilter && (
              <button type="button" className="products-meta-clear" onClick={onClearSearch}>
                清空筛选
              </button>
            )}
          </p>
        </div>

        {keyword && !loading && (
          <div className="search-summary">
            <span>
              搜索「<strong>{searchQuery.trim()}</strong>」
              {activeCategoryName ? ` · ${activeCategoryName}` : ''} · 找到 {filtered.length} 件装备
            </span>
            <button type="button" className="text-link small" onClick={onClearSearch}>
              清除搜索 <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        )}

        {loading ? (
          <div className="product-grid" aria-busy="true">
            {Array.from({ length: 8 }).map((_, i) => (
              <div className="product-card product-skeleton" key={i} aria-hidden="true">
                <div className="skeleton product-skeleton-media" />
                <div className="product-skeleton-lines">
                  <span className="skeleton skeleton-text short" />
                  <span className="skeleton skeleton-text" />
                  <span className="skeleton skeleton-text short" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="products-empty">
            <span className="products-empty-icon">
              <SearchX size={30} strokeWidth={1.6} aria-hidden="true" />
            </span>
            <h3>没有找到匹配的装备</h3>
            <p>换个关键词，或者看看其他分类，也许正好有你缺的那一件。</p>
            <button type="button" className="btn btn-primary" onClick={onClearSearch}>
              查看全部装备
            </button>
          </div>
        ) : (
          <div className="product-grid">
            {filtered.map((product) => {
              const isFavorite = favorites.has(product.id)
              const originalPrice = Number(product.original_price)
              const price = Number(product.price)
              return (
                <article className="product-card" key={product.id}>
                  <div className="product-media">
                    <button
                      type="button"
                      className="product-media-btn"
                      aria-label={`查看 ${product.name} 详情`}
                      onClick={() => onOpenProduct(product)}
                    >
                      <img
                        src={imageFor(product)}
                        alt={product.name}
                        loading="lazy"
                        draggable="false"
                      />
                    </button>
                    {product.badge && (
                      <span className={cn('product-badge', `tone-${badgeTone(product.badge)}`)}>
                        {product.badge}
                      </span>
                    )}
                    <button
                      type="button"
                      className={cn('product-fav', isFavorite && 'is-active')}
                      aria-label={isFavorite ? `取消收藏 ${product.name}` : `收藏 ${product.name}`}
                      aria-pressed={isFavorite}
                      onClick={() => toggleFavorite(product.id)}
                    >
                      <Heart size={17} fill={isFavorite ? 'currentColor' : 'none'} />
                    </button>
                    <button
                      type="button"
                      className="product-quick-add"
                      aria-label={`将 ${product.name} 加入购物袋`}
                      onClick={() => onQuickAdd(product)}
                    >
                      <Plus size={20} aria-hidden="true" />
                    </button>
                  </div>

                  <div className="product-body">
                    <div className="product-meta">
                      <span className="product-cat">{categoryNameBySlug.get(product.category_slug) || '营地装备'}</span>
                      <span className="product-rating">
                        <Star size={13} fill="currentColor" aria-hidden="true" />
                        {Number(product.rating).toFixed(1)}
                        <i aria-hidden="true">·</i>
                        已售 {formatSales(product.sales)}
                      </span>
                    </div>
                    <h3 className="product-name">
                      <button type="button" onClick={() => onOpenProduct(product)}>
                        {product.name}
                      </button>
                    </h3>
                    <p className="product-subtitle">{product.subtitle}</p>
                    <div className="product-price-row">
                      <span className="product-price">
                        <small>¥</small>
                        {formatPrice(price)}
                      </span>
                      {originalPrice > price && (
                        <span className="product-original">¥{formatPrice(originalPrice)}</span>
                      )}
                      {originalPrice > price && (
                        <span className="product-save">省 ¥{formatPrice(originalPrice - price)}</span>
                      )}
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
