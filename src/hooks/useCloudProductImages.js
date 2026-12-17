import { useEffect, useRef, useState } from 'react'
import { cloud } from '../cloud'

const SIGNED_URL_TTL_SECONDS = 3600
const REFRESH_INTERVAL_MS = 50 * 60 * 1000

function uniqueSuffix() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().slice(0, 8)
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

async function fetchAssetRows() {
  const { data, error } = await cloud.database
    .from('product_assets')
    .select('product_slug, storage_path')
  if (error) throw error
  return data || []
}

/**
 * 商品图片云端存储管线：
 * 1. 登录用户首次进入时，把随应用发布的原始商品图上传到云端存储（shared/<uid>/catalog/...），
 *    并在 product_assets 中登记路径；
 * 2. 之后所有登录用户读取这些登记路径，换取 1 小时有效的签名访问地址；
 * 3. 未登录访客与同步失败场景回退到商品表中的静态封面图，保证首页始终可浏览。
 */
export function useCloudProductImages(session, products) {
  const [urlsBySlug, setUrlsBySlug] = useState({})
  const [syncError, setSyncError] = useState('')
  const syncingRef = useRef(false)

  useEffect(() => {
    const userId = session?.user?.id
    if (!userId) {
      setUrlsBySlug({})
      setSyncError('')
      return undefined
    }
    if (!products.length) return undefined

    let cancelled = false
    let timer = null

    const run = async (allowBootstrap = true) => {
      if (syncingRef.current || cancelled) return
      syncingRef.current = true
      try {
        let assets = await fetchAssetRows()
        const registered = new Set(assets.map((row) => row.product_slug))
        const missing = products.filter((product) => !registered.has(product.slug))

        if (allowBootstrap && missing.length) {
          let failed = 0
          for (const product of missing) {
            if (cancelled) break
            try {
              const imageResponse = await fetch(product.image_url)
              if (!imageResponse.ok) throw new Error('image fetch failed')
              const blob = await imageResponse.blob()
              const path = cloud.storage.sharedPath(
                userId,
                `catalog/${product.slug}-${uniqueSuffix()}.jpg`,
              )
              const upload = await cloud.storage.upload(path, blob, {
                contentType: 'image/jpeg',
                cacheControl: '3600',
                upsert: false,
              })
              if (upload.error) throw upload.error

              const insert = await cloud.database
                .from('product_assets')
                .insert({ product_slug: product.slug, storage_path: path })
                .select('id')
              if (insert.error) {
                // 另一个用户已抢先登记同一商品图：清理本次多余上传，继续。
                if (insert.error.code === '23505') {
                  await cloud.storage.remove([path])
                } else {
                  throw insert.error
                }
              }
            } catch {
              failed += 1
            }
          }
          if (!cancelled) {
            assets = await fetchAssetRows()
            if (failed > 0) {
              setSyncError('部分商品图未能同步到云端，当前展示本地封面图')
            } else {
              setSyncError('')
            }
          }
        }

        if (cancelled) return
        if (!assets.length) {
          setUrlsBySlug({})
          return
        }

        const paths = assets.map((row) => row.storage_path)
        const signed = await cloud.storage.createSignedUrls(paths, SIGNED_URL_TTL_SECONDS)
        if (signed.error) throw signed.error

        const urlByPath = new Map()
        for (const entry of signed.data || []) {
          const url = entry.signedUrl || entry.signedURL
          if (entry.path && url) urlByPath.set(entry.path, url)
        }
        const next = {}
        for (const row of assets) {
          const url = urlByPath.get(row.storage_path)
          if (url) next[row.product_slug] = url
        }
        if (!cancelled) setUrlsBySlug(next)
      } catch {
        if (!cancelled) {
          setSyncError('云端商品图暂时无法加载，当前展示本地封面图')
        }
      } finally {
        syncingRef.current = false
      }
    }

    run(true)
    timer = window.setInterval(() => run(false), REFRESH_INTERVAL_MS)

    return () => {
      cancelled = true
      if (timer) window.clearInterval(timer)
    }
  }, [session?.user?.id, products])

  return { urlsBySlug, syncError }
}
