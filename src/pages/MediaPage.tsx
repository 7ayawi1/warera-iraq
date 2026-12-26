import React from 'react';
import {
  Archive,
  Crown,
  ScrollText,
  Newspaper,
  Copy,
  Check,
  Calendar,
} from 'lucide-react';
import type { AdminConfig, IraqSnapshot } from '../types';
import {
  copyText,
  EVENT_TYPE_AR,
  fmtCompact,
  fmtDate,
  fmtDateTime,
  fmtNum,
  MINISTER_TITLE_AR,
} from '../lib/format';
import { CountryFlagBadge, MinistryBanner, StatCard, UserAvatar } from '../components/Atoms';

interface MediaPageProps {
  snap: IraqSnapshot;
  config: AdminConfig;
  onAskAi: (prompt: string) => void;
  onOpenAdmin: () => void;
}

type MediaTab = 'archive' | 'cabinet' | 'events' | 'discord';

export const MediaPage: React.FC<MediaPageProps> = ({
  snap,
  config,
  onAskAi,
  onOpenAdmin,
}) => {
  const [tab, setTab] = React.useState<MediaTab>('archive');
  const [reportType, setReportType] = React.useState<'daily' | 'war' | 'economy' | 'diplomacy'>('daily');
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null);

  const countriesById = React.useMemo(
    () => new Map(snap.countries.map((c) => [c._id, c])),
    [snap.countries]
  );

  const president = snap.government.president ? snap.users[snap.government.president] : null;
  const enemy = snap.iraq.enemy ? countriesById.get(snap.iraq.enemy) : null;
  const rulingParty = snap.parties.find((p) => p._id === snap.iraq.rulingParty)?.name || '—';

  const generatedReport = React.useMemo(() => {
    const iraq = snap.iraq;
    const totalCompanies = snap.iraqRegions.reduce((a, r) => a + r.companyCount, 0);
    if (reportType === 'war') {
      return [
        `⚔️ **نشرة عمليات وزارة الدفاع — العراق**`,
        `العدو الرسمي: **${enemy?.name || 'لا يوجد'}** | معارك نشطة: **${snap.activeBattles.length}**`,
        `الضرر الأسبوعي: **${fmtCompact(iraq.rankings?.weeklyCountryDamages?.value)}** (#${iraq.rankings?.weeklyCountryDamages?.rank})`,
        `أمر القيادة: ${config.pinnedOrderText}`,
        `أقرب الأهداف الاستراتيجية:`,
        ...snap.expansionTargets.slice(0, 3).map((t, i) => `${i + 1}. ${t.name} (${t.resource}, ${t.hops} hop, مخبأ ${t.bunkerLevel})`),
      ].join('\n');
    }
    if (reportType === 'economy') {
      return [
        `💰 **التقرير الاقتصادي اليومي — العراق**`,
        `نقد الخزينة: **${fmtNum(iraq.money, 2)}** | الدخل اليومي: **+${fmtNum(iraq.income?.total ?? 0, 2)}**`,
        `الثروة الوطنية: **${fmtCompact(iraq.rankings?.countryWealth?.value)}** (#${iraq.rankings?.countryWealth?.rank})`,
        `الضرائب: دخل ${iraq.taxes.income}% | سوق ${iraq.taxes.market}% | مدراء ${iraq.taxes.manager}%`,
        `الشركات داخل العراق: **${fmtNum(totalCompanies)}** | قيمة PP: **${snap.ppMoneyValue.toFixed(4)}**`,
      ].join('\n');
    }
    if (reportType === 'diplomacy') {
      return [
        `🌐 **إيجاز وزارة الخارجية — العراق**`,
        `التحالف: **${snap.alliance?.name || 'مستقل'}** (${snap.alliance?.memberCount ?? 0} دولة)`,
        `الحلفاء: **${iraq.allies.length}** | مواثيق الدفاع: **${iraq.defensivePacts?.length || 0}**`,
        `مكافأة تطوير التحالف: **+${snap.strategicBonuses?.bonuses?.developmentPercent ?? 0}%**`,
        `العدو الرسمي: **${enemy?.name || 'لا يوجد'}**`,
      ].join('\n');
    }
    return [
      `🇮🇶 **النشرة الوطنية اليومية — مركز قيادة العراق (WarEra)**`,
      `الرئيس: **${president?.username || '—'}** | الحزب الحاكم: **${rulingParty}**`,
      `التحالف: **${snap.alliance?.name || '—'}** | حلفاء: **${iraq.allies.length}** | مواثيق دفاع: **${iraq.defensivePacts?.length || 0}**`,
      `التعداد النشط: **#${iraq.rankings?.countryActivePopulation?.rank}** (${iraq.rankings?.countryActivePopulation?.value}) | التطوير: **#${iraq.rankings?.countryDevelopment?.rank}**`,
      `الضرر الأسبوعي: **${fmtCompact(iraq.rankings?.weeklyCountryDamages?.value)}** (#${iraq.rankings?.weeklyCountryDamages?.rank})`,
      `الخزينة: **${fmtNum(iraq.money, 2)}** | الدخل اليومي: **+${fmtNum(iraq.income?.total ?? 0, 2)}**`,
      `الإعلان الرسمي: ${config.customAnnouncement}`,
    ].join('\n');
  }, [reportType, snap, config, enemy, president, rulingParty]);

  const handleCopy = async (key: string, text: string) => {
    const ok = await copyText(text);
    if (ok) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <MinistryBanner
        kicker="MINISTRY OF MEDIA & ARCHIVE · وزارة الإعلام والأرشيف الوطني"
        title="التاريخ السياسي، الأرشيف، الأحداث ومنشورات ديسكورد — العراق"
        description="توثيق العهدات الرئاسية وتشكيلة الوزراء والانتخابات وسجل الأحداث التاريخية، مع مولّد نشرات وتقارير جاهزة للنشر الفوري في ديسكورد العراق."
        accent="amber"
        onAskAi={() => onAskAi('اكتب لي تقرير إعلامي رسمي جاهز للنشر في ديسكورد يلخّص وضع العراق الحالي في WarEra.')}
        aiLabel="توليد بيان بالذكاء الاصطناعي"
        extra={
          <button type="button" className="btn" onClick={onOpenAdmin}>
            إدارة الأرشيف
          </button>
        }
      />

      <div className="tabs-bar">
        <button type="button" className={`tab-btn ${tab === 'archive' ? 'active' : ''}`} onClick={() => setTab('archive')}>
          <Archive size={15} /> العهدات والأرشيف ({config.archiveEntries.length})
        </button>
        <button type="button" className={`tab-btn ${tab === 'cabinet' ? 'active' : ''}`} onClick={() => setTab('cabinet')}>
          <Crown size={15} /> الوزراء والصلاحيات ({snap.government.ministers?.length || 0})
        </button>
        <button type="button" className={`tab-btn ${tab === 'events' ? 'active' : ''}`} onClick={() => setTab('events')}>
          <ScrollText size={15} /> الانتخابات والأحداث ({snap.events.length})
        </button>
        <button type="button" className={`tab-btn ${tab === 'discord' ? 'active' : ''}`} onClick={() => setTab('discord')}>
          <Newspaper size={15} /> الأخبار ومولّد ديسكورد
        </button>
      </div>

      <div className="kpi-strip">
        <StatCard label="العهدات المؤرشفة" value={<span className="mono">{config.archiveEntries.length}</span>} sub="قابلة للتوسيع من لوحة التحكم" />
        <StatCard label="الانتخابات المرصودة" value={<span className="mono">{snap.elections.length}</span>} sub="رئاسة وكونغرس" />
        <StatCard label="الأحداث المسجّلة" value={<span className="mono">{snap.events.length}</span>} sub="آخر التطورات الرسمية" />
        <StatCard label="الوزراء الحاليون" value={<span className="mono">{snap.government.ministers?.length || 0}</span>} sub="مع كامل الصلاحيات" />
      </div>

      {tab === 'archive' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {config.archiveEntries.map((entry) => (
            <section key={entry.id} className="panel">
              <div className="panel-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span className="pill gold mono">عهدة #{entry.termNumber}</span>
                  <h2 className="panel-title">{entry.president}</h2>
                  <span className="pill">{entry.party}</span>
                </div>
                <span className="pill sky">
                  <Calendar size={12} /> {entry.startDate} — {entry.endDate}
                </span>
              </div>
              <p style={{ margin: '0 0 8px', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>{entry.notes}</p>
              {entry.warsSummary && (
                <div style={{ fontSize: '0.8rem', color: 'var(--amber-text)' }}>
                  الحروب والأزمات: {entry.warsSummary}
                </div>
              )}
            </section>
          ))}
        </div>
      )}

      {tab === 'cabinet' && (
        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">تشكيلة الوزراء وصلاحياتهم الرسمية</h2>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>الوزير</th>
                  <th>المنصب</th>
                  <th>تاريخ التعيين</th>
                  <th>عدد الصلاحيات</th>
                  <th>أبرز الصلاحيات</th>
                </tr>
              </thead>
              <tbody>
                {(snap.government.ministers || []).map((m, i) => {
                  const u = snap.users[m.user];
                  return (
                    <tr key={`${m.user}-${i}`}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <UserAvatar user={u} size={30} />
                          <div>
                            <div style={{ fontWeight: 700 }}>{u?.username || m.user.slice(0, 8)}</div>
                            {m.customTitle && <div style={{ fontSize: '0.7rem', color: 'var(--gold-text)' }}>{m.customTitle}</div>}
                          </div>
                        </div>
                      </td>
                      <td><span className="pill emerald">{MINISTER_TITLE_AR[m.title] || m.title}</span></td>
                      <td style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{fmtDate(m.appointedAt)}</td>
                      <td className="mono">{m.rights.length}</td>
                      <td>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                          {m.rights.slice(0, 4).map((rt) => (
                            <span key={rt} className="pill mono" style={{ fontSize: '0.66rem' }}>{rt}</span>
                          ))}
                          {m.rights.length > 4 && <span className="pill">+{m.rights.length - 4}</span>}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'events' && (
        <div className="grid-2">
          <section className="panel">
            <div className="panel-header">
              <h2 className="panel-title">آخر الأحداث الدبلوماسية والعسكرية ({snap.events.length})</h2>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 520, overflowY: 'auto' }}>
              {snap.events.map((ev) => {
                const evType = ev.data?.type || 'event';
                const label = EVENT_TYPE_AR[evType] || evType;
                const involved = (ev.countries || [])
                  .map((id) => countriesById.get(id))
                  .filter((c): c is NonNullable<typeof c> => Boolean(c));
                return (
                  <div key={ev._id} className="hero-stat-box" style={{ padding: 11 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '0.84rem' }}>{label}</strong>
                      <span style={{ fontSize: '0.71rem', color: 'var(--text-muted)' }}>{fmtDateTime(ev.createdAt)}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
                      {involved.map((c) => (
                        <span key={c._id} className="pill" style={{ gap: 5 }}>
                          <CountryFlagBadge code={c.code} name={c.name} />
                          {c.name}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="panel">
            <div className="panel-header">
              <h2 className="panel-title">سجل الانتخابات ({snap.elections.length})</h2>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9, maxHeight: 520, overflowY: 'auto' }}>
              {snap.elections.map((el) => (
                <div key={el._id} className="hero-stat-box" style={{ padding: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="pill gold">{el.type || 'انتخابات'}</span>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{fmtDate(el.createdAt || el.startAt)}</span>
                  </div>
                  <div style={{ fontSize: '0.82rem', marginTop: 6 }}>
                    {el.electedCandidates?.length
                      ? `عدد الفائزين/المنتخبين: ${el.electedCandidates.length}`
                      : el.winner
                        ? `الفائز: ${snap.users[el.winner]?.username || el.winner.slice(0, 8)}`
                        : `الحالة: ${el.status || 'مكتملة'}`}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {tab === 'discord' && (
        <div className="grid-2">
          <section className="panel">
            <div className="panel-header">
              <h2 className="panel-title">مولّد تقارير ديسكورد الرسمية</h2>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => handleCopy('disc', generatedReport)}>
                {copiedKey === 'disc' ? <Check size={14} /> : <Copy size={14} />}
                <span>{copiedKey === 'disc' ? 'تم النسخ' : 'نسخ التقرير'}</span>
              </button>
            </div>
            <div className="segmented" style={{ marginBottom: 12 }}>
              <button type="button" className={reportType === 'daily' ? 'active' : ''} onClick={() => setReportType('daily')}>يومي شامل</button>
              <button type="button" className={reportType === 'war' ? 'active' : ''} onClick={() => setReportType('war')}>عمليات</button>
              <button type="button" className={reportType === 'economy' ? 'active' : ''} onClick={() => setReportType('economy')}>اقتصاد</button>
              <button type="button" className={reportType === 'diplomacy' ? 'active' : ''} onClick={() => setReportType('diplomacy')}>خارجية</button>
            </div>
            <pre
              className="hero-stat-box"
              style={{
                whiteSpace: 'pre-wrap',
                fontFamily: 'inherit',
                fontSize: '0.85rem',
                lineHeight: 1.7,
                margin: 0,
              }}
            >
              {generatedReport}
            </pre>
          </section>

          <section className="panel">
            <div className="panel-header">
              <h2 className="panel-title">آخر المقالات المنشورة في WarEra</h2>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9, maxHeight: 420, overflowY: 'auto' }}>
              {snap.articles.slice(0, 12).map((art) => (
                <div key={art._id} className="hero-stat-box" style={{ padding: 11 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.85rem' }}>{art.title}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
                    الكاتب: {art.author ? snap.users[art.author]?.username || art.author.slice(0, 8) : '—'} · {fmtDate(art.publishedAt || art.createdAt)}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
