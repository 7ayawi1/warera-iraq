import React from 'react';
import {
  GraduationCap,
  Compass,
  Calculator,
  BookOpen,
  CheckCircle2,
  Circle,
} from 'lucide-react';
import type { IraqSnapshot } from '../types';
import { fmtNum, labelResource } from '../lib/format';
import { MinistryBanner, ProgressBar, StatCard } from '../components/Atoms';

interface EducationPageProps {
  snap: IraqSnapshot;
  onAskAi: (prompt: string) => void;
}

type EduTab = 'onboarding' | 'paths' | 'calculator' | 'glossary';

const ONBOARDING_STEPS = [
  {
    id: 'step-1',
    title: 'تحديد موقعك والانضمام لوحدة عسكرية عراقية',
    desc: 'التواجد في بغداد أو الأقاليم المحصّنة مع وحدة عسكرية نشطة (مثل TASK FORCE 141 أو Corleone) يمنحك دعماً للنفط والذخيرة وأوامر حرب واضحة.',
  },
  {
    id: 'step-2',
    title: 'اختيار مسار التطوير الأول (اقتصادي أو عسكري)',
    desc: 'في البداية، استثمر نقاط المهارة في الطاقة والإنتاج لتأمين دخل يومي مستقر قبل الدخول في معارك مكلفة.',
  },
  {
    id: 'step-3',
    title: 'الالتزام بأوامر الحرب الرسمية فقط',
    desc: 'تجنّب إهدار الطاقة والأسلحة على جبهات عشوائية؛ راقب دائماً أمر القيادة المثبت في الرئيسية وغرفة العمليات بوزارة الدفاع.',
  },
  {
    id: 'step-4',
    title: 'متابعة أسعار السوق قبل فتح أول شركة',
    desc: 'استخدم تبويب "أسعار السوق" في وزارة الاقتصاد لمقارنة السلع الأعلى ربحية مع قيمة نقطة الإنتاج PP الحالية.',
  },
  {
    id: 'step-5',
    title: 'الانضمام لديسكورد العراق والتصويت في الانتخابات',
    desc: 'المشاركة في انتخابات الرئاسة والكونغرس تساعد على بقاء العراق في الصدارة التنظيمية والعسكرية.',
  },
];

const GLOSSARY = [
  { term: 'PP (نقطة الإنتاج)', def: 'مقياس الإنتاجية داخل الشركات. كل سلعة لها سعر سوقي يحدد قيمة كل نقطة إنتاج منتَجة.' },
  { term: 'Bunker (المخبأ)', def: 'منشأة دفاعية تُبنى داخل الإقليم لزيادة صعوبة احتلاله وتقليل فعالية هجمات الخصم. بغداد حالياً Lv 5.' },
  { term: 'Resistance (المقاومة)', def: 'معركة تنطلق لتحرير إقليم محتل أو إضعاف سيطرة الخصم عليه، ولا تحتاج لفتح حرب جديدة أحياناً.' },
  { term: 'Defensive Pact (ميثاق دفاع)', def: 'اتفاقية بين دولتين تلزم كل طرف بمساندة الآخر دفاعياً. العراق لديه 12 ميثاقاً دفاعياً.' },
  { term: 'NAP (عدم اعتداء)', def: 'اتفاقية مؤقتة تمنع الهجوم المتبادل بين دولتين لفترة زمنية محددة.' },
  { term: 'MU (وحدة عسكرية)', def: 'تجمع قتالي منظم يقوده قادة ومدراء ويحصل على تمويل نفط/ذخيرة من الدولة للضرب بأمر موحد.' },
  { term: 'Strategic Resource (مورد استراتيجي)', def: 'أقاليم نادرة (الذهب، اليورانيوم، الليثيوم، المعادن النادرة، الألماس، الفحم) تمنح مكافآت للتحالف بأكمله.' },
  { term: 'Unrest (الاضطراب الداخلي)', def: 'مؤشر تراكمي للاستقرار داخل الدولة؛ كلما ارتفع اقتربت الدولة من خطر التمرد الداخلي.' },
];

