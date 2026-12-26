import React from 'react';
import {
  SlidersHorizontal,
  Database,
  Bot,
  Terminal,
  Download,
  Upload,
  Plus,
  Trash2,
  Play,
  RotateCcw,
} from 'lucide-react';
import type { AdminConfig, ArchiveEntry, DirectiveItem, IraqSnapshot, PageId } from '../types';
import { callWarEraProcedure } from '../lib/wareraClient';
import { DEFAULT_ADMIN_CONFIG, IRAQ_ID } from '../lib/format';
import { MinistryBanner } from '../components/Atoms';

interface AdminPageProps {
  snap: IraqSnapshot;
  config: AdminConfig;
  onUpdateConfig: (next: AdminConfig) => void;
  onRefreshLive: () => Promise<void>;
  refreshing: boolean;
}

type AdminTab = 'treasury' | 'directives' | 'archive' | 'ai' | 'api' | 'backup';

const SAMPLE_ENDPOINTS = [
  { label: 'بيانات العراق الكاملة', proc: 'country.getCountryById', input: JSON.stringify({ countryId: IRAQ_ID }) },
  { label: 'الحكومة والوزراء', proc: 'government.getByCountryId', input: JSON.stringify({ countryId: IRAQ_ID }) },
  { label: 'مقاعد الكونغرس', proc: 'government.getCongressSeats', input: JSON.stringify({ countryId: IRAQ_ID }) },
  { label: 'المعارك النشطة للعراق', proc: 'battle.getActiveBattlesByCountry', input: JSON.stringify({ countryId: IRAQ_ID }) },
  { label: 'أسعار السوق الفورية', proc: 'itemTrading.getPrices', input: '{}' },
  { label: 'قيمة نقطة الإنتاج PP', proc: 'gameStat.getPpMoneyValue', input: '{}' },
  { label: 'مكافآت الموارد الاستراتيجية', proc: 'country.getStrategicResourceBonuses', input: JSON.stringify({ countryId: IRAQ_ID }) },
];

