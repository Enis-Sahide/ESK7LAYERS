import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeModules, Platform } from 'react-native';
import { apiFetch } from '@/src/core/config';
import { ASTRO_CITIES } from '@/src/features/astrology/api/astrologyClient';
import {
  generate7LayersDailyGuide,
  SevenLayersDailyGuideReport,
} from '@/src/features/astrology/engine/DailyRitualGuideEngine';

export const WIDGET_DAILY_CHAKRA_STORAGE_KEY = '@7layers_widget_daily_chakra_map_v1';
const DAILY_GUIDE_CONTEXT_KEY = '@7layers_daily_guide_context_v1';

export interface SyncedDailyChakraEntry {
  dateStr: string;
  isNaturalRestDay: boolean;
  worldBadgeLabel: string;
  headline: string;
  explanation: string;
  chakraIds: number[];
  hzList: number[];
  primaryHz: number;
  secondaryHz: number;
  shortSummary: string;
  fullTitle: string;
  chakraBadge: string;
  affirmation: string;
  doText: string;
  updatedAt: number;
}

export interface SyncedDailyChakraSnapshot {
  birthIsoDate: string;
  days: Record<string, SyncedDailyChakraEntry>;
}

/**
 * Formats a Date into local YYYY-MM-DD without UTC midnight drift.
 */