export const EducationPage: React.FC<EducationPageProps> = ({ snap, onAskAi }) => {
  const [tab, setTab] = React.useState<EduTab>('onboarding');
  const [doneSteps, setDoneSteps] = React.useState<Record<string, boolean>>({});
  const [glossaryQuery, setGlossaryQuery] = React.useState('');

  // Calculator state
  const [selectedItem, setSelectedItem] = React.useState('steel');
  const [dailyPp, setDailyPp] = React.useState(120);
  const [weaponMult, setWeaponMult] = React.useState(1.5);
  const [energyHits, setEnergyHits] = React.useState(40);
  const [baseHitDmg, setBaseHitDmg] = React.useState(1800);

  const priceMap = snap.prices || {};
  const itemPrice = priceMap[selectedItem] ?? 0;
  const prodBonus = snap.strategicBonuses?.bonuses?.productionPercent ?? 0;
  const dailyGross = dailyPp * snap.ppMoneyValue * (1 + prodBonus / 100);
  const taxRate = snap.iraq.taxes.income ?? 17.31;
  const dailyNet = dailyGross * (1 - taxRate / 100);
  const estimatedDmg = Math.round(energyHits * baseHitDmg * weaponMult);

  const completedCount = ONBOARDING_STEPS.filter((s) => doneSteps[s.id]).length;
  const progressPct = (completedCount / ONBOARDING_STEPS.length) * 100;

  const filteredGlossary = GLOSSARY.filter((g) => {
    const q = glossaryQuery.trim().toLowerCase();
    return !q || g.term.toLowerCase().includes(q) || g.def.toLowerCase().includes(q);
  });

  const skillsBonus = snap.strategicBonuses?.bonuses?.skills || {};

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <MinistryBanner
        kicker="MINISTRY OF EDUCATION · وزارة التعليم والتأهيل"
        title="أكاديمية المواطن العراقي وحاسبات التطوير — WarEra"
        description="الهدف الأهم لوزارة التعليم هو تحويل العراق من المرتبة #2 بالتعداد النشط إلى قوة ضاربة في الصدارة من خلال تدريب اللاعبين الجدد وتوفير حاسبات العائد والضرر الدقيقة."
        accent="teal"
        onAskAi={() => onAskAi('أعطني خطة تدريبية مبسطة للاعب عراقي جديد في WarEra لمدة أسبوع حتى يرفع دخله وضرره.')}
        aiLabel="اسأل مستشار التعليم"
      />

      <div className="tabs-bar">
        <button type="button" className={`tab-btn ${tab === 'onboarding' ? 'active' : ''}`} onClick={() => setTab('onboarding')}>
          <GraduationCap size={15} /> دليل المواطن الجديد
        </button>
        <button type="button" className={`tab-btn ${tab === 'paths' ? 'active' : ''}`} onClick={() => setTab('paths')}>
          <Compass size={15} /> مسارات المهارات والتطوير
        </button>
        <button type="button" className={`tab-btn ${tab === 'calculator' ? 'active' : ''}`} onClick={() => setTab('calculator')}>
          <Calculator size={15} /> حاسبة العائد والداميج
        </button>
        <button type="button" className={`tab-btn ${tab === 'glossary' ? 'active' : ''}`} onClick={() => setTab('glossary')}>
          <BookOpen size={15} /> بنك المصطلحات ({GLOSSARY.length})
        </button>
      </div>

      <div className="kpi-strip">
        <StatCard
          label="التعداد النشط للعراق"
          value={<span className="mono">{fmtNum(snap.iraq.rankings?.countryActivePopulation?.value)}</span>}
          sub={`المرتبة #${snap.iraq.rankings?.countryActivePopulation?.rank} عالمياً`}
        />
        <StatCard
          label="ضرر المواطن الأسبوعي"
          value={<span className="mono" style={{ color: 'var(--amber-text)' }}>#{snap.iraq.rankings?.weeklyCountryDamagesPerCitizen?.rank}</span>}
          sub="أكبر فرصة للتحسين بالتدريب"
        />
        <StatCard
          label="قيمة نقطة الإنتاج PP"
          value={<span className="mono">{snap.ppMoneyValue.toFixed(4)}</span>}
          sub={`مكافأة التحالف: +${prodBonus}% إنتاج`}
        />
        <StatCard
          label="تقدمك في الدليل"
          value={<span className="mono" style={{ color: 'var(--emerald-text)' }}>{completedCount}/{ONBOARDING_STEPS.length}</span>}
          sub={`${progressPct.toFixed(0)}% مكتمل`}
        />
      </div>

      {tab === 'onboarding' && (
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">خارطة طريق المواطن الجديد ({completedCount}/{ONBOARDING_STEPS.length})</h2>
              <p className="panel-subtitle">اضغط على أي خطوة لوضع علامة مكتمل عليها.</p>
            </div>
          </div>
          <div style={{ marginBottom: 14 }}>
            <ProgressBar percent={progressPct} color="var(--teal)" />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {ONBOARDING_STEPS.map((s) => {
              const checked = Boolean(doneSteps[s.id]);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setDoneSteps((prev) => ({ ...prev, [s.id]: !prev[s.id] }))}
                  className="quick-card"
                  style={{
                    flexDirection: 'row',
                    alignItems: 'flex-start',
                    gap: 12,
                    borderColor: checked ? 'rgba(16,185,129,0.4)' : undefined,
                  }}
                >
                  <span style={{ color: checked ? 'var(--emerald-text)' : 'var(--text-muted)', marginTop: 2 }}>
                    {checked ? <CheckCircle2 size={20} /> : <Circle size={20} />}
                  </span>
                  <div>
                    <div style={{ fontWeight: 800, textDecoration: checked ? 'line-through' : 'none', color: checked ? 'var(--text-muted)' : 'var(--text)' }}>
                      {s.title}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 3 }}>{s.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {tab === 'paths' && (
        <div className="grid-3">
          <section className="panel">
            <span className="pill gold">المسار الاقتصادي</span>
            <h2 className="panel-title" style={{ marginTop: 10 }}>بناء الثروة والشركات</h2>
            <p className="panel-subtitle" style={{ marginBottom: 10 }}>مثالي للاعبين الجدد لبناء قاعدة مالية قوية قبل الحروب.</p>
            <ul style={{ margin: 0, paddingRight: 18, fontSize: '0.83rem', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <li>ارفع مهارة <strong>Production</strong> (+{skillsBonus.production ?? 0} مكافأة تحالف).</li>
              <li>ارفع مهارة <strong>Management</strong> (+{skillsBonus.management ?? 0} مكافأة تحالف).</li>
              <li>راقب أسعار السلع الأعلى مثل السمك المطهو والفولاذ والخرسانة.</li>
              <li>أعد استثمار الأرباح في تطوير مستوى المصانع.</li>
            </ul>
          </section>

          <section className="panel">
            <span className="pill danger">المسار العسكري</span>
            <h2 className="panel-title" style={{ marginTop: 10 }}>مقاتل الصف الأول</h2>
            <p className="panel-subtitle" style={{ marginBottom: 10 }}>رفع الضرر الفردي للمساهمة في حسم المعارك الحاسمة.</p>
            <ul style={{ margin: 0, paddingRight: 18, fontSize: '0.83rem', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <li>ارفع <strong>Precision</strong> (+{skillsBonus.precision ?? 0}) و<strong>Health</strong> (+{skillsBonus.health ?? 0}).</li>
              <li>ارفع <strong>Energy</strong> (+{skillsBonus.energy ?? 0}) لمضاعفة عدد الضربات.</li>
              <li>احرص على امتلاك ذخيرة وسلاح مناسب قبل الجولات الحاسمة.</li>
              <li>اضرب فقط في معارك أمر القيادة الوطني أو وحدتك العسكرية.</li>
            </ul>
          </section>

          <section className="panel">
            <span className="pill sky">المسار القيادي</span>
            <h2 className="panel-title" style={{ marginTop: 10 }}>السياسة وإدارة الوحدات</h2>
            <p className="panel-subtitle" style={{ marginBottom: 10 }}>للراغبين في دخول الكونغرس أو قيادة وحدة عسكرية أو وزارة.</p>
            <ul style={{ margin: 0, paddingRight: 18, fontSize: '0.83rem', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <li>انضم إلى حزب نشط من الكتلة البرلمانية العراقية.</li>
              <li>شارك في ديسكورد العراق لتنسيق القوانين والمواثيق.</li>
              <li>تابع تقارير هذه المنصة يومياً قبل التصويت في الكونغرس.</li>
              <li>استخدم مولّد تقارير ديسكورد لنشر التحديثات للجنود.</li>
            </ul>
          </section>
        </div>
      )}

      {tab === 'calculator' && (
        <div className="grid-2">
          <section className="panel">
            <h2 className="panel-title" style={{ marginBottom: 12 }}>حاسبة العائد الاقتصادي اليومي</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label className="field-label" htmlFor="calcItem">السلعة (من السوق الفوري)</label>
                <select id="calcItem" className="select" value={selectedItem} onChange={(e) => setSelectedItem(e.target.value)}>
                  {Object.keys(priceMap).map((k) => (
                    <option key={k} value={k}>
                      {labelResource(k)} ({k}) — {priceMap[k].toFixed(3)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="field-label" htmlFor="calcPp">نقاط الإنتاج اليومية (PP/day)</label>
                <input id="calcPp" type="number" className="input mono" value={dailyPp} onChange={(e) => setDailyPp(Math.max(0, Number(e.target.value)))} />
              </div>
              <div className="grid-2">
                <div className="hero-stat-box">
                  <div className="hero-stat-label">سعر السلعة الفوري</div>
                  <div className="hero-stat-val mono">{itemPrice.toFixed(4)}</div>
                </div>
                <div className="hero-stat-box">
                  <div className="hero-stat-label">العائد الإجمالي (قبل الضريبة)</div>
                  <div className="hero-stat-val mono" style={{ color: 'var(--gold-text)' }}>{dailyGross.toFixed(2)}</div>
                </div>
                <div className="hero-stat-box">
                  <div className="hero-stat-label">صافي العائد (بعد ضريبة {taxRate}%)</div>
                  <div className="hero-stat-val mono" style={{ color: 'var(--emerald-text)' }}>{dailyNet.toFixed(2)}</div>
                </div>
                <div className="hero-stat-box">
                  <div className="hero-stat-label">العائد الشهري التقديري</div>
                  <div className="hero-stat-val mono">{(dailyNet * 30).toFixed(1)}</div>
                </div>
              </div>
            </div>
          </section>

          <section className="panel">
            <h2 className="panel-title" style={{ marginBottom: 12 }}>حاسبة القوة القتالية والداميج</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label className="field-label" htmlFor="calcHits">عدد الضربات المتاحة</label>
                <input id="calcHits" type="number" className="input mono" value={energyHits} onChange={(e) => setEnergyHits(Math.max(0, Number(e.target.value)))} />
              </div>
              <div>
                <label className="field-label" htmlFor="calcBase">متوسط ضرر الضربة الواحدة</label>
                <input id="calcBase" type="number" className="input mono" value={baseHitDmg} onChange={(e) => setBaseHitDmg(Math.max(0, Number(e.target.value)))} />
              </div>
              <div>
                <label className="field-label" htmlFor="calcMult">مضاعف السلاح / الذخيرة</label>
                <input id="calcMult" type="number" step="0.1" className="input mono" value={weaponMult} onChange={(e) => setWeaponMult(Math.max(0.5, Number(e.target.value)))} />
              </div>
              <div className="hero-stat-box" style={{ borderColor: 'rgba(225,29,72,0.35)' }}>
                <div className="hero-stat-label">إجمالي الضرر المتوقع للجولة</div>
                <div className="hero-stat-val mono" style={{ fontSize: '1.6rem', color: 'var(--danger-text)' }}>
                  {fmtNum(estimatedDmg)} DMG
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {tab === 'glossary' && (
        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">قاموس مصطلحات WarEra</h2>
            <input
              className="input"
              style={{ maxWidth: 260 }}
              placeholder="ابحث عن مصطلح…"
              value={glossaryQuery}
              onChange={(e) => setGlossaryQuery(e.target.value)}
            />
          </div>
          <div className="grid-2">
            {filteredGlossary.map((g) => (
              <div key={g.term} className="hero-stat-box" style={{ padding: 14 }}>
                <strong style={{ color: 'var(--gold-text)' }}>{g.term}</strong>
                <p style={{ margin: '5px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{g.def}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
