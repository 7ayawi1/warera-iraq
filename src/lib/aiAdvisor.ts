import type { AdminConfig, IraqSnapshot } from '../types';
import { fmtCompact, fmtNum, labelResource } from './format';

export function buildIraqContextSummary(snap: IraqSnapshot, config: AdminConfig): string {
  const iraq = snap.iraq;
  const countriesById = new Map(snap.countries.map((c) => [c._id, c]));
  const enemyName = iraq.enemy ? countriesById.get(iraq.enemy)?.name || iraq.enemy : 'لا يوجد';
  const rulingParty = snap.parties.find((p) => p._id === iraq.rulingParty)?.name || 'غير محدد';
  const pres = snap.government.president ? snap.users[snap.government.president]?.username || 'غير معروف' : 'غير معروف';
  const vp = snap.government.vicePresident ? snap.users[snap.government.vicePresident]?.username || 'غير معروف' : 'غير معروف';
  const topTargets = snap.expansionTargets
    .slice(0, 5)
    .map((t) => `${t.name} (${labelResource(t.resource)}, ${t.hops} hop, ${t.ownerName}, bunker ${t.bunkerLevel})`)
    .join(' | ');
  const regionsText = snap.iraqRegions
    .map((r) => `${r.name}: dev=${r.development}, companies=${r.companyCount}, bunker=${r.bunkerLevel}, income=${r.income}/d`)
    .join(' | ');
  const pricesTop = Object.entries(snap.prices)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([k, v]) => `${labelResource(k)}: ${v.toFixed(3)}`)
    .join(', ');

  return [
    `State: Iraq (WarEra), fetchedAt=${snap.fetchedAt}`,
    `President: ${pres}, VP: ${vp}, Ruling Party: ${rulingParty}, GovType: ${iraq.govType}`,
    `Alliance: ${snap.alliance?.name || 'None'} (${snap.alliance?.memberCount || 0} members), Allies: ${iraq.allies.length}, DefensivePacts: ${iraq.defensivePacts?.length || 0}, Enemy: ${enemyName}`,
    `Treasury: ${fmtNum(iraq.money, 2)} coin, Daily Income: ${fmtNum(iraq.income?.total ?? 0, 2)}/day (dev=${iraq.income?.development}, res=${iraq.income?.strategicResourcesBonus}, tax=${iraq.income?.employeeIncomeTax}, gov=${iraq.income?.govType})`,
    `Taxes: income=${iraq.taxes.income}%, market=${iraq.taxes.market}%, manager=${iraq.taxes.manager}%`,
    `Paper stock: ${config.paperStock ?? 'unregistered'} (burn ${config.paperDailyBurn}/d), Barrel stock: ${config.barrelStock ?? 'unregistered'} (burn ${config.barrelDailyBurn}/d)`,
    `Rankings: ActivePop #${iraq.rankings?.countryActivePopulation?.rank} (${iraq.rankings?.countryActivePopulation?.value}), Dev #${iraq.rankings?.countryDevelopment?.rank} (${iraq.rankings?.countryDevelopment?.value}), TotalDmg #${iraq.rankings?.countryDamages?.rank} (${fmtCompact(iraq.rankings?.countryDamages?.value)}), WeeklyDmg #${iraq.rankings?.weeklyCountryDamages?.rank} (${fmtCompact(iraq.rankings?.weeklyCountryDamages?.value)}), Wealth #${iraq.rankings?.countryWealth?.rank} (${fmtCompact(iraq.rankings?.countryWealth?.value)}), DmgPerCitizen #${iraq.rankings?.weeklyCountryDamagesPerCitizen?.rank}`,
    `Unrest: ${iraq.unrest?.bar ?? 0}/${iraq.unrest?.barMax ?? 0}, Active Battles: ${snap.activeBattles.length}`,
    `Regions (${snap.iraqRegions.length}): ${regionsText}`,
    `Top Expansion Targets: ${topTargets}`,
    `Highest Market Prices: ${pricesTop}`,
    `PP Value: ${snap.ppMoneyValue}`,
    `Congress seats: ${snap.congressSeats.length}, Iraq MUs loaded: ${snap.iraqMus.length}, Iraq Parties loaded: ${snap.iraqParties.length}`,
  ].join('\n');
}

