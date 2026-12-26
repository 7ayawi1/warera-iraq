import type { AdminConfig } from '../types';

export const IRAQ_ID = '683ddd2c24b5a2e114af15c3';

const num = (v: any) => (typeof v === 'number' && isFinite(v) ? v : null);
export const fmtNum = (v: any, digits = 0) =>
  num(v) === null ? '—' : v.toLocaleString('en-US', { maximumFractionDigits: digits });
export const fmtCompact = (v: any) =>
  num(v) === null ? '—' : new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 }).format(v);

const date = (v: any, opts: Intl.DateTimeFormatOptions) => {
  const d = new Date(v);
  return !v || isNaN(d.getTime()) ? '—' : d.toLocaleString('ar-IQ', opts);
};
export const fmtDate = (v: any) => date(v, { year: 'numeric', month: 'long', day: 'numeric' });
export const fmtDateTime = (v: any) => date(v, { dateStyle: 'medium', timeStyle: 'short' });

export function timeAgoAr(v: any) {
  const t = new Date(v).getTime();
  if (!v || isNaN(t)) return '—';
  const min = Math.max(0, Math.floor((Date.now() - t) / 60000));
  if (min < 1) return 'الآن';
  if (min < 60) return `قبل ${min} دقيقة`;
  if (min < 1440) return `قبل ${Math.floor(min / 60)} ساعة`;
  return `قبل ${Math.floor(min / 1440)} يوم`;
}

export async function copyText(text: string) {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}

const RESOURCES: Record<string, string> = {
  uranium: 'اليورانيوم', lithium: 'الليثيوم', gold: 'الذهب', rareEarths: 'المعادن النادرة', coal: 'الفحم', diamonds: 'الألماس',
  cocain: 'كوكا مصنّعة', case1: 'صندوق 1', case2: 'صندوق 2', cookedFish: 'السمك المطهو', fish: 'السمك', steak: 'شريحة اللحم',
  heavyAmmo: 'الذخيرة الثقيلة', ammo: 'الذخيرة', lightAmmo: 'الذخيرة الخفيفة', steel: 'الفولاذ', concrete: 'الخرسانة',
  livestock: 'الماشية', bread: 'الخبز', scraps: 'الخردة', paper: 'الورق', oil: 'النفط', iron: 'الحديد', wood: 'الخشب',
  lead: 'الرصاص', limestone: 'الحجر الجيري', coca: 'الكوكا', petroleum: 'البترول', grain: 'الحبوب',
};
export const labelResource = (code: any) => RESOURCES[code] || code || '—';

export const TIER_AR: Record<string, { label: string; tone: string }> = {
  bronze: { label: 'برونزي', tone: 'gold' }, silver: { label: 'فضي', tone: 'sky' }, gold: { label: 'ذهبي', tone: 'gold' },
  platinum: { label: 'بلاتيني', tone: 'emerald' }, diamond: { label: 'ماسي', tone: 'sky' }, master: { label: 'أسطوري', tone: 'gold' },
};
export const GOV_TYPE_AR: Record<string, string> = { republic: 'جمهورية', monarchy: 'ملكية', dictatorship: 'دكتاتورية' };
export const MINISTER_TITLE_AR: Record<string, string> = {
  minOfDefense: 'وزير الدفاع', minOfForeignAffairs: 'وزير الخارجية', minOfInterior: 'وزير الداخلية',
  minOfEconomy: 'وزير الاقتصاد', advisor: 'مستشار',
};
export const EVENT_TYPE_AR: Record<string, string> = {
  battleOpened: 'بدء معركة', battleEnded: 'انتهاء معركة', allianceMemberJoined: 'انضمام عضو للتحالف',
  defensivePactFormed: 'ميثاق دفاع جديد', defensivePactBroken: 'إلغاء ميثاق دفاع', countryMoneyTransfer: 'تحويل مالي',
};

export const DEFAULT_ADMIN_CONFIG: AdminConfig = {
  paperStock: null, barrelStock: null, paperDailyBurn: 2960, barrelDailyBurn: 288,
  pinnedOrderText: 'أولوية القيادة: حماية أقاليم العراق الأساسية ودعم معركة المقاومة النشطة ضد سوريا — يرجى التنسيق مع وزراء الدفاع والوحدات العسكرية قبل استهلاك الأسلحة.',
  customAnnouncement: 'مرحباً بكم في مركز قيادة جمهورية العراق في WarEra. ديسكورد العراق: https://discord.gg/iqera',
  directives: [], archiveEntries: [],
  aiProvider: 'local', aiApiKey: '', aiModel: '', wareraApiKey: '',
};
