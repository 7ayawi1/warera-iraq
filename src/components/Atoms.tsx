import React from 'react';
import { Sparkles } from 'lucide-react';

export function IraqFlag({ width = 36, height = 24 }: { width?: number; height?: number }) {
  return (
    <svg width={width} height={height} viewBox="0 0 36 24" role="img" aria-label="علم العراق" style={{ borderRadius: 4, flexShrink: 0 }}>
      <rect width="36" height="8" fill="#ce1126" /><rect y="8" width="36" height="8" fill="#fff" /><rect y="16" width="36" height="8" fill="#000" />
      <text x="18" y="14.2" fontSize="6.5" fontWeight="700" textAnchor="middle" fill="#007a3d">الله أكبر</text>
    </svg>
  );
}

export function UserAvatar({ user, fallbackName, size = 34 }: any) {
  const name = user?.username || fallbackName || '?';
  const style = { width: size, height: size, flexShrink: 0 };
  return user?.avatarUrl
    ? <img className="avatar" style={style} src={user.avatarUrl} alt={name} loading="lazy" />
    : <span className="avatar-fallback" style={style}>{name.slice(0, 1).toUpperCase()}</span>;
}

export function CountryFlagBadge({ code, name }: any) {
  return (
    <span className="flag-badge">
      {code ? <img src={`https://flagcdn.com/24x18/${String(code).toLowerCase()}.png`} width={22} height={15} alt={name || code} /> : '🏳️'}
    </span>
  );
}

export function MinistryBanner({ kicker, title, description, onAskAi, aiLabel = 'اسأل المستشار', extra }: any) {
  return (
    <section className="ministry-banner">
      <div className="ministry-kicker">{kicker}</div>
      <h1 className="ministry-title">{title}</h1>
      <p className="ministry-desc">{description}</p>
      {(onAskAi || extra) && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {extra}
          {onAskAi && <button type="button" className="btn btn-primary" onClick={onAskAi}><Sparkles size={15} /> {aiLabel}</button>}
        </div>
      )}
    </section>
  );
}

export function StatCard({ label, value, sub, icon, style }: any) {
  return (
    <div className="kpi-card" style={style}>
      <div className="kpi-top"><span>{label}</span>{icon}</div>
      <div className="kpi-value">{value}</div>
      {sub && <div className="kpi-sub">{sub}</div>}
    </div>
  );
}

export function ProgressBar({ percent = 0, color = 'var(--emerald)' }: { percent?: number; color?: string }) {
  return (
    <div className="progress-track">
      <div className="progress-fill" style={{ width: `${Math.max(0, Math.min(100, percent || 0))}%`, background: color }} />
    </div>
  );
}
