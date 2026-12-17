import { useCallback, useEffect, useState } from 'react'
import { cloud } from '../cloud'
import { friendlyError } from '../lib/format'

export function useCatalog() {
  const [banners, setBanners] = useState([])
  const [categories, setCategories] = useState([])
  const [products, setProducts] = useState([])
  const [promotions, setPromotions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [bannerRes, categoryRes, productRes, promotionRes] = await Promise.all([
        cloud.database.from('banners').select('*').eq('is_active', true).order('sort_order', { ascending: true }),
        cloud.database.from('categories').select('*').order('sort_order', { ascending: true }),
        cloud.database.from('products').select('*').eq('is_active', true).order('sort_order', { ascending: true }),
        cloud.database.from('promotions').select('*').eq('is_active', true).order('sort_order', { ascending: true }),
      ])
      const failed = [bannerRes, categoryRes, productRes, promotionRes].find((res) => res.error)
      if (failed) throw failed.error

      setBanners(bannerRes.data || [])
      setCategories(categoryRes.data || [])
      setProducts(productRes.data || [])
      setPromotions(promotionRes.data || [])
    } catch (err) {
      setError(friendlyError(err, '商品数据加载失败，请稍后重试'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  return { banners, categories, products, promotions, loading, error, reload: load }
}
