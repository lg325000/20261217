import { Mountain, RotateCcw, ShieldCheck, Truck } from 'lucide-react'

const ITEMS = [
  {
    icon: ShieldCheck,
    title: '100% 正品保障',
    text: '品牌直供，假一赔十',
  },
  {
    icon: Truck,
    title: '满 ¥399 顺丰包邮',
    text: '48 小时内发出，直达营地',
  },
  {
    icon: RotateCcw,
    title: '30 天无忧退换',
    text: '不影响二次销售即可办理',
  },
  {
    icon: Mountain,
    title: '山野严选',
    text: '每件装备都经过真实营地实测',
  },
]

export function TrustStrip() {
  return (
    <section className="trust-strip" aria-label="服务保障">
      <div className="container trust-grid">
        {ITEMS.map((item) => {
          const Icon = item.icon
          return (
            <div className="trust-item" key={item.title}>
              <span className="trust-icon">
                <Icon size={22} strokeWidth={1.7} aria-hidden="true" />
              </span>
              <div>
                <strong>{item.title}</strong>
                <span>{item.text}</span>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
