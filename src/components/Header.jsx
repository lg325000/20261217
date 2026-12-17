import { useEffect, useRef, useState } from 'react'
import {
  ChevronDown,
  LogOut,
  Menu,
  Search,
  ShoppingBag,
  Ticket,
  User,
  X,
} from 'lucide-react'
import { cn } from '../lib/format'
import { Logo } from './Logo'

const NAV_LINKS = [
  { id: 'home', label: '首页' },
  { id: 'categories', label: '装备分类' },
  { id: 'products', label: '热销装备' },
  { id: 'campaign', label: '山野露营节' },
]

const ANNOUNCEMENTS = [
  '新客首单立减 ¥30',
  '满 ¥399 顺丰包邮',
  '30 天无忧退换',
  '山野露营节 · 满 ¥999 减 ¥150',
]

function maskContact(user) {
  if (user.phone) return `${user.phone.slice(0, 3)}****${user.phone.slice(-4)}`
  if (user.email) {
    const [name, domain] = user.email.split('@')
    return `${name.slice(0, 2)}***@${domain}`
  }
  return '山野集会员'
}

export function Header({
  session,
  cartCount,
  claimedCount,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onLoginClick,
  onLogout,
  onOpenCart,
}) {
  const [scrolled, setScrolled] = useState(false)
  const [activeSection, setActiveSection] = useState('home')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const accountRef = useRef(null)
  const searchInputRef = useRef(null)

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 6)
      let current = 'home'
      for (const link of NAV_LINKS) {
        const el = document.getElementById(link.id)
        if (el && el.getBoundingClientRect().top <= 150) current = link.id
      }
      setActiveSection(current)
    }
    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    if (!accountOpen) return undefined
    const handlePointerDown = (event) => {
      if (accountRef.current && !accountRef.current.contains(event.target)) setAccountOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [accountOpen])

  useEffect(() => {
    if (!session) setAccountOpen(false)
  }, [session])

  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus()
  }, [searchOpen])

  const displayName = session?.user?.name?.trim() || '山野会员'
  const initial = displayName.slice(0, 1).toUpperCase()

  const handleMobileNav = () => {
    setMobileOpen(false)
    setSearchOpen(false)
  }

  const handleMobileSearch = (event) => {
    event.preventDefault()
    setMobileOpen(false)
    onSearchSubmit()
  }

  return (
    <>
      <div className="announcement" role="region" aria-label="商城公告">
        <div className="announcement-track">
          {[0, 1].map((group) => (
            <div className="announcement-group" key={group} aria-hidden={group === 1}>
              {ANNOUNCEMENTS.map((text) => (
                <span key={text}>
                  <i aria-hidden="true" />
                  {text}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <header className={cn('site-header', scrolled && 'is-scrolled')}>
        <div className="container header-inner">
          <Logo onClick={() => setMobileOpen(false)} />

          <nav className="main-nav" aria-label="主导航">
            {NAV_LINKS.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                className={cn('nav-link', activeSection === link.id && 'is-active')}
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="header-actions">
            <form
              className="header-search"
              role="search"
              onSubmit={(event) => {
                event.preventDefault()
                onSearchSubmit()
              }}
            >
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => onSearchChange(event.target.value)}
                placeholder="搜索帐篷、炊具、露营灯…"
                aria-label="搜索商品"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="search-clear"
                  aria-label="清空搜索"
                  onClick={() => onSearchChange('')}
                >
                  <X size={13} />
                </button>
              )}
            </form>

            <button
              type="button"
              className="mobile-search-toggle"
              aria-label="打开搜索"
              onClick={() => {
                const next = !searchOpen
                setSearchOpen(next)
                if (next) {
                  if (window.innerWidth <= 900) setMobileOpen(true)
                } else {
                  setMobileOpen(false)
                }
              }}
            >
              <Search size={20} />
            </button>

            {session ? (
              <div className="account-wrap" ref={accountRef}>
                <button
                  type="button"
                  className="account-btn"
                  aria-haspopup="menu"
                  aria-expanded={accountOpen}
                  onClick={() => setAccountOpen((open) => !open)}
                >
                  <span className="avatar avatar-sm">
                    {session.user.avatarUrl ? (
                      <img src={session.user.avatarUrl} alt="" />
                    ) : (
                      initial
                    )}
                  </span>
                  <span className="account-name">{displayName}</span>
                  <ChevronDown size={14} aria-hidden="true" />
                </button>
                {accountOpen && (
                  <div className="account-menu" role="menu">
                    <div className="account-menu-head">
                      <span className="avatar avatar-lg">
                        {session.user.avatarUrl ? (
                          <img src={session.user.avatarUrl} alt="" />
                        ) : (
                          initial
                        )}
                      </span>
                      <div>
                        <strong>{displayName}</strong>
                        <span>{maskContact(session.user)}</span>
                      </div>
                    </div>
                    <div className="account-member-tag">
                      <span>山野会员</span>
                      <small>购物袋与优惠券已云端同步</small>
                    </div>
                    <div className="account-menu-rows">
                      <div className="account-menu-row">
                        <Ticket size={16} aria-hidden="true" />
                        <span>已领取优惠券</span>
                        <strong>{claimedCount} 张</strong>
                      </div>
                      <div className="account-menu-row">
                        <ShoppingBag size={16} aria-hidden="true" />
                        <span>购物袋商品</span>
                        <strong>{cartCount} 件</strong>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="account-logout"
                      role="menuitem"
                      onClick={() => {
                        setAccountOpen(false)
                        onLogout()
                      }}
                    >
                      <LogOut size={16} aria-hidden="true" />
                      退出登录
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button type="button" className="account-btn" onClick={onLoginClick}>
                <User size={19} aria-hidden="true" />
                <span className="account-name">登录 / 注册</span>
              </button>
            )}

            <button
              type="button"
              className="cart-btn"
              aria-label={`打开购物袋，共 ${cartCount} 件商品`}
              onClick={onOpenCart}
            >
              <ShoppingBag size={20} aria-hidden="true" />
              <span className="cart-btn-label">购物袋</span>
              {cartCount > 0 && <span className="cart-badge">{cartCount > 99 ? '99+' : cartCount}</span>}
            </button>

            <button
              type="button"
              className="menu-toggle"
              aria-label={mobileOpen ? '关闭菜单' : '打开菜单'}
              aria-expanded={mobileOpen}
              onClick={() => {
                setMobileOpen((open) => !open)
                if (searchOpen) setSearchOpen(false)
              }}
            >
              {mobileOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {searchOpen && (
          <div className="header-search-bar">
            <form role="search" onSubmit={handleMobileSearch}>
              <Search size={17} aria-hidden="true" />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(event) => onSearchChange(event.target.value)}
                placeholder="搜索帐篷、炊具、露营灯…"
                aria-label="搜索商品"
              />
              <button type="submit" className="btn btn-primary btn-sm">
                搜索
              </button>
            </form>
          </div>
        )}

        {mobileOpen && (
          <div className="mobile-panel">
            <nav aria-label="移动端导航">
              {NAV_LINKS.map((link) => (
                <a key={link.id} href={`#${link.id}`} onClick={handleMobileNav}>
                  {link.label}
                  <span aria-hidden="true">→</span>
                </a>
              ))}
            </nav>
            <div className="mobile-panel-foot">
              {session ? (
                <>
                  <span className="mobile-user">
                    <span className="avatar avatar-sm">
                      {session.user.avatarUrl ? (
                        <img src={session.user.avatarUrl} alt="" />
                      ) : (
                        initial
                      )}
                    </span>
                    {displayName} · 已登录
                  </span>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      setMobileOpen(false)
                      onLogout()
                    }}
                  >
                    退出登录
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary btn-block"
                  onClick={() => {
                    setMobileOpen(false)
                    onLoginClick()
                  }}
                >
                  <User size={17} aria-hidden="true" /> 登录 / 注册
                </button>
              )}
            </div>
          </div>
        )}
      </header>

    </>
  )
}
