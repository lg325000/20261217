import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ChevronLeft, ChevronRight, Gift } from 'lucide-react'
import { cn } from '../lib/format'

export function HeroCarousel({ banners, loading, onCta }) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const touchStart = useRef(null)

  useEffect(() => {
    if (banners.length === 0) {
      setIndex(0)
    } else if (index > banners.length - 1) {
      setIndex(0)
    }
  }, [banners, index])

  if (loading) {
    return (
      <section id="home" className="hero hero-loading" aria-busy="true" aria-label="精选活动加载中">
        <div className="container hero-loading-inner">
          <span className="skeleton skeleton-pill" />
          <span className="skeleton skeleton-title" />
          <span className="skeleton skeleton-title short" />
          <span className="skeleton skeleton-text" />
          <span className="skeleton skeleton-text short" />
          <div className="hero-loading-actions">
            <span className="skeleton skeleton-btn" />
            <span className="skeleton skeleton-btn ghost" />
          </div>
        </div>
      </section>
    )
  }

  if (!banners.length) return null

  const active = banners[Math.min(index, banners.length - 1)]
  const count = banners.length
  const goTo = (next) => setIndex((next + count) % count)
  const goPrev = () => goTo(index - 1)
  const goNext = () => goTo(index + 1)

  const handleTouchStart = (event) => {
    const touch = event.touches[0]
    touchStart.current = { x: touch.clientX, y: touch.clientY }
  }
  const handleTouchEnd = (event) => {
    if (!touchStart.current) return
    const touch = event.changedTouches[0]
    const dx = touch.clientX - touchStart.current.x
    const dy = touch.clientY - touchStart.current.y
    touchStart.current = null
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) goNext()
      else goPrev()
    }
  }

  return (
    <section
      id="home"
      className={cn('hero', paused && 'is-paused')}
      aria-roledescription="carousel"
      aria-label="山野集精选活动"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false)
      }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="hero-stage">
        {banners.map((banner, i) => (
          <div
            key={banner.id}
            className={cn('hero-slide', i === index && 'is-active')}
            aria-hidden={i !== index}
          >
            <img
              src={banner.image_url}
              alt=""
              className="hero-img"
              loading={i === 0 ? 'eager' : 'lazy'}
              fetchpriority={i === 0 ? 'high' : 'low'}
              draggable="false"
            />
          </div>
        ))}
        <div className="hero-scrim" aria-hidden="true" />
        <div className="hero-grain" aria-hidden="true" />

        <div className="container hero-content-wrap">
          <div className="hero-copy" key={active.id}>
            <p className="hero-eyebrow">
              <span className="hero-eyebrow-dot" aria-hidden="true" />
              {active.eyebrow}
            </p>
            <h1 className="hero-title">
              <span>{active.title}</span>
              <em>{active.highlight}</em>
            </h1>
            <p className="hero-subtitle">{active.subtitle}</p>
            <div className="hero-actions">
              <button type="button" className="btn btn-primary btn-lg" onClick={() => onCta(active)}>
                {active.cta_label}
                <ArrowRight size={18} aria-hidden="true" />
              </button>
              <a className="btn btn-ghost btn-lg" href="#campaign">
                <Gift size={17} aria-hidden="true" />
                查看露营节
              </a>
            </div>
          </div>
        </div>

        <div className="container hero-bottom">
          <div className="hero-tabs" role="tablist" aria-label="切换轮播内容">
            {banners.map((banner, i) => {
              const isActive = i === index
              const shortLabel = banner.eyebrow.split(' · ').pop()
              return (
                <button
                  key={banner.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`第 ${i + 1} 张：${banner.eyebrow}`}
                  className={cn('hero-tab', isActive && 'is-active')}
                  onClick={() => goTo(i)}
                >
                  <span className="hero-tab-no">0{i + 1}</span>
                  <span className="hero-tab-label">{shortLabel}</span>
                  <span className="hero-tab-line" aria-hidden="true">
                    {isActive && (
                      <i
                        key={active.id}
                        className="hero-progress"
                        onAnimationEnd={goNext}
                      />
                    )}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="hero-controls">
            <span className="hero-count" aria-live="polite">
              <strong>0{index + 1}</strong>
              <i>/</i>0{count}
            </span>
            <button type="button" aria-label="上一张" onClick={goPrev}>
              <ChevronLeft size={20} />
            </button>
            <button type="button" aria-label="下一张" onClick={goNext}>
              <ChevronRight size={20} />
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
