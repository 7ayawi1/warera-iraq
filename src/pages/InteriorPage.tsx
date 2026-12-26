import React from 'react';
import { Building2, Users, AlertTriangle, Map as MapIcon } from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from 'recharts';
import type { IraqSnapshot } from '../types';
import { fmtCompact, fmtNum, timeAgoAr } from '../lib/format';
import { MinistryBanner, ProgressBar, StatCard, UserAvatar } from '../components/Atoms';

interface InteriorPageProps {
  snap: IraqSnapshot;
  onAskAi: (prompt: string) => void;
}

type InteriorTab = 'congress' | 'citizens' | 'unrest' | 'regions';

const COLORS = ['#10b981', '#e0a82e', '#0ea5e9', '#e11d48', '#f97316', '#14b8a6', '#84cc16', '#64748b', '#06b6d4', '#f43f5e'];

export const InteriorPage: React.FC<InteriorPageProps> = ({ snap, onAskAi }) => {
  const [tab, setTab] = React.useState<InteriorTab>('congress');
  const [citizenQuery, setCitizenQuery] = React.useState('');

  const partyById = React.useMemo(
    () => new Map(snap.parties.map((p) => [p._id, p])),
    [snap.parties]
  );

  const congressDistribution = React.useMemo(() => {
    const counts: Record<string, number> = {};
    for (const s of snap.congressSeats) {
      const name = (s.party && partyById.get(s.party)?.name) || 'مستقل';
      counts[name] = (counts[name] || 0) + 1;
    }
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [snap.congressSeats, partyById]);

  const citizensList = React.useMemo(() => {
    const q = citizenQuery.trim().toLowerCase();
    return Object.values(snap.users)
      .filter((u) => !q || u.username.toLowerCase().includes(q))
      .sort((a, b) => (b.level ?? 0) - (a.level ?? 0));
  }, [snap.users, citizenQuery]);

  const unrestBar = snap.iraq.unrest?.bar ?? 0;
  const unrestMax = snap.iraq.unrest?.barMax ?? 1;
  const unrestPct = Math.min(100, (unrestBar / unrestMax) * 100);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <MinistryBanner
        kicker="MINISTRY OF INTERIOR · وزارة الداخلية والرقابة"
        title="الكونغرس، المواطنين، الاستقرار والأقاليم — العراق"
        description="متابعة توزيع مقاعد الكونغرس والأحزاب، سجل المواطنين ونشاطهم، مؤشر الاضطرابات الداخلية والمقاومات، وحالة البنية التحتية في جميع الأقاليم العراقية."
        accent="emerald"
        onAskAi={() => onAskAi('قدّم لي تقييم وزارة الداخلية للاستقرار الداخلي، توزيع الكونغرس، وأولويات تطوير الأقاليم العراقية.')}
        aiLabel="اسأل مستشار الداخلية"
      />

      <div className="tabs-bar">
        <button type="button" className={`tab-btn ${tab === 'congress' ? 'active' : ''}`} onClick={() => setTab('congress')}>
          <Building2 size={15} /> الكونغرس ({snap.congressSeats.length})
        </button>
        <button type="button" className={`tab-btn ${tab === 'citizens' ? 'active' : ''}`} onClick={() => setTab('citizens')}>
          <Users size={15} /> سجل المواطنين ({Object.keys(snap.users).length})
        </button>
        <button type="button" className={`tab-btn ${tab === 'unrest' ? 'active' : ''}`} onClick={() => setTab('unrest')}>
          <AlertTriangle size={15} /> الاستقرار والاضطرابات
        </button>
        <button type="button" className={`tab-btn ${tab === 'regions' ? 'active' : ''}`} onClick={() => setTab('regions')}>
          <MapIcon size={15} /> الأقاليم والبنية التحتية ({snap.iraqRegions.length})
        </button>
      </div>

      <div className="kpi-strip">
        <StatCard
          label="التعداد النشط (عالمياً)"
          value={<span className="mono">{fmtNum(snap.iraq.rankings?.countryActivePopulation?.value)}</span>}
          sub={`المرتبة العالمية #${snap.iraq.rankings?.countryActivePopulation?.rank} (ماسي)`}
        />
        <StatCard
          label="مقاعد الكونغرس"
          value={<span className="mono">{snap.congressSeats.length}</span>}
          sub={`ممثلة بـ ${congressDistribution.length} كتل حزبية`}
        />
        <StatCard
          label="نسبة الاستقرار الداخلي"
          value={<span className="mono" style={{ color: 'var(--emerald-text)' }}>{(100 - unrestPct).toFixed(1)}%</span>}
          sub={`اضطراب: ${fmtNum(unrestBar)} / ${fmtNum(unrestMax)}`}
        />
        <StatCard
          label="الأقاليم العراقية"
          value={<span className="mono">{snap.iraqRegions.length}</span>}
          sub={`تطوير كلي: ${fmtNum(snap.iraq.rankings?.countryDevelopment?.value, 1)} (#${snap.iraq.rankings?.countryDevelopment?.rank})`}
        />
      </div>

      {tab === 'congress' && (
        <div className="grid-2">
          <section className="panel">
            <div className="panel-header">
              <h2 className="panel-title">توزيع مقاعد الكونغرس حسب الأحزاب</h2>
            </div>
            <div style={{ width: '100%', height: 280, direction: 'ltr' }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={congressDistribution}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={95}
                    paddingAngle={2}
                  >
                    {congressDistribution.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border)',
                      borderRadius: 10,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="panel">
            <div className="panel-header">
              <h2 className="panel-title">أعضاء الكونغرس الحاليون ({snap.congressSeats.length})</h2>
            </div>
            <div className="table-wrap" style={{ maxHeight: 360, overflowY: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>العضو</th>
                    <th>الحزب</th>
                    <th>الحالة</th>
                  </tr>
                </thead>
                <tbody>
                  {snap.congressSeats.map((s) => {
                    const u = snap.users[s.user];
                    const p = s.party ? partyById.get(s.party) : null;
                    return (
                      <tr key={s.user}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <UserAvatar user={u} fallbackName={s.user} size={28} />
                            <span style={{ fontWeight: 700 }}>{u?.username || s.user.slice(0, 8)}</span>
                          </div>
                        </td>
                        <td style={{ fontSize: '0.78rem' }}>{p?.name || 'مستقل'}</td>
                        <td>
                          {s.hasLeftParty ? (
                            <span className="pill amber">غادر الحزب</span>
                          ) : (
                            <span className="pill emerald">نشط</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {tab === 'citizens' && (
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">سجل المواطنين والمسؤولين المرصودين ({citizensList.length})</h2>
              <p className="panel-subtitle">ابحث باسم اللاعب للاطلاع على المستوى والرتبة العسكرية وآخر ظهور.</p>
            </div>
            <input
              className="input"
              style={{ maxWidth: 260 }}
              placeholder="ابحث باسم اللاعب…"
              value={citizenQuery}
              onChange={(e) => setCitizenQuery(e.target.value)}
            />
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>اللاعب</th>
                  <th>المستوى</th>
                  <th>الرتبة العسكرية</th>
                  <th>إجمالي الضرر</th>
                  <th>آخر اتصال</th>
                </tr>
              </thead>
              <tbody>
                {citizensList.slice(0, 60).map((u) => (
                  <tr key={u._id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                        <UserAvatar user={u} size={30} />
                        <strong>{u.username}</strong>
                      </div>
                    </td>
                    <td className="mono">Lv {u.level ?? '—'}</td>
                    <td className="mono">{u.militaryRank ?? '—'}</td>
                    <td className="mono">{fmtCompact(u.damagesCount)}</td>
                    <td style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {timeAgoAr(u.lastConnectionAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'unrest' && (
        <div className="grid-2">
          <section className="panel">
            <div className="panel-header">
              <h2 className="panel-title">شريط الاضطراب الداخلي (Unrest Bar)</h2>
            </div>
            <div style={{ fontSize: '2rem', fontWeight: 900, marginBottom: 8 }} className="mono">
              {fmtNum(unrestBar)} / {fmtNum(unrestMax)}
            </div>
            <ProgressBar percent={unrestPct} color={unrestPct > 50 ? 'var(--danger)' : unrestPct > 20 ? 'var(--amber)' : 'var(--emerald)'} />
            <p style={{ fontSize: '0.83rem', color: 'var(--text-muted)', marginTop: 12 }}>
              الوضع الأمني الداخلي مستقر للغاية حالياً بنسبة <strong style={{ color: 'var(--emerald-text)' }}>{(100 - unrestPct).toFixed(2)}%</strong>.
              كلما اقترب الشريط من 100% ترتفع مخاطر اندلاع تمرد داخلي.
            </p>
          </section>

          <section className="panel">
            <div className="panel-header">
              <h2 className="panel-title">آخر المساهمات في شريط الاضطراب</h2>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>المستخدم</th>
                    <th>المورد</th>
                    <th>الكمية</th>
                    <th>الوقت</th>
                  </tr>
                </thead>
                <tbody>
                  {(snap.unrest?.results || []).slice(0, 10).map((row) => (
                    <tr key={row._id}>
                      <td>{snap.users[row.user]?.username || row.user.slice(0, 8)}</td>
                      <td><span className="pill">{row.resource}</span></td>
                      <td className="mono">{row.amount}</td>
                      <td style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{timeAgoAr(row.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {tab === 'regions' && (
        <div className="grid-2">
          {snap.iraqRegions.map((r) => (
            <section key={r._id} className="panel">
              <div className="panel-header">
                <div>
                  <h2 className="panel-title">
                    {r.name}
                    {r.isCapital && <span className="pill gold">العاصمة</span>}
                  </h2>
                  <p className="panel-subtitle">
                    المدينة الرئيسية: {r.mainCity || '—'} · البيئة: {r.biome || '—'}
                  </p>
                </div>
                <span className={`pill ${r.bunkerLevel >= 4 ? 'emerald' : r.bunkerLevel >= 2 ? 'amber' : 'danger'} mono`}>
                  مخبأ Lv {r.bunkerLevel}
                </span>
              </div>
              <div className="grid-3">
                <div className="hero-stat-box">
                  <div className="hero-stat-label">الدخل اليومي</div>
                  <div className="hero-stat-val mono" style={{ color: 'var(--emerald-text)' }}>+{r.income.toFixed(1)}</div>
                </div>
                <div className="hero-stat-box">
                  <div className="hero-stat-label">الشركات</div>
                  <div className="hero-stat-val mono">{fmtNum(r.companyCount)}</div>
                </div>
                <div className="hero-stat-box">
                  <div className="hero-stat-label">الموظفون</div>
                  <div className="hero-stat-val mono">{fmtNum(r.employeeCount)}</div>
                </div>
                <div className="hero-stat-box">
                  <div className="hero-stat-label">السكان</div>
                  <div className="hero-stat-val mono">{fmtNum(r.population)}</div>
                </div>
                <div className="hero-stat-box">
                  <div className="hero-stat-label">التطوير</div>
                  <div className="hero-stat-val mono">{r.development}</div>
                </div>
                <div className="hero-stat-box">
                  <div className="hero-stat-label">المقاومة</div>
                  <div className="hero-stat-val mono">{r.resistance} / {r.resistanceMax}</div>
                </div>
              </div>
              {r.borderCountries.length > 0 && (
                <div style={{ marginTop: 10, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  دول مجاورة على الحدود: <strong>{r.borderCountries.join('، ')}</strong>
                </div>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
