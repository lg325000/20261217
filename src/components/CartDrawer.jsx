import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  ArrowRight,
  Lock,
  Minus,
  Plus,
  ShoppingBag,
  Ticket,
  Trash2,
  Truck,
  X,
} from 'lucide-react'
import { useDialog } from '../hooks/useDialog'
import { formatPrice } from '../lib/format'

const FREE_SHIPPING_THRESHOLD = 399

export function CartDrawer({
  open,
  items,
  subtotal,
  discount,
  total,
  appliedCoupon,
  nextCoupon,
  session,
  onClose,
  onUpdateQty,
  onRemove,
  onCheckout,
  onContinue,
  onLogin,
  onGoCoupons,
}) {
  const [busyId, setBusyId] = useState(null)
  useDialog(open, onClose)

  useEffect(() => {
    if (!open) setBusyId(null)
  }, [open])

  if (!open) return null

  const count = items.reduce((sum, item) => sum + item.quantity, 0)
  const freeShipping = subtotal >= FREE_SHIPPING_THRESHOLD
  const shippingGap = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal)
  const shippingProgress = Math.min(100, Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100))

  const runItemAction = async (itemId, action) => {
    if (busyId) return
    setBusyId(itemId)
    try {
      await action()
    } finally {
      setBusyId(null)
    }
  }

  return createPortal(
    <div
      className="drawer-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <aside className="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title">
        <header className="cart-head">
          <div>
            <p className="cart-kicker">YOUR CAMP BAG</p>
            <h2 id="cart-title">
              购物袋 <span>{count > 0 ? `${count} 件` : ''}</span>
            </h2>
          </div>
          <button type="button" className="cart-close" aria-label="关闭购物袋" onClick={onClose}>
            <X size={20} />
          </button>
        </header>

        {!session && (
          <div className="cart-guest-bar">
            <span>登录后可跨设备同步购物袋并领取优惠券</span>
            <button type="button" className="link-btn" onClick={onLogin}>
              去登录
            </button>
          </div>
        )}

        {items.length === 0 ? (
          <div className="cart-empty">
            <span className="cart-empty-icon">
              <ShoppingBag size={30} strokeWidth={1.6} aria-hidden="true" />
            </span>
            <h3>购物袋还是空的</h3>
            <p>山野不等人，先把心仪的装备装进来吧。</p>
            <button type="button" className="btn btn-primary" onClick={onContinue}>
              去挑装备 <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        ) : (
          <>
            <div className="cart-items">
              {items.map((item) => {
                const busy = busyId === item.id
                return (
                  <article className="cart-item" key={item.id}>
                    <div className="cart-item-media">
                      <img src={item.image} alt={item.product.name} draggable="false" />
                    </div>
                    <div className="cart-item-info">
                      <div className="cart-item-top">
                        <div>
                          <h4>{item.product.name}</h4>
                          <span>{item.product.subtitle}</span>
                        </div>
                        <button
                          type="button"
                          className="cart-item-remove"
                          aria-label={`移除 ${item.product.name}`}
                          disabled={busy}
                          onClick={() => runItemAction(item.id, () => onRemove(item))}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                      <div className="cart-item-bottom">
                        <span className="cart-item-price">
                          <small>¥</small>
                          {formatPrice(Number(item.product.price) * item.quantity)}
                        </span>
                        <div className="qty-stepper sm" aria-label={`${item.product.name} 数量`}>
                          <button
                            type="button"
                            aria-label="减少数量"
                            disabled={busy || item.quantity <= 1}
                            onClick={() =>
                              runItemAction(item.id, () => onUpdateQty(item, item.quantity - 1))
                            }
                          >
                            <Minus size={13} />
                          </button>
                          <span>{item.quantity}</span>
                          <button
                            type="button"
                            aria-label="增加数量"
                            disabled={busy || item.quantity >= 99}
                            onClick={() =>
                              runItemAction(item.id, () => onUpdateQty(item, item.quantity + 1))
                            }
                          >
                            <Plus size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>

            <div className="cart-foot">
              <div className="cart-shipping">
                <div className="cart-shipping-text">
                  <span>
                    <Truck size={15} aria-hidden="true" />
                    {freeShipping ? '已享顺丰包邮' : `再买 ¥${formatPrice(shippingGap)} 即可免运费`}
                  </span>
                  <small>{freeShipping ? '48 小时内发出' : `满 ¥${FREE_SHIPPING_THRESHOLD} 包邮`}</small>
                </div>
                <div className="cart-shipping-bar" aria-hidden="true">
                  <i style={{ width: `${shippingProgress}%` }} />
                </div>
              </div>

              <div className="cart-coupon-line">
                {appliedCoupon ? (
                  <span className="cart-coupon-applied">
                    <Ticket size={15} aria-hidden="true" />
                    已自动使用：{appliedCoupon.title}（满 ¥{formatPrice(appliedCoupon.threshold)} 减 ¥
                    {formatPrice(appliedCoupon.discount)}）
                  </span>
                ) : nextCoupon ? (
                  <span className="cart-coupon-next">
                    <Ticket size={15} aria-hidden="true" />
                    再买 ¥{formatPrice(Number(nextCoupon.threshold) - subtotal)} 可用「{nextCoupon.title}」
                    ，立减 ¥{formatPrice(nextCoupon.discount)}
                  </span>
                ) : session ? (
                  <span className="cart-coupon-next">
                    <Ticket size={15} aria-hidden="true" />
                    还没有可用优惠券
                    <button type="button" className="link-btn" onClick={onGoCoupons}>
                      去领券
                    </button>
                  </span>
                ) : (
                  <span className="cart-coupon-next">
                    <Ticket size={15} aria-hidden="true" />
                    登录后领取优惠券，结算更省
                    <button type="button" className="link-btn" onClick={onLogin}>
                      去登录
                    </button>
                  </span>
                )}
              </div>

              <div className="cart-summary">
                <div>
                  <span>商品小计</span>
                  <span>¥{formatPrice(subtotal)}</span>
                </div>
                {discount > 0 && (
                  <div className="cart-summary-discount">
                    <span>优惠券抵扣</span>
                    <span>-¥{formatPrice(discount)}</span>
                  </div>
                )}
                <div>
                  <span>运费</span>
                  <span>{freeShipping ? '免运费' : '结算时计算'}</span>
                </div>
                <div className="cart-summary-total">
                  <span>合计</span>
                  <strong>
                    <small>¥</small>
                    {formatPrice(total)}
                  </strong>
                </div>
              </div>

              <button
                type="button"
                className="btn btn-primary btn-block btn-lg"
                onClick={onCheckout}
              >
                去结算 <ArrowRight size={18} aria-hidden="true" />
              </button>
              <p className="cart-note">
                <Lock size={13} aria-hidden="true" />
                首页演示暂未接入支付，购物袋会为你保留
                {session ? '并云端同步' : '（登录后可跨设备同步）'}。
              </p>
            </div>
          </>
        )}
      </aside>
    </div>,
    document.body,
  )
}