export function getLocalDateStr(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Normalizes DD.MM.YYYY, DD/MM/YYYY, or YYYY-MM-DD into YYYY-MM-DD.
 */
export function normalizeBirthDateToIso(raw: string): string | null {
  const cleaned = raw.trim();
  const parts = cleaned.split(/[./-]/);
  if (parts.length !== 3) return null;

  let year: number;
  let month: number;
  let day: number;

  if (parts[0].length === 4) {
    year = parseInt(parts[0], 10);
    month = parseInt(parts[1], 10);
    day = parseInt(parts[2], 10);
  } else {
    day = parseInt(parts[0], 10);
    month = parseInt(parts[1], 10);
    year = parseInt(parts[2], 10);
  }

  if (
    !day ||
    !month ||
    !year ||
    day < 1 ||
    day > 31 ||
    month < 1 ||
    month > 12 ||
    year < 1900 ||
    year > 2100
  ) {
    return null;
  }

  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * Builds a widget-ready daily chakra snapshot entry from a DailyGuide report.
 */
export function buildSyncedDailyChakraEntry(
  report: SevenLayersDailyGuideReport
): SyncedDailyChakraEntry {
  const rx = report.chakraPrescription;
  const isRest = rx.mode === 'NATURAL_REST';
  const worldLabel =
    report.fivePillarSummary.activeWorldsSummary ||
    rx.activeWorldsLabel ||
    '1. Beden Haritası (Assiah)';

  const items = rx.recommendedChakras || [];
  const chakraIds = isRest
    ? []
    : items.map((c) => c.chakraId).filter((id) => id >= 1 && id <= 7);
  const hzList = isRest
    ? [432]
    : items.map((c) => c.hz).filter((hz) => hz > 0);

  const primaryHz = isRest ? 432 : hzList[0] || 639;
  const secondaryHz = isRest ? 0 : hzList[1] || 0;

  const cleanNames = items.map((c) => c.shortName.replace(/^\d+\.\s*/, '').trim());
  const shortSummary = isRest
    ? 'Doğal Akış (Zorunlu Çakra Yok)'
    : cleanNames.join(' - ');

  const fullTitle = isRest
    ? '🌿 Doğal Akış Günü (Özel Çakra Şart Değil)'
    : items.length === 1
    ? `${items[0].fullName} (${items[0].hz} Hz)`
    : items
        .map((c) => `${c.shortName.replace(/\s*Çakrası?$/i, '')} (${c.hz} Hz)`)
        .join(' • ');

  const chakraBadge = isRest
    ? '🌿 DOĞAL AKIŞ • ÖZEL ÇAKRA YOK'
    : `⚡ ${chakraIds.length} ÇAKRA (${hzList.join('/')} HZ) • ${worldLabel.toUpperCase()}`;

  const firstReason = items[0]?.reason || rx.explanation;
  const firstChecklist =
    report.crystalAromaGuide?.dailyRitualChecklist?.[2] ||
    report.crystalAromaGuide?.dailyRitualChecklist?.[0] ||
    '';

  const affirmation = isRest
    ? '🌿 Bugün haritamda keskin bir zirve açı yok; enerji bedenim doğal dengesinde (Sushumna).'
    : `⚡ ${worldLabel}: ${shortSummary} (${hzList.join(' • ')} Hz). ${firstReason}`;

  const doText = isRest
    ? '✓ Doğal Akış: Bugün özel çakra yüklemesi gerekmiyor; 432 Hz dinlenme frekansıyla akışta kalabilirsiniz.'
    : firstChecklist
    ? `✓ ${firstChecklist}`
    : `✓ ${shortSummary} (${hzList.join(' • ')} Hz) • ${report.fivePillarSummary.breathTypeSummary}`;

  return {
    dateStr: report.dateStr,
    isNaturalRestDay: isRest,
    worldBadgeLabel: worldLabel,
    headline: isRest
      ? `🌿 Doğal Akış & Dinlenme Günü (${worldLabel}): ${rx.headline}`
      : `⚡ ${worldLabel} • ${rx.headline}`,
    explanation: rx.explanation,
    chakraIds,
    hzList,
    primaryHz,
    secondaryHz,
    shortSummary,
    fullTitle,
    chakraBadge,
    affirmation,
    doText,
    updatedAt: Date.now(),
  };
}

function pushSnapshotToAndroid(snapshot: SyncedDailyChakraSnapshot): void {
  if (
    Platform.OS === 'android' &&
    NativeModules.CosmicWidgetModule?.saveDailyChakraSnapshot
  ) {
    NativeModules.CosmicWidgetModule.saveDailyChakraSnapshot(
      JSON.stringify(snapshot)
    ).catch(() => {});
  }
}

/**
 * Persists a single day's synced chakra prescription to AsyncStorage & Android widgets.
 */
export async function saveSyncedDailyChakraEntry(
  entry: SyncedDailyChakraEntry,
  birthIsoDate: string
): Promise<SyncedDailyChakraSnapshot> {
  let current: SyncedDailyChakraSnapshot = { birthIsoDate, days: {} };
  try {
    const raw = await AsyncStorage.getItem(WIDGET_DAILY_CHAKRA_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SyncedDailyChakraSnapshot;
      if (parsed && parsed.birthIsoDate === birthIsoDate && parsed.days) {
        current = parsed;
      }
    }
  } catch {
    // start fresh
  }

  // Prune entries older than 7 days to keep SharedPreferences compact
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - 7);
  const cutoffStr = getLocalDateStr(cutoffDate);
  const nextDays: Record<string, SyncedDailyChakraEntry> = {};
  for (const [k, v] of Object.entries(current.days)) {
    if (k >= cutoffStr) {
      nextDays[k] = v;
    }
  }
  nextDays[entry.dateStr] = entry;

  const updated: SyncedDailyChakraSnapshot = {
    birthIsoDate,
    days: nextDays,
  };

  await AsyncStorage.setItem(
    WIDGET_DAILY_CHAKRA_STORAGE_KEY,
    JSON.stringify(updated)
  ).catch(() => {});
  pushSnapshotToAndroid(updated);
  return updated;
}

export async function loadSyncedDailyChakraEntry(
  dateStr: string = getLocalDateStr(),
  expectedBirthIsoDate?: string | null
): Promise<SyncedDailyChakraEntry | null> {
  try {
    const raw = await AsyncStorage.getItem(WIDGET_DAILY_CHAKRA_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SyncedDailyChakraSnapshot;
    if (!parsed?.days?.[dateStr]) return null;
    if (
      expectedBirthIsoDate &&
      parsed.birthIsoDate &&
      parsed.birthIsoDate !== expectedBirthIsoDate
    ) {
      return null;
    }
    return parsed.days[dateStr];
  } catch {
    return null;
  }
}

export async function clearSyncedDailyChakraSnapshot(): Promise<void> {
  await AsyncStorage.removeItem(WIDGET_DAILY_CHAKRA_STORAGE_KEY).catch(() => {});
  if (
    Platform.OS === 'android' &&
    NativeModules.CosmicWidgetModule?.clearDailyChakraSnapshot
  ) {
    NativeModules.CosmicWidgetModule.clearDailyChakraSnapshot().catch(() => {});
  }
}

/**
 * Resolves city coordinates & timezone from DailyGuide context, PlanetaryHours location, or default Istanbul.
 */
async function resolveBestWidgetCity(explicitCity?: any): Promise<any> {
  if (explicitCity && typeof explicitCity.lat === 'number') {
    return explicitCity;
  }
  try {
    const dgRaw = await AsyncStorage.getItem(DAILY_GUIDE_CONTEXT_KEY);
    if (dgRaw) {
      const dg = JSON.parse(dgRaw);
      if (dg?.selectedCityData && typeof dg.selectedCityData.lat === 'number') {
        return dg.selectedCityData;
      }
    }
  } catch {
    // ignore
  }
  try {
    const locRaw = await AsyncStorage.getItem('last_planet_hours_location');
    if (locRaw) {
      const loc = JSON.parse(locRaw);
      if (typeof loc?.lat === 'number' && typeof loc?.lon === 'number') {
        return {
          name: loc.name || 'İstanbul',
          lat: loc.lat,
          lon: loc.lon,
          tz: loc.tz || 'Europe/Istanbul',
          country: loc.country || 'Türkiye',
        };
      }
    }
  } catch {
    // ignore
  }
  return ASTRO_CITIES[6]; // İstanbul
}

/**
 * Ensures today's exact DailyGuide chakra prescription is computed and synced for widgets.
 */
export async function syncTodayChakraForProfile(params: {
  birthDateStr: string;
  birthTimeStr?: string;
  cityData?: any;
  forceRefresh?: boolean;
}): Promise<SyncedDailyChakraEntry | null> {
  const birthIso = normalizeBirthDateToIso(params.birthDateStr);
  if (!birthIso) return null;

  const todayStr = getLocalDateStr();
  if (!params.forceRefresh) {
    const cached = await loadSyncedDailyChakraEntry(todayStr, birthIso);
    if (cached) {
      return cached;
    }
  }

  const cleanTime =
    params.birthTimeStr && /^\d{2}:\d{2}$/.test(params.birthTimeStr.trim())
      ? params.birthTimeStr.trim()
      : '12:00';
  const now = new Date();
  const nowTime = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;

  const natalCity = await resolveBestWidgetCity(params.cityData);
  const transitCity = await resolveBestWidgetCity();

  const response = await apiFetch('/api/astrology/calculate-transit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      natalDate: birthIso,
      natalTime: cleanTime,
      transitDate: todayStr,
      transitTime: nowTime,
      cityData: natalCity,
      transitCityData: transitCity,
    }),
  });

  const result = await response.json();
  if (!response.ok || !result?.success || !result?.data) {
    return null;
  }

  const report = generate7LayersDailyGuide({
    transitPlanets: result.data.transitPlanets,
    allTransitAspects: result.data.transitAspects,
    natalPlanets: result.data.natalChart.planets,
    natalHouses: result.data.natalChart.houses,
    targetDate: now,
    dateStr: todayStr,
    lat: transitCity?.lat ?? 41.0082,
    lon: transitCity?.lon ?? 28.9784,
    cityName: transitCity?.name || 'İstanbul',
  });
  if (!report) {
    return null;
  }

  const entry = buildSyncedDailyChakraEntry(report);
  await saveSyncedDailyChakraEntry(entry, birthIso);
  return entry;
}