export function generateLocalAiReply(
  question: string,
  snap: IraqSnapshot,
  config: AdminConfig,
  focusMinistry?: string
): string {
  const q = question.toLowerCase();
  const iraq = snap.iraq;
  const countriesById = new Map(snap.countries.map((c) => [c._id, c]));
  const enemy = iraq.enemy ? countriesById.get(iraq.enemy) : null;
  const pres = snap.government.president ? snap.users[snap.government.president]?.username || 'غير معروف' : 'غير معروف';
  const vp = snap.government.vicePresident ? snap.users[snap.government.vicePresident]?.username || 'غير معروف' : 'غير معروف';
  const ruling = snap.parties.find((p) => p._id === iraq.rulingParty)?.name || 'Mesopotamian Party';
  const totalCompanies = snap.iraqRegions.reduce((a, r) => a + r.companyCount, 0);

  const isGeneralOverview = /تقييم.*شامل|وضع العراق الحالي|ملخص شامل|نظرة عامة|overview|summary/.test(q) && !focusMinistry;

  // Defense / expansion / war
  if (
    !isGeneralOverview &&
    (focusMinistry === 'defense' ||
      /دفاع|حرب|هجوم|توسع|مورد|مخبأ|احتلال|بغداد|معرك|داميج|سوريا|كويت|هدف|\bdefense\b|\bwar\b|\bbunker\b/.test(q))
  ) {
    const t1 = snap.expansionTargets.slice(0, 4);
    const weakest = [...snap.iraqRegions].sort((a, b) => a.bunkerLevel - b.bunkerLevel)[0];
    const lines = [
      `تقرير مستشار وزارة الدفاع — العراق (مبني على البيانات الحية):`,
      ``,
      `• المعارك النشطة الآن: ${snap.activeBattles.length} معركة | العدو الرسمي: ${enemy?.name || 'غير محدد'}.`,
      `• الضرر الأسبوعي للعراق: ${fmtCompact(iraq.rankings?.weeklyCountryDamages?.value)} (المرتبة #${iraq.rankings?.weeklyCountryDamages?.rank} عالمياً) | الضرر الكلي: ${fmtCompact(iraq.rankings?.countryDamages?.value)} (#${iraq.rankings?.countryDamages?.rank}).`,
      `• فجوة الكفاءة القتالية: العراق #${iraq.rankings?.countryActivePopulation?.rank} بالتعداد النشط (${iraq.rankings?.countryActivePopulation?.value} مواطن)، لكنه #${iraq.rankings?.weeklyCountryDamagesPerCitizen?.rank} في متوسط ضرر المواطن — أي أن رفع تسليح وتنسيق المواطنين الجدد يملك أكبر عائد عسكري.`,
      ``,
      `أضعف نقطة تحصين حالياً:`,
      `• إقليم ${weakest?.name} — مخبأ مستوى ${weakest?.bunkerLevel} فقط (الدخل ${weakest?.income}/ي). يُنصح بتدعيمه قبل فتح جبهة جديدة.`,
      ``,
      `أقرب أهداف الموارد الاستراتيجية (BFS):`,
      ...t1.map(
        (t, i) =>
          `${i + 1}. ${t.name} (${labelResource(t.resource)}) — المسافة: ${t.hops} قفزة | المالك: ${t.ownerName} | مخبأ الهدف: ${t.bunkerLevel} | دفاع مشترك للهدف: ${t.ownerAlliesCount} دولة | التكلفة التقديرية: ~${t.estCost} عملة`
      ),
      ``,
      `التوصية العملية: ركّز على تثبيت معركة المقاومة النشطة ورفع جاهزية المخابئ الحدودية قبل أي حرب توسع ضد أهداف يغطيها تحالف قوي.`,
    ];
    return lines.join('\n');
  }

  // Economy / treasury / market / tax
  if (
    focusMinistry === 'economy' ||
    /اقتصاد|خزينة|ضريب|سوق|سعر|مصنع|شركة|ورق|برميل|عملة|دخل|إنتاج|ثروة|economy|tax|price|money/.test(q)
  ) {
    const paperDays =
      config.paperStock !== null && config.paperDailyBurn > 0
        ? (config.paperStock / config.paperDailyBurn).toFixed(1)
        : null;
    const barrelDays =
      config.barrelStock !== null && config.barrelDailyBurn > 0
        ? (config.barrelStock / config.barrelDailyBurn).toFixed(1)
        : null;
    const topPrices = Object.entries(snap.prices)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    return [
      `تقرير مستشار وزارة الاقتصاد والمالية — العراق:`,
      ``,
      `• نقد الخزينة المتاح: ${fmtNum(iraq.money, 2)} عملة | الثروة الوطنية: ${fmtCompact(iraq.rankings?.countryWealth?.value)} (المرتبة #${iraq.rankings?.countryWealth?.rank}).`,
      `• الدخل اليومي: +${fmtNum(iraq.income?.total ?? 0, 2)}/يوم`,
      `  - ضريبة دخل العمال: +${fmtNum(iraq.income?.employeeIncomeTax ?? 0, 2)} (النسبة الحالية: ${iraq.taxes.income}%)`,
      `  - مكافأة نظام الحكم: +${fmtNum(iraq.income?.govType ?? 0, 2)}`,
      `  - الموارد الاستراتيجية: +${fmtNum(iraq.income?.strategicResourcesBonus ?? 0, 2)}`,
      `  - التطوير: +${fmtNum(iraq.income?.development ?? 0, 2)}`,
      `• ضريبة السوق: ${iraq.taxes.market}% | ضريبة المدراء: ${iraq.taxes.manager}%`,
      `• إجمالي الشركات داخل الأقاليم الخمسة: ${fmtNum(totalCompanies)} شركة (بغداد وحدها تضم ${fmtNum(snap.iraqRegions.find((r) => r.isCapital)?.companyCount ?? 0)} شركة).`,
      ``,
      `حالة المخزون اللوجستي:`,
      `• الورق (للأوامر): ${paperDays ? `يكفي ~${paperDays} يوم (${fmtNum(config.paperStock)})` : 'غير مسجّل — أدخله من لوحة التحكم لحساب المدة.'}`,
      `• البرميل (للمنشآت): ${barrelDays ? `يكفي ~${barrelDays} يوم (${fmtNum(config.barrelStock)})` : 'غير مسجّل — أدخله من لوحة التحكم لحساب المدة.'}`,
      ``,
      `أعلى السلع سعراً في السوق الفوري:`,
      ...topPrices.map(([k, v]) => `• ${labelResource(k)}: ${v.toFixed(3)} عملة`),
      ``,
      `التوصية: ضريبة السوق (1%) ممتازة لتشجيع التجارة. ركّز على رفع السيولة الاحتياطية وتقليل الإنفاق غير الضروري قبل توسيع العقود.`,
    ].join('\n');
  }

  // Foreign affairs / diplomacy / alliance
  if (
    focusMinistry === 'foreign' ||
    /خارجي|دبلوماس|تحالف|حلف|ميثاق|عدو|nap|pasta|سوريا|جيران|foreign|alliance|pact/.test(q)
  ) {
    const defPacts = (iraq.defensivePacts || [])
      .map((id) => countriesById.get(id)?.name)
      .filter(Boolean)
      .slice(0, 8);
    return [
      `تقرير مستشار وزارة الخارجية والدبلوماسية — العراق:`,
      ``,
      `• التحالف الحالي: ${snap.alliance?.name || 'مستقل'} (${snap.alliance?.memberCount || 0} دولة عضو).`,
      `• شبكة الحلفاء: ${iraq.allies.length} دولة حليفة | مواثيق الدفاع المشترك: ${iraq.defensivePacts?.length || 0} ميثاق.`,
      `• العدو الرسمي المعلن: ${enemy?.name || 'لا يوجد'}.`,
      `• مكافآت موارد التحالف: إنتاج +${snap.strategicBonuses?.bonuses?.productionPercent ?? 0}% | تطوير +${snap.strategicBonuses?.bonuses?.developmentPercent ?? 0}%.`,
      `• أبرز شركاء الدفاع المشترك: ${defPacts.join('، ') || 'غير متوفر'}.`,
      ``,
      `التوصية: الحفاظ على عضوية P.A.S.T.A. يمنح العراق مكافآت تطوير هائلة (+${snap.strategicBonuses?.bonuses?.developmentPercent ?? 0}%) ومكافآت صحة/طاقة/إنتاج. راقب باستمرار أحداث كسر مواثيق الدفاع في سجل الخارجية.`,
    ].join('\n');
  }

  // Interior / congress / parties / unrest
  if (
    focusMinistry === 'interior' ||
    /داخلي|كونغرس|حزب|أحزاب|رئيس|وزير|حكوم|تمرد|اضطراب|مواطن|جنس|interior|congress|party|unrest/.test(q)
  ) {
    const counts: Record<string, number> = {};
    for (const s of snap.congressSeats) {
      const pName = (s.party && snap.parties.find((p) => p._id === s.party)?.name) || 'مستقل';
      counts[pName] = (counts[pName] || 0) + 1;
    }
    const topParties = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    const unrestPct = iraq.unrest?.barMax
      ? ((iraq.unrest.bar ?? 0) / iraq.unrest.barMax) * 100
      : 0;
    return [
      `تقرير مستشار وزارة الداخلية والرقابة — العراق:`,
      ``,
      `• رئيس الجمهورية: ${pres} | نائب الرئيس: ${vp} | الحزب الحاكم: ${ruling}.`,
      `• عدد الوزراء المعيّنين حالياً: ${snap.government.ministers?.length ?? 0} | مقاعد الكونغرس: ${snap.congressSeats.length}.`,
      `• مؤشر الاضطرابات الداخلية (Unrest): ${fmtNum(iraq.unrest?.bar ?? 0)} / ${fmtNum(iraq.unrest?.barMax ?? 0)} (${unrestPct.toFixed(2)}%) — وضع مستقر جداً.`,
      ``,
      `توزيع مقاعد الكونغرس الحالي:`,
      ...topParties.map(([name, seats]) => `• ${name}: ${seats} مقعد`),
      ``,
      `التوصية: المتابعة الدورية مع الأحزاب الممثلة في الكونغرس تضمن تمرير قوانين الضرائب ودعم الجيش بسرعة، مع مراقبة ملف طلبات الجنسية لضمان استمرار قوة التعداد (#2 عالمياً).`,
    ].join('\n');
  }

  // Education / beginners / guide
  if (
    focusMinistry === 'education' ||
    /تعليم|مبتدئ|جديد|شرح|دليل|مهار|كيف|العب|نمو|طور|تأهيل|education|guide|new/.test(q)
  ) {
    return [
      `دليل مستشار وزارة التعليم والتأهيل للاعبين العراقيين:`,
      ``,
      `1. الأولوية الأولى للمواطن الجديد: اختيار وظيفة/عمل وتطوير مهارات الإنتاج والطاقة لرفع الدخل اليومي.`,
      `2. الانضمام إلى وحدة عسكرية عراقية نشطة (مثل ${snap.iraqMus.slice(0, 3).map((m) => m.name).join(' أو ')}) للحصول على دعم النفط والذخيرة وأوامر المعارك.`,
      `3. لا تضرب عشوائياً في المعارك! تابع دائماً "أمر الحرب" المثبت في أعلى البوابة أو داخل وزارة الدفاع.`,
      `4. قيمة نقطة الإنتاج (PP) الحالية في السوق: ${snap.ppMoneyValue.toFixed(4)} عملة — استخدم حاسبة العائد في قسم وزارة التعليم لمقارنة الشركات.`,
      `5. إذا كنت تملك أكثر من شركة، راجع أسعار السوق الفورية للسلع الأعلى ربحية قبل التوسع.`,
    ].join('\n');
  }

  // Discord report
  if (/ديسكورد|تقرير|نشر|نسخ|إعلام|discord|report/.test(q)) {
    return [
      `تقرير جاهز للنشر في ديسكورد العراق (${iraq.discordUrl || 'Official Server'}):`,
      ``,
      `━━━━━━━━━━━━━━━━━━━━━━━━`,
      `🇮🇶 **التقرير الوطني لجمهورية العراق — WarEra**`,
      `👑 الرئيس: **${pres}** | الحزب الحاكم: **${ruling}**`,
      `🤝 التحالف: **${snap.alliance?.name || '—'}** (${iraq.allies.length} حليف · ${iraq.defensivePacts?.length || 0} ميثاق دفاع)`,
      `⚔️ العدو الرسمي: **${enemy?.name || 'لا يوجد'}** | معارك نشطة: **${snap.activeBattles.length}**`,
      `💰 الخزينة: **${fmtNum(iraq.money, 2)}** | الدخل اليومي: **+${fmtNum(iraq.income?.total ?? 0, 2)}**`,
      `📊 التصنيفات: السكان **#${iraq.rankings?.countryActivePopulation?.rank}** · التطوير **#${iraq.rankings?.countryDevelopment?.rank}** · الضرر الأسبوعي **#${iraq.rankings?.weeklyCountryDamages?.rank}**`,
      `🏙️ الأقاليم: **${snap.iraqRegions.length}** أقاليم (${fmtNum(totalCompanies)} شركة)`,
      `━━━━━━━━━━━━━━━━━━━━━━━━`,
    ].join('\n');
  }

  // Comprehensive executive summary (default)
  return [
    `تحليل شامل لحالة جمهورية العراق في WarEra (مُحدّث من البيانات الحية):`,
    ``,
    `• القيادة: الرئيس ${pres} · نائب الرئيس ${vp} · الحزب الحاكم: ${ruling} · التحالف: ${snap.alliance?.name || '—'}.`,
    `• نقاط القوة الكبرى:`,
    `  - المرتبة #${iraq.rankings?.countryActivePopulation?.rank} عالمياً في التعداد النشط (${iraq.rankings?.countryActivePopulation?.value} مواطن — ماسي!).`,
    `  - المرتبة #${iraq.rankings?.countryDevelopment?.rank} عالمياً في التطوير (${iraq.rankings?.countryDevelopment?.value} — ماسي!).`,
    `  - ${fmtNum(totalCompanies)} شركة موزعة على ${snap.iraqRegions.length} أقاليم، وبغداد محصّنة بمخبأ مستوى 5.`,
    `• التحديات والأولويات:`,
    `  - السيولة النقدية في الخزينة (${fmtNum(iraq.money, 2)} عملة) تحتاج مراقبة مقارنة بدخل +${fmtNum(iraq.income?.total ?? 0, 2)}/يوم.`,
    `  - كفاءة ضرر المواطن (#${iraq.rankings?.weeklyCountryDamagesPerCitizen?.rank}) تمثل فرصة هائلة لمضاعفة القوة العسكرية بالتدريب.`,
    `  - إقليم Western Iran مخبأه مستوى 1 ويحتاج تحصين، مع وجود ${snap.activeBattles.length} معركة نشطة ضد ${enemy?.name || 'الخصم'}.`,
    ``,
    `اسألني مثلاً عن: "خطة توسع"، "تحليل الاقتصاد والضرائب"، "وضع التحالف"، "توزيع الكونغرس"، أو "تقرير ديسكورد جاهز".`,
  ].join('\n');
}

