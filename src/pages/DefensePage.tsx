import React from 'react';
import {
  Crosshair,
  Swords,
  Users,
  Shield,
  Trophy,
  Copy,
  Check,
  Navigation,
} from 'lucide-react';
import type { IraqSnapshot } from '../types';
import {
  copyText,
  fmtCompact,
  fmtDateTime,
  fmtNum,
  labelResource,
  TIER_AR,
} from '../lib/format';
import { CountryFlagBadge, MinistryBanner, ProgressBar, StatCard, UserAvatar } from '../components/Atoms';

interface DefensePageProps {
  snap: IraqSnapshot;
  onAskAi: (prompt: string) => void;
}

type DefenseTab = 'expansion' | 'ops' | 'parties' | 'mus' | 'damage';

export const DefensePage: React.FC<DefensePageProps> = ({ snap, onAskAi }) => {
  const [tab, setTab] = React.useState<DefenseTab>('expansion');
  const [maxHops, setMaxHops] = React.useState(3);
  const [resFilter, setResFilter] = React.useState('all');
  const [sortBy, setSortBy] = React.useState<'hops' | 'dev' | 'cost' | 'allies'>('hops');
  const [hideAllies, setHideAllies] = React.useState(false);
  const [dmgMode, setDmgMode] = React.useState<'weekly' | 'total'>('weekly');
  const [copied, setCopied] = React.useState(false);

  const countriesById = React.useMemo(
    () => new Map(snap.countries.map((c) => [c._id, c])),
    [snap.countries]
  );

  const resourcesAvailable = React.useMemo(() => {
    const s = new Set<string>();
    snap.expansionTargets.forEach((t) => s.add(t.resource));
    return Array.from(s);
  }, [snap.expansionTargets]);

  const filteredTargets = React.useMemo(() => {
    return snap.expansionTargets
      .filter((t) => t.hops <= maxHops)
      .filter((t) => resFilter === 'all' || t.resource === resFilter)
      .filter((t) => !(hideAllies && t.ownerIsAlly))
      .sort((a, b) => {
        if (sortBy === 'dev') return b.development - a.development;
        if (sortBy === 'cost') return a.estCost - b.estCost;
        if (sortBy === 'allies') return a.ownerAlliesCount - b.ownerAlliesCount;
        return a.hops - b.hops || b.development - a.development;
      });
  }, [snap.expansionTargets, maxHops, resFilter, hideAllies, sortBy]);

  const directBorderTargets = snap.expansionTargets.filter((t) => t.hops === 1).length;
  const leaderboard = dmgMode === 'weekly' ? snap.topWeeklyUsers || [] : snap.topTotalUsers || [];

  const handleCopyTargets = async () => {
    const text = [
      `🎯 تقرير أهداف التوسع الاستراتيجي — وزارة الدفاع العراقية`,
      ...filteredTargets.slice(0, 10).map(
        (t, i) =>
          `${i + 1}. **${t.name}** (${labelResource(t.resource)}) · ${t.hops} قفزة · المالك: ${t.ownerName} · مخبأ ${t.bunkerLevel} · دفاع مشترك: ${t.ownerAlliesCount} دولة`
      ),
    ].join('\n');
    const ok = await copyText(text);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <MinistryBanner
        kicker="MINISTRY OF DEFENSE · وزارة الدفاع والعمليات"
        title="قيادة الدفاع والتخطيط العسكري — العراق"
        description="تُجمع هنا خطط احتلال الموارد الاستراتيجية ومسارات BFS الفعلية، غرفة العمليات القتالية، التكتلات الحزبية، الوحدات العسكرية، وتقارير الداميج الأسبوعية والكلية."
        accent="danger"
        onAskAi={() => onAskAi('قدّم لي خطة دفاع وتوسع عسكرية مفصلة للعراق بناءً على أقرب أهداف الموارد والمخابئ الحالية.')}
        aiLabel="اسأل مستشار الدفاع"
      />

      <div className="tabs-bar">
        <button type="button" className={`tab-btn ${tab === 'expansion' ? 'active' : ''}`} onClick={() => setTab('expansion')}>
          <Navigation size={15} /> خطط الموارد والتوسع
        </button>
        <button type="button" className={`tab-btn ${tab === 'ops' ? 'active' : ''}`} onClick={() => setTab('ops')}>
          <Swords size={15} /> غرفة العمليات ({snap.activeBattles.length} نشط)
        </button>
        <button type="button" className={`tab-btn ${tab === 'parties' ? 'active' : ''}`} onClick={() => setTab('parties')}>
          <Users size={15} /> التكتلات الحزبية ({snap.iraqParties.length})
        </button>
        <button type="button" className={`tab-btn ${tab === 'mus' ? 'active' : ''}`} onClick={() => setTab('mus')}>
          <Shield size={15} /> الوحدات العسكرية ({snap.iraqMus.length})
        </button>
        <button type="button" className={`tab-btn ${tab === 'damage' ? 'active' : ''}`} onClick={() => setTab('damage')}>
          <Trophy size={15} /> تقارير الداميج
        </button>
      </div>

      {/* KPI Row */}
      <div className="kpi-strip">
        <StatCard
          label="أهداف موارد مكتشفة"
          value={<span className="mono">{filteredTargets.length}</span>}
          sub={`ضمن ${maxHops} قفزات حدودية`}
          icon={<Crosshair size={14} />}
        />
        <StatCard
          label="موارد على الحدود مباشرة"
          value={<span className="mono" style={{ color: 'var(--gold-text)' }}>{directBorderTargets}</span>}
          sub="مسافة منطقة واحدة (1 Hop)"
        />
        <StatCard
          label="داميج الدولة (الأسبوع)"
          value={<span className="mono">{fmtCompact(snap.iraq.rankings?.weeklyCountryDamages?.value)}</span>}
          sub={`الكلي: ${fmtCompact(snap.iraq.rankings?.countryDamages?.value)} · #${snap.iraq.rankings?.weeklyCountryDamages?.rank}`}
        />
        <StatCard
          label="خزينة العمليات المتاحة"
          value={<span className="mono" style={{ color: 'var(--emerald-text)' }}>{fmtNum(snap.iraq.money, 1)}</span>}
          sub={`معارك نشطة: ${snap.activeBattles.length}`}
        />
      </div>

      {tab === 'expansion' && (
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">المناطق القريبة ذات الموارد الاستراتيجية ومسارات احتلالها</h2>
              <p className="panel-subtitle">يحسب تلقائياً أقصر طريق بالخريطة الفعلية نحو اليورانيوم أو الليثيوم أو الذهب أو المعادن النادرة مع مستوى المخابئ.</p>
            </div>
            <button type="button" className="btn btn-sm" onClick={handleCopyTargets}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
              <span>{copied ? 'تم النسخ' : 'نسخ التقرير لديسكورد'}</span>
            </button>
          </div>

          <div className="grid-4" style={{ marginBottom: 16 }}>
            <div>
              <label className="field-label" htmlFor="maxHopsSel">أقصى عدد مناطق (Hops)</label>
              <select id="maxHopsSel" className="select" value={maxHops} onChange={(e) => setMaxHops(Number(e.target.value))}>
                <option value={1}>منطقة واحدة (مجاورة مباشرة)</option>
                <option value={2}>حتى 2 مناطق</option>
                <option value={3}>حتى 3 مناطق</option>
                <option value={4}>حتى 4 مناطق</option>
                <option value={5}>حتى 5 مناطق</option>
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="resFilterSel">تصفية حسب المورد الاستراتيجي</label>
              <select id="resFilterSel" className="select" value={resFilter} onChange={(e) => setResFilter(e.target.value)}>
                <option value="all">جميع الموارد ({resourcesAvailable.length})</option>
                {resourcesAvailable.map((r) => (
                  <option key={r} value={r}>{labelResource(r)} ({r})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="sortSel">ترتيب الأهداف حسب</label>
              <select id="sortSel" className="select" value={sortBy} onChange={(e) => setSortBy(e.target.value as 'hops' | 'dev' | 'cost' | 'allies')}>
                <option value="hops">أقرب مسافة (عدد المناطق)</option>
                <option value="dev">أعلى تطوير وقيمة</option>
                <option value="cost">أقل تكلفة مالية</option>
                <option value="allies">أقل عدد حلفاء مدافعين</option>
              </select>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.82rem', cursor: 'pointer', paddingBottom: 8 }}>
                <input type="checkbox" checked={hideAllies} onChange={(e) => setHideAllies(e.target.checked)} />
                <span>إخفاء أهداف الدول الحليفة</span>
              </label>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {filteredTargets.map((t) => {
              const al = t.ownerAllianceId ? snap.alliances[t.ownerAllianceId] : null;
              return (
                <div
                  key={t.regionId}
                  className="hero-stat-box"
                  style={{
                    padding: '14px 16px',
                    borderColor: t.openWar
                      ? 'rgba(225, 29, 72, 0.35)'
                      : t.ownerIsEnemy
                        ? 'rgba(245, 158, 11, 0.35)'
                        : undefined,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '0.98rem' }}>{t.name}</strong>
                      <span className="pill gold">{labelResource(t.resource)}</span>
                      <span className="pill mono">{t.hops} hop</span>
                      {t.openWar && <span className="pill danger">حرب مفتوحة</span>}
                      {t.ownerIsEnemy && <span className="pill danger">عدو معلن</span>}
                      {t.ownerIsAlly && <span className="pill emerald">حليف</span>}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <CountryFlagBadge code={t.ownerCode} name={t.ownerName} />
                      <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>{t.ownerName}</span>
                      {al && <span className="pill sky">{al.name}</span>}
                    </div>
                  </div>
                  <div className="grid-4" style={{ marginTop: 10 }}>
                    <div style={{ fontSize: '0.78rem' }}>
                      <span style={{ color: 'var(--text-muted)' }}>مسار الاحتلال: </span>
                      <strong>{t.pathNames.join(' ← ')}</strong>
                    </div>
                    <div style={{ fontSize: '0.78rem' }}>
                      <span style={{ color: 'var(--text-muted)' }}>التكلفة التقديرية: </span>
                      <strong className="mono">{t.estCost} عملة</strong>
                    </div>
                    <div style={{ fontSize: '0.78rem' }}>
                      <span style={{ color: 'var(--text-muted)' }}>المخابئ / الوقت: </span>
                      <strong className="mono">Lv {t.pathBunkers} · ~{t.estHours}h</strong>
                    </div>
                    <div style={{ fontSize: '0.78rem' }}>
                      <span style={{ color: 'var(--text-muted)' }}>دفاع مشترك للهدف: </span>
                      <strong className="mono">{t.ownerAlliesCount} دولة · تطوير {t.development}</strong>
                    </div>
                  </div>
                </div>
              );
            })}
            {filteredTargets.length === 0 && (
              <div style={{ textAlign: 'center', padding: 28, color: 'var(--text-muted)' }}>
                لا توجد أهداف مطابقة للفلاتر الحالية.
              </div>
            )}
          </div>
        </section>
      )}

      {tab === 'ops' && (
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">غرفة العمليات — المعارك النشطة وسجل آخر {snap.recentBattles.length} معركة</h2>
              <p className="panel-subtitle">متابعة مباشرة للجبهات ومقاومات الأقاليم ومقارنة الداميج بين المهاجم والمدافع.</p>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {snap.recentBattles.map((b) => {
              const attC = b.attacker?.country ? countriesById.get(b.attacker.country) : null;
              const defC = b.defender?.country ? countriesById.get(b.defender.country) : null;
              const attDmg = b.attacker?.damages ?? 0;
              const defDmg = b.defender?.damages ?? 0;
              const tot = Math.max(1, attDmg + defDmg);
              const attPct = (attDmg / tot) * 100;
              const regName = b.defender?.region ? snap.regionNames?.[b.defender.region] || b.defender.region.slice(0, 8) : 'جبهة';
              const isActive = snap.activeBattles.includes(b._id);
              return (
                <div
                  key={b._id}
                  className="hero-stat-box"
                  style={{
                    padding: 14,
                    borderColor: isActive ? 'rgba(225,29,72,0.4)' : undefined,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {isActive ? <span className="pill danger">نشطة الآن</span> : <span className="pill">منتهية</span>}
                      <span className="pill amber">{b.type === 'resistance' ? 'مقاومة' : b.type || 'معركة'}</span>
                      <strong>{regName}</strong>
                    </div>
                    <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                      {fmtDateTime(b.createdAt)}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 6 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                      <CountryFlagBadge code={attC?.code} name={attC?.name} />
                      {attC?.name || 'مهاجم'} · <span className="mono">{fmtCompact(attDmg)}</span> ({b.attacker?.wonRoundsCount ?? 0} جولة)
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                      ({b.defender?.wonRoundsCount ?? 0} جولة) <span className="mono">{fmtCompact(defDmg)}</span> · {defC?.name || 'مدافع'}
                      <CountryFlagBadge code={defC?.code} name={defC?.name} />
                    </span>
                  </div>
                  <ProgressBar percent={attPct} color="var(--emerald)" />
                </div>
              );
            })}
          </div>
        </section>
      )}

      {tab === 'parties' && (
        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">التكتلات والأحزاب السياسية العراقية ({snap.iraqParties.length})</h2>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>الحزب</th>
                  <th>الأعضاء</th>
                  <th>المجلس</th>
                  <th>الوصف</th>
                </tr>
              </thead>
              <tbody>
                {snap.iraqParties.map((p) => (
                  <tr key={p._id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{p.name}</div>
                      {p._id === snap.iraq.rulingParty && <span className="pill gold">الحزب الحاكم</span>}
                    </td>
                    <td className="mono" style={{ fontWeight: 700 }}>{p.members?.length ?? 0}</td>
                    <td className="mono">{p.councilMembers?.length ?? 0}</td>
                    <td style={{ maxWidth: 420, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {p.description?.slice(0, 140) || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'mus' && (
        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">الوحدات العسكرية العراقية والجنود ({snap.iraqMus.length})</h2>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>الوحدة العسكرية</th>
                  <th>المستوى</th>
                  <th>الأعضاء</th>
                  <th>داميج الشهر</th>
                </tr>
              </thead>
              <tbody>
                {snap.iraqMus.map((m, i) => (
                  <tr key={m._id}>
                    <td className="mono">{i + 1}</td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{m.name}</div>
                      {m.description && (
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          {m.description.slice(0, 80)}
                        </div>
                      )}
                    </td>
                    <td><span className="pill emerald mono">Lv {m.leveling?.level ?? 1}</span></td>
                    <td className="mono" style={{ fontWeight: 700 }}>{m.members?.length ?? 0}</td>
                    <td className="mono">{fmtCompact(m.leveling?.monthlyDamages ?? 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'damage' && (
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">تقارير الداميج وصدارة المقاتلين العراقيين</h2>
              <p className="panel-subtitle">البيانات المباشرة من تصنيف ranking.getRankingPage.</p>
            </div>
            <div className="segmented">
              <button type="button" className={dmgMode === 'weekly' ? 'active' : ''} onClick={() => setDmgMode('weekly')}>
                الأسبوعي
              </button>
              <button type="button" className={dmgMode === 'total' ? 'active' : ''} onClick={() => setDmgMode('total')}>
                الكلي
              </button>
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>اللاعب</th>
                  <th>الترتيب العالمي</th>
                  <th>التصنيف</th>
                  <th>الوحدة العسكرية</th>
                  <th>إجمالي الضرر</th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.map((row, idx) => {
                  const u = snap.users[row.user];
                  const mu = row.mu ? snap.iraqMus.find((m) => m._id === row.mu) : null;
                  const tMeta = row.tier ? TIER_AR[row.tier] : null;
                  return (
                    <tr key={row._id}>
                      <td className="mono" style={{ fontWeight: 700 }}>{idx + 1}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                          <UserAvatar user={u} fallbackName={row.user} size={30} />
                          <div>
                            <div style={{ fontWeight: 700 }}>{u?.username || row.user.slice(0, 8)}</div>
                            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Lv {u?.level ?? '—'}</div>
                          </div>
                        </div>
                      </td>
                      <td className="mono" style={{ color: 'var(--gold-text)', fontWeight: 700 }}>#{row.rank}</td>
                      <td>{tMeta ? <span className={`pill ${tMeta.tone}`}>{tMeta.label}</span> : row.tier || '—'}</td>
                      <td style={{ fontSize: '0.78rem' }}>{mu?.name || '—'}</td>
                      <td className="mono" style={{ color: 'var(--emerald-text)', fontWeight: 800 }}>
                        {fmtCompact(row.value)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
