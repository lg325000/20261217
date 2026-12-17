import { Fragment, useEffect, useMemo, useState } from 'react'
import { Check, Clock3, Flame, Info } from 'lucide-react'
import { cn, formatPrice, getCampaignDeadline } from '../lib/format'

function getCountdown(target) {
  const diff = Math.max(0, target.getTime() - Date.now())
  const days = Math.floor(diff / 86400000)
  const hours = Math.floor((diff % 86400000) / 3600000)
  const minutes = Math.floor((diff % 3600000) / 60000)
  const seconds = Math.floor((diff % 60000) / 1000)
  const pad = (n) => String(n).padStart(2, '0')
  return [
    { label: '天', value: pad(days) },
    { label: '时', value: pad(hours) },
    { label: '分', value: pad(minutes) },
    { label: '秒', value: pad(seconds) },
  ]
}

export function PromoSection({ promotions, loading, claimedCodes, session, onClaim }) {
  const deadline = useMemo(() => getCampaignDeadline(), [])
  const [countdown, setCountdown] = useState(() => getCountdown(deadline))

  useEffect(() => {
    const timer = window.setInterval(() => setCountdown(getCountdown(deadline)), 1000)
    return () => window.clearInterval(timer)
  }, [deadline])

  return (
    <section id="campaign" className="section campaign-section">
      <div className="container">
        <div className="campaign-card">
          <div className="campaign-hero">
            <img
              src="/images/promo-camp.jpg"
              alt=""
              className="campaign-bg"
              loading="lazy"
              draggable="false"
            />
            <div className="campaign-overlay" aria-hidden="true" />
            <div className="campaign-content">
              <p className="campaign-eyebrow">
                <Flame size={15} aria-hidden="true" />
                LIMITED CAMPAIGN · 山野露营节
              </p>
              <h2 className="campaign-title">
                冬夜围炉，
                <br />
                <em>满 ¥999 减 ¥150</em>
              </h2>
              <p className="campaign-desc">
                从第一顶帐篷到第一盏灯，把营地需要的统统装进购物袋。先领券再下单，结算时自动匹配最优优惠券，可与促销价叠加使用。
              </p>

              <div className="campaign-countdown">
                <span className="countdown-label">
                  <Clock3 size={15} aria-hidden="true" />
                  距本月露营节结束还有
                </span>
                <div className="countdown-row" aria-live="off">
                  {countdown.map((item, i) => (
                    <Fragment key={item.label}>
                      <div className="countdown-unit">
                        <span className="countdown-num">{item.value}</span>
                        <small>{item.label}</small>
                      </div>
                      {i < countdown.length - 1 && (
                        <span className="countdown-colon" aria-hidden="true">
                          :
                        </span>
                      )}
                    </Fragment>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="coupon-panel">
            <div className="coupon-panel-head">
              <div>
                <span className="coupon-panel-kicker">COUPON WALLET</span>
                <h3>先领券，再出发</h3>
              </div>
              <p>
                {!session
                  ? '登录后领取，优惠券会存入你的账户'
                  : claimedCodes.length > 0
                    ? `已领取 ${claimedCodes.length} 张，结算时自动匹配最优券`
                    : '点击领取，结算时自动匹配最优优惠券'}
              </p>
            </div>

            <div className="coupon-grid">
              {loading
                ? Array.from({ length: 3 }).map((_, i) => (
                    <div className="coupon-ticket coupon-skeleton" key={i} aria-hidden="true">
                      <span className="skeleton skeleton-title sm" />
                      <span className="skeleton skeleton-text" />
                    </div>
                  ))
                : promotions.map((promo) => {
                    const claimed = claimedCodes.includes(promo.code)
                    return (
                      <div
                        key={promo.id}
                        className={cn('coupon-ticket', claimed && 'is-claimed')}
                      >
                        <div className="coupon-value">
                          <div>
                            <small>¥</small>
                            <strong>{formatPrice(promo.discount)}</strong>
                          </div>
                          <span>满 ¥{formatPrice(promo.threshold)} 可用</span>
                        </div>
                        <div className="coupon-divider" aria-hidden="true">
                          <i />
                          <i />
                        </div>
                        <div className="coupon-info">
                          <div className="coupon-info-text">
                            <span className="coupon-tag">{promo.tag}</span>
                            <h4>{promo.title}</h4>
                            <p>{promo.description}</p>
                          </div>
                          <button
                            type="button"
                            className={cn('coupon-btn', claimed && 'is-claimed')}
                            aria-pressed={claimed}
                            onClick={() => onClaim(promo)}
                          >
                            {claimed ? (
                              <>
                                <Check size={15} aria-hidden="true" /> 已领取
                              </>
                            ) : (
                              '立即领取'
                            )}
                          </button>
                        </div>
                      </div>
                    )
                  })}
            </div>

            <p className="coupon-note">
              <Info size={14} aria-hidden="true" />
              每个账号每张券限领 1 次；优惠券在购物袋中自动抵扣，仅限本首页演示使用，不支持真实支付与提现。
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
