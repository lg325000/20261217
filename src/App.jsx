import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'
import { cloud } from './cloud'
import { CartDrawer } from './components/CartDrawer'
import { CategorySection } from './components/CategorySection'
import { Header } from './components/Header'
import { HeroCarousel } from './components/HeroCarousel'
import { LoginModal } from './components/LoginModal'
import { ProductModal } from './components/ProductModal'
import { ProductsSection } from './components/ProductsSection'
import { PromoSection } from './components/PromoSection'
import { SiteFooter } from './components/SiteFooter'
import { ToastStack } from './components/ToastStack'
import { TrustStrip } from './components/TrustStrip'
import { useAuth } from './hooks/useAuth'
import { useCatalog } from './hooks/useCatalog'
import { useCloudProductImages } from './hooks/useCloudProductImages'
import { friendlyError, getBestCoupon, getNextCoupon } from './lib/format'

const CART_FIELDS = 'id, product_id, quantity, created_at, updated_at'

export default function App() {
  const {
    session,
    ready: authReady,
    callbackError,
    clearCallbackError,
    signOut,
    setSession: setAuthSession,
  } = useAuth()
  const {
    banners,
    categories,
    products,
    promotions,
    loading: catalogLoading,
    error: catalogError,
    reload: reloadCatalog,
  } = useCatalog()
  const { urlsBySlug, syncError } = useCloudProductImages(authReady ? session : null, products)

  const [loginOpen, setLoginOpen] = useState(false)
  const [loginPrompt, setLoginPrompt] = useState('')
  const [detailProduct, setDetailProduct] = useState(null)
  const [cartOpen, setCartOpen] = useState(false)
  const [cart, setCart] = useState([])
  const [claimedCodes, setClaimedCodes] = useState([])
  const [activeCategory, setActiveCategory] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [toasts, setToasts] = useState([])

  const toastIdRef = useRef(0)
  const cartRef = useRef([])
  const cartOwnerRef = useRef(null)
  const lastSyncErrorRef = useRef('')

  useEffect(() => {
    cartRef.current = cart
  }, [cart])

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id))
  }, [])

  const showToast = useCallback(
    (message, type = 'success') => {
      const id = ++toastIdRef.current
      setToasts((prev) => [...prev.slice(-2), { id, message, type }])
      window.setTimeout(() => dismissToast(id), type === 'warning' || type === 'error' ? 4400 : 3200)
    },
    [dismissToast],
  )

  // 授权回调失败时自动打开登录弹窗并展示错误原因。
  useEffect(() => {
    if (callbackError) setLoginOpen(true)
  }, [callbackError])

  // 登录后同步云端购物袋（并把游客购物袋合并进去），同时加载已领取的优惠券。
  useEffect(() => {
    const userId = session?.user?.id || null
    let cancelled = false

    if (!userId) {
      const hadUserCart = Boolean(cartOwnerRef.current)
      cartOwnerRef.current = null
      if (hadUserCart) setCart([])
      setClaimedCodes([])
      return undefined
    }

    setClaimedCodes([])
    ;(async () => {
      try {
        const { data, error } = await cloud.database.from('cart_items').select(CART_FIELDS)
        if (error) throw error

        const guestCart = cartOwnerRef.current ? [] : cartRef.current
        if (guestCart.length) {
          for (const item of guestCart) {
            const existing = (data || []).find((row) => row.product_id === item.product_id)
            if (existing) {
              const mergedQuantity = Math.min(99, existing.quantity + item.quantity)
              const updated = await cloud.database
                .from('cart_items')
                .update({ quantity: mergedQuantity, updated_at: new Date().toISOString() })
                .eq('id', existing.id)
                .select('id')
              if (updated.error) throw updated.error
              if (!updated.data?.length) throw new Error('购物袋条目更新失败')
            } else {
              const inserted = await cloud.database
                .from('cart_items')
                .insert({ product_id: item.product_id, quantity: Math.min(99, item.quantity) })
                .select('id')
              if (inserted.error) throw inserted.error
              if (!inserted.data?.length) throw new Error('购物袋条目写入失败')
            }
          }
        }

        const finalRes = await cloud.database.from('cart_items').select(CART_FIELDS)
        if (finalRes.error) throw finalRes.error
        if (cancelled) return
        cartOwnerRef.current = userId
        setCart(finalRes.data || [])
      } catch (error) {
        if (!cancelled) showToast(`购物袋同步失败：${friendlyError(error)}`, 'warning')
      }

      try {
        const { data, error } = await cloud.database.from('coupon_claims').select('coupon_code')
        if (error) throw error
        if (!cancelled) setClaimedCodes((data || []).map((row) => row.coupon_code))
      } catch (error) {
        if (!cancelled) showToast(`优惠券加载失败：${friendlyError(error)}`, 'warning')
      }
    })()

    return () => {
      cancelled = true
    }
  }, [session?.user?.id, showToast])

  useEffect(() => {
    if (syncError && syncError !== lastSyncErrorRef.current) {
      lastSyncErrorRef.current = syncError
      showToast(syncError, 'warning')
    }
    if (!syncError) lastSyncErrorRef.current = ''
  }, [syncError, showToast])

  const scrollToSection = useCallback((id) => {
    window.requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }, [])

  const handleLoginClick = useCallback((message = '') => {
    setLoginPrompt(message)
    setLoginOpen(true)
  }, [])

  const handleCloseLogin = useCallback(() => {
    setLoginOpen(false)
    setLoginPrompt('')
  }, [])

  const handleAuthenticated = useCallback(
    (newSession, meta) => {
      setAuthSession(newSession)
      clearCallbackError()
      setLoginOpen(false)
      setLoginPrompt('')
      showToast(
        meta?.isExistingUser ? '登录成功，欢迎回到山野集' : '注册成功，欢迎加入山野集',
        'success',
      )
    },
    [clearCallbackError, setAuthSession, showToast],
  )

  const handleWechatLogin = useCallback(async () => {
    try {
      const { data, error } = await cloud.auth.signInWithOAuth({
        provider: 'wechat',
        redirectTo: window.location.origin,
      })
      if (error) {
        return {
          error: friendlyError(error, '微信登录暂时不可用，请使用手机号或邮箱验证码登录'),
        }
      }
      window.location.assign(data.url)
      return {}
    } catch (error) {
      return {
        error: friendlyError(error, '微信登录暂时不可用，请使用手机号或邮箱验证码登录'),
      }
    }
  }, [])

  const handleLogout = useCallback(async () => {
    const result = await signOut()
    if (result?.error) showToast('已退出本地登录，服务器会话可能稍后失效', 'warning')
    else showToast('已退出登录，期待下次山野相见', 'info')
  }, [showToast, signOut])

  const addToCart = useCallback(
    async (product, quantity = 1) => {
      const userId = session?.user?.id
      const safeQuantity = Math.min(99, Math.max(1, quantity))

      if (!userId) {
        setCart((prev) => {
          const existing = prev.find((item) => item.product_id === product.id)
          if (existing) {
            return prev.map((item) =>
              item.product_id === product.id
                ? { ...item, quantity: Math.min(99, item.quantity + safeQuantity) }
                : item,
            )
          }
          return [
            ...prev,
            {
              id: `guest-${product.id}`,
              product_id: product.id,
              quantity: safeQuantity,
            },
          ]
        })
        showToast(`已加入购物袋 · ${product.name}`, 'success')
        return
      }

      if (cartOwnerRef.current !== userId) {
        showToast('购物袋正在同步，请稍候再试', 'warning')
        return
      }

      const existing = cartRef.current.find((item) => item.product_id === product.id)
      try {
        if (existing) {
          const nextQuantity = Math.min(99, existing.quantity + safeQuantity)
          const { data, error } = await cloud.database
            .from('cart_items')
            .update({ quantity: nextQuantity, updated_at: new Date().toISOString() })
            .eq('id', existing.id)
            .select('id')
          if (error) throw error
          if (!data?.length) {
            showToast('没有找到这条购物袋记录，请刷新后重试', 'warning')
            return
          }
          setCart((prev) =>
            prev.map((item) => (item.id === existing.id ? { ...item, quantity: nextQuantity } : item)),
          )
        } else {
          const { data, error } = await cloud.database
            .from('cart_items')
            .insert({ product_id: product.id, quantity: safeQuantity })
            .select(CART_FIELDS)
          if (error) throw error
          if (!data?.length) {
            showToast('加入购物袋没有成功，请稍后重试', 'warning')
            return
          }
          setCart((prev) => [...prev, data[0]])
        }
        showToast(`已加入购物袋 · ${product.name}`, 'success')
      } catch (error) {
        showToast(`加入购物袋失败：${friendlyError(error)}`, 'error')
      }
    },
    [session?.user?.id, showToast],
  )

  const updateCartQuantity = useCallback(
    async (item, quantity) => {
      const userId = session?.user?.id
      const nextQuantity = Math.min(99, quantity)

      if (!userId) {
        if (nextQuantity <= 0) setCart((prev) => prev.filter((row) => row.id !== item.id))
        else
          setCart((prev) =>
            prev.map((row) => (row.id === item.id ? { ...row, quantity: nextQuantity } : row)),
          )
        return
      }

      if (cartOwnerRef.current !== userId) {
        showToast('购物袋正在同步，请稍候再试', 'warning')
        return
      }

      try {
        const { data, error } = await cloud.database
          .from('cart_items')
          .update({ quantity: nextQuantity, updated_at: new Date().toISOString() })
          .eq('id', item.id)
          .select('id')
        if (error) throw error
        if (!data?.length) {
          showToast('购物袋条目不存在或无权修改', 'warning')
          return
        }
        setCart((prev) =>
          prev.map((row) => (row.id === item.id ? { ...row, quantity: nextQuantity } : row)),
        )
      } catch (error) {
        showToast(`修改数量失败：${friendlyError(error)}`, 'error')
      }
    },
    [session?.user?.id, showToast],
  )

  const removeCartItem = useCallback(
    async (item) => {
      const userId = session?.user?.id
      if (!userId) {
        setCart((prev) => prev.filter((row) => row.id !== item.id))
        return
      }
      if (cartOwnerRef.current !== userId) {
        showToast('购物袋正在同步，请稍候再试', 'warning')
        return
      }
      try {
        const { data, error } = await cloud.database
          .from('cart_items')
          .delete()
          .eq('id', item.id)
          .select('id')
        if (error) throw error
        if (!data?.length) {
          showToast('购物袋条目不存在或无权移除', 'warning')
          return
        }
        setCart((prev) => prev.filter((row) => row.id !== item.id))
      } catch (error) {
        showToast(`移除失败：${friendlyError(error)}`, 'error')
      }
    },
    [session?.user?.id, showToast],
  )

  const handleClaimCoupon = useCallback(
    async (promo) => {
      if (!session) {
        handleLoginClick('登录后即可领取优惠券，还可同步购物袋')
        return
      }
      if (claimedCodes.includes(promo.code)) {
        showToast('这张券已经在你的券包里了', 'info')
        return
      }
      try {
        const { data, error } = await cloud.database
          .from('coupon_claims')
          .insert({ coupon_code: promo.code })
          .select('id')
        if (error) {
          if (error.code === '23505') {
            setClaimedCodes((prev) => (prev.includes(promo.code) ? prev : [...prev, promo.code]))
            showToast('这张券已经在你的券包里了', 'info')
            return
          }
          throw error
        }
        if (!data?.length) {
          showToast('优惠券领取没有成功，请稍后重试', 'warning')
          return
        }
        setClaimedCodes((prev) => [...prev, promo.code])
        showToast(`已领取「${promo.title}」，结算时自动抵扣`, 'success')
      } catch (error) {
        showToast(`领取失败：${friendlyError(error)}`, 'error')
      }
    },
    [claimedCodes, handleLoginClick, session, showToast],
  )

  const handleBannerCta = useCallback(
    (banner) => {
      const [type, value] = String(banner.cta_target || '').split(':')
      if (type === 'product') {
        const product = products.find((item) => item.slug === value)
        if (product) {
          setDetailProduct(product)
          return
        }
        scrollToSection('products')
        return
      }
      if (type === 'category') {
        setSearchQuery('')
        setActiveCategory(value)
      }
      scrollToSection('products')
    },
    [products, scrollToSection],
  )

  const handleSelectCategory = useCallback(
    (slug) => {
      setSearchQuery('')
      setActiveCategory(slug)
      scrollToSection('products')
    },
    [scrollToSection],
  )

  const handleClearFilters = useCallback(() => {
    setSearchQuery('')
    setActiveCategory('all')
  }, [])

  const handleFooterNav = useCallback(
    (index) => {
      const targets = ['categories', 'products', 'campaign', 'campaign']
      scrollToSection(targets[index] || 'products')
    },
    [scrollToSection],
  )

  const productById = useMemo(() => new Map(products.map((product) => [product.id, product])), [products])

  const resolveImage = useCallback(
    (product) => (product ? urlsBySlug[product.slug] || product.image_url : ''),
    [urlsBySlug],
  )

  const cartItems = useMemo(
    () =>
      cart
        .map((item) => {
          const product = productById.get(item.product_id)
          if (!product) return null
          return {
            ...item,
            product,
            image: urlsBySlug[product.slug] || product.image_url,
            lineTotal: Number(product.price) * item.quantity,
          }
        })
        .filter(Boolean),
    [cart, productById, urlsBySlug],
  )

  const subtotal = cartItems.reduce((sum, item) => sum + item.lineTotal, 0)
  const appliedCoupon = useMemo(
    () => getBestCoupon(promotions, claimedCodes, subtotal),
    [promotions, claimedCodes, subtotal],
  )
  const nextCoupon = useMemo(
    () => getNextCoupon(promotions, claimedCodes, subtotal),
    [promotions, claimedCodes, subtotal],
  )
  const discount = appliedCoupon ? Number(appliedCoupon.discount) : 0
  const total = Math.max(0, subtotal - discount)
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0)

  return (
    <div className="app">
      <Header
        session={session}
        cartCount={cartCount}
        claimedCount={claimedCodes.length}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={() => scrollToSection('products')}
        onLoginClick={() => handleLoginClick('')}
        onLogout={handleLogout}
        onOpenCart={() => setCartOpen(true)}
      />

      <main>
        {catalogError ? (
          <section className="catalog-error">
            <div className="container">
              <div className="catalog-error-card" role="alert">
                <span className="catalog-error-icon">
                  <AlertTriangle size={28} aria-hidden="true" />
                </span>
                <h1>装备暂时没有摆放出来</h1>
                <p>{catalogError}</p>
                <button type="button" className="btn btn-primary" onClick={reloadCatalog}>
                  <RefreshCw size={16} aria-hidden="true" /> 重新加载
                </button>
              </div>
            </div>
          </section>
        ) : (
          <>
            <HeroCarousel banners={banners} loading={catalogLoading} onCta={handleBannerCta} />
            <TrustStrip />
            <CategorySection
              categories={categories}
              loading={catalogLoading}
              onSelectCategory={handleSelectCategory}
            />
            <ProductsSection
              products={products}
              categories={categories}
              loading={catalogLoading}
              activeCategory={activeCategory}
              onCategoryChange={setActiveCategory}
              searchQuery={searchQuery}
              onClearSearch={handleClearFilters}
              imageFor={resolveImage}
              onOpenProduct={setDetailProduct}
              onQuickAdd={(product) => addToCart(product, 1)}
            />
            <PromoSection
              promotions={promotions}
              loading={catalogLoading}
              claimedCodes={claimedCodes}
              session={session}
              onClaim={handleClaimCoupon}
            />
          </>
        )}
      </main>

      <SiteFooter onNav={handleFooterNav} />

      <LoginModal
        open={loginOpen}
        onClose={handleCloseLogin}
        onAuthenticated={handleAuthenticated}
        onWechatLogin={handleWechatLogin}
        externalError={callbackError}
        prompt={loginPrompt}
        onClearError={clearCallbackError}
      />

      <ProductModal
        product={detailProduct}
        categories={categories}
        imageUrl={resolveImage(detailProduct)}
        onClose={() => setDetailProduct(null)}
        onAddToCart={(product, quantity) => addToCart(product, quantity)}
      />

      <CartDrawer
        open={cartOpen}
        items={cartItems}
        subtotal={subtotal}
        discount={discount}
        total={total}
        appliedCoupon={appliedCoupon}
        nextCoupon={nextCoupon}
        session={session}
        onClose={() => setCartOpen(false)}
        onUpdateQty={updateCartQuantity}
        onRemove={removeCartItem}
        onCheckout={() => showToast('首页演示暂未接入支付，购物袋已为你保留', 'info')}
        onContinue={() => {
          setCartOpen(false)
          scrollToSection('products')
        }}
        onLogin={() => {
          setCartOpen(false)
          handleLoginClick('登录后可同步购物袋并领取优惠券')
        }}
        onGoCoupons={() => {
          setCartOpen(false)
          scrollToSection('campaign')
        }}
      />

      <ToastStack toasts={toasts} />
    </div>
  )
}
