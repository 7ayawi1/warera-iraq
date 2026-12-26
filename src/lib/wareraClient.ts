import type { IraqSnapshot } from '../types';
import { IRAQ_ID } from './format';

const BASE = 'https://api2.warera.io/trpc';

export interface TrpcCallResult<T = unknown> {
  ok: boolean;
  data?: T;
  error?: string;
  latencyMs: number;
  status?: number;
}

export async function callWarEraProcedure<T = unknown>(
  procedure: string,
  input?: Record<string, unknown>,
  apiKey?: string
): Promise<TrpcCallResult<T>> {
  const started = performance.now();
  try {
    const isVoid = !input || Object.keys(input).length === 0;
    const url = isVoid
      ? `${BASE}/${procedure}`
      : `${BASE}/${procedure}?input=${encodeURIComponent(JSON.stringify(input))}`;

    const headers: Record<string, string> = {};
    if (apiKey?.trim()) {
      headers['x-api-key'] = apiKey.trim();
    }

    const res = await fetch(url, { method: 'GET', headers });
    const latencyMs = Math.round(performance.now() - started);
    const json = await res.json().catch(() => null);

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        latencyMs,
        error: json?.error?.message || `HTTP ${res.status}`,
      };
    }

    return {
      ok: true,
      status: res.status,
      latencyMs,
      data: json?.result?.data as T,
    };
  } catch (err) {
    return {
      ok: false,
      latencyMs: Math.round(performance.now() - started),
      error: err instanceof Error ? err.message : 'Network error',
    };
  }
}

function safeNum(v: unknown, fallback = 0): number {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (v && typeof v === 'object') {
    const rec = v as Record<string, unknown>;
    for (const k of ['daily', 'total', 'value', 'amount', 'income']) {
      if (typeof rec[k] === 'number' && Number.isFinite(rec[k] as number)) {
        return rec[k] as number;
      }
    }
  }
  return fallback;
}

