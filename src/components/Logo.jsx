import { cn } from '../lib/format'

export function Logo({ light = false, link = true, onClick }) {
  const content = (
    <>
      <span className="logo-mark" aria-hidden="true">
        <svg viewBox="0 0 40 40" role="presentation">
          <circle cx="28.5" cy="11" r="5" fill="#e2703a" />
          <path d="M3.5 31.5 15.8 13l7.8 11.6L28 18.2l8.5 13.3z" fill="#f5f1e8" />
          <path d="M5 34h30" stroke="#f5f1e8" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      </span>
      <span className="logo-type">
        <strong>山野集</strong>
        <small>SHANYE OUTDOOR</small>
      </span>
    </>
  )

  if (!link) {
    return <div className={cn('logo', light && 'logo-light')}>{content}</div>
  }
  return (
    <a
      href="#home"
      className={cn('logo', light && 'logo-light')}
      aria-label="山野集 · 回到首页"
      onClick={onClick}
    >
      {content}
    </a>
  )
}

export function WechatIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M9.3 4C5.3 4 2 6.7 2 10.1c0 1.9 1.1 3.6 2.8 4.8l-.7 2.2 2.5-1.3c.8.2 1.7.4 2.7.4h.5c-.2-.6-.3-1.2-.3-1.9 0-3.3 3.1-5.9 7-5.9h.5C16.3 5.8 13.1 4 9.3 4Zm-2.5 3.2a.9.9 0 1 1 0 1.8.9.9 0 0 1 0-1.8Zm5 0a.9.9 0 1 1 0 1.8.9.9 0 0 1 0-1.8Z" />
      <path d="M22 14.2c0-2.7-2.7-4.9-6-4.9s-6 2.2-6 4.9 2.7 4.9 6 4.9c.7 0 1.4-.1 2-.3l2.1 1.1-.6-1.8c1.5-.9 2.5-2.3 2.5-3.9Zm-8-1.4a.8.8 0 1 1 0 1.6.8.8 0 0 1 0-1.6Zm4 0a.8.8 0 1 1 0 1.6.8.8 0 0 1 0-1.6Z" />
    </svg>
  )
}
