import React from 'react';
import { Globe2, ShieldAlert, Handshake, Gem, MapPin } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import type { IraqSnapshot } from '../types';
import { fmtCompact, fmtNum, labelResource } from '../lib/format';
import { CountryFlagBadge, MinistryBanner, StatCard } from '../components/Atoms';

interface ForeignPageProps {
  snap: IraqSnapshot;
  onAskAi: (prompt: string) => void;
}

type ForeignTab = 'alliance' | 'threats' | 'pacts' | 'bonuses';

export const ForeignPage: React.FC<ForeignPageProps> = ({ snap, onAskAi }) => {
  const [tab, setTab] = React.useState<ForeignTab>('alliance');
  const iraq = snap.iraq;

  const countriesById = React.useMemo(
    () => new Map(snap.countries.map((c) => [c._id, c])),
    [snap.countries]
  );

  const allianceMembers = React.useMemo(() => {
    const raw = (snap.alliance?.memberCountries || []) as Array<string | { country?: string }>;
    const ids = raw
      .map((item) => (typeof item === 'string' ? item : item?.country || ''))
      .filter(Boolean);
    const fallbackIds = ids.length > 0 ? ids : snap.strategicBonuses?.countryIds || [];
    return fallbackIds
      .map((id) => countriesById.get(id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c))
      .sort((a, b) => b.development - a.development);
  }, [snap.alliance, snap.strategicBonuses, countriesById]);

  const enemyCountry = iraq.enemy ? countriesById.get(iraq.enemy) : null;
  const warsCountries = (iraq.warsWith || [])
    .map((id) => countriesById.get(id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));
  const neighborCountries = snap.neighborCountryIds
    .map((id) => countriesById.get(id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));
  const pactCountries = (iraq.defensivePacts || [])
    .map((id) => countriesById.get(id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));
  const allyCountries = iraq.allies
    .map((id) => countriesById.get(id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  const compData = [
    snap.iraqSlim,
    ...neighborCountries.slice(0, 6),
  ]
    .filter(Boolean)
    .map((c) => ({
      name: c.name,
      allies: c.alliesCount,
      dev: Math.round(c.development),
      regions: c.regionsCount,
    }));

  const bonuses = snap.strategicBonuses?.bonuses;
  const stratRegions = snap.strategicBonuses?.regionIds || {};

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <MinistryBanner
        kicker="MINISTRY OF FOREIGN AFFAIRS · وزارة الخارجية والدبلوماسية"
        title="التحالف الدولي، المواثيق وشبكة الجوار — العراق"
        description="متابعة عضوية العراق في التحالف الدولي، الدول الحليفة ومواثيق الدفاع المشترك، الأعداء الرسميين، ومقارنة القوى الإقليمية ومكافآت الموارد الاستراتيجية."
        accent="sky"
        onAskAi={() => onAskAi('حلل لي وضع العراق الدبلوماسي في تحالف P.A.S.T.A. وتهديدات الجيران ومواثيق الدفاع المشترك.')}
        aiLabel="اسأل مستشار الخارجية"
      />

      <div className="tabs-bar">
        <button type="button" className={`tab-btn ${tab === 'alliance' ? 'active' : ''}`} onClick={() => setTab('alliance')}>
          <Globe2 size={15} /> التحالف والشركاء ({allianceMembers.length})
        </button>
        <button type="button" className={`tab-btn ${tab === 'threats' ? 'active' : ''}`} onClick={() => setTab('threats')}>
          <ShieldAlert size={15} /> الأعداء والجوار ({warsCountries.length})
        </button>
        <button type="button" className={`tab-btn ${tab === 'pacts' ? 'active' : ''}`} onClick={() => setTab('pacts')}>
          <Handshake size={15} /> مواثيق الدفاع والمقارنة ({pactCountries.length})
        </button>
        <button type="button" className={`tab-btn ${tab === 'bonuses' ? 'active' : ''}`} onClick={() => setTab('bonuses')}>
          <Gem size={15} /> الموارد الاستراتيجية للتحالف
        </button>
      </div>

      <div className="kpi-strip">
        <StatCard
          label="التحالف الدولي"
          value={<span style={{ color: 'var(--gold-text)' }}>{snap.alliance?.name || 'مستقل'}</span>}
          sub={`${snap.alliance?.memberCount ?? 0} دولة عضو`}
        />
        <StatCard
          label="الحلفاء ومواثيق الدفاع"
          value={<span className="mono">{iraq.allies.length}</span>}
          sub={`مواثيق دفاع مشترك: ${iraq.defensivePacts?.length || 0}`}
        />
        <StatCard
          label="العدو الرسمي المعلن"
          value={<span style={{ color: 'var(--danger-text)' }}>{enemyCountry?.name || 'لا يوجد'}</span>}
          sub={`دول في سجل الحروب: ${iraq.warsWith?.length || 0}`}
        />
        <StatCard
          label="مكافأة تطوير التحالف"
          value={<span className="mono" style={{ color: 'var(--emerald-text)' }}>+{bonuses?.developmentPercent ?? 0}%</span>}
          sub={`مكافأة الإنتاج: +${bonuses?.productionPercent ?? 0}%`}
        />
      </div>

      {tab === 'alliance' && (
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">أعضاء تحالف {snap.alliance?.name || '—'} ({allianceMembers.length} دولة)</h2>
              <p className="panel-subtitle">ترتيب الشركاء حسب التطوير الإقليمي وإجمالي الأقاليم والحلفاء.</p>
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>الدولة</th>
                  <th>الأقاليم</th>
                  <th>التطوير</th>
                  <th>الحلفاء</th>
                  <th>الضرائب</th>
                  <th>الخزينة</th>
                </tr>
              </thead>
              <tbody>
                {allianceMembers.map((c) => (
                  <tr key={c._id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <CountryFlagBadge code={c.code} name={c.name} />
                        <strong>{c.name}</strong>
                        {c._id === iraq._id && <span className="pill gold">العراق</span>}
                      </div>
                    </td>
                    <td className="mono">{c.regionsCount}</td>
                    <td className="mono" style={{ fontWeight: 700 }}>{fmtNum(c.development, 1)}</td>
                    <td className="mono">{c.alliesCount}</td>
                    <td className="mono">{c.taxes?.income ?? 0}% / {c.taxes?.market ?? 0}%</td>
                    <td className="mono">{fmtCompact(c.money)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'threats' && (
        <div className="grid-2">
          <section className="panel">
            <div className="panel-header">
              <h2 className="panel-title" style={{ color: 'var(--danger-text)' }}>
                سجل الحروب والعداء ({warsCountries.length})
              </h2>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {warsCountries.map((c) => (
                <div
                  key={c._id}
                  className="hero-stat-box"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    borderColor: c._id === iraq.enemy ? 'rgba(225,29,72,0.4)' : undefined,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <CountryFlagBadge code={c.code} name={c.name} />
                    <strong>{c.name}</strong>
                    {c._id === iraq.enemy && <span className="pill danger">العدو الرسمي</span>}
                  </div>
                  <div className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    {c.regionsCount} أقاليم · {c.alliesCount} حليف
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="panel">
            <div className="panel-header">
              <h2 className="panel-title">
                <MapPin size={17} style={{ color: 'var(--amber-text)' }} />
                دول الجوار المباشر ({neighborCountries.length})
              </h2>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {neighborCountries.map((c) => {
                const isAlly = iraq.allies.includes(c._id);
                const isEnemy = c._id === iraq.enemy || (iraq.warsWith || []).includes(c._id);
                const al = c.alliance ? snap.alliances[c.alliance] : null;
                return (
                  <div key={c._id} className="hero-stat-box" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <CountryFlagBadge code={c.code} name={c.name} />
                      <strong>{c.name}</strong>
                      {isAlly && <span className="pill emerald">حليف</span>}
                      {isEnemy && <span className="pill danger">تهديد / حرب</span>}
                      {!isAlly && !isEnemy && <span className="pill">محايد</span>}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.76rem' }}>
                      {al && <span className="pill sky">{al.name}</span>}
                      <span className="mono">{c.alliesCount} حليف · {c.regionsCount} إقليم</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {tab === 'pacts' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <section className="panel">
            <div className="panel-header">
              <h2 className="panel-title">مقارنة التطوير الإقليمي مع الجيران</h2>
            </div>
            <div style={{ width: '100%', height: 270, direction: 'ltr' }}>
              <ResponsiveContainer>
                <BarChart data={compData} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                  <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                  <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border)',
                      borderRadius: 10,
                    }}
                  />
                  <Bar dataKey="dev" name="التطوير" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <div className="grid-2">
            <section className="panel">
              <div className="panel-header">
                <h2 className="panel-title">مواثيق الدفاع المشترك ({pactCountries.length})</h2>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {pactCountries.map((c) => (
                  <span key={c._id} className="pill emerald" style={{ gap: 6, padding: '5px 10px' }}>
                    <CountryFlagBadge code={c.code} name={c.name} />
                    {c.name}
                  </span>
                ))}
              </div>
            </section>
            <section className="panel">
              <div className="panel-header">
                <h2 className="panel-title">قائمة الحلفاء ({allyCountries.length})</h2>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                {allyCountries.map((c) => (
                  <span key={c._id} className="pill" style={{ gap: 6 }}>
                    <CountryFlagBadge code={c.code} name={c.name} />
                    {c.name}
                  </span>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {tab === 'bonuses' && (
        <div className="grid-2">
          <section className="panel">
            <div className="panel-header">
              <h2 className="panel-title">مكافآت المهارات من التحالف</h2>
            </div>
            <div className="grid-2">
              {Object.entries(bonuses?.skills || {}).map(([skill, val]) => (
                <div key={skill} className="hero-stat-box">
                  <div className="hero-stat-label">{skill}</div>
                  <div className="hero-stat-val mono" style={{ color: 'var(--emerald-text)' }}>+{val}</div>
                </div>
              ))}
              <div className="hero-stat-box">
                <div className="hero-stat-label">تطوير الأقاليم</div>
                <div className="hero-stat-val mono" style={{ color: 'var(--gold-text)' }}>+{bonuses?.developmentPercent ?? 0}%</div>
              </div>
              <div className="hero-stat-box">
                <div className="hero-stat-label">مكافأة الإنتاج</div>
                <div className="hero-stat-val mono" style={{ color: 'var(--sky-text)' }}>+{bonuses?.productionPercent ?? 0}%</div>
              </div>
            </div>
          </section>

          <section className="panel">
            <div className="panel-header">
              <h2 className="panel-title">أقاليم الموارد الاستراتيجية للتحالف</h2>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {Object.entries(stratRegions).map(([res, rids]) => (
                <div key={res} className="hero-stat-box" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <strong>{labelResource(res)}</strong>
                    <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{res}</div>
                  </div>
                  <span className="pill gold mono">{Array.isArray(rids) ? rids.length : 0} إقليم</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
