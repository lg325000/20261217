import { ArrowUpRight } from 'lucide-react'
import { Logo } from './Logo'

const HELP_LINKS = ['按场景选购', '热销装备', '山野露营节', '优惠券说明']
const SERVICE_ITEMS = ['正品保障 · 假一赔十', '满 ¥399 顺丰包邮', '30 天无忧退换', '7×12 小时在线客服']

export function SiteFooter({ onNav }) {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-manifesto">
          <div>
            <span className="footer-kicker">SHANYE OUTDOOR · SINCE 2018</span>
            <h2>
              山野不是远方，
              <br />
              <em>是另一种生活。</em>
            </h2>
          </div>
          <div className="footer-stats">
            <div>
              <strong>120<sup>+</sup></strong>
              <span>合作营地与路线</span>
            </div>
            <div>
              <strong>36<sup>道</sup></strong>
              <span>装备实测工序</span>
            </div>
            <div>
              <strong>18<sup>万+</sup></strong>
              <span>山友的共同选择</span>
            </div>
          </div>
        </div>

        <div className="footer-grid">
          <div className="footer-brand">
            <Logo light link={false} />
            <p>
              山野集创立于 2018 年，我们只做一件事：把经得起山野考验的装备，交到真正要出发的人手里。少一点噱头，多一点可靠。
            </p>
            <div className="footer-socials">
              <span>小红书</span>
              <span>微信公众号</span>
              <span>抖音</span>
            </div>
          </div>

          <div className="footer-col">
            <h4>选购指南</h4>
            <ul>
              {HELP_LINKS.map((label, i) => (
                <li key={label}>
                  <button type="button" onClick={() => onNav(i)}>
                    {label}
                    <ArrowUpRight size={13} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-col">
            <h4>服务保障</h4>
            <ul>
              {SERVICE_ITEMS.map((label) => (
                <li key={label}>
                  <span>{label}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-col footer-contact">
            <h4>联系我们</h4>
            <p className="footer-contact-label">客服热线（每日 9:00 – 21:00）</p>
            <strong className="footer-phone">400-820-1898</strong>
            <p className="footer-contact-label">合作与售后</p>
            <span>hello@shanyecamp.cn</span>
            <p className="footer-contact-label">体验中心</p>
            <span>杭州市西湖区 · 山野集营地生活馆</span>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© 2026 山野集 SHANYE OUTDOOR. 本站为电商首页演示，结算与支付暂未接入。</span>
          <span>把家，搬进山野里。</span>
        </div>
      </div>
    </footer>
  )
}
