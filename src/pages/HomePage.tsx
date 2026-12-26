import React from 'react';
import {
  Shield,
  Globe2,
  Building2,
  TrendingUp,
  GraduationCap,
  Archive,
  Bot,
  SlidersHorizontal,
  ArrowLeft,
  ExternalLink,
  Printer,
  Swords,
  Crown,
  Users,
  Handshake,
  AlertTriangle,
  Copy,
  Check,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import type { AdminConfig, IraqSnapshot, PageId, ViewDensity } from '../types';
import {
  copyText,
  fmtCompact,
  fmtNum,
  GOV_TYPE_AR,
  MINISTER_TITLE_AR,
  TIER_AR,
} from '../lib/format';
import { CountryFlagBadge, IraqFlag, ProgressBar, UserAvatar } from '../components/Atoms';

interface HomePageProps {
  snap: IraqSnapshot;
  config: AdminConfig;
  density: ViewDensity;
  onNavigate: (page: PageId, aiContext?: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ snap, config, density, onNavigate }) => {
  const [copiedOrder, setCopiedOrder] = React.useState(false);

  const iraq = snap.iraq;
  const countriesById = React.useMemo(
    () => new Map(snap.countries.map((c) => [c._id, c])),
    [snap.countries]
  );

  const enemyCountry = iraq.enemy ? countriesById.get(iraq.enemy) : null;
  const rulingParty = snap.parties.find((p) => p._id === iraq.rulingParty);
  const president = snap.government.president ? snap.users[snap.government.president] : null;
  const vp = snap.government.vicePresident ? snap.users[snap.government.vicePresident] : null;
  const ministers = snap.government.ministers || [];
  const totalCompanies = snap.iraqRegions.reduce((a, r) => a + r.companyCount, 0);
  const capital = snap.iraqRegions.find((r) => r.isCapital) || snap.iraqRegions[0];
  const unrestPct = iraq.unrest?.barMax
    ? Math.min(100, ((iraq.unrest.bar ?? 0) / iraq.unrest.barMax) * 100)
    : 0;

  const ministries: Array<{
    id: PageId;
    title: string;
    desc: string;
    badge: string;
    icon: React.ReactNode;
    accent: string;
  }> = [
    {
      id: 'defense',
      title: 'وزارة الدفاع والعمليات',
      desc: 'خطط الموارد BFS، غرفة العمليات، المعارك، الوحدات العسكرية وتقارير الداميج.',
      badge: `${snap.expansionTargets.length} هدف · ${snap.activeBattles.length} معركة`,
      icon: <Shield size={19} />,
      accent: 'danger',
    },
    {
      id: 'foreign',
      title: 'وزارة الخارجية والدبلوماسية',
      desc: 'التحالف الدولي P.A.S.T.A.، مواثيق الدفاع، الأعداء ومكافآت الموارد.',
      badge: `${iraq.allies.length} حليف · ${iraq.defensivePacts?.length || 0} ميثاق`,
      icon: <Globe2 size={19} />,
      accent: 'sky',
    },
    {
      id: 'interior',
      title: 'وزارة الداخلية والرقابة',
      desc: 'مقاعد الكونغرس، الأحزاب، نشاط المواطنين، مؤشر الاضطرابات والأقاليم.',
      badge: `${snap.congressSeats.length} مقعد · استقرار ${(100 - unrestPct).toFixed(0)}%`,
      icon: <Building2 size={19} />,
      accent: 'emerald',
    },
    {
      id: 'economy',
      title: 'وزارة الاقتصاد والإنتاج',
      desc: 'أسعار السوق الفورية، توزيع الشركات، حاسبة الضرائب وإنفاق الجيش.',
      badge: `${fmtNum(totalCompanies)} شركة`,
      icon: <TrendingUp size={19} />,
      accent: 'gold',
    },
    {
      id: 'education',
      title: 'وزارة التعليم والتأهيل',
      desc: 'دليل المواطن الجديد، مسارات المهارات، حاسبة العائد وبنك المصطلحات.',
      badge: 'دليل تفاعلي',
      icon: <GraduationCap size={19} />,
      accent: 'teal',
    },
    {
      id: 'media',
      title: 'وزارة الإعلام والأرشيف',
      desc: 'العهدات الرئاسية، تشكيلة الوزراء، الانتخابات، الأحداث وتقارير ديسكورد.',
      badge: `${snap.events.length} حدث`,
      icon: <Archive size={19} />,
      accent: 'amber',
    },
  ];

  const rankCards = [
    { key: 'countryActivePopulation', label: 'التعداد النشط', fmt: (v: number) => fmtNum(v) },
    { key: 'countryDevelopment', label: 'التطوير الوطني', fmt: (v: number) => fmtNum(v, 1) },
    { key: 'countryDamages', label: 'الضرر الكلي', fmt: (v: number) => fmtCompact(v) },
    { key: 'weeklyCountryDamages', label: 'الضرر الأسبوعي', fmt: (v: number) => fmtCompact(v) },
    { key: 'countryWealth', label: 'الثروة الوطنية', fmt: (v: number) => fmtCompact(v) },
    { key: 'weeklyCountryDamagesPerCitizen', label: 'ضرر المواطن / أسبوع', fmt: (v: number) => fmtCompact(v) },
  ];

  const regionChartData = snap.iraqRegions.map((r) => ({
    name: r.name,
    income: r.income,
    companies: r.companyCount,
    dev: r.development,
  }));

  const handleCopyOrder = async () => {
    const ok = await copyText(config.pinnedOrderText);
    if (ok) {
      setCopiedOrder(true);
      setTimeout(() => setCopiedOrder(false), 1800);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Sovereign Hero Panel */}
      <section className="hero-panel">
        <div className="hero-header-row">
          <div>
            <div className="hero-kicker mono">SOVEREIGN COMMAND · البوابة الوطنية الرسمية</div>
            <h1 className="hero-title" style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <IraqFlag width={40} height={27} />
              <span>مركز قيادة جمهورية العراق</span>
              <span className="pill gold mono">WarEra</span>
            </h1>
            <p className="hero-desc">
              مستودع معلومات شفاف ومفصّل لكل مواطن عراقي، ومركز عمليات متكامل للوزارات الست (الدفاع، الخارجية، الداخلية، الاقتصاد، التعليم، والإعلام والأرشيف) مدعوم بالبيانات الحية من WarEra API ومستشار ذكي بالذكاء الاصطناعي.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-gold" onClick={() => onNavigate('ai')}>
              <Bot size={16} />
              <span>المستشار الذكي AI</span>
            </button>
            <button type="button" className="btn" onClick={() => onNavigate('admin')}>
              <SlidersHorizontal size={15} />
              <span>لوحة التحكم</span>
            </button>
            <button type="button" className="btn" onClick={() => window.print()}>
              <Printer size={15} />
              <span>طباعة / PDF</span>
            </button>
            {iraq.discordUrl && (
              <a
                href={iraq.discordUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-primary"
              >
                <ExternalLink size={15} />
                <span>ديسكورد العراق</span>
              </a>
            )}
          </div>
        </div>

        <div className="hero-stats-grid">
          <div className="hero-stat-box">
            <div className="hero-stat-label">نظام الحكم</div>
            <div className="hero-stat-val">{GOV_TYPE_AR[iraq.govType || ''] || iraq.govType || '—'}</div>
          </div>
          <div className="hero-stat-box">
            <div className="hero-stat-label">الحزب الحاكم</div>
            <div className="hero-stat-val" style={{ fontSize: '0.92rem' }}>
              {rulingParty?.name || '—'}
            </div>
          </div>
          <div className="hero-stat-box">
            <div className="hero-stat-label">التحالف الدولي</div>
            <div className="hero-stat-val" style={{ color: 'var(--gold-text)' }}>
              <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>{snap.alliance?.name || 'مستقل'}</span>
              {snap.alliance ? <span className="mono" style={{ fontSize: '0.72rem', marginRight: 6 }}>({snap.alliance.memberCount})</span> : null}
            </div>
          </div>
          <div className="hero-stat-box">
            <div className="hero-stat-label">الأقاليم والعاصمة</div>
            <div className="hero-stat-val">
              {snap.iraqRegions.length} أقاليم{' '}
              <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>({capital?.name || 'بغداد'})</span>
            </div>
          </div>
          <div className="hero-stat-box">
            <div className="hero-stat-label">الدخل اليومي للدولة</div>
            <div className="hero-stat-val mono" style={{ color: 'var(--emerald-text)' }}>
              +{fmtNum(iraq.income?.total ?? 0, 2)} / day
            </div>
          </div>
        </div>
      </section>

      {/* Pinned Command Order */}
      {config.pinnedOrderText && (
        <section
          className="panel"
          style={{
            borderColor: 'rgba(225, 29, 72, 0.3)',
            background: 'linear-gradient(135deg, var(--danger-soft), var(--bg-card))',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              <span className="icon-box" style={{ background: 'var(--danger-soft)', color: 'var(--danger-text)' }}>
                <Swords size={18} />
              </span>
              <div>
                <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--danger-text)' }}>
                  أمر القيادة المثبت · {enemyCountry ? `العدو الرسمي: ${enemyCountry.name}` : 'توجيه وطني'}
                </div>
                <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>{config.pinnedOrderText}</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn btn-sm" onClick={handleCopyOrder}>
                {copiedOrder ? <Check size={14} /> : <Copy size={14} />}
                <span>{copiedOrder ? 'تم النسخ' : 'نسخ الأمر'}</span>
              </button>
              <button type="button" className="btn btn-sm btn-danger" onClick={() => onNavigate('defense')}>
                <span>غرفة العمليات</span>
                <ArrowLeft size={14} />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* 6 Ministries Quick Portal */}
      <section>
        <div className="panel-header" style={{ marginBottom: 10 }}>
          <div>
            <h2 className="panel-title">ماذا تريد أن تعرف؟ — بوابات الوزارات الست</h2>
            <p className="panel-subtitle">انتقل مباشرة إلى أي وزارة أو أداة تحليلية أو مستشار ذكاء اصطناعي.</p>
          </div>
        </div>
        <div className="grid-3">
          {ministries.map((m) => (
            <button
              key={m.id}
              type="button"
              className="quick-card"
              onClick={() => onNavigate(m.id)}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                <span
                  className="icon-box"
                  style={{
                    background: `var(--${m.accent}-soft)`,
                    color: `var(--${m.accent}-text)`,
                  }}
                >
                  {m.icon}
                </span>
                <span className={`pill ${m.accent}`}>{m.badge}</span>
              </div>
              <div style={{ fontSize: '0.98rem', fontWeight: 800, color: 'var(--text)' }}>{m.title}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>{m.desc}</div>
              <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.76rem', fontWeight: 700, color: 'var(--emerald-text)' }}>
                <span>فتح القسم</span>
                <ArrowLeft size={13} />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Core National Indicators */}
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">المؤشرات الوطنية الأساسية والتصنيف العالمي</h2>
            <p className="panel-subtitle">مقارنة فورية لترتيب العراق بين 181 دولة في WarEra.</p>
          </div>
          <span className="pill emerald">آخر مزامنة live</span>
        </div>
        <div className="grid-3">
          {rankCards.map((rc) => {
            const entry = iraq.rankings?.[rc.key];
            const tierMeta = entry?.tier ? TIER_AR[entry.tier] : null;
            return (
              <div key={rc.key} className="hero-stat-box" style={{ padding: '14px 16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>{rc.label}</span>
                  {tierMeta && <span className={`pill ${tierMeta.tone}`}>{tierMeta.label}</span>}
                </div>
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 8 }}>
                  <span className="mono" style={{ fontSize: '1.35rem', fontWeight: 800 }}>
                    {entry ? rc.fmt(entry.value) : '—'}
                  </span>
                  <span className="mono" style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--gold-text)' }}>
                    #{entry?.rank ?? '—'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Cabinet & Leadership */}
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">
              <Crown size={18} style={{ color: 'var(--gold-text)' }} />
              التشكيلة الحكومية والوزارات الحالية
            </h2>
            <p className="panel-subtitle">الرئيس، نائبه، والوزراء المعيّنون رسمياً في خوادم WarEra.</p>
          </div>
          <button type="button" className="btn btn-sm" onClick={() => onNavigate('media')}>
            الأرشيف الحكومي
          </button>
        </div>

        <div className="grid-4">
          <div className="hero-stat-box" style={{ borderColor: 'var(--border-strong)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <UserAvatar user={president} fallbackName="PR" size={40} />
              <div>
                <span className="pill gold">رئيس الجمهورية</span>
                <div style={{ fontWeight: 800, marginTop: 3 }}>{president?.username || '—'}</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  Lv {president?.level ?? '—'} · {fmtCompact(president?.damagesCount)} ضرر
                </div>
              </div>
            </div>
          </div>

          <div className="hero-stat-box">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <UserAvatar user={vp} fallbackName="VP" size={40} />
              <div>
                <span className="pill sky">نائب الرئيس</span>
                <div style={{ fontWeight: 800, marginTop: 3 }}>{vp?.username || '—'}</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  Lv {vp?.level ?? '—'} · {fmtCompact(vp?.damagesCount)} ضرر
                </div>
              </div>
            </div>
          </div>

          {ministers.map((m, idx) => {
            const u = snap.users[m.user];
            const roleTitle = m.customTitle || MINISTER_TITLE_AR[m.title] || m.title;
            return (
              <div key={`${m.user}-${idx}`} className="hero-stat-box">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <UserAvatar user={u} fallbackName={roleTitle} size={38} />
                  <div style={{ minWidth: 0 }}>
                    <span className="pill emerald">{MINISTER_TITLE_AR[m.title] || m.title}</span>
                    <div style={{ fontWeight: 800, marginTop: 3 }}>{u?.username || m.user.slice(0, 8)}</div>
                    <div style={{ fontSize: '0.71rem', color: 'var(--text-muted)' }}>
                      {m.customTitle ? `${m.customTitle} · ` : ''}Lv {u?.level ?? '—'} · {m.rights.length} صلاحية
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Strategic Regions & Chart */}
      <div className="grid-2">
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">الأقاليم والتحصينات ({snap.iraqRegions.length})</h2>
              <p className="panel-subtitle">الدخل اليومي ومستوى المخبأ وعدد الشركات في كل إقليم عراقي.</p>
            </div>
            <button type="button" className="btn btn-sm" onClick={() => onNavigate('interior')}>
              تفاصيل الداخلية
            </button>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>الإقليم</th>
                  <th>المخبأ</th>
                  <th>الشركات</th>
                  <th>السكان</th>
                  <th>الدخل/يوم</th>
                </tr>
              </thead>
              <tbody>
                {[...snap.iraqRegions]
                  .sort((a, b) => b.income - a.income)
                  .map((r) => (
                    <tr key={r._id}>
                      <td>
                        <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span>{r.name}</span>
                          {r.isCapital && <span className="pill gold">العاصمة</span>}
                        </div>
                        {density === 'advanced' && r.borderCountries.length > 0 && (
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                            حدود: {r.borderCountries.join('، ')}
                          </div>
                        )}
                      </td>
                      <td>
                        <span className={`pill ${r.bunkerLevel >= 4 ? 'emerald' : r.bunkerLevel >= 2 ? 'amber' : 'danger'} mono`}>
                          Lv {r.bunkerLevel}
                        </span>
                      </td>
                      <td className="mono">{fmtNum(r.companyCount)}</td>
                      <td className="mono">{fmtNum(r.population)}</td>
                      <td className="mono" style={{ color: 'var(--emerald-text)', fontWeight: 700 }}>
                        +{r.income.toFixed(1)}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">الدخل اليومي حسب الأقاليم</h2>
              <p className="panel-subtitle">مقارنة مساهمة كل إقليم في خزينة الدولة.</p>
            </div>
          </div>
          <div style={{ width: '100%', height: 265, direction: 'ltr' }}>
            <ResponsiveContainer>
              <BarChart data={regionChartData} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                <XAxis dataKey="name" interval={0} tick={{ fill: 'var(--text-muted)', fontSize: 10 }} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border)',
                    borderRadius: 10,
                    color: 'var(--text)',
                  }}
                />
                <Bar dataKey="income" name="الدخل اليومي" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Diplomacy Snapshot + Stability */}
      <div className="grid-2">
        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">
              <Handshake size={18} style={{ color: 'var(--sky-text)' }} />
              الدبلوماسية وشبكة الردع الدفاعي
            </h2>
            <button type="button" className="btn btn-sm" onClick={() => onNavigate('foreign')}>
              وزارة الخارجية
            </button>
          </div>
          <div className="grid-3" style={{ marginBottom: 12 }}>
            <div className="hero-stat-box">
              <div className="hero-stat-label">الحلفاء</div>
              <div className="hero-stat-val mono">{iraq.allies.length}</div>
            </div>
            <div className="hero-stat-box">
              <div className="hero-stat-label">مواثيق الدفاع</div>
              <div className="hero-stat-val mono">{iraq.defensivePacts?.length || 0}</div>
            </div>
            <div className="hero-stat-box">
              <div className="hero-stat-label">حروب مسجّلة</div>
              <div className="hero-stat-val mono" style={{ color: 'var(--danger-text)' }}>
                {iraq.warsWith?.length || 0}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
            {enemyCountry && (
              <span className="pill danger">
                <AlertTriangle size={12} />
                العدو: {enemyCountry.name}
              </span>
            )}
            {(iraq.defensivePacts || []).slice(0, 8).map((cid) => {
              const c = countriesById.get(cid);
              if (!c) return null;
              return (
                <span key={cid} className="pill" style={{ gap: 6 }}>
                  <CountryFlagBadge code={c.code} name={c.name} />
                  {c.name}
                </span>
              );
            })}
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">
              <Users size={18} style={{ color: 'var(--emerald-text)' }} />
              مؤشر الاستقرار الداخلي وصدارة الكيانات
            </h2>
          </div>
          <div style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: 6 }}>
              <span>شريط الاضطراب الداخلي (Unrest)</span>
              <span className="mono">
                {fmtNum(iraq.unrest?.bar ?? 0)} / {fmtNum(iraq.unrest?.barMax ?? 0)} ({unrestPct.toFixed(1)}%)
              </span>
            </div>
            <ProgressBar percent={unrestPct} color={unrestPct > 50 ? 'var(--danger)' : 'var(--emerald)'} />
          </div>
          <div className="grid-2">
            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6 }}>
                أكبر الأحزاب العراقية
              </div>
              {snap.iraqParties.slice(0, 3).map((p) => (
                <div
                  key={p._id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.8rem',
                    padding: '5px 0',
                    borderBottom: '1px solid var(--border-subtle)',
                  }}
                >
                  <span style={{ fontWeight: 600 }}>{p.name}</span>
                  <span className="mono" style={{ color: 'var(--gold-text)' }}>{p.members?.length ?? 0} عضو</span>
                </div>
              ))}
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6 }}>
                أبرز الوحدات العسكرية
              </div>
              {snap.iraqMus.slice(0, 3).map((m) => (
                <div
                  key={m._id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.8rem',
                    padding: '5px 0',
                    borderBottom: '1px solid var(--border-subtle)',
                  }}
                >
                  <span style={{ fontWeight: 600 }}>{m.name}</span>
                  <span className="mono" style={{ color: 'var(--emerald-text)' }}>{m.members?.length ?? 0} جندي</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