export async function refreshIraqSnapshot(
  current: IraqSnapshot,
  apiKey?: string
): Promise<{ snapshot: IraqSnapshot; updatedFields: string[] }> {
  const updatedFields: string[] = [];

  const [
    countriesRes,
    govRes,
    congressRes,
    stratRes,
    pricesRes,
    ppRes,
    activeBattlesRes,
    recentBattlesRes,
    eventsRes,
    regionsRes,
  ] = await Promise.all([
    callWarEraProcedure<Array<Record<string, unknown>>>('country.getAllCountries', undefined, apiKey),
    callWarEraProcedure<IraqSnapshot['government']>('government.getByCountryId', { countryId: IRAQ_ID }, apiKey),
    callWarEraProcedure<IraqSnapshot['congressSeats']>('government.getCongressSeats', { countryId: IRAQ_ID }, apiKey),
    callWarEraProcedure<IraqSnapshot['strategicBonuses']>('country.getStrategicResourceBonuses', { countryId: IRAQ_ID }, apiKey),
    callWarEraProcedure<Record<string, number>>('itemTrading.getPrices', undefined, apiKey),
    callWarEraProcedure<number>('gameStat.getPpMoneyValue', undefined, apiKey),
    callWarEraProcedure<string[]>('battle.getActiveBattlesByCountry', { countryId: IRAQ_ID }, apiKey),
    callWarEraProcedure<{ items?: IraqSnapshot['recentBattles'] }>('battle.getBattles', { countryId: IRAQ_ID, limit: 20 }, apiKey),
    callWarEraProcedure<{ items?: IraqSnapshot['events'] }>('event.getEventsPaginated', { countryId: IRAQ_ID, limit: 40 }, apiKey),
    callWarEraProcedure<Record<string, Record<string, unknown>>>('region.getRegionsObject', undefined, apiKey),
  ]);

  const next: IraqSnapshot = {
    ...current,
    fetchedAt: new Date().toISOString(),
  };

  if (countriesRes.ok && Array.isArray(countriesRes.data)) {
    const rawIraq = countriesRes.data.find((c) => c._id === IRAQ_ID);
    if (rawIraq) {
      next.iraq = rawIraq as unknown as IraqSnapshot['iraq'];
      updatedFields.push('بيانات العراق');
    }
    const regionsData = regionsRes.ok && regionsRes.data ? regionsRes.data : null;
    next.countries = countriesRes.data.map((c) => {
      const cid = String(c._id);
      const existing = current.countries.find((x) => x._id === cid);
      let regionsCount = existing?.regionsCount ?? 0;
      let development = existing?.development ?? 0;
      if (regionsData) {
        regionsCount = 0;
        development = 0;
        for (const r of Object.values(regionsData)) {
          if (r?.country === cid) {
            regionsCount += 1;
            development += safeNum(r.development);
          }
        }
      }
      return {
        _id: cid,
        name: String(c.name || ''),
        code: String(c.code || ''),
        money: Math.round(safeNum(c.money) * 100) / 100,
        taxes: (c.taxes as Record<string, number>) || {},
        allies: Array.isArray(c.allies) ? (c.allies as string[]) : [],
        alliesCount: Array.isArray(c.allies) ? c.allies.length : 0,
        enemy: (c.enemy as string) || null,
        alliance: (c.allianceId as string) || (c.alliance as string) || existing?.alliance || null,
        rulingParty: (c.rulingParty as string) || null,
        rankings: (c.rankings as IraqSnapshot['iraqSlim']['rankings']) || {},
        strategicResources: (c.strategicResources as Record<string, unknown>) || {},
        regionsCount,
        development: Math.round(development * 10) / 10,
      };
    });
    const nextSlim = next.countries.find((c) => c._id === IRAQ_ID);
    if (nextSlim) next.iraqSlim = nextSlim;
  }

  if (govRes.ok && govRes.data) {
    next.government = govRes.data;
    updatedFields.push('الحكومة والوزراء');
  }
  if (congressRes.ok && Array.isArray(congressRes.data)) {
    next.congressSeats = congressRes.data;
    updatedFields.push('مقاعد الكونغرس');
  }
  if (stratRes.ok && stratRes.data) {
    next.strategicBonuses = stratRes.data;
    updatedFields.push('الموارد الاستراتيجية');
  }
  if (pricesRes.ok && pricesRes.data) {
    next.prices = pricesRes.data;
    updatedFields.push('أسعار السوق');
  }
  if (ppRes.ok && typeof ppRes.data === 'number') {
    next.ppMoneyValue = ppRes.data;
  }
  if (activeBattlesRes.ok && Array.isArray(activeBattlesRes.data)) {
    next.activeBattles = activeBattlesRes.data;
    updatedFields.push('المعارك النشطة');
  }
  if (recentBattlesRes.ok && Array.isArray(recentBattlesRes.data?.items)) {
    next.recentBattles = recentBattlesRes.data!.items!;
  }
  if (eventsRes.ok && Array.isArray(eventsRes.data?.items)) {
    next.events = eventsRes.data!.items!;
    updatedFields.push('الأحداث');
  }
  if (regionsRes.ok && regionsRes.data) {
    const rMap = regionsRes.data;
    next.iraqRegions = Object.values(rMap)
      .filter((r) => r && r.country === IRAQ_ID)
      .map((r) => {
        const rid = String(r._id);
        const prev = current.iraqRegions.find((x) => x._id === rid);
        return {
          _id: rid,
          name: String(r.name || prev?.name || rid.slice(0, 8)),
          code: (r.code as string) || prev?.code,
          mainCity: (r.mainCity as string) || prev?.mainCity,
          biome: (r.biome as string) || prev?.biome,
          climate: (r.climate as string) || prev?.climate,
          development: Math.round(safeNum(r.development) * 100) / 100,
          baseDevelopment: Math.round(safeNum(r.baseDevelopment) * 100) / 100,
          strategicResource: (r.strategicResource as string) || prev?.strategicResource || null,
          bunkerLevel: prev?.bunkerLevel ?? 0,
          baseLevel: prev?.baseLevel ?? 0,
          neighborsCount: Array.isArray(r.neighbors) ? r.neighbors.length : 0,
          borderCountries: prev?.borderCountries ?? [],
          isCapital: Boolean(r.isCapital),
          isLinkedToCapital: Boolean(r.isLinkedToCapital ?? true),
          population: Math.round(safeNum(r.currentPopulation ?? r.population)),
          companyCount: Math.round(safeNum(r.companyCount)),
          employeeCount: Math.round(safeNum(r.employeeCount)),
          income: Math.round(safeNum(r.income) * 100) / 100,
          incomeRaw: (r.income as Record<string, number>) || null,
          resistance: Math.round(safeNum(r.resistance) * 10) / 10,
          resistanceMax: Math.round(safeNum(r.resistanceMax) * 10) / 10,
          activeUpgradeLevels: (r.activeUpgradeLevels as Record<string, number>) || prev?.activeUpgradeLevels || {},
          position: (r.position as { x?: number; y?: number }) || prev?.position,
          lastBattleEndedAt: (r.lastBattleEndedAt as string) || prev?.lastBattleEndedAt || null,
        };
      });
    updatedFields.push('الأقاليم');
  }

  return { snapshot: next, updatedFields };
}
