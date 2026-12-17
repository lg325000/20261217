import { useCallback, useEffect, useState } from 'react'
import { cloud } from '../cloud'

/**
 * 应用入口的 OAuth 回调分发：微信登录与 WorkBuddy 账号登录各自只调用自己的处理器。
 * 普通访问直接返回 { handled: false }，不会触发任何 OAuth 请求。
 */
async function handleOAuthCallbackIfAny() {
  const url = new URL(window.location.href)
  if (!url.searchParams.has('code') && !url.searchParams.has('error')) {
    return { handled: false }
  }

  const provider = url.searchParams.get('provider')
  if (provider !== 'wechat' && provider !== 'workbuddy') {
    return { handled: true, error: '授权回调缺少有效的登录方式，请重新登录。' }
  }

  const handler =
    provider === 'wechat' ? cloud.auth.handleWechatWebCallback : cloud.auth.handleWorkBuddyCallback
  if (typeof handler !== 'function') {
    return { handled: true, error: '当前登录组件不支持该授权方式，请刷新页面后重试。' }
  }

  const { data: session, error } = await handler.call(cloud.auth)
  if (error) {
    return { handled: true, error: error.message || '授权登录失败，请重试。' }
  }
  if (session) {
    // 只清理一次性授权参数，保留应用自身的 query 与 hash。
    for (const key of ['code', 'state', 'provider']) url.searchParams.delete(key)
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`)
    return { handled: true, session }
  }
  // 空结果代表这不是一次有效回调，按普通访问继续恢复已有会话。
  return { handled: true, session: null }
}

export function useAuth() {
  const [session, setSession] = useState(null)
  const [ready, setReady] = useState(false)
  const [callbackError, setCallbackError] = useState('')

  useEffect(() => {
    let active = true
    const unsubscribe = cloud.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return
      if (event === 'SIGNED_OUT') setSession(null)
      else if (nextSession) setSession(nextSession)
    })

    ;(async () => {
      let callback = { handled: false }
      try {
        callback = await handleOAuthCallbackIfAny()
      } catch (error) {
        callback = { handled: true, error: error?.message || '授权登录失败，请重试。' }
      }
      if (!active) return

      if (callback.error) setCallbackError(callback.error)
      if (callback.session) setSession(callback.session)

      if (!callback.session) {
        const { data, error } = await cloud.auth.getSession()
        if (!active) return
        if (data) setSession(data)
        if (error && error.kind !== 'unauthenticated') {
          setCallbackError(error.message || '恢复登录状态失败，请刷新页面重试。')
        }
      }
      if (active) setReady(true)
    })()

    return () => {
      active = false
      unsubscribe?.()
    }
  }, [])

  const signOut = useCallback(async () => {
    // 无论服务端返回什么，SDK 都会清掉本地会话；界面同步回到未登录状态。
    const result = await cloud.auth.signOut()
    setSession(null)
    return result
  }, [])

  const clearCallbackError = useCallback(() => setCallbackError(''), [])

  return { session, ready, callbackError, clearCallbackError, signOut, setSession }
}
