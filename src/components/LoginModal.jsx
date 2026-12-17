import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AlertCircle, CheckCircle2, Info, Mail, Phone, X } from 'lucide-react'
import { cloud } from '../cloud'
import { useDialog } from '../hooks/useDialog'
import { cn, friendlyError, maskRecipient } from '../lib/format'
import { Logo, WechatIcon } from './Logo'

const PHONE_RE = /^1\d{10}$/
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function LoginModal({
  open,
  onClose,
  onAuthenticated,
  onWechatLogin,
  externalError,
  prompt,
  onClearError,
}) {
  const [mode, setMode] = useState('phone')
  const [step, setStep] = useState('form')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [pending, setPending] = useState(null)
  const [cooldown, setCooldown] = useState(0)
  const [sending, setSending] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [wechatLoading, setWechatLoading] = useState(false)
  const [fieldError, setFieldError] = useState('')
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')
  const codeInputRef = useRef(null)
  const firstInputRef = useRef(null)
  const isLocalPreview = ['localhost', '127.0.0.1', '0.0.0.0'].includes(window.location.hostname)

  const handleClose = useCallback(() => {
    onClearError?.()
    onClose?.()
  }, [onClearError, onClose])

  useDialog(open, handleClose)

  const resetAll = useCallback((nextMode = 'phone') => {
    setMode(nextMode)
    setStep('form')
    setPhone('')
    setEmail('')
    setCode('')
    setPending(null)
    setCooldown(0)
    setSending(false)
    setVerifying(false)
    setWechatLoading(false)
    setFieldError('')
    setNotice('')
  }, [])

  useEffect(() => {
    if (!open) return
    resetAll('phone')
    setFormError(externalError || '')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  useEffect(() => {
    if (open && externalError) setFormError(externalError)
  }, [externalError, open])

  useEffect(() => {
    if (!open || step !== 'code') return
    const timer = window.setTimeout(() => codeInputRef.current?.focus(), 80)
    return () => window.clearTimeout(timer)
  }, [open, step])

  useEffect(() => {
    if (!open || step !== 'form') return
    const timer = window.setTimeout(() => firstInputRef.current?.focus(), 120)
    return () => window.clearTimeout(timer)
  }, [open, step, mode])

  useEffect(() => {
    if (!open || cooldown <= 0) return undefined
    const timer = window.setTimeout(() => setCooldown((value) => Math.max(0, value - 1)), 1000)
    return () => window.clearTimeout(timer)
  }, [open, cooldown])

  if (!open) return null

  const clearErrors = () => {
    setFieldError('')
    setFormError('')
    onClearError?.()
  }

  const switchMode = (nextMode) => {
    if (nextMode === mode || sending || verifying) return
    resetAll(nextMode)
    setFormError('')
    onClearError?.()
  }

  const handleSend = async () => {
    if (sending || cooldown > 0) return
    let recipient
    if (mode === 'phone') {
      if (!PHONE_RE.test(phone)) {
        setFieldError('请输入正确的 11 位手机号')
        return
      }
      recipient = phone
    } else {
      const trimmed = email.trim()
      if (!EMAIL_RE.test(trimmed)) {
        setFieldError('请输入正确的邮箱地址')
        return
      }
      recipient = trimmed
    }

    setSending(true)
    setFieldError('')
    setFormError('')
    setNotice('')
    onClearError?.()
    try {
      const payload = mode === 'phone' ? { phone: recipient } : { email: recipient }
      const { data, error } = await cloud.auth.sendOtp(payload)
      if (error) {
        setFormError(friendlyError(error, '验证码发送失败，请稍后重试'))
        return
      }
      setPending({
        channel: mode,
        recipient,
        verificationId: data.verificationId,
        isExistingUser: data.isExistingUser,
      })
      setCode('')
      setStep('code')
      setCooldown(60)
      setNotice('验证码已发送，请输入收到的 6 位验证码')
    } catch (error) {
      setFormError(friendlyError(error, '验证码发送失败，请稍后重试'))
    } finally {
      setSending(false)
    }
  }

  const handleResend = async () => {
    if (!pending || sending || cooldown > 0) return
    setSending(true)
    setFormError('')
    setNotice('')
    try {
      const payload =
        pending.channel === 'phone' ? { phone: pending.recipient } : { email: pending.recipient }
      const { data, error } = await cloud.auth.sendOtp(payload)
      if (error) {
        // 发送失败时保留上一次仍然有效的验证码挑战，不伪造“已发送”。
        setFormError(friendlyError(error, '验证码发送失败，请稍后重试'))
        return
      }
      setPending((prev) => ({
        ...prev,
        verificationId: data.verificationId,
        isExistingUser: data.isExistingUser,
      }))
      setCode('')
      setCooldown(60)
      setNotice('新的验证码已发送，请查收')
    } catch (error) {
      setFormError(friendlyError(error, '验证码发送失败，请稍后重试'))
    } finally {
      setSending(false)
    }
  }

  const handleVerify = async (event) => {
    event.preventDefault()
    if (verifying) return
    if (!pending) {
      setFormError('请先获取验证码')
      return
    }
    if (!/^\d{6}$/.test(code)) {
      setFieldError('请输入 6 位数字验证码')
      return
    }

    setVerifying(true)
    setFieldError('')
    setFormError('')
    try {
      const payload =
        pending.channel === 'phone' ? { phone: pending.recipient } : { email: pending.recipient }
      const { data, error } = await cloud.auth.verifyOtp({
        ...payload,
        verificationId: pending.verificationId,
        isExistingUser: pending.isExistingUser,
        token: code,
      })
      if (error) {
        setFormError(friendlyError(error, '验证码校验失败，请检查后重试'))
        return
      }
      const wasExisting = pending.isExistingUser
      setPending(null)
      onAuthenticated(data, { isExistingUser: wasExisting })
    } catch (error) {
      setFormError(friendlyError(error, '验证码校验失败，请检查后重试'))
    } finally {
      setVerifying(false)
    }
  }

  const handleWechatClick = async () => {
    if (wechatLoading) return
    setWechatLoading(true)
    setFormError('')
    onClearError?.()
    try {
      const result = await onWechatLogin?.()
      if (result?.error) setFormError(result.error)
    } catch (error) {
      setFormError(friendlyError(error, '微信登录暂时不可用，请使用手机号或邮箱验证码登录'))
    } finally {
      setWechatLoading(false)
    }
  }

  const backToForm = () => {
    if (verifying) return
    setStep('form')
    setPending(null)
    setCode('')
    setCooldown(0)
    setFieldError('')
    setFormError('')
    setNotice('')
    onClearError?.()
  }

  const activeValue = mode === 'phone' ? phone : email
  const channelLabel = mode === 'phone' ? '手机号' : '邮箱'

  return createPortal(
    <div
      className="modal-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) handleClose()
      }}
    >
      <div className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <button type="button" className="modal-close" aria-label="关闭登录弹窗" onClick={handleClose}>
          <X size={20} />
        </button>

        <div className="auth-visual" aria-hidden="true">
          <img src="/images/hero-night.jpg" alt="" />
          <div className="auth-visual-overlay" />
          <div className="auth-visual-content">
            <Logo light link={false} />
            <div className="auth-visual-quote">
              <p className="auth-quote-eyebrow">MEMBERS ONLY</p>
              <blockquote>
                “山野很大，
                <br />
                先去把装备准备好。”
              </blockquote>
              <p className="auth-quote-desc">
                登录后同步购物袋、领取优惠券，
                <br />
                并解锁云端商品图库。
              </p>
            </div>
            <span className="auth-visual-foot">SHANYE OUTDOOR · EST. 2018</span>
          </div>
        </div>

        <div className="auth-panel">
          <p className="auth-eyebrow">WELCOME TO SHANYE</p>
          <h2 id="auth-title">登录山野集</h2>
          <p className="auth-lead">新朋友验证后自动注册，老朋友直接回到你的山野账户。</p>

          {prompt && !formError && (
            <p className="auth-prompt">
              <Info size={15} aria-hidden="true" />
              {prompt}
            </p>
          )}

          <div className="auth-tabs" role="tablist" aria-label="选择验证方式">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'phone'}
              className={cn('auth-tab', mode === 'phone' && 'is-active')}
              onClick={() => switchMode('phone')}
            >
              手机号登录
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'email'}
              className={cn('auth-tab', mode === 'email' && 'is-active')}
              onClick={() => switchMode('email')}
            >
              邮箱验证码
            </button>
          </div>

          {step === 'form' ? (
            <div className="auth-form">
              <label className="form-label" htmlFor="auth-recipient">
                {channelLabel}
              </label>
              <div className={cn('input-shell', fieldError && 'has-error')}>
                {mode === 'phone' ? (
                  <Phone size={17} aria-hidden="true" />
                ) : (
                  <Mail size={17} aria-hidden="true" />
                )}
                <input
                  id="auth-recipient"
                  ref={firstInputRef}
                  type={mode === 'phone' ? 'tel' : 'email'}
                  inputMode={mode === 'phone' ? 'numeric' : 'email'}
                  autoComplete={mode === 'phone' ? 'tel' : 'email'}
                  maxLength={mode === 'phone' ? 11 : 80}
                  placeholder={mode === 'phone' ? '请输入 11 位手机号' : 'name@example.com'}
                  value={activeValue}
                  onChange={(event) => {
                    const next =
                      mode === 'phone'
                        ? event.target.value.replace(/\D/g, '').slice(0, 11)
                        : event.target.value
                    if (mode === 'phone') setPhone(next)
                    else setEmail(next)
                    clearErrors()
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault()
                      handleSend()
                    }
                  }}
                  aria-invalid={Boolean(fieldError)}
                  aria-describedby={fieldError ? 'auth-field-error' : undefined}
                />
              </div>
              {fieldError && (
                <p className="field-error" id="auth-field-error" role="alert">
                  {fieldError}
                </p>
              )}

              <button
                type="button"
                className="btn btn-primary btn-block btn-lg auth-submit"
                disabled={sending || cooldown > 0}
                onClick={handleSend}
              >
                {sending ? '正在发送…' : cooldown > 0 ? `重新发送 (${cooldown}s)` : '获取验证码'}
              </button>

              <p className="auth-hint">
                {mode === 'phone'
                  ? '未注册的手机号验证后将自动创建账号，无需设置密码。'
                  : '未注册的邮箱验证后将自动创建账号，无需设置密码。'}
              </p>

              {formError && (
                <div className="auth-error" role="alert">
                  <AlertCircle size={16} aria-hidden="true" />
                  <span>{formError}</span>
                </div>
              )}
            </div>
          ) : (
            <form className="auth-form" onSubmit={handleVerify} noValidate>
              <div className="auth-recipient">
                <span>
                  验证码已发送至 <strong>{maskRecipient(pending?.recipient, pending?.channel)}</strong>
                </span>
                <button type="button" className="link-btn" onClick={backToForm} disabled={verifying}>
                  更换{channelLabel}
                </button>
              </div>

              {notice && (
                <p className="auth-notice" role="status">
                  <CheckCircle2 size={15} aria-hidden="true" />
                  {notice}
                </p>
              )}

              <label className="form-label" htmlFor="auth-code">
                6 位验证码
              </label>
              <input
                id="auth-code"
                ref={codeInputRef}
                className={cn('code-input', fieldError && 'has-error')}
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="••••••"
                value={code}
                onChange={(event) => {
                  setCode(event.target.value.replace(/\D/g, '').slice(0, 6))
                  clearErrors()
                }}
                aria-invalid={Boolean(fieldError)}
                aria-describedby={fieldError ? 'auth-field-error' : undefined}
              />
              {fieldError && (
                <p className="field-error" id="auth-field-error" role="alert">
                  {fieldError}
                </p>
              )}

              <button
                type="submit"
                className="btn btn-primary btn-block btn-lg auth-submit"
                disabled={verifying || sending}
              >
                {verifying ? '正在验证…' : '登录 / 注册'}
              </button>

              <div className="auth-resend">
                <span>没收到验证码？</span>
                <button
                  type="button"
                  className="link-btn"
                  disabled={cooldown > 0 || sending}
                  onClick={handleResend}
                >
                  {sending ? '发送中…' : cooldown > 0 ? `${cooldown}s 后可重新发送` : '重新发送验证码'}
                </button>
              </div>

              {formError && (
                <div className="auth-error" role="alert">
                  <AlertCircle size={16} aria-hidden="true" />
                  <span>{formError}</span>
                </div>
              )}
            </form>
          )}

          <div className="auth-divider">
            <span>或使用以下方式</span>
          </div>

          <button
            type="button"
            className="btn btn-wechat btn-block"
            disabled={wechatLoading || verifying || sending}
            onClick={handleWechatClick}
          >
            <WechatIcon size={19} />
            {wechatLoading ? '正在前往微信授权…' : '微信登录'}
          </button>

          {isLocalPreview && (
            <p className="auth-preview-note">
              <Info size={14} aria-hidden="true" />
              本地预览地址无法完成微信授权回调，请先使用手机号或邮箱验证码登录；发布到线上域名后即可使用微信登录。
            </p>
          )}

          <p className="auth-terms">
            登录即表示你已阅读并同意 <span>《用户服务协议》</span> 与 <span>《隐私政策》</span>
          </p>
        </div>
      </div>
    </div>,
    document.body,
  )
}