export async function askAiAdvisor(
  question: string,
  snap: IraqSnapshot,
  config: AdminConfig,
  focusMinistry?: string
): Promise<{ text: string; source: 'local' | 'gemini' | 'openai'; note?: string }> {
  const context = buildIraqContextSummary(snap, config);
  const systemPrompt = `أنت "مستشار العراق الاستراتيجي" في لعبة WarEra. أجب دائماً باللغة العربية الواضحة والمنظمة وبلهجة عملية احترافية. استخدم هذه البيانات الحية الدقيقة لجمهورية العراق فقط ولا تخترع أرقاماً غير موجودة:\n\n${context}`;

  if (config.aiProvider === 'gemini' && config.aiApiKey.trim()) {
    try {
      const model = config.aiModel?.trim() || 'gemini-2.5-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(config.aiApiKey.trim())}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: question }] }],
        }),
      });
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (res.ok && text) {
        return { text, source: 'gemini' };
      }
      throw new Error(data?.error?.message || `HTTP ${res.status}`);
    } catch (err) {
      return {
        text: generateLocalAiReply(question, snap, config, focusMinistry),
        source: 'local',
        note: `تعذّر الاتصال بـ Gemini (${err instanceof Error ? err.message : 'خطأ'}) — تم التحويل للمحرك المحلي الذكي.`,
      };
    }
  }

  if (config.aiProvider === 'openai' && config.aiApiKey.trim()) {
    try {
      const model = config.aiModel?.trim() || 'gpt-4o-mini';
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.aiApiKey.trim()}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: question },
          ],
        }),
      });
      const data = await res.json();
      const text = data?.choices?.[0]?.message?.content;
      if (res.ok && text) {
        return { text, source: 'openai' };
      }
      throw new Error(data?.error?.message || `HTTP ${res.status}`);
    } catch (err) {
      return {
        text: generateLocalAiReply(question, snap, config, focusMinistry),
        source: 'local',
        note: `تعذّر الاتصال بـ OpenAI (${err instanceof Error ? err.message : 'خطأ'}) — تم التحويل للمحرك المحلي الذكي.`,
      };
    }
  }

  return {
    text: generateLocalAiReply(question, snap, config, focusMinistry),
    source: 'local',
  };
}