export const AdminPage: React.FC<AdminPageProps> = ({
  snap,
  config,
  onUpdateConfig,
  onRefreshLive,
  refreshing,
}) => {
  const [tab, setTab] = React.useState<AdminTab>('treasury');
  const [savedMsg, setSavedMsg] = React.useState<string | null>(null);

  // Directive form
  const [dirTitle, setDirTitle] = React.useState('');
  const [dirBody, setDirBody] = React.useState('');
  const [dirMinistry, setDirMinistry] = React.useState<PageId>('defense');
  const [dirPriority, setDirPriority] = React.useState<'high' | 'medium' | 'low'>('high');

  // Archive form
  const [archPres, setArchPres] = React.useState('');
  const [archParty, setArchParty] = React.useState('');
  const [archStart, setArchStart] = React.useState('');
  const [archEnd, setArchEnd] = React.useState('');
  const [archNotes, setArchNotes] = React.useState('');

  // Live API explorer state
  const [apiProc, setApiProc] = React.useState('government.getByCountryId');
  const [apiInput, setApiInput] = React.useState(JSON.stringify({ countryId: IRAQ_ID }));
  const [apiResult, setApiResult] = React.useState<string>('');
  const [apiMeta, setApiMeta] = React.useState<string>('');
  const [apiLoading, setApiLoading] = React.useState(false);

  const flash = (msg: string) => {
    setSavedMsg(msg);
    setTimeout(() => setSavedMsg(null), 2200);
  };

  const addDirective = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dirTitle.trim()) return;
    const item: DirectiveItem = {
      id: `dir-${Date.now()}`,
      ministry: dirMinistry,
      title: dirTitle.trim(),
      body: dirBody.trim(),
      priority: dirPriority,
      author: 'لوحة القيادة',
      createdAt: new Date().toISOString(),
    };
    onUpdateConfig({ ...config, directives: [item, ...config.directives] });
    setDirTitle('');
    setDirBody('');
    flash('تمت إضافة التوجيه الوزاري.');
  };

  const addArchive = (e: React.FormEvent) => {
    e.preventDefault();
    if (!archPres.trim()) return;
    const item: ArchiveEntry = {
      id: `arch-${Date.now()}`,
      termNumber: config.archiveEntries.length + 1,
      president: archPres.trim(),
      party: archParty.trim() || '—',
      startDate: archStart || new Date().toISOString().slice(0, 10),
      endDate: archEnd || '—',
      notes: archNotes.trim(),
    };
    onUpdateConfig({ ...config, archiveEntries: [item, ...config.archiveEntries] });
    setArchPres('');
    setArchParty('');
    setArchStart('');
    setArchEnd('');
    setArchNotes('');
    flash('تمت إضافة العهدة إلى الأرشيف.');
  };

  const runApiTest = async () => {
    setApiLoading(true);
    setApiMeta('جارٍ الاتصال…');
    try {
      const parsed = apiInput.trim() && apiInput.trim() !== '{}' ? JSON.parse(apiInput) : undefined;
      const res = await callWarEraProcedure(apiProc.trim(), parsed, config.wareraApiKey);
      setApiMeta(
        `${res.ok ? 'نجح ✓' : 'فشل ✕'} · HTTP ${res.status ?? '—'} · ${res.latencyMs}ms`
      );
      setApiResult(
        JSON.stringify(res.ok ? res.data : { error: res.error }, null, 2).slice(0, 12000)
      );
    } catch (err) {
      setApiMeta('JSON غير صالح');
      setApiResult(err instanceof Error ? err.message : 'Invalid JSON');
    } finally {
      setApiLoading(false);
    }
  };

  const exportBackup = () => {
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `warera-iraq-admin-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    flash('تم تصدير النسخة الاحتياطية.');
  };

  const importBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as AdminConfig;
        onUpdateConfig({ ...DEFAULT_ADMIN_CONFIG, ...parsed });
        flash('تم استيراد الإعدادات بنجاح.');
      } catch {
        flash('ملف JSON غير صالح.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <MinistryBanner
        kicker="ADMIN CONTROL PANEL · لوحة التحكم وإدارة المنظومة"
        title="إدارة مركز قيادة العراق، API المباشر، وإعدادات AI"
        description="تحكم كامل في مخزون الخزينة (الورق والبرميل)، أوامر الحرب المثبتة، التوجيهات الوزارية، الأرشيف التاريخي، مستكشف WarEra tRPC المباشر، وربط نموذج الذكاء الاصطناعي."
        accent="emerald"
        extra={
          <button type="button" className="btn btn-primary" onClick={() => void onRefreshLive()} disabled={refreshing}>
            <span>{refreshing ? 'جارٍ التحديث…' : 'مزامنة حية الآن'}</span>
          </button>
        }
      />

      {savedMsg && (
        <div className="pill emerald" style={{ alignSelf: 'flex-start', padding: '6px 14px', fontSize: '0.82rem' }}>
          ✓ {savedMsg}
        </div>
      )}

      <div className="tabs-bar">
        <button type="button" className={`tab-btn ${tab === 'treasury' ? 'active' : ''}`} onClick={() => setTab('treasury')}>
          <SlidersHorizontal size={15} /> الخزينة والأوامر
        </button>
        <button type="button" className={`tab-btn ${tab === 'directives' ? 'active' : ''}`} onClick={() => setTab('directives')}>
          توجيهات الوزارات ({config.directives.length})
        </button>
        <button type="button" className={`tab-btn ${tab === 'archive' ? 'active' : ''}`} onClick={() => setTab('archive')}>
          إدارة الأرشيف ({config.archiveEntries.length})
        </button>
        <button type="button" className={`tab-btn ${tab === 'ai' ? 'active' : ''}`} onClick={() => setTab('ai')}>
          <Bot size={15} /> إعدادات الذكاء الاصطناعي
        </button>
        <button type="button" className={`tab-btn ${tab === 'api' ? 'active' : ''}`} onClick={() => setTab('api')}>
          <Terminal size={15} /> مستكشف WarEra API
        </button>
        <button type="button" className={`tab-btn ${tab === 'backup' ? 'active' : ''}`} onClick={() => setTab('backup')}>
          <Database size={15} /> النسخ الاحتياطي
        </button>
      </div>

      {tab === 'treasury' && (
        <div className="grid-2">
          <section className="panel">
            <h2 className="panel-title" style={{ marginBottom: 14 }}>مخزون الورق والبرميل (من داخل اللعبة)</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="grid-2">
                <div>
                  <label className="field-label" htmlFor="paperStockInp">رصيد الورق الحالي (Paper)</label>
                  <input
                    id="paperStockInp"
                    type="number"
                    className="input mono"
                    placeholder="مثال: 15000"
                    value={config.paperStock ?? ''}
                    onChange={(e) =>
                      onUpdateConfig({
                        ...config,
                        paperStock: e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="paperBurnInp">الاستهلاك اليومي للورق</label>
                  <input
                    id="paperBurnInp"
                    type="number"
                    className="input mono"
                    value={config.paperDailyBurn}
                    onChange={(e) => onUpdateConfig({ ...config, paperDailyBurn: Math.max(1, Number(e.target.value)) })}
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="barrelStockInp">رصيد البرميل الحالي (Oil Barrel)</label>
                  <input
                    id="barrelStockInp"
                    type="number"
                    className="input mono"
                    placeholder="مثال: 1200"
                    value={config.barrelStock ?? ''}
                    onChange={(e) =>
                      onUpdateConfig({
                        ...config,
                        barrelStock: e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="barrelBurnInp">الاستهلاك اليومي للبرميل</label>
                  <input
                    id="barrelBurnInp"
                    type="number"
                    className="input mono"
                    value={config.barrelDailyBurn}
                    onChange={(e) => onUpdateConfig({ ...config, barrelDailyBurn: Math.max(1, Number(e.target.value)) })}
                  />
                </div>
              </div>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0 }}>
                تُحفظ هذه القيم محلياً داخل متصفحك (localStorage) وتظهر تلقائياً في شريط الخزينة أعلى الموقع لحساب مدة الكفاية.
              </p>
            </div>
          </section>

          <section className="panel">
            <h2 className="panel-title" style={{ marginBottom: 14 }}>أمر القيادة والإعلان الرسمي المثبت</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label className="field-label" htmlFor="pinnedOrderTxt">أمر الحرب / القيادة المثبت</label>
                <textarea
                  id="pinnedOrderTxt"
                  className="textarea"
                  rows={3}
                  value={config.pinnedOrderText}
                  onChange={(e) => onUpdateConfig({ ...config, pinnedOrderText: e.target.value })}
                />
              </div>
              <div>
                <label className="field-label" htmlFor="announceTxt">الإعلان الوطني الرسمي (يظهر في نشرة ديسكورد)</label>
                <textarea
                  id="announceTxt"
                  className="textarea"
                  rows={3}
                  value={config.customAnnouncement}
                  onChange={(e) => onUpdateConfig({ ...config, customAnnouncement: e.target.value })}
                />
              </div>
            </div>
          </section>
        </div>
      )}

      {tab === 'directives' && (
        <div className="grid-2">
          <section className="panel">
            <h2 className="panel-title" style={{ marginBottom: 12 }}>إضافة توجيه وزاري جديد</h2>
            <form onSubmit={addDirective} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <input className="input" placeholder="عنوان التوجيه…" value={dirTitle} onChange={(e) => setDirTitle(e.target.value)} />
              <div className="grid-2">
                <select className="select" value={dirMinistry} onChange={(e) => setDirMinistry(e.target.value as PageId)}>
                  <option value="defense">وزارة الدفاع</option>
                  <option value="foreign">وزارة الخارجية</option>
                  <option value="interior">وزارة الداخلية</option>
                  <option value="economy">وزارة الاقتصاد</option>
                  <option value="education">وزارة التعليم</option>
                  <option value="media">وزارة الإعلام والأرشيف</option>
                </select>
                <select className="select" value={dirPriority} onChange={(e) => setDirPriority(e.target.value as 'high' | 'medium' | 'low')}>
                  <option value="high">أولوية عالية</option>
                  <option value="medium">متوسطة</option>
                  <option value="low">عادية</option>
                </select>
              </div>
              <textarea className="textarea" rows={3} placeholder="تفاصيل التوجيه…" value={dirBody} onChange={(e) => setDirBody(e.target.value)} />
              <button type="submit" className="btn btn-primary">
                <Plus size={15} /> إضافة التوجيه
              </button>
            </form>
          </section>

          <section className="panel">
            <h2 className="panel-title" style={{ marginBottom: 12 }}>التوجيهات الحالية ({config.directives.length})</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {config.directives.map((d) => (
                <div key={d.id} className="hero-stat-box" style={{ padding: 11 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <strong style={{ fontSize: '0.86rem' }}>{d.title}</strong>
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      onClick={() => onUpdateConfig({ ...config, directives: config.directives.filter((x) => x.id !== d.id) })}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                  <div style={{ fontSize: '0.77rem', color: 'var(--text-muted)', marginTop: 4 }}>{d.body}</div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {tab === 'archive' && (
        <div className="grid-2">
          <section className="panel">
            <h2 className="panel-title" style={{ marginBottom: 12 }}>إضافة عهدة رئاسية للأرشيف</h2>
            <form onSubmit={addArchive} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <input className="input" placeholder="اسم الرئيس…" value={archPres} onChange={(e) => setArchPres(e.target.value)} />
              <input className="input" placeholder="الحزب الحاكم…" value={archParty} onChange={(e) => setArchParty(e.target.value)} />
              <div className="grid-2">
                <input className="input" placeholder="من تاريخ (مثال 2026-11-01)" value={archStart} onChange={(e) => setArchStart(e.target.value)} />
                <input className="input" placeholder="إلى تاريخ (أو الآن)" value={archEnd} onChange={(e) => setArchEnd(e.target.value)} />
              </div>
              <textarea className="textarea" rows={3} placeholder="ملاحظات وإنجازات العهدة…" value={archNotes} onChange={(e) => setArchNotes(e.target.value)} />
              <button type="submit" className="btn btn-primary">
                <Plus size={15} /> إضافة للأرشيف
              </button>
            </form>
          </section>

          <section className="panel">
            <h2 className="panel-title" style={{ marginBottom: 12 }}>العهدات المسجّلة ({config.archiveEntries.length})</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {config.archiveEntries.map((a) => (
                <div key={a.id} className="hero-stat-box" style={{ padding: 11, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div>
                    <strong>#{a.termNumber} — {a.president}</strong>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                      {a.party} · {a.startDate} — {a.endDate}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    onClick={() => onUpdateConfig({ ...config, archiveEntries: config.archiveEntries.filter((x) => x.id !== a.id) })}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {tab === 'ai' && (
        <section className="panel" style={{ maxWidth: 680 }}>
          <h2 className="panel-title" style={{ marginBottom: 12 }}>إعدادات مزوّد الذكاء الاصطناعي ومفتاح WarEra</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label className="field-label" htmlFor="aiProviderSel">مزوّد المساعد الذكي</label>
              <select
                id="aiProviderSel"
                className="select"
                value={config.aiProvider}
                onChange={(e) => onUpdateConfig({ ...config, aiProvider: e.target.value as AdminConfig['aiProvider'] })}
              >
                <option value="local">المحرك المحلي الذكي (مجاني وفوري بدون مفتاح)</option>
                <option value="gemini">Google Gemini API</option>
                <option value="openai">OpenAI API</option>
              </select>
            </div>
            {config.aiProvider !== 'local' && (
              <div className="grid-2">
                <div>
                  <label className="field-label" htmlFor="aiKeyInp">مفتاح API (يُحفظ في متصفحك فقط)</label>
                  <input
                    id="aiKeyInp"
                    type="password"
                    className="input mono"
                    placeholder="AIza… / sk-…"
                    value={config.aiApiKey}
                    onChange={(e) => onUpdateConfig({ ...config, aiApiKey: e.target.value })}
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="aiModelInp">اسم النموذج</label>
                  <input
                    id="aiModelInp"
                    className="input mono"
                    value={config.aiModel}
                    onChange={(e) => onUpdateConfig({ ...config, aiModel: e.target.value })}
                  />
                </div>
              </div>
            )}
            <div>
              <label className="field-label" htmlFor="wareraKeyInp">مفتاح WarEra API الاختياري (لرفع الحد من 100 إلى 500 طلب/دقيقة)</label>
              <input
                id="wareraKeyInp"
                type="password"
                className="input mono"
                placeholder="اختياري — اتركه فارغاً للاستخدام العام"
                value={config.wareraApiKey}
                onChange={(e) => onUpdateConfig({ ...config, wareraApiKey: e.target.value })}
              />
            </div>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0 }}>
              ملاحظة أمان: جميع المفاتيح تبقى داخل متصفحك فقط (`localStorage`) ولا تُرسل إلى أي خادم خارجي عدا مزوّد الخدمة الذي اخترته مباشرة.
            </p>
          </div>
        </section>
      )}

      {tab === 'api' && (
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">مستكشف WarEra tRPC المباشر (api2.warera.io)</h2>
              <p className="panel-subtitle">جرّب أي إجراء API مباشرة من المتصفح وشاهد استجابة JSON الحية.</p>
            </div>
            {apiMeta && <span className="pill gold mono">{apiMeta}</span>}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
            {SAMPLE_ENDPOINTS.map((ep) => (
              <button
                key={ep.proc}
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setApiProc(ep.proc);
                  setApiInput(ep.input);
                }}
              >
                {ep.label}
              </button>
            ))}
          </div>
          <div className="grid-2" style={{ marginBottom: 12 }}>
            <div>
              <label className="field-label" htmlFor="apiProcInp">Procedure Name</label>
              <input id="apiProcInp" className="input mono" value={apiProc} onChange={(e) => setApiProc(e.target.value)} />
            </div>
            <div>
              <label className="field-label" htmlFor="apiInputInp">JSON Input</label>
              <input id="apiInputInp" className="input mono" value={apiInput} onChange={(e) => setApiInput(e.target.value)} />
            </div>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => void runApiTest()} disabled={apiLoading}>
            <Play size={14} />
            <span>{apiLoading ? 'جارٍ التنفيذ…' : 'تنفيذ الطلب الحي'}</span>
          </button>
          {apiResult && (
            <pre
              className="hero-stat-box mono"
              style={{ marginTop: 14, maxHeight: 380, overflow: 'auto', fontSize: '0.75rem', whiteSpace: 'pre-wrap' }}
            >
              {apiResult}
            </pre>
          )}
        </section>
      )}

      {tab === 'backup' && (
        <section className="panel">
          <h2 className="panel-title" style={{ marginBottom: 10 }}>النسخ الاحتياطي وإدارة البيانات المحلية</h2>
          <p className="panel-subtitle" style={{ marginBottom: 16 }}>
            آخر لقطة بيانات مدمجة: <span className="mono">{snap.fetchedAt}</span> · عدد الأقاليم: {snap.iraqRegions.length} · عدد الدول: {snap.countries.length}
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary" onClick={exportBackup}>
              <Download size={15} /> تصدير الإعدادات (JSON)
            </button>
            <label className="btn" style={{ cursor: 'pointer' }}>
              <Upload size={15} /> استيراد نسخة (JSON)
              <input type="file" accept="application/json" style={{ display: 'none' }} onChange={importBackup} />
            </label>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                onUpdateConfig(DEFAULT_ADMIN_CONFIG);
                flash('تمت استعادة الإعدادات الافتراضية.');
              }}
            >
              <RotateCcw size={15} /> استعادة الافتراضي
            </button>
          </div>
        </section>
      )}
    </div>
  );
};
