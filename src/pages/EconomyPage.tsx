import React from 'react';
import {
  TrendingUp,
  Factory,
  Landmark,
  ShieldCheck,
  Copy,
  Check,
  Calculator,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import type { AdminConfig, IraqSnapshot } from '../types';
import { copyText, fmtCompact, fmtNum, labelResource } from '../lib/format';
import { MinistryBanner, StatCard } from '../components/Atoms';

import { callWarEraProcedure } from '../lib/wareraClient';

// ---- تتبع التبرعات لخزينة العراق ----
// بمعاملة التبرع: buyerId هو المتبرع، و sellerCountryId هي الدولة المستلمة.
export function sumDonations(items: any[], since: number) {
  const byUser = new Map<string, { id: string; total: number; count: number; last: string }>();
  for (const t of items) {
    if (t.sellerCountryId !== DONATION_COUNTRY || !t.buyerId || !(t.money > 0)) continue;
    if (new Date(t.createdAt).getTime() < since) continue;
    const d = byUser.get(t.buyerId) || { id: t.buyerId, total: 0, count: 0, last: t.createdAt };
    d.total += t.money;
    d.count += 1;
    if (t.createdAt > d.last) d.last = t.createdAt;
    byUser.set(t.buyerId, d);
  }
  return [...byUser.values()].sort((a, b) => b.total - a.total);
}

const DONATION_COUNTRY = '683ddd2c24b5a2e114af15c3';
const MAX_PAGES = 30;

function DonationsTab({ users, apiKey }: { users: any; apiKey?: string }) {
  const [days, setDays] = React.useState(7);
  const [items, setItems] = React.useState<any[]>([]);
  const [names, setNames] = React.useState<Record<string, string>>({});
  const [status, setStatus] = React.useState<'loading' | 'done' | 'error'>('loading');
  const [partial, setPartial] = React.useState(false);
  const [error, setError] = React.useState('');
  const [reload, setReload] = React.useState(0);

  React.useEffect(() => {
    let stop = false;
    (async () => {
      setStatus('loading'); setItems([]); setPartial(false); setError('');
      const since = days ? Date.now() - days * 86400000 : 0;
      const all: any[] = [];
      let cursor: string | undefined;
      for (let page = 0; page < MAX_PAGES; page++) {
        const res = await callWarEraProcedure<any>('transaction.getPaginatedTransactions',
          { countryId: DONATION_COUNTRY, transactionType: 'donation', limit: 100, ...(cursor ? { cursor } : {}) }, apiKey);
        if (stop) return;
        if (!res.ok) { setError(res.error || 'خطأ'); setStatus('error'); setItems([...all]); return; }
        const batch = res.data?.items || [];
        all.push(...batch);
        setItems([...all]);
        cursor = res.data?.nextCursor;
        const oldest = batch.length ? new Date(batch[batch.length - 1].createdAt).getTime() : 0;
        if (!cursor || !batch.length || oldest < since) break;
        if (page === MAX_PAGES - 1) setPartial(true);
      }
      setStatus('done');
    })();
    return () => { stop = true; };
  }, [days, apiKey, reload]);

  const donors = React.useMemo(() => sumDonations(items, days ? Date.now() - days * 86400000 : 0), [items, days]);
  const total = donors.reduce((a, d) => a + d.total, 0);
  const ops = donors.reduce((a, d) => a + d.count, 0);

  // جلب أسماء المتبرعين غير الموجودين باللقطة (أعلى 50)
  React.useEffect(() => {
    if (status === 'loading') return;
    let stop = false;
    (async () => {
      for (const d of donors.slice(0, 50)) {
        if (users[d.id] || names[d.id]) continue;
        const res = await callWarEraProcedure<any>('user.getUserLite', { userId: d.id }, apiKey);
        if (stop) return;
        if (res.ok && res.data?.username) setNames((n) => ({ ...n, [d.id]: res.data.username }));
      }
    })();
    return () => { stop = true; };
  }, [status, donors]);

  const num = (v: number) => v.toLocaleString('en-US', { maximumFractionDigits: 2 });

  return (
    <section>
      <div className="tabs-bar">
        {([[1, 'آخر 24 ساعة'], [7, 'أسبوع'], [30, 'شهر'], [0, 'الكل']] as [number, string][]).map(([v, label]) => (
          <button key={v} type="button" className={`tab-btn ${days === v ? 'active' : ''}`} onClick={() => setDays(v)}>{label}</button>
        ))}
        <button type="button" className="tab-btn" disabled={status === 'loading'} onClick={() => setReload((r) => r + 1)}>تحديث</button>
      </div>

      <div className="kpi-strip">
        <StatCard label="عدد المتبرعين" value={<span className="mono">{donors.length}</span>} sub={`${ops} عملية تبرع`} />
        <StatCard label="مجموع التبرعات" value={<span className="mono" style={{ color: 'var(--gold-text)' }}>{num(total)}</span>} sub="عملة" />
      </div>

      {status === 'loading' && <p>جارٍ جلب التبرعات…</p>}
      {status === 'error' && <p>تعذّر جلب التبرعات: {error}. حاول تضغط تحديث بعد دقيقة.</p>}
      {partial && <p>تنبيه: انعرضت أحدث {items.length} عملية فقط، فالمجموع أقل من الحقيقي.</p>}
      {status === 'done' && !donors.length && <p>ماكو تبرعات بهاي الفترة.</p>}

      {donors.length > 0 && (
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>#</th><th>المتبرع</th><th>الكمية</th><th>المرات</th><th>آخر تبرع</th></tr></thead>
            <tbody>
              {donors.map((d, i) => (
                <tr key={d.id}>
                  <td className="mono">{i + 1}</td>
                  <td>{users[d.id]?.username || names[d.id] || d.id.slice(-6)}</td>
                  <td className="mono">{num(d.total)}</td>
                  <td className="mono">{d.count}</td>
                  <td>{new Date(d.last).toLocaleDateString('ar-IQ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

interface EconomyPageProps {
  snap: IraqSnapshot;
  config: AdminConfig;
  onAskAi: (prompt: string) => void;
  onOpenAdmin: () => void;
}

type EconTab = 'market' | 'companies' | 'treasury' | 'army' | 'donations';
const PIE_COLORS = ['#10b981', '#d4a238', '#0ea5e9', '#f59e0b', '#14b8a6'];

export const EconomyPage: React.FC<EconomyPageProps> = ({
  snap,
  config,
  onAskAi,
  onOpenAdmin,
}) => {
  const [tab, setTab] = React.useState<EconTab>('market');
  const [copied, setCopied] = React.useState(false);

  const iraq = snap.iraq;
  const [simIncomeTax, setSimIncomeTax] = React.useState(iraq.taxes.income ?? 17.31);
  const [simMarketTax, setSimMarketTax] = React.useState(iraq.taxes.market ?? 1);

  const marketRows = React.useMemo(() => {
    return Object.entries(snap.prices || {})
      .map(([code, price]) => ({
        code,
        name: labelResource(code),
        price,
      }))
      .sort((a, b) => b.price - a.price);
  }, [snap.prices]);

  const totalCompanies = snap.iraqRegions.reduce((a, r) => a + r.companyCount, 0);
  const totalEmployees = snap.iraqRegions.reduce((a, r) => a + r.employeeCount, 0);

  const incomeBreakdown = [
    { name: 'ضريبة دخل العمال', value: Number((iraq.income?.employeeIncomeTax ?? 0).toFixed(2)) },
    { name: 'مكافأة نظام الحكم', value: Number((iraq.income?.govType ?? 0).toFixed(2)) },
    { name: 'موارد استراتيجية', value: Number((iraq.income?.strategicResourcesBonus ?? 0).toFixed(2)) },
    { name: 'تطوير الأقاليم', value: Number((iraq.income?.development ?? 0).toFixed(2)) },
    { name: 'ضريبة المدراء', value: Number((iraq.income?.managerIncomeTax ?? 0).toFixed(2)) },
  ].filter((x) => x.value > 0);

  // Tax simulator estimate
  const curTax = Math.max(0.1, iraq.taxes.income ?? 17.31);
  const baseTaxRevenue = iraq.income?.employeeIncomeTax ?? 0;
  const projectedTaxRevenue = baseTaxRevenue * (simIncomeTax / curTax);
  const projectedTotalIncome =
    (iraq.income?.total ?? 0) - baseTaxRevenue + projectedTaxRevenue;

  const paperDays =
    config.paperStock !== null && config.paperDailyBurn > 0
      ? config.paperStock / config.paperDailyBurn
      : null;
  const barrelDays =
    config.barrelStock !== null && config.barrelDailyBurn > 0
      ? config.barrelStock / config.barrelDailyBurn
      : null;

  const handleCopyMarket = async () => {
    const lines = [
      `💰 تقرير أسعار السوق والخزينة — وزارة الاقتصاد العراقية`,
      `الخزينة: ${fmtNum(iraq.money, 2)} · الدخل اليومي: +${fmtNum(iraq.income?.total ?? 0, 2)}`,
      `الضرائب: دخل ${iraq.taxes.income}% · سوق ${iraq.taxes.market}% · مدراء ${iraq.taxes.manager}%`,
      `قيمة نقطة الإنتاج PP: ${snap.ppMoneyValue.toFixed(4)}`,
      ...marketRows.slice(0, 12).map((r) => `• ${r.name} (${r.code}): ${r.price.toFixed(3)} عملة`),
    ].join('\n');
    const ok = await copyText(lines);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <MinistryBanner
        kicker="MINISTRY OF ECONOMY · وزارة الاقتصاد والإنتاج"
        title="الشركات، أسعار السوق، الخزينة والضرائب — العراق"
        description="تُراقب هنا أسعار السلع الفورية في سوق WarEra، توزيع الشركات والعمال عبر الأقاليم العراقية، مصادر دخل الخزينة، محاكي الضرائب التفاعلي، وإنفاق الجيش الوطني."
        accent="gold"
        onAskAi={() => onAskAi('حلل لي اقتصاد العراق وأسعار السوق والضرائب الحالية، وما هي أفضل خطة لرفع احتياطي الخزينة؟')}
        aiLabel="اسأل مستشار الاقتصاد"
      />

      <div className="tabs-bar">
        <button type="button" className={`tab-btn ${tab === 'market' ? 'active' : ''}`} onClick={() => setTab('market')}>
          <TrendingUp size={15} /> أسعار السوق والإنتاج ({marketRows.length})
        </button>
        <button type="button" className={`tab-btn ${tab === 'companies' ? 'active' : ''}`} onClick={() => setTab('companies')}>
          <Factory size={15} /> الشركات والأقاليم ({fmtNum(totalCompanies)})
        </button>
        <button type="button" className={`tab-btn ${tab === 'treasury' ? 'active' : ''}`} onClick={() => setTab('treasury')}>
          <Landmark size={15} /> الخزينة وحاسبة الضرائب
        </button>
        <button type="button" className={`tab-btn ${tab === 'army' ? 'active' : ''}`} onClick={() => setTab('army')}>
          <ShieldCheck size={15} /> إنفاق الجيش ودعم الوحدات
        </button>
        <button type="button" className={`tab-btn ${tab === 'donations' ? 'active' : ''}`} onClick={() => setTab('donations')}>
          💰 التبرعات
        </button>
      </div>

      <div className="kpi-strip">
        <StatCard
          label="إجمالي الشركات داخل العراق"
          value={<span className="mono">{fmtNum(totalCompanies)}</span>}
          sub={`إجمالي الوظائف: ${fmtNum(totalEmployees)} عامل`}
        />
        <StatCard
          label="الثروة الوطنية"
          value={<span className="mono" style={{ color: 'var(--gold-text)' }}>{fmtCompact(iraq.rankings?.countryWealth?.value)}</span>}
          sub={`المرتبة العالمية #${iraq.rankings?.countryWealth?.rank}`}
        />
        <StatCard
          label="الدخل اليومي للخزينة"
          value={<span className="mono" style={{ color: 'var(--emerald-text)' }}>+{fmtNum(iraq.income?.total ?? 0, 2)}</span>}
          sub={`نقد متاح: ${fmtNum(iraq.money, 2)} عملة`}
        />
        <StatCard
          label="قيمة نقطة الإنتاج (PP)"
          value={<span className="mono">{snap.ppMoneyValue.toFixed(4)}</span>}
          sub={`ضريبة الدخل ${iraq.taxes.income}% · السوق ${iraq.taxes.market}%`}
        />
      </div>

      {tab === 'market' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <section className="panel">
            <div className="panel-header">
              <div>
                <h2 className="panel-title">مخطط أعلى السلع سعراً في السوق الفوري</h2>
                <p className="panel-subtitle">الأسعار مباشرة من itemTrading.getPrices.</p>
              </div>
              <button type="button" className="btn btn-sm" onClick={handleCopyMarket}>
                {copied ? <Check size={14} /> : <Copy size={14} />}
                <span>{copied ? 'تم النسخ' : 'نسخ تقرير السوق لديسكورد'}</span>
              </button>
            </div>
            <div style={{ width: '100%', height: 270, direction: 'ltr' }}>
              <ResponsiveContainer>
                <BarChart data={marketRows.slice(0, 12)} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                  <XAxis dataKey="code" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                  <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border)',
                      borderRadius: 10,
                    }}
                  />
                  <Bar dataKey="price" name="السعر" fill="#d4a238" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="panel">
            <div className="panel-header">
              <h2 className="panel-title">جدول جميع السلع والأسعار ({marketRows.length})</h2>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>السلعة</th>
                    <th>الكود</th>
                    <th>سعر السوق الفوري</th>
                    <th>القيمة لـ 100 وحدة</th>
                  </tr>
                </thead>
                <tbody>
                  {marketRows.map((item, i) => (
                    <tr key={item.code}>
                      <td className="mono">{i + 1}</td>
                      <td style={{ fontWeight: 700 }}>{item.name}</td>
                      <td className="mono" style={{ color: 'var(--text-muted)' }}>{item.code}</td>
                      <td className="mono" style={{ color: 'var(--gold-text)', fontWeight: 700 }}>
                        {item.price.toFixed(4)}
                      </td>
                      <td className="mono">{(item.price * 100).toFixed(2)} عملة</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {tab === 'companies' && (
        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">توزيع الشركات والعمال عبر أقاليم العراق</h2>
          </div>
          <div style={{ width: '100%', height: 280, direction: 'ltr', marginBottom: 16 }}>
            <ResponsiveContainer>
              <BarChart data={snap.iraqRegions} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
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
                <Bar dataKey="companyCount" name="الشركات" fill="#10b981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="employeeCount" name="العمال" fill="#d4a238" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>الإقليم</th>
                  <th>الشركات</th>
                  <th>العمال</th>
                  <th>نسبة التركز</th>
                  <th>الدخل اليومي</th>
                </tr>
              </thead>
              <tbody>
                {[...snap.iraqRegions]
                  .sort((a, b) => b.companyCount - a.companyCount)
                  .map((r) => (
                    <tr key={r._id}>
                      <td style={{ fontWeight: 700 }}>{r.name} {r.isCapital && <span className="pill gold">العاصمة</span>}</td>
                      <td className="mono">{fmtNum(r.companyCount)}</td>
                      <td className="mono">{fmtNum(r.employeeCount)}</td>
                      <td className="mono">{totalCompanies ? ((r.companyCount / totalCompanies) * 100).toFixed(1) : 0}%</td>
                      <td className="mono" style={{ color: 'var(--emerald-text)' }}>+{r.income.toFixed(2)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'treasury' && (
        <div className="grid-2">
          <section className="panel">
            <div className="panel-header">
              <h2 className="panel-title">تحليل مصادر الدخل اليومي</h2>
            </div>
            <div style={{ width: '100%', height: 265, direction: 'ltr' }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={incomeBreakdown}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={92}
                    paddingAngle={2}
                  >
                    {incomeBreakdown.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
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
              <h2 className="panel-title">
                <Calculator size={17} style={{ color: 'var(--gold-text)' }} />
                محاكي الضرائب ومخزون الخزينة
              </h2>
              <button type="button" className="btn btn-sm" onClick={onOpenAdmin}>
                تعديل المخزون
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 4 }}>
                  <label htmlFor="taxIncomeRange">ضريبة الدخل (الحالية {iraq.taxes.income}%)</label>
                  <strong className="mono">{simIncomeTax.toFixed(1)}%</strong>
                </div>
                <input
                  id="taxIncomeRange"
                  type="range"
                  min={0}
                  max={35}
                  step={0.5}
                  value={simIncomeTax}
                  onChange={(e) => setSimIncomeTax(Number(e.target.value))}
                  style={{ width: '100%' }}
                />
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 4 }}>
                  <label htmlFor="taxMarketRange">ضريبة السوق (الحالية {iraq.taxes.market}%)</label>
                  <strong className="mono">{simMarketTax.toFixed(1)}%</strong>
                </div>
                <input
                  id="taxMarketRange"
                  type="range"
                  min={0}
                  max={15}
                  step={0.5}
                  value={simMarketTax}
                  onChange={(e) => setSimMarketTax(Number(e.target.value))}
                  style={{ width: '100%' }}
                />
              </div>
              <div className="grid-2">
                <div className="hero-stat-box">
                  <div className="hero-stat-label">الدخل التقديري بعد التعديل</div>
                  <div className="hero-stat-val mono" style={{ color: 'var(--emerald-text)' }}>
                    +{fmtNum(projectedTotalIncome, 2)} / ي
                  </div>
                </div>
                <div className="hero-stat-box">
                  <div className="hero-stat-label">الفرق اليومي</div>
                  <div
                    className="hero-stat-val mono"
                    style={{
                      color: projectedTotalIncome >= (iraq.income?.total ?? 0) ? 'var(--emerald-text)' : 'var(--danger-text)',
                    }}
                  >
                    {projectedTotalIncome >= (iraq.income?.total ?? 0) ? '+' : ''}
                    {fmtNum(projectedTotalIncome - (iraq.income?.total ?? 0), 2)}
                  </div>
                </div>
                <div className="hero-stat-box">
                  <div className="hero-stat-label">مدة كفاية الورق</div>
                  <div className="hero-stat-val mono">{paperDays !== null ? `${paperDays.toFixed(1)} يوم` : 'غير مسجّل'}</div>
                </div>
                <div className="hero-stat-box">
                  <div className="hero-stat-label">مدة كفاية البرميل</div>
                  <div className="hero-stat-val mono">{barrelDays !== null ? `${barrelDays.toFixed(1)} يوم` : 'غير مسجّل'}</div>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {tab === 'army' && (
        <div className="grid-2">
          <section className="panel">
            <div className="panel-header">
              <h2 className="panel-title">ملخص إنفاق الجيش الحكومي (آخر 30 يوم)</h2>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {(snap.stateArmy?.byKind || []).map((row) => (
                <div key={row.kind} className="hero-stat-box" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <strong>
                      {row.kind === 'contract'
                        ? 'عقود المرتزقة'
                        : row.kind === 'hqOil'
                          ? 'نفط مقرات الوحدات'
                          : row.kind === 'sponsorLaw'
                            ? 'قوانين رعاية الوحدات'
                            : row.kind}
                    </strong>
                    <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{row.kind}</div>
                  </div>
                  <div style={{ textAlign: 'left' }} className="mono">
                    {row.money > 0 && <div style={{ color: 'var(--gold-text)', fontWeight: 700 }}>{fmtNum(row.money, 1)} عملة</div>}
                    {row.quantity > 0 && <div style={{ color: 'var(--emerald-text)', fontWeight: 700 }}>{fmtNum(row.quantity)} وحدة</div>}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="panel">
            <div className="panel-header">
              <h2 className="panel-title">دعم الوحدات العسكرية</h2>
            </div>
            <div className="table-wrap" style={{ maxHeight: 360, overflowY: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>الوحدة</th>
                    <th>النوع</th>
                    <th>الكمية / المبلغ</th>
                  </tr>
                </thead>
                <tbody>
                  {(snap.stateArmy?.byUnit || []).slice(0, 20).map((row, i) => {
                    const mu = snap.iraqMus.find((m) => m._id === row.mu);
                    return (
                      <tr key={`${row.mu}-${row.kind}-${i}`}>
                        <td style={{ fontWeight: 700 }}>{mu?.name || row.mu.slice(0, 8)}</td>
                        <td><span className="pill">{row.kind}</span></td>
                        <td className="mono">
                          {row.money > 0 ? `${fmtNum(row.money, 1)} عملة` : fmtNum(row.quantity)}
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

      {tab === 'donations' && <DonationsTab users={snap.users || {}} apiKey={config.wareraApiKey} />}
    </div>
  );
};
