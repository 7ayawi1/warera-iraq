import React from 'react';
import {
  Home,
  Shield,
  Globe2,
  Building2,
  TrendingUp,
  GraduationCap,
  Archive,
  Bot,
  SlidersHorizontal,
  Search,
  RefreshCw,
  Sun,
  Moon,
  Menu,
  X,
  ExternalLink,
  AlertCircle,
  Landmark,
  FileText,
  Fuel,
  Swords,
} from 'lucide-react';
import initialSnapshotData from './data/iraqSnapshot.json';
import type { AdminConfig, IraqSnapshot, PageId, ThemeMode, ViewDensity } from './types';
import {
  DEFAULT_ADMIN_CONFIG,
  fmtCompact,
  fmtDateTime,
  fmtNum,
  labelResource,
} from './lib/format';
import { refreshIraqSnapshot } from './lib/wareraClient';
import { IraqFlag } from './components/Atoms';
import { HomePage } from './pages/HomePage';
import { DefensePage } from './pages/DefensePage';
import { ForeignPage } from './pages/ForeignPage';
import { InteriorPage } from './pages/InteriorPage';
import { EconomyPage } from './pages/EconomyPage';
import { EducationPage } from './pages/EducationPage';
import { MediaPage } from './pages/MediaPage';
import { AiAssistantPage } from './pages/AiAssistantPage';
import { AdminPage } from './pages/AdminPage';

const STORAGE_CONFIG = 'warera_iraq_admin_v1';
const STORAGE_THEME = 'warera_iraq_theme_v1';

interface SearchResult {
  id: string;
  label: string;
  kind: string;
  target: PageId;
}

