import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { SectionHeading } from './SectionHeading'

export function CategorySection({ categories, loading, onSelectCategory }) {
  return (
    <section id="categories" className="section categories-section">
      <div className="container">
        <SectionHeading
          index="01"
          eyebrow="SHOP BY SCENE"
          title={
            <>
              按场景，<em>选装备</em>
            </>
          }
          description="从扎营到入睡，从生火到围坐——按你在营地里的真实动线，把需要的装备一件件配齐。"
          action={
            <button type="button" className="text-link" onClick={() => onSelectCategory('all')}>
              查看全部装备 <ArrowRight size={16} aria-hidden="true" />
            </button>
          }
        />

        <div className="category-grid">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => (
                <div className="category-card category-skeleton" key={i} aria-hidden="true">
                  <span className="skeleton skeleton-pill" />
                  <span className="skeleton skeleton-title sm" />
                  <span className="skeleton skeleton-text short" />
                </div>
              ))
            : categories.map((category, i) => (
                <button
                  key={category.id}
                  type="button"
                  className="category-card"
                  style={{ '--cat-accent': category.accent || '#E8DFCF' }}
                  aria-label={`按场景选购：${category.name}，${category.tagline}`}
                  onClick={() => onSelectCategory(category.slug)}
                >
                  <span className="category-index">0{i + 1}</span>
                  <img
                    src={category.cover_url}
                    alt=""
                    className="category-img"
                    loading="lazy"
                    draggable="false"
                  />
                  <span className="category-info">
                    <span className="category-name">{category.name}</span>
                    <span className="category-tagline">{category.tagline}</span>
                    <span className="category-arrow" aria-hidden="true">
                      <ArrowUpRight size={18} />
                    </span>
                  </span>
                </button>
              ))}
        </div>
      </div>
    </section>
  )
}
