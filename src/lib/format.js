export function formatPrice(value) {
  const n = Number(value) || 0
  const hasDecimals = Math.round(n * 100) % 100 !== 0
  return n.toLocaleString('zh-CN', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  })
}

export function formatSales(value) {
  const n = Number(value) || 0
  if (n >= 10000) return `${(n / 10000).toFixed(1)}万`
  return n.toLocaleString('zh-CN')
}

export function normalizeSpecs(specs) {
  if (Array.isArray(specs)) return specs
  if (typeof specs === 'string') {
    try {
      const parsed = JSON.parse(specs)
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  }
  return []
}

export function maskRecipient(recipient, channel) {
  if (!recipient) return ''
  if (channel === 'phone') {
    return recipient.length === 11 ? `${recipient.slice(0, 3)} **** ${recipient.slice(-4)}` : recipient
  }
  const [name, domain] = recipient.split('@')
  if (!domain) return recipient
  return `${name.slice(0, 1)}***@${domain}`
}

export function friendlyError(error, fallback = '操作没有成功，请稍后重试') {
  if (!error) return fallback
  if (error.kind === 'network') return '网络连接不太稳定，请检查网络后重试'
  if (error.kind === 'backend-unavailable') return '服务暂时不可用，请稍后再试'
  if (error.code === '42501') return '当前账号没有执行此操作的权限'
  if (error.code === '23505') return '这条记录已经存在'
  if (error.code === '42P01') return '数据表尚未准备好，请稍后再试'
  return error.message || fallback
}

export function getBestCoupon(promotions, claimedCodes, subtotal) {
  const claimed = new Set(claimedCodes)
  return (
    promotions
      .filter((promo) => claimed.has(promo.code) && subtotal >= Number(promo.threshold))
      .sort((a, b) => Number(b.discount) - Number(a.discount))[0] || null
  )
}

export function getNextCoupon(promotions, claimedCodes, subtotal) {
  const claimed = new Set(claimedCodes)
  return (
    promotions
      .filter((promo) => claimed.has(promo.code) && subtotal < Number(promo.threshold))
      .sort((a, b) => Number(a.threshold) - Number(b.threshold))[0] || null
  )
}

export function getCampaignDeadline() {
  const now = new Date()
  let deadline = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59)
  if (deadline.getTime() <= now.getTime()) {
    deadline = new Date(now.getFullYear(), now.getMonth() + 2, 0, 23, 59, 59)
  }
  return deadline
}

export function cn(...values) {
  return values.filter(Boolean).join(' ')
}