export default function App() {
  const [snap, setSnap] = React.useState<IraqSnapshot>(
    initialSnapshotData as unknown as IraqSnapshot
  );
  const [page, setPage] = React.useState<PageId>('home');
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [theme, setTheme] = React.useState<ThemeMode>(() => {
    const saved = localStorage.getItem(STORAGE_THEME);
    return saved === 'light' ? 'light' : 'dark';
  });
  const [density, setDensity] = React.useState<ViewDensity>('advanced');
  const [config, setConfig] = React.useState<AdminConfig>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_CONFIG);
      if (raw) return { ...DEFAULT_ADMIN_CONFIG, ...JSON.parse(raw) };
    } catch {
      // ignore corrupted storage
    }
    return DEFAULT_ADMIN_CONFIG;
  });

  const [refreshing, setRefreshing] = React.useState(false);
  const [toast, setToast] = React.useState<string | null>(null);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [stockModalOpen, setStockModalOpen] = React.useState(false);
  const [aiPendingPrompt, setAiPendingPrompt] = React.useState<string | null>(null);

  React.useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(STORAGE_THEME, theme);
  }, [theme]);

  const updateConfig = React.useCallback((next: AdminConfig) => {
    setConfig(next);
    try {
      localStorage.setItem(STORAGE_CONFIG, JSON.stringify(next));
    } catch {
      // ignore quota error
    }
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const handleRefresh = React.useCallback(async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      const { snapshot, updatedFields } = await refreshIraqSnapshot(
        snap,
        config.wareraApiKey
      );
      setSnap(snapshot);
      showToast(
        updatedFields.length
          ? `تم التحديث المباشر: ${updatedFields.slice(0, 4).join('، ')}`
          : 'البيانات محدّثة'
      );
    } catch {
      showToast('تعذّر التحديث المباشر — تم الاحتفاظ بآخر لقطة');
    } finally {
      setRefreshing(false);
    }
  }, [refreshing, snap, config.wareraApiKey]);

  const navigate = React.useCallback((target: PageId, aiPrompt?: string) => {
    setPage(target);
    setMobileOpen(false);
    setSearchOpen(false);
    if (aiPrompt) {
      setAiPendingPrompt(aiPrompt);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const askAi = React.useCallback(
    (prompt: string) => {
      navigate('ai', prompt);
    },
    [navigate]
  );

  // Global search results
  const searchResults = React.useMemo<SearchResult[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 1) return [];
    const out: SearchResult[] = [];
    for (const r of snap.iraqRegions) {
      if (r.name.toLowerCase().includes(q)) {
        out.push({ id: `r-${r._id}`, label: r.name, kind: 'إقليم', target: 'interior' });
      }
    }
    for (const p of snap.iraqParties) {
      if (p.name.toLowerCase().includes(q)) {
        out.push({ id: `p-${p._id}`, label: p.name, kind: 'حزب', target: 'defense' });
      }
    }
    for (const m of snap.iraqMus) {
      if (m.name.toLowerCase().includes(q)) {
        out.push({ id: `m-${m._id}`, label: m.name, kind: 'وحدة عسكرية', target: 'defense' });
      }
    }
    for (const u of Object.values(snap.users)) {
      if (u.username.toLowerCase().includes(q)) {
        out.push({ id: `u-${u._id}`, label: u.username, kind: 'لاعب', target: 'interior' });
      }
    }
    for (const k of Object.keys(snap.prices || {})) {
      const ar = labelResource(k);
      if (k.toLowerCase().includes(q) || ar.includes(q)) {
        out.push({ id: `it-${k}`, label: `${ar} (${k})`, kind: 'سلعة', target: 'economy' });
      }
    }
    for (const c of snap.countries) {
      if (c.name.toLowerCase().includes(q)) {
        out.push({ id: `c-${c._id}`, label: c.name, kind: 'دولة', target: 'foreign' });
      }
    }
    return out.slice(0, 14);
  }, [searchQuery, snap]);

  const iraq = snap.iraq;
  const paperDays =
    config.paperStock !== null && config.paperDailyBurn > 0
      ? config.paperStock / config.paperDailyBurn
      : null;
  const barrelDays =
    config.barrelStock !== null && config.barrelDailyBurn > 0
      ? config.barrelStock / config.barrelDailyBurn
      : null;

  const navItems: Array<{
    id: PageId;
    label: string;
    icon: React.ReactNode;
    group: 'main' | 'ministries' | 'tools';
    badge?: string;
    badgeTone?: 'danger' | 'gold';
  }> = [
    { id: 'home', label: 'الرئيسية', icon: <Home size={17} />, group: 'main' },
    {
      id: 'defense',
      label: 'وزارة الدفاع',
      icon: <Shield size={17} />,
      group: 'ministries',
      badge: snap.activeBattles.length > 0 ? `${snap.activeBattles.length} نشط` : undefined,
      badgeTone: 'danger',
    },
    {
      id: 'foreign',
      label: 'وزارة الخارجية',
      icon: <Globe2 size={17} />,
      group: 'ministries',
      badge: `${iraq.defensivePacts?.length || 0}`,
    },
    {
      id: 'interior',
      label: 'وزارة الداخلية',
      icon: <Building2 size={17} />,
      group: 'ministries',
      badge: `${snap.congressSeats.length}`,
    },
    {
      id: 'economy',
      label: 'وزارة الاقتصاد',
      icon: <TrendingUp size={17} />,
      group: 'ministries',
    },
    {
      id: 'education',
      label: 'وزارة التعليم',
      icon: <GraduationCap size={17} />,
      group: 'ministries',
    },
    {
      id: 'media',
      label: 'الإعلام والأرشيف',
      icon: <Archive size={17} />,
      group: 'ministries',
    },
    {
      id: 'ai',
      label: 'المستشار الذكي AI',
      icon: <Bot size={17} />,
      group: 'tools',
      badge: 'AI',
      badgeTone: 'gold',
    },
    {
      id: 'admin',
      label: 'لوحة التحكم',
      icon: <SlidersHorizontal size={17} />,
      group: 'tools',
    },
  ];

  const renderNavGroup = (group: 'main' | 'ministries' | 'tools', label?: string) => (
    <div>
      {label && <div className="nav-group-label">{label}</div>}
      {navItems
        .filter((n) => n.group === group)
        .map((n) => (
          <button
            key={n.id}
            type="button"
            className={`nav-item ${page === n.id ? (n.id === 'ai' ? 'active-gold' : 'active') : ''}`}
            onClick={() => navigate(n.id)}
          >
            {n.icon}
            <span>{n.label}</span>
            {n.badge && (
              <span className={`nav-badge mono ${n.badgeTone || ''}`}>{n.badge}</span>
            )}
          </button>
        ))}
    </div>
  );

  return (
    <div className="app-shell">
      <div
        className={`sidebar-overlay ${mobileOpen ? 'open' : ''}`}
        onClick={() => setMobileOpen(false)}
      />

      {/* Sidebar */}
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <IraqFlag width={36} height={24} />
          <div style={{ minWidth: 0 }}>
            <div className="brand-title">مركز قيادة العراق</div>
            <div className="brand-sub mono">WarEra · Sovereign Command</div>
          </div>
          <button
            type="button"
            className="mobile-menu-btn"
            style={{ marginRight: 'auto' }}
            onClick={() => setMobileOpen(false)}
            aria-label="إغلاق القائمة"
          >
            <X size={16} />
          </button>
        </div>

        <nav className="sidebar-scroll" aria-label="التنقل الرئيسي">
          {renderNavGroup('main')}
          {renderNavGroup('ministries', 'الوزارات الست')}
          {renderNavGroup('tools', 'الذكاء والإدارة')}
        </nav>

        <div className="sidebar-footer">
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
            آخر مزامنة: {fmtDateTime(snap.fetchedAt)}
          </div>
          {iraq.discordUrl && (
            <a
              href={iraq.discordUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-sm"
              style={{ width: '100%' }}
            >
              <ExternalLink size={13} />
              <span>ديسكورد العراق الرسمي</span>
            </a>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="main-area">
        <header className="topbar">
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setMobileOpen(true)}
            aria-label="فتح القائمة"
          >
            <Menu size={18} />
          </button>

          <div className="search-wrap">
            <Search size={15} className="search-icon" />
            <input
              id="globalSearch"
              className="search-input"
              placeholder="ابحث في المستودع: لاعب، حزب، وحدة، إقليم، سلعة…"
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onBlur={() => setTimeout(() => setSearchOpen(false), 180)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
            />
            {searchOpen && searchResults.length > 0 && (
              <div className="search-dropdown">
                {searchResults.map((res) => (
                  <button
                    key={res.id}
                    type="button"
                    className="search-result-btn"
                    onMouseDown={() => navigate(res.target)}
                  >
                    <span style={{ fontWeight: 700 }}>{res.label}</span>
                    <span className="pill">{res.kind}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="topbar-actions">
            <div className="segmented">
              <button
                type="button"
                className={density === 'simple' ? 'active' : ''}
                onClick={() => setDensity('simple')}
              >
                مبسّط
              </button>
              <button
                type="button"
                className={density === 'advanced' ? 'active' : ''}
                onClick={() => setDensity('advanced')}
              >
                متقدم
              </button>
            </div>

            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              title={theme === 'dark' ? 'التبديل للوضع النهاري' : 'التبديل للوضع الليلي'}
            >
              {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
              <span>{theme === 'dark' ? 'نهاري' : 'ليلي'}</span>
            </button>

            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => void handleRefresh()}
              disabled={refreshing}
            >
              <RefreshCw size={14} className={refreshing ? 'spin' : ''} />
              <span>{refreshing ? 'تحديث…' : 'تحديث'}</span>
            </button>
          </div>
        </header>

        <main className="content-wrap">
          {toast && (
            <div className="pill emerald" style={{ alignSelf: 'center', padding: '6px 14px', fontSize: '0.8rem' }}>
              {toast}
            </div>
          )}

          {/* Alert Banner if Paper/Barrel stock unregistered */}
          {(config.paperStock === null || config.barrelStock === null) && (
            <div className="alert-strip">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <AlertCircle size={16} style={{ color: 'var(--amber-text)' }} />
                <span>
                  أدخل رصيد <strong>الورق</strong> و<strong>البرميل</strong> الحالي من خزينة الدولة داخل اللعبة ليحسب النظام المدة المتبقية وينبّهك عند الانخفاض.
                </span>
              </span>
              <button
                type="button"
                className="btn btn-sm btn-gold"
                onClick={() => setStockModalOpen(true)}
              >
                إدخال الرصيد الآن
              </button>
            </div>
          )}

          {/* Persistent 4-Card Treasury & Readiness Strip */}
          <section className="kpi-strip" aria-label="ملخص الخزينة والجاهزية">
            <div className="kpi-card">
              <div className="kpi-top">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Landmark size={14} /> نقد الخزينة المتاح
                </span>
                <span className="pill emerald">+{fmtNum(iraq.income?.total ?? 0, 0)} / يوم</span>
              </div>
              <div className="kpi-value mono">{fmtNum(iraq.money, 0)}</div>
              <div className="kpi-sub">
                <span>الثروة: {fmtCompact(iraq.rankings?.countryWealth?.value)}</span>
                <span className="mono">#{iraq.rankings?.countryWealth?.rank}</span>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-top">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <FileText size={14} /> مخزون الورق
                </span>
                <span className={`pill ${paperDays !== null && paperDays < 3 ? 'danger' : 'amber'}`}>
                  {paperDays !== null ? `${paperDays.toFixed(1)} يوم` : `${fmtNum(config.paperDailyBurn)} / يوم`}
                </span>
              </div>
              <div className="kpi-value" style={{ fontSize: config.paperStock === null ? '1.15rem' : undefined }}>
                {config.paperStock === null ? 'غير مسجّل' : <span className="mono">{fmtNum(config.paperStock)}</span>}
              </div>
              <div className="kpi-sub">
                <span>للأوامر · ≈ {fmtNum(config.paperDailyBurn)}/ي</span>
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ padding: '2px 8px', fontSize: '0.69rem' }}
                  onClick={() => setStockModalOpen(true)}
                >
                  تعديل
                </button>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-top">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Fuel size={14} /> البرميل (المنشآت)
                </span>
                <span className={`pill ${barrelDays !== null && barrelDays < 3 ? 'danger' : 'sky'}`}>
                  {barrelDays !== null ? `${barrelDays.toFixed(1)} يوم` : `${fmtNum(config.barrelDailyBurn)} / يوم`}
                </span>
              </div>
              <div className="kpi-value" style={{ fontSize: config.barrelStock === null ? '1.15rem' : undefined }}>
                {config.barrelStock === null ? 'غير مسجّل' : <span className="mono">{fmtNum(config.barrelStock)}</span>}
              </div>
              <div className="kpi-sub">
                <span>{Math.round(config.barrelDailyBurn / 24)}/س · {fmtNum(config.barrelDailyBurn)}/ي</span>
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ padding: '2px 8px', fontSize: '0.69rem' }}
                  onClick={() => setStockModalOpen(true)}
                >
                  تعديل
                </button>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-top">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Swords size={14} /> القواعد والجاهزية
                </span>
                <span className="pill danger">{snap.activeBattles.length} معركة</span>
              </div>
              <div className="kpi-value" style={{ display: 'flex', alignItems: 'baseline', gap: 7 }}>
                <span className="mono">{iraq.defensivePacts?.length || 0}</span>
                <span style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-muted)' }}>ميثاق دفاع</span>
              </div>
              <div className="kpi-sub">
                <span>حلفاء: {iraq.allies.length}</span>
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ padding: '2px 8px', fontSize: '0.69rem' }}
                  onClick={() => navigate('defense')}
                >
                  العمليات
                </button>
              </div>
            </div>
          </section>

          {/* Active Page */}
          {page === 'home' && (
            <HomePage
              snap={snap}
              config={config}
              density={density}
              onNavigate={navigate}
            />
          )}
          {page === 'defense' && <DefensePage snap={snap} onAskAi={askAi} />}
          {page === 'foreign' && <ForeignPage snap={snap} onAskAi={askAi} />}
          {page === 'interior' && <InteriorPage snap={snap} onAskAi={askAi} />}
          {page === 'economy' && (
            <EconomyPage
              snap={snap}
              config={config}
              onAskAi={askAi}
              onOpenAdmin={() => navigate('admin')}
            />
          )}
          {page === 'education' && <EducationPage snap={snap} onAskAi={askAi} />}
          {page === 'media' && (
            <MediaPage
              snap={snap}
              config={config}
              onAskAi={askAi}
              onOpenAdmin={() => navigate('admin')}
            />
          )}
          {page === 'ai' && (
            <AiAssistantPage
              snap={snap}
              config={config}
              initialPrompt={aiPendingPrompt}
              onConsumeInitialPrompt={() => setAiPendingPrompt(null)}
              onOpenAdmin={() => navigate('admin')}
            />
          )}
          {page === 'admin' && (
            <AdminPage
              snap={snap}
              config={config}
              onUpdateConfig={updateConfig}
              onRefreshLive={handleRefresh}
              refreshing={refreshing}
            />
          )}
        </main>
      </div>

      {/* Quick Stock Input Modal */}
      {stockModalOpen && (
        <div className="modal-backdrop" onClick={() => setStockModalOpen(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="panel-header">
              <h2 className="panel-title">تحديث رصيد الورق والبرميل</h2>
              <button type="button" className="btn btn-sm" onClick={() => setStockModalOpen(false)}>
                <X size={14} />
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label className="field-label" htmlFor="modalPaper">مخزون الورق الحالي (Paper)</label>
                <input
                  id="modalPaper"
                  type="number"
                  className="input mono"
                  value={config.paperStock ?? ''}
                  onChange={(e) =>
                    updateConfig({
                      ...config,
                      paperStock: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                />
              </div>
              <div>
                <label className="field-label" htmlFor="modalBarrel">مخزون البرميل الحالي (Barrel)</label>
                <input
                  id="modalBarrel"
                  type="number"
                  className="input mono"
                  value={config.barrelStock ?? ''}
                  onChange={(e) =>
                    updateConfig({
                      ...config,
                      barrelStock: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                />
              </div>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setStockModalOpen(false);
                  showToast('تم حفظ رصيد الخزينة في متصفحك.');
                }}
              >
                حفظ وإغلاق
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
