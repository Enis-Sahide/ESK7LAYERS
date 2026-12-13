import SacredBackground from '@/components/SacredBackground';
import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  Keyboard,
  ActivityIndicator,
  Linking,
  Platform,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { WebView } from 'react-native-webview';
import AsyncStorage from '@react-native-async-storage/async-storage';
// @ts-ignore
import tzlookup from 'tz-lookup';
import { apiFetch } from '@/src/core/config';
import { getMe, apiFetch as authedApiFetch } from '@/src/core/api/client';
import {
  buyWithGooglePlay,
  fetchGooglePlayStorePrices,
  findPlayItemByTarget,
  formatFallbackPrice,
  onPlayPurchaseVerified,
  restoreAndSyncGooglePlayPurchases,
} from '@/src/core/iap/playBilling';
import { ASTRO_CITIES } from '@/src/features/astrology/api/astrologyClient';
import {
  generate7LayersDailyGuide,
  SevenLayersDailyGuideReport,
  GuidePlanetaryHourSlot,
  ConsciousnessPracticeMode,
} from '@/src/features/astrology/engine/DailyRitualGuideEngine';
import {
  scanActiveChartScheduleRange,
  ActiveChartScheduleDayItem,
} from '@/src/features/astrology/engine/TransitSynthesisEngine';

export const DAILY_GUIDE_STORAGE_KEY = '@7layers_daily_guide_context_v1';

function getLocalNowStrings(d: Date = new Date()): { dateStr: string; timeStr: string } {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return {
    dateStr: `${yyyy}-${mm}-${dd}`,
    timeStr: `${hh}:${min}`,
  };
}

function normalizeProfileBirthDate(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const dmy = trimmed.match(/^(\d{2})[./-](\d{2})[./-](\d{4})$/);
  if (dmy) return `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
  return null;
}

function normalizeProfileTime(raw?: string | null): string {
  if (!raw || typeof raw !== 'string') return '12:00';
  const m = raw.trim().match(/^(\d{1,2}):(\d{2})/);
  if (!m) return '12:00';
  return `${m[1].padStart(2, '0')}:${m[2]}`;
}

function hasValidProfileCity(city: any): boolean {
  return Boolean(
    city &&
      typeof city === 'object' &&
      typeof city.name === 'string' &&
      city.name.trim().length > 0 &&
      (Number.isFinite(Number(city.lat)) || Number.isFinite(Number(city.latitude)))
  );
}
const TR_MONTH_NAMES = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];

const COLORS = {
  background: '#000000',
  primary: '#D4AF37',
  secondary: '#0EA5E9',
  text: '#E0E0E0',
  textMuted: '#9CA3AF',
  cardBg: 'rgba(10, 14, 24, 0.88)',
  border: 'rgba(212, 175, 55, 0.35)',
};

const GUIDE_FREQ_WEBVIEW_HTML = `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <script>
    let audioCtx = null;
    let masterGain = null;
    let currentOscillator = null;
    let currentLfo = null;

    function startAudio(freq) {
      if (!audioCtx) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        audioCtx = new AudioContext();
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }
      stopAudio();

      currentOscillator = audioCtx.createOscillator();
      currentOscillator.type = 'sine';
      currentOscillator.frequency.setValueAtTime(freq, audioCtx.currentTime);

      masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(0.48, audioCtx.currentTime);

      currentLfo = audioCtx.createOscillator();
      currentLfo.type = 'sine';
      currentLfo.frequency.value = 0.5;
      let lfoGain = audioCtx.createGain();
      lfoGain.gain.value = 0.18;

      currentLfo.connect(lfoGain);
      lfoGain.connect(masterGain.gain);

      currentOscillator.connect(masterGain);
      masterGain.connect(audioCtx.destination);

      currentOscillator.start();
      currentLfo.start();
    }

    function stopAudio() {
      if (currentOscillator) {
        try { currentOscillator.stop(); currentOscillator.disconnect(); } catch (e) {}
        currentOscillator = null;
      }
      if (currentLfo) {
        try { currentLfo.stop(); currentLfo.disconnect(); } catch (e) {}
        currentLfo = null;
      }
      if (masterGain) {
        try { masterGain.disconnect(); } catch (e) {}
        masterGain = null;
      }
    }
  </script>
</head>
<body style="margin:0;padding:0;background:transparent;"></body>
</html>
`;

export default function GunlukRehberScreen() {
  const router = useRouter();
  const routeParams = useLocalSearchParams<{ date?: string; time?: string; auto?: string }>();
  const [isAdminChecking, setIsAdminChecking] = useState(true);
  const [hasAccess, setHasAccess] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState('');
  const [accessPlanLabel, setAccessPlanLabel] = useState<string | null>(null);
  const [accessExpiresAt, setAccessExpiresAt] = useState<string | null>(null);
  const today = new Date();
  const { dateStr: defaultTDate, timeStr: defaultTTime } = getLocalNowStrings(today);

  // Dokun-Aç (Tap-to-Expand) Ferah Mobil UX Durumları
  const [openHermeticTab, setOpenHermeticTab] = useState<'kabbalah' | 'tarot' | 'rune' | 'humanDesign' | null>(null);
  const [openPracticeTab, setOpenPracticeTab] = useState<'mudra' | 'direction' | 'crystal' | 'color' | null>(null);
  const [showChakraDetails, setShowChakraDetails] = useState(false);
  const [showBreathSteps, setShowBreathSteps] = useState(false);
  const [showHoraDetails, setShowHoraDetails] = useState(false);
  const [showMethodology, setShowMethodology] = useState(false);

  // 3 Saniyelik Günlük Rezonans Aynası (PostgreSQL Bulut Kaydı + AsyncStorage Önbellek)
  type ResonanceRating = 'EXACT' | 'PARTIAL' | 'DIFFERENT';
  interface ResonanceEntry {
    dateStr: string;
    rating: ResonanceRating;
    note: string;
    sealSummary: string;
    worldLabel: string;
    sefirahName?: string;
    tarotCard?: string;
    runeName?: string;
    updatedAt: string;
    synced?: boolean;
  }
  const LEGACY_RESONANCE_KEY = '7layers_daily_resonance_v1';
  const resonanceStorageKey = userId
    ? `7layers_daily_resonance_v2:${userId}`
    : LEGACY_RESONANCE_KEY;
  const [resonanceLog, setResonanceLog] = useState<Record<string, ResonanceEntry>>({});
  const [resonanceNoteDraft, setResonanceNoteDraft] = useState('');
  const [showResonanceHistory, setShowResonanceHistory] = useState(false);
  const [resonanceYearFilter, setResonanceYearFilter] = useState<string>('ALL');
  const [resonanceSyncState, setResonanceSyncState] = useState<'idle' | 'saving' | 'saved' | 'local'>('idle');
  const syncingResonanceRef = useRef(false);
  const lastLoadedDraftRef = useRef<{ dateStr: string; note: string }>({ dateStr: '', note: '' });
  const [playStorePrices, setPlayStorePrices] = useState<Record<string, string>>({});
  const [buyingPlanId, setBuyingPlanId] = useState<string | null>(null);
  const [restoringPlay, setRestoringPlay] = useState(false);

  const refreshDailyGuideAccess = React.useCallback(async () => {
    try {
      const me: any = await getMe();
      if (me?.user?.id) setUserId(me.user.id);
      if (me?.user?.email) setUserEmail(me.user.email);
      if (me?.role === 'admin' || me?.role === 'master') {
        setHasAccess(true);
        setAccessPlanLabel(me?.role === 'admin' ? 'Yönetici (Sınırsız)' : 'Usta Üyelik (Ücretsiz Dahil)');
      } else {
        const data: any = await authedApiFetch('/api/user/unlocked-analyses');
        const types: string[] = data?.unlockedTypes || [];
        const unlocked = !!data?.isAllUnlocked || types.includes('daily-guide');
        setHasAccess(unlocked);
        if (data?.dailyGuidePlanLabel) setAccessPlanLabel(data.dailyGuidePlanLabel);
        if (data?.dailyGuideExpiresAt) setAccessExpiresAt(data.dailyGuideExpiresAt);
      }
    } catch {
      // mevcut durumu koru
    }
  }, []);

  useEffect(() => {
    if (Platform.OS === 'android') {
      fetchGooglePlayStorePrices('inapp')
        .then((prices) => setPlayStorePrices(prices))
        .catch(() => {});
    }
    const unsub = onPlayPurchaseVerified(() => {
      void refreshDailyGuideAccess();
    });
    return unsub;
  }, [refreshDailyGuideAccess]);

  useEffect(() => {
    (async () => {
      try {
        // 1) Bilinç kalibrasyonu ve hedef tarih/saat hazırla
        try {
          const savedCalRaw = await AsyncStorage.getItem('7layers_calibrated_consciousness_v1');
          if (savedCalRaw) {
            const parsedCal = JSON.parse(savedCalRaw);
            setCalibratedConsciousness(parsedCal);
            if (parsedCal?.recommendedMode) {
              setConsciousnessMode(parsedCal.recommendedMode as ConsciousnessPracticeMode);
            }
          }
        } catch { }

        const { dateStr: nowDateStr, timeStr: nowTimeStr } = getLocalNowStrings();
        const qDate =
          typeof routeParams.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(routeParams.date)
            ? routeParams.date
            : '';
        const qTime =
          typeof routeParams.time === 'string' && /^\d{2}:\d{2}$/.test(routeParams.time)
            ? routeParams.time
            : '';
        const tDate = qDate || nowDateStr;
        const tTime = qTime || nowTimeStr;

        setTransitDateStr(tDate);
        setTransitTimeStr(tTime);
        setAppliedDateStr(tDate);
        setAppliedTimeStr(tTime);

        // 2) Kullanıcı profil ve erişim durumunu al
        const me: any = await getMe();
        if (me?.user?.id) setUserId(me.user.id);
        if (me?.user?.email) setUserEmail(me.user.email);

        let unlocked = false;
        if (me?.role === 'admin' || me?.role === 'master') {
          unlocked = true;
          setHasAccess(true);
          setAccessPlanLabel(me?.role === 'admin' ? 'Yönetici (Sınırsız)' : 'Usta Üyelik (Ücretsiz Dahil)');
        } else {
          const data: any = await authedApiFetch('/api/user/unlocked-analyses');
          const types: string[] = data?.unlockedTypes || [];
          unlocked = !!data?.isAllUnlocked || types.includes('daily-guide');
          setHasAccess(unlocked);
          if (data?.dailyGuidePlanLabel) setAccessPlanLabel(data.dailyGuidePlanLabel);
          if (data?.dailyGuideExpiresAt) setAccessExpiresAt(data.dailyGuideExpiresAt);
        }

        const bp = me?.birthProfile || me?.user;
        const profDate = normalizeProfileBirthDate(bp?.birthDate);
        const profHasCity = hasValidProfileCity(bp?.birthCity);

        // 3) Profilde kayıtlı doğum bilgisi varsa formu göstermeden doğrudan rehberi aç
        if (profDate && profHasCity) {
          const nTime = normalizeProfileTime(bp?.birthTime);
          const rawBCity = bp.birthCity;
          const nCity = {
            ...rawBCity,
            lat: Number(rawBCity.lat ?? rawBCity.latitude),
            lon: Number(rawBCity.lon ?? rawBCity.longitude),
            latitude: Number(rawBCity.latitude ?? rawBCity.lat),
            longitude: Number(rawBCity.longitude ?? rawBCity.lon),
          };
          const rawCCity = bp?.currentCity;
          const tCity = hasValidProfileCity(rawCCity)
            ? {
                ...rawCCity,
                lat: Number(rawCCity.lat ?? rawCCity.latitude),
                lon: Number(rawCCity.lon ?? rawCCity.longitude),
                latitude: Number(rawCCity.latitude ?? rawCCity.lat),
                longitude: Number(rawCCity.longitude ?? rawCCity.lon),
              }
            : null;

          setNatalDateStr(profDate);
          setNatalTimeStr(nTime);
          setSelectedCityData(nCity);
          setSearchQuery(`${nCity.name}${nCity.country ? `, ${nCity.country}` : ''}`);
          if (tCity) {
            setSelectedTransitCityData(tCity);
            setTransitSearchQuery(`${tCity.name}${tCity.country ? `, ${tCity.country}` : ''}`);
          } else {
            setSelectedTransitCityData(null);
            setTransitSearchQuery('');
          }

          if (unlocked) {
            await executeCalculation({
              nDate: profDate,
              nTime,
              nCity,
              tCity,
              tDate,
              tTime,
            });
          }
        } else {
          // 4) Profilde doğum bilgisi yoksa yerel önbellekteki son değerleri form için yükle
          const raw = await AsyncStorage.getItem(DAILY_GUIDE_STORAGE_KEY).catch(() => null);
          if (raw) {
            const parsed = JSON.parse(raw);
            const nDate = parsed.natalDateStr || '1990-01-01';
            const nTime = parsed.natalTimeStr || '12:00';
            const nCity = parsed.selectedCityData || ASTRO_CITIES[0];
            const tCity = parsed.selectedTransitCityData || null;

            setNatalDateStr(nDate);
            setNatalTimeStr(nTime);
            setSelectedCityData(nCity);
            setSearchQuery(`${nCity.name}, ${nCity.country || ''}`.replace(/,\s*$/, ''));
            if (tCity) {
              setSelectedTransitCityData(tCity);
              setTransitSearchQuery(`${tCity.name}, ${tCity.country || ''}`.replace(/,\s*$/, ''));
            }

            if (parsed.transitDateStr || parsed.transitTimeStr || parsed.autoLoad !== undefined) {
              await AsyncStorage.setItem(
                DAILY_GUIDE_STORAGE_KEY,
                JSON.stringify({
                  natalDateStr: nDate,
                  natalTimeStr: nTime,
                  selectedCityData: nCity,
                  selectedTransitCityData: tCity,
                })
              ).catch(() => {});
            }

            if (unlocked && (routeParams.auto === '1' || parsed.autoLoad)) {
              await executeCalculation({
                nDate,
                nTime,
                nCity,
                tCity,
                tDate,
                tTime,
              });
            }
          }
        }
      } catch {
        setHasAccess(false);
      } finally {
        setIsAdminChecking(false);
      }
    })();
  }, []);

  const [natalDateStr, setNatalDateStr] = useState('1990-01-01');
  const [natalTimeStr, setNatalTimeStr] = useState('12:00');
  const [selectedCityData, setSelectedCityData] = useState<any>(ASTRO_CITIES[0]);
  const [searchQuery, setSearchQuery] = useState(
    `${ASTRO_CITIES[0].name}, ${ASTRO_CITIES[0].country}`
  );
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const [transitDateStr, setTransitDateStr] = useState(defaultTDate);
  const [transitTimeStr, setTransitTimeStr] = useState(defaultTTime);
  const [appliedDateStr, setAppliedDateStr] = useState(defaultTDate);
  const [appliedTimeStr, setAppliedTimeStr] = useState(defaultTTime);
  const [selectedTransitCityData, setSelectedTransitCityData] = useState<any>(null);
  const [transitSearchQuery, setTransitSearchQuery] = useState('');
  const [transitSuggestions, setTransitSuggestions] = useState<any[]>([]);
  const [showTransitSuggestions, setShowTransitSuggestions] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [transitData, setTransitData] = useState<any>(null);
  const [showFullHoraTable, setShowFullHoraTable] = useState(false);

  // Aylık / Yıllık Aktif Harita Takvimi
  const [showSchedulePanel, setShowSchedulePanel] = useState(false);
  const [scheduleMode, setScheduleMode] = useState<'month' | 'year'>('month');
  const [scheduleYear, setScheduleYear] = useState<number>(() => today.getFullYear());
  const [scheduleMonth0, setScheduleMonth0] = useState<number>(() => today.getMonth());
  const [scheduleFilter, setScheduleFilter] = useState<
    'ALL' | 'ACTIVE_ONLY' | 'ASSIAH' | 'YETZIRAH' | 'BERIYAH' | 'ATZILUTH' | 'BOTH' | 'REST'
  >('ALL');

  // Kişisel Yaşam Döngüsü Tarih/Yıl Sınırları: [Doğum Tarihi, Doğum Yılı + 120 Yıl]
  const parsedBirthYear = Number((natalDateStr || '').split('-')[0]);
  const hasValidBirthYear =
    Number.isFinite(parsedBirthYear) && parsedBirthYear >= 1900 && parsedBirthYear <= today.getFullYear();
  const minScheduleYear = hasValidBirthYear ? parsedBirthYear : 1900;
  const maxScheduleYear = hasValidBirthYear
    ? Math.max(parsedBirthYear + 120, today.getFullYear())
    : today.getFullYear() + 120;
  const minTransitDate =
    hasValidBirthYear && /^\d{4}-\d{2}-\d{2}$/.test(natalDateStr) ? natalDateStr : '1900-01-01';
  const maxTransitDate = `${maxScheduleYear}-12-31`;

  useEffect(() => {
    setScheduleYear((prev) => {
      if (prev < minScheduleYear) return minScheduleYear;
      if (prev > maxScheduleYear) return maxScheduleYear;
      return prev;
    });
  }, [minScheduleYear, maxScheduleYear]);
  const [consciousnessMode, setConsciousnessMode] = useState<ConsciousnessPracticeMode>('AUTO');
  const [calibratedConsciousness, setCalibratedConsciousness] = useState<any>(null);

  // Canlı Frekans Çalar
  const freqWebViewRef = useRef<WebView>(null);
  const [playingChakraHz, setPlayingChakraHz] = useState<number | null>(null);

  // Canlı Pranayama Nefes Sayacı
  const [isBreathingActive, setIsBreathingActive] = useState(false);
  const [breathPhase, setBreathPhase] = useState<'INHALE' | 'HOLD' | 'EXHALE'>('INHALE');
  const [breathSecondsLeft, setBreathSecondsLeft] = useState(4);
  const [breathRound, setBreathRound] = useState(1);

  const stopChakraFrequency = () => {
    setPlayingChakraHz(null);
    freqWebViewRef.current?.injectJavaScript('stopAudio(); true;');
  };

  const toggleChakraFrequency = (hz: number) => {
    if (playingChakraHz === hz) {
      stopChakraFrequency();
    } else {
      setPlayingChakraHz(hz);
      freqWebViewRef.current?.injectJavaScript(`startAudio(${hz}); true;`);
    }
  };

  useEffect(() => {
    return () => {
      freqWebViewRef.current?.injectJavaScript('stopAudio(); true;');
    };
  }, []);

  // Geocoding search for Natal City
  useEffect(() => {
    if (searchQuery.trim().length < 3) {
      setSuggestions([]);
      return;
    }
    const fetchCities = async () => {
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(
            searchQuery
          )}`,
          {
            headers: {
              'User-Agent': '7LayersApp/1.0 (Contact: admin@7layers.com)',
              'Accept-Language': 'tr-TR',
            },
          }
        );
        if (response.ok) {
          const data = await response.json();
          if (data && Array.isArray(data)) {
            const mapped = data.map((item: any) => {
              const parts = item.display_name.split(',').map((s: string) => s.trim());
              const name = item.name || parts[0];
              const country = parts[parts.length - 1] || '';
              const admin1 = parts.length > 2 ? parts[1] : '';
              const latNum = parseFloat(item.lat);
              const lonNum = parseFloat(item.lon);
              let tz = 'Europe/Istanbul';
              try {
                tz = tzlookup(latNum, lonNum);
              } catch { }
              return {
                name,
                lat: latNum,
                lon: lonNum,
                tz,
                latitude: latNum,
                longitude: lonNum,
                timezone: tz,
                country,
                admin1,
              };
            });
            setSuggestions(mapped);
          }
        }
      } catch { }
    };
    const timer = setTimeout(fetchCities, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Geocoding search for Transit City
  useEffect(() => {
    if (transitSearchQuery.trim().length < 3) {
      setTransitSuggestions([]);
      return;
    }
    const fetchTransitCities = async () => {
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(
            transitSearchQuery
          )}`,
          {
            headers: {
              'User-Agent': '7LayersApp/1.0 (Contact: admin@7layers.com)',
              'Accept-Language': 'tr-TR',
            },
          }
        );
        if (response.ok) {
          const data = await response.json();
          if (data && Array.isArray(data)) {
            const mapped = data.map((item: any) => {
              const parts = item.display_name.split(',').map((s: string) => s.trim());
              const name = item.name || parts[0];
              const country = parts[parts.length - 1] || '';
              const admin1 = parts.length > 2 ? parts[1] : '';
              const latNum = parseFloat(item.lat);
              const lonNum = parseFloat(item.lon);
              let tz = 'Europe/Istanbul';
              try {
                tz = tzlookup(latNum, lonNum);
              } catch { }
              return {
                name,
                lat: latNum,
                lon: lonNum,
                tz,
                latitude: latNum,
                longitude: lonNum,
                timezone: tz,
                country,
                admin1,
              };
            });
            setTransitSuggestions(mapped);
          }
        }
      } catch { }
    };
    const timer = setTimeout(fetchTransitCities, 500);
    return () => clearTimeout(timer);
  }, [transitSearchQuery]);

  const executeCalculation = async (params: {
    nDate: string;
    nTime: string;
    nCity: any;
    tCity: any;
    tDate: string;
    tTime: string;
  }) => {
    if (params.nDate.length !== 10 || params.nTime.length !== 5) {
      Alert.alert('Eksik Bilgi', 'Lütfen doğum tarihini YYYY-AA-GG ve saatini SS:DD formatında giriniz.');
      return;
    }
    const nYear = Number(params.nDate.split('-')[0]);
    const maxAllowedYear = new Date().getFullYear();
    if (!Number.isFinite(nYear) || nYear < 1900 || nYear > maxAllowedYear) {
      Alert.alert('Geçersiz Doğum Yılı', `Lütfen 4 haneli geçerli bir doğum yılı girin (1900 – ${maxAllowedYear}). Örn: 1984-08-20`);
      return;
    }
    if (params.tDate.length !== 10 || params.tTime.length !== 5) {
      Alert.alert('Eksik Bilgi', 'Lütfen uygulama tarihini YYYY-AA-GG ve saatini SS:DD formatında giriniz.');
      return;
    }
    const maxYearForNatal = Math.max(nYear + 120, maxAllowedYear);
    const maxDateForNatal = `${maxYearForNatal}-12-31`;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(params.tDate) || params.tDate < params.nDate || params.tDate > maxDateForNatal) {
      const clamped = params.tDate < params.nDate ? params.nDate : maxDateForNatal;
      setTransitDateStr(clamped);
      Alert.alert(
        'Tarih Sınırı',
        `Uygulama tarihi yalnızca doğum tarihiniz (${params.nDate}) ile 120 yıllık yaşam döngüsü sınırı (${maxYearForNatal}) arasında seçilebilir.`
      );
      return;
    }

    setIsLoading(true);
    try {
      const response = await apiFetch('/api/astrology/calculate-transit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          natalDate: params.nDate,
          natalTime: params.nTime,
          transitDate: params.tDate,
          transitTime: params.tTime,
          cityData: params.nCity,
          transitCityData: params.tCity || params.nCity,
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Günlük rehber hesaplaması başarısız oldu.');
      }
      setAppliedDateStr(params.tDate);
      setAppliedTimeStr(params.tTime);
      setTransitData(result.data);
      const [tY, tM] = params.tDate.split('-').map(Number);
      if (tY && tM) {
        setScheduleYear(tY);
        setScheduleMonth0(tM - 1);
      }
      try {
        await AsyncStorage.setItem(
          DAILY_GUIDE_STORAGE_KEY,
          JSON.stringify({
            natalDateStr: params.nDate,
            natalTimeStr: params.nTime,
            selectedCityData: params.nCity,
            selectedTransitCityData: params.tCity,
          })
        );
      } catch { }
    } catch (err: any) {
      Alert.alert('Hata', err.message || 'Günlük rehber hesaplanırken bir hata oluştu.');
    } finally {
      setIsLoading(false);
    }
  };

  const renderMethodologySeal = (collapsible = true) => {
    const isExpanded = !collapsible || showMethodology;
    return (
    <View
      style={[
        styles.layerCard,
        {
          borderColor: 'rgba(212,175,55,0.45)',
          backgroundColor: 'rgba(15,18,30,0.94)',
          marginTop: 12,
        },
      ]}
    >
      <TouchableOpacity
        activeOpacity={collapsible ? 0.75 : 1}
        onPress={() => collapsible && setShowMethodology((v) => !v)}
        style={{
          borderBottomWidth: isExpanded ? 1 : 0,
          borderBottomColor: 'rgba(255,255,255,0.1)',
          paddingBottom: isExpanded ? 10 : 0,
          marginBottom: isExpanded ? 10 : 0,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        }}
      >
        <View style={{ flex: 1 }}>
          <Text
            style={{
              fontSize: 10,
              fontWeight: '900',
              color: '#D4AF37',
              letterSpacing: 0.6,
            }}
          >
            ✨ KADİM BİLGELİK &amp; METODOLOJİ MÜHRÜ
          </Text>
          <Text
            style={{
              fontSize: 14,
              fontWeight: '900',
              color: '#FFF',
              marginTop: 2,
            }}
          >
            Bu Sistem Nasıl Hesaplanır? (6 Kadim Disiplin &amp; Hermetik Mühür)
          </Text>
        </View>
        {collapsible && (
          <Ionicons name={isExpanded ? 'chevron-up' : 'chevron-down'} size={18} color="#FDE68A" />
        )}
      </TouchableOpacity>

      {isExpanded && (
      <>
      <Text
        style={{
          fontSize: 12,
          color: '#D1D5DB',
          lineHeight: 18,
          marginBottom: 10,
        }}
      >
        7Layers Günlük Meditasyon Rehberi; gökyüzündeki gerçek astronomik konumları ve bulunduğunuz şehrin yerel koordinatlarını alıp Kabala Sefirot, Golden Dawn 36 Dekan Tarot, 24 Elder Futhark Rune, Human Design Nötrino Kapısı, Keldani Saatleri ve Çakra/Nefes pratiğiyle senkronize eder:
      </Text>

      <View
        style={{
          backgroundColor: 'rgba(0,0,0,0.45)',
          borderRadius: 12,
          padding: 11,
          marginBottom: 8,
          borderWidth: 1,
          borderColor: 'rgba(212,175,55,0.25)',
        }}
      >
        <Text style={{ fontSize: 12, fontWeight: '900', color: '#FDE68A', marginBottom: 4 }}>
          1. Zîc 0°00&apos; Yevmü&apos;l-Kemâl (Tam Derece Zirve) Yasası
        </Text>
        <Text style={{ fontSize: 11.5, color: '#D1D5DB', lineHeight: 17 }}>
          Klasik İslam ve Helenistik astroloji geleneğinde (Bîrûnî, İbn Arabî) bir transit açının enerji bedeninde kapı açtığı tek gerçek gün, gezegenin o açıyı 24 saat içinde tam 0°00&apos; sıfır noktasında kestiği gündür. Tam zirve açı olmayan günlerde sistem gereksiz çakra yüklemesi yaptırmaz ve enerji bedeninizi 🌿 Doğal Akış (Sushumna) dinlenmesine alır.
        </Text>
      </View>

      <View
        style={{
          backgroundColor: 'rgba(0,0,0,0.45)',
          borderRadius: 12,
          padding: 11,
          marginBottom: 8,
          borderWidth: 1,
          borderColor: 'rgba(192,132,252,0.25)',
        }}
      >
        <Text style={{ fontSize: 12, fontWeight: '900', color: '#C084FC', marginBottom: 4 }}>
          2. Kabalistik 4 Âlem Harita Taraması (Beden • Ruh • Zihin • Kudret)
        </Text>
        <Text style={{ fontSize: 11.5, color: '#D1D5DB', lineHeight: 17 }}>
          Sistem her gün eşzamanlı olarak 1. Beden Haritanızı (Assiah / Tropikal), enkarnasyon kontratınızı taşıyan 2. Ruh Haritanızı (Yetzirah / Drakonik), yüksek bilinç planınızı temsil eden 3. Zihin Haritanızı (Beriyah / 9. Harmonik Navamsa) ve merkezinde Güneş&apos;in yer aldığı 4. Kudret Haritanızı (Atziluth / Heliosentrik) tarar. Fiziksel haritada açı yokken bile üst âlemlerde çalışan derin sıçrama kapılarını yakalar.
        </Text>
      </View>

      <View
        style={{
          backgroundColor: 'rgba(0,0,0,0.45)',
          borderRadius: 12,
          padding: 11,
          marginBottom: 8,
          borderWidth: 1,
          borderColor: 'rgba(251,191,36,0.25)',
        }}
      >
        <Text style={{ fontSize: 12, fontWeight: '900', color: '#FBBF24', marginBottom: 4 }}>
          3. Astronomik Keldani Gezegen Saatleri (Hora) &amp; Kraliyet Yıldızları
        </Text>
        <Text style={{ fontSize: 11.5, color: '#D1D5DB', lineHeight: 17 }}>
          Bulunduğunuz şehrin koordinatlarına göre o günkü gerçek Güneş doğuş ve batış saatini hesaplayıp gündüzü 12, geceyi 12 Keldani gezegen saatine böler ve aktif çakra devrenizle tam rezonansa giren Altın Meditasyon Saatini çıkarır.
        </Text>
      </View>

      <View
        style={{
          backgroundColor: 'rgba(0,0,0,0.45)',
          borderRadius: 12,
          padding: 11,
          marginBottom: 8,
          borderWidth: 1,
          borderColor: 'rgba(56,189,248,0.25)',
        }}
      >
        <Text style={{ fontSize: 12, fontWeight: '900', color: '#38BDF8', marginBottom: 4 }}>
          4. Çoklu Çakra Devresi, Swara Yoga Nefesi &amp; Sinir Sistemi Kilidi
        </Text>
        <Text style={{ fontSize: 11.5, color: '#D1D5DB', lineHeight: 17 }}>
          Sert 3. boyut açılarında sempatik sinir sistemini soğutan 4-4-8 İda Nadi nefesi, üst harita ve sabit yıldız günlerinde epifizi açan 4-4-6 Pranayama nefesi; canlı Hz ses frekansı, parmak mührü (Mudra), tohum ses (Bija Mantra), pusula yönü (Dig-Shuddhi) ve kutsal geometri (Tattva) ile birleşerek enerji bedeninizde 3 boyutlu bir simya kilidi oluşturur.
        </Text>
      </View>

      <View
        style={{
          backgroundColor: 'rgba(127, 29, 29, 0.35)',
          borderRadius: 12,
          padding: 11,
          borderWidth: 1,
          borderColor: 'rgba(248, 113, 113, 0.4)',
        }}
      >
        <Text style={{ fontSize: 12, fontWeight: '900', color: '#FCA5A5', marginBottom: 4 }}>
          5. Bilinç Seviyesine Göre Yapılmaması Gerekenler (4&apos;lü Çapraz Doğrulama &amp; Şevirat Ha-Kelim)
        </Text>
        <Text style={{ fontSize: 11.5, color: '#E5E7EB', lineHeight: 16.5, marginBottom: 6 }}>
          Sistem yalnızca nefes saniyesine bakmaz; 1) Akciğer/Kondisyon Adalet Filtresi (sporcu veya solunum hassasiyeti düzeltmesi), 2) Swara Burun Kanalı &amp; Zorlamasız Vagus/BOLT Nefes Eşiği, 3) Somatik Beden Zırhı (çene/omuz/mide gerilimi) ve 4) Ters Köşe Ruhsal Ego (Klipot) Testi ile gerçek bilinç katmanınızı doğrular:
        </Text>
        <Text style={{ fontSize: 11.5, color: '#F3F4F6', lineHeight: 17, marginBottom: 6 }}>
          • ⛔ Düşük / Stresli Frekansta (1. Assiah &amp; 2. Yetzirah): Korku, öfke, bedensel gerilim veya kondisyon ayarlı Vagus/BOLT nefes eşiğinin 25 saniyenin altında olduğu sempatik sinir sistemi yükünde kesinlikle 852 Hz / 963 Hz üst çakra (Alın &amp; Tepe) yüklemesi, uzun nefes tutma (Kumbhaka) ve soyut 4. Kudret sıçrama çalışmaları yapılmamalıdır (baş ağrısı, baş dönmesi ve anksiyete / Şevirat Ha-Kelim yaratır). Önce 🛡️ 1. Beden &amp; Duygu Dengeleme Modu (396/528 Hz, 4-2-8 nefes ve 20+ dk topraklanma) uygulanmalıdır.
        </Text>
        <Text style={{ fontSize: 11.5, color: '#E0E7FF', lineHeight: 17 }}>
          • ⚡ Yüksek / Gözlemci Frekansta (3. Beriyah &amp; 4. Atziluth): Somatik bedenin tamamen gevşek, çift burun kanalının (Sushumna) dengeli, kondisyon ayarlı Vagus/BOLT nefes eşiğinin 40+ saniye ve ruhsal kibirden arınmış olduğu yüksek bilinç halinde; meditasyon sırasında zihninizi gündelik para/gelecek kaygısına, &ldquo;bana zarar gelmesin&rdquo; korkusuna veya &ldquo;illa benim kafamdaki plan, benim istediğim şekilde olsun&rdquo; inadına odaklamayın. Bu tarz dünyevi korku ve kontrol hırsı, o gün yakalayacağınız yüksek ruhsal sıçramayı ve ilham akışını anında kapatır. Bu seviyede ⚡ 2. Üst Bilinç &amp; Sıçrama Modu seçilmeli ve seans sonunda o yüksek enerjiyi gerçek hayatınıza indirmek için 15 dk topraklanma asla atlanmamalıdır.
        </Text>
      </View>

      <View
        style={{
          backgroundColor: 'rgba(212,175,55,0.08)',
          borderRadius: 12,
          padding: 11,
          marginTop: 8,
          borderWidth: 1,
          borderColor: 'rgba(212,175,55,0.35)',
          gap: 5,
        }}
      >
        <Text style={{ fontSize: 12, fontWeight: '900', color: '#FDE68A' }}>
          6. 🗝️ Günün Hermetik Mührü &amp; ✦ 3 Saniyelik Rezonans Aynası
        </Text>
        <Text style={{ fontSize: 11.5, color: '#E5E7EB', lineHeight: 17 }}>
          • Kabala (Sefer Yetzirah): Haritanızda tetiklenen gezegen kanalından Sefira (Binah–Yesod) + Ay&apos;ın kişisel Natal Evinizdeki yolu eşleştirilir.
        </Text>
        <Text style={{ fontSize: 11.5, color: '#E5E7EB', lineHeight: 17 }}>
          • Golden Dawn 36 Dekan Tarot: Aktif günde tetiklenen Natal Gezegeninizin 10° Book T dekanı; Doğal Akışta Transit Ay dekanı × Natal Eviniz ve Doğum Güneş Dekanınız gösterilir.
        </Text>
        <Text style={{ fontSize: 11.5, color: '#E5E7EB', lineHeight: 17 }}>
          • 24 Elder Futhark Rune &amp; 3 Aett: Geleneksel 15° Güneş Runik Takviminden (0° Yengeç = ᚠ Fehu) 15 günlük Mevsim Runesi × Doğum Runeniz ve 3 Aett ailesi etkileşimi sunulur.
        </Text>
        <Text style={{ fontSize: 11.5, color: '#A7F3D0', lineHeight: 17 }}>
          • Human Design Nötrino Kapısı &amp; Yerel Ufuk: Bulunduğunuz ilin saat dilimi ve koordinatlarına göre günün Güneş, Dünya ve Yerel Ufuk (Yükselen) I-Ching kapıları, doğum anı + 88° öncesi sabit kapılarınızla eşleştirilerek geçici kanal veya açık kapı etkiniz belirlenir.
        </Text>
        <Text style={{ fontSize: 11.5, color: '#BAE6FD', lineHeight: 17 }}>
          • ✦ 3 Saniyelik Rezonans Aynası: Her gün tek dokunuşla kendi deneyim uyumunuzu hesabınıza kalıcı olarak kaydeder; yıl bazlı geçmiş, en güçlü Sefira ve Âlem örüntünüzle kişisel doğruluğu kendiniz gözlemlersiniz.
        </Text>
      </View>
      </>
      )}
    </View>
    );
  };
  const readLocalResonanceMap = useCallback(async (uid?: string | null): Promise<Record<string, ResonanceEntry>> => {
    try {
      if (!uid) {
        const rawGuest = await AsyncStorage.getItem(LEGACY_RESONANCE_KEY);
        const parsedGuest = rawGuest ? JSON.parse(rawGuest) : null;
        return parsedGuest && typeof parsedGuest === 'object' ? parsedGuest : {};
      }
      const scopedKey = `7layers_daily_resonance_v2:${uid}`;
      const rawScoped = await AsyncStorage.getItem(scopedKey);
      const scopedParsed = rawScoped ? JSON.parse(rawScoped) : null;
      const scopedMap: Record<string, ResonanceEntry> =
        scopedParsed && typeof scopedParsed === 'object' ? scopedParsed : {};

      // Eski (v1) cihaz önbelleğindeki kayıtları tek seferlik kullanıcı alanına taşı
      const rawLegacy = await AsyncStorage.getItem(LEGACY_RESONANCE_KEY);
      if (rawLegacy) {
        try {
          const legacyParsed = JSON.parse(rawLegacy);
          if (legacyParsed && typeof legacyParsed === 'object') {
            for (const [dKey, val] of Object.entries(legacyParsed as Record<string, ResonanceEntry>)) {
              if (val && typeof val === 'object' && /^\d{4}-\d{2}-\d{2}$/.test(dKey) && !scopedMap[dKey]) {
                scopedMap[dKey] = { ...val, dateStr: dKey, synced: false };
              }
            }
            await AsyncStorage.setItem(scopedKey, JSON.stringify(scopedMap));
          }
          await AsyncStorage.removeItem(LEGACY_RESONANCE_KEY);
        } catch { }
      }
      return scopedMap;
    } catch {
      return {};
    }
  }, []);

  const syncResonanceWithServer = useCallback(async () => {
    let uid = userId;
    if (!uid) {
      try {
        const me: any = await getMe();
        if (me?.user?.id) {
          uid = me.user.id;
          setUserId(me.user.id);
        }
      } catch { }
    }

    const localMap = await readLocalResonanceMap(uid);
    setResonanceLog((prev) => (Object.keys(prev).length === 0 ? localMap : prev));

    if (!uid || syncingResonanceRef.current) return;
    syncingResonanceRef.current = true;
    const scopedKey = `7layers_daily_resonance_v2:${uid}`;

    try {
      const data: any = await authedApiFetch('/api/user/daily-resonance');
      if (!data?.success || !Array.isArray(data.entries)) return;

      const freshLocal = await readLocalResonanceMap(uid);
      const serverMap: Record<string, ResonanceEntry> = {};
      for (const item of data.entries) {
        if (item?.dateStr) {
          serverMap[item.dateStr] = { ...item, synced: true };
        }
      }

      const toUpload: ResonanceEntry[] = [];
      for (const [dKey, localEntry] of Object.entries(freshLocal)) {
        if (!localEntry || !/^\d{4}-\d{2}-\d{2}$/.test(dKey)) continue;
        const srv = serverMap[dKey];
        if (!srv) {
          if (!localEntry.synced) {
            toUpload.push({ ...localEntry, dateStr: dKey });
          }
        } else if (!localEntry.synced) {
          const localTs = Date.parse(localEntry.updatedAt || '') || 0;
          const srvTs = Date.parse(srv.updatedAt || '') || 0;
          if (localTs > srvTs) {
            toUpload.push({ ...localEntry, dateStr: dKey });
          }
        }
      }

      const nextMap: Record<string, ResonanceEntry> = { ...serverMap };
      for (const up of toUpload) {
        try {
          const saved: any = await authedApiFetch('/api/user/daily-resonance', {
            method: 'POST',
            body: JSON.stringify(up),
          });
          if (saved?.success) {
            nextMap[up.dateStr] = { ...(saved.entry || up), synced: true };
          } else {
            nextMap[up.dateStr] = { ...up, synced: false };
          }
        } catch {
          nextMap[up.dateStr] = { ...up, synced: false };
        }
      }

      await AsyncStorage.setItem(scopedKey, JSON.stringify(nextMap)).catch(() => {});
      setResonanceLog(nextMap);
    } catch {
      // Çevrimdışı durumda yerel önbelleği koru
    } finally {
      syncingResonanceRef.current = false;
    }
  }, [userId, readLocalResonanceMap]);

  useEffect(() => {
    void syncResonanceWithServer();
  }, [syncResonanceWithServer]);

  useFocusEffect(
    useCallback(() => {
      void syncResonanceWithServer();
    }, [syncResonanceWithServer])
  );

  useEffect(() => {
    const savedNote = resonanceLog[appliedDateStr]?.note || '';
    setResonanceNoteDraft((prevDraft) => {
      const dateChanged = lastLoadedDraftRef.current.dateStr !== appliedDateStr;
      const draftUnmodified = prevDraft === lastLoadedDraftRef.current.note;
      if (dateChanged || draftUnmodified) {
        lastLoadedDraftRef.current = { dateStr: appliedDateStr, note: savedNote };
        return savedNote;
      }
      return prevDraft;
    });
  }, [appliedDateStr, resonanceLog]);

  const saveResonanceEntry = async (rating: ResonanceRating, customNote?: string) => {
    const finalNote = customNote !== undefined ? customNote : resonanceNoteDraft;
    const entry: ResonanceEntry = {
      dateStr: appliedDateStr,
      rating,
      note: finalNote,
      sealSummary: dailyGuide?.hermeticSeal?.synthesisLine || '',
      worldLabel: dailyGuide?.fivePillarSummary?.activeWorldsSummary || '',
      sefirahName: dailyGuide?.hermeticSeal?.kabbalah?.sefirahName || '',
      tarotCard: dailyGuide?.hermeticSeal?.tarotDecan?.cardName || '',
      runeName: dailyGuide?.hermeticSeal?.rune?.name || '',
      updatedAt: new Date().toISOString(),
      synced: false,
    };
    lastLoadedDraftRef.current = { dateStr: appliedDateStr, note: finalNote };
    setResonanceLog((prev) => {
      const next = { ...prev, [appliedDateStr]: entry };
      void AsyncStorage.setItem(resonanceStorageKey, JSON.stringify(next)).catch(() => {});
      return next;
    });
    setResonanceSyncState('saving');
    try {
      const data: any = await authedApiFetch('/api/user/daily-resonance', {
        method: 'POST',
        body: JSON.stringify(entry),
      });
      if (data?.success) {
        const syncedEntry: ResonanceEntry = { ...(data.entry || entry), synced: true };
        setResonanceLog((prev) => {
          const next = { ...prev, [appliedDateStr]: syncedEntry };
          void AsyncStorage.setItem(resonanceStorageKey, JSON.stringify(next)).catch(() => {});
          return next;
        });
        setResonanceSyncState('saved');
      } else {
        setResonanceSyncState('local');
      }
    } catch {
      setResonanceSyncState('local');
    }
  };

  const deleteResonanceEntry = async (targetDateStr: string) => {
    setResonanceLog((prev) => {
      const next = { ...prev };
      delete next[targetDateStr];
      void AsyncStorage.setItem(resonanceStorageKey, JSON.stringify(next)).catch(() => {});
      return next;
    });
    if (targetDateStr === appliedDateStr) {
      lastLoadedDraftRef.current = { dateStr: appliedDateStr, note: '' };
      setResonanceNoteDraft('');
      setResonanceSyncState('idle');
    }
    try {
      await authedApiFetch(`/api/user/daily-resonance?dateStr=${encodeURIComponent(targetDateStr)}`, {
        method: 'DELETE',
      });
    } catch { }
  };

  const resonanceStats = useMemo(() => {
    const allEntries = Object.values(resonanceLog).sort((a, b) =>
      b.dateStr.localeCompare(a.dateStr)
    );
    const availableYears = Array.from(
      new Set(allEntries.map((e) => e.dateStr.slice(0, 4)).filter((y) => /^\d{4}$/.test(y)))
    ).sort((a, b) => b.localeCompare(a));

    const entries =
      resonanceYearFilter === 'ALL'
        ? allEntries
        : allEntries.filter((e) => e.dateStr.startsWith(`${resonanceYearFilter}-`));

    const total = entries.length;
    if (total === 0) {
      return {
        total: 0,
        allTotal: allEntries.length,
        rate: 0,
        availableYears,
        topSefirah: null as { name: string; rate: number; count: number } | null,
        topWorld: null as { name: string; rate: number; count: number } | null,
        entries,
      };
    }

    let scoreSum = 0;
    const sefirahMap = new Map<string, { score: number; count: number }>();
    const worldMap = new Map<string, { score: number; count: number }>();

    for (const e of entries) {
      const s = e.rating === 'EXACT' ? 1 : e.rating === 'PARTIAL' ? 0.5 : 0;
      scoreSum += s;
      const sef = e.sefirahName || (e.sealSummary ? e.sealSummary.split(' (')[0].trim() : '');
      if (sef) {
        const prev = sefirahMap.get(sef) || { score: 0, count: 0 };
        sefirahMap.set(sef, { score: prev.score + s, count: prev.count + 1 });
      }
      if (e.worldLabel) {
        const w = e.worldLabel.split('(')[0].trim();
        const prev = worldMap.get(w) || { score: 0, count: 0 };
        worldMap.set(w, { score: prev.score + s, count: prev.count + 1 });
      }
    }

    const pickTop = (m: Map<string, { score: number; count: number }>) => {
      let best: { name: string; rate: number; count: number } | null = null;
      for (const [name, v] of m.entries()) {
        const rate = Math.round((v.score / v.count) * 100);
        if (!best || v.score > (best.rate / 100) * best.count) {
          best = { name, rate, count: v.count };
        }
      }
      return best;
    };

    return {
      total,
      allTotal: allEntries.length,
      rate: Math.round((scoreSum / total) * 100),
      availableYears,
      topSefirah: pickTop(sefirahMap),
      topWorld: pickTop(worldMap),
      entries,
    };
  }, [resonanceLog, resonanceYearFilter]);

  const shiftDateStrByDays = (baseDateStr: string, deltaDays: number): string => {
    const parts = baseDateStr.split('-').map(Number);
    const dt =
      parts.length === 3 && !isNaN(parts[0])
        ? new Date(Date.UTC(parts[0], parts[1] - 1, parts[2], 12, 0, 0))
        : new Date();
    dt.setUTCDate(dt.getUTCDate() + deltaDays);
    return dt.toISOString().split('T')[0];
  };

  const handleFormatDate = (text: string, setter: (v: string) => void) => {
    const cleaned = text.replace(/\D/g, '');
    let formatted = '';
    if (cleaned.length > 0) formatted = cleaned.substring(0, 4);
    if (cleaned.length > 4) formatted += '-' + cleaned.substring(4, 6);
    if (cleaned.length > 6) formatted += '-' + cleaned.substring(6, 8);
    setter(formatted);
  };

  const handleFormatTime = (text: string, setter: (v: string) => void) => {
    const cleaned = text.replace(/\D/g, '');
    let formatted = '';
    if (cleaned.length > 0) formatted = cleaned.substring(0, 2);
    if (cleaned.length > 2) formatted += ':' + cleaned.substring(2, 4);
    setter(formatted);
  };

  const dailyGuide: SevenLayersDailyGuideReport | null = useMemo(() => {
    if (!transitData) return null;
    const activeCity = selectedTransitCityData || selectedCityData || ASTRO_CITIES[0];
    const [y, m, d] = appliedDateStr.split('-').map(Number);
    const [hh, mm] = (appliedTimeStr || '12:00').split(':').map(Number);
    const targetDateObj =
      y && m && d ? new Date(y, m - 1, d, hh || 12, mm || 0, 0) : new Date();

    return generate7LayersDailyGuide({
      transitPlanets: transitData.transitPlanets,
      allTransitAspects: transitData.transitAspects,
      natalPlanets: transitData.natalChart.planets,
      natalHouses: transitData.natalChart.houses,
      transitHouses: transitData.transitHouses,
      targetDate: targetDateObj,
      dateStr: appliedDateStr,
      lat: activeCity?.lat ?? activeCity?.latitude ?? 41.0082,
      lon: activeCity?.lon ?? activeCity?.longitude ?? 28.9784,
      cityName: activeCity?.name || 'İstanbul',
      natalBirthDate: `${natalDateStr}T${natalTimeStr || '12:00'}:00`,
      natalUtcIso: transitData.natalUtcIso,
      transitUtcIso: transitData.transitUtcIso,
      consciousnessMode,
    });
  }, [transitData, appliedDateStr, appliedTimeStr, selectedCityData, selectedTransitCityData, natalDateStr, natalTimeStr, consciousnessMode]);

  const scheduleItems: ActiveChartScheduleDayItem[] = useMemo(() => {
    if (!transitData || !showSchedulePanel) return [];
    const startM = scheduleMode === 'month' ? scheduleMonth0 : 0;
    const daysCount =
      scheduleMode === 'month'
        ? new Date(Date.UTC(scheduleYear, scheduleMonth0 + 1, 0)).getUTCDate()
        : (scheduleYear % 4 === 0 && scheduleYear % 100 !== 0) || scheduleYear % 400 === 0
          ? 366
          : 365;

    return scanActiveChartScheduleRange(
      transitData.natalChart.planets,
      transitData.natalChart.houses,
      scheduleYear,
      startM,
      daysCount,
      `${natalDateStr}T${natalTimeStr || '12:00'}:00`
    ).filter((it) => it.dateStr >= minTransitDate && it.dateStr <= maxTransitDate);
  }, [transitData, showSchedulePanel, scheduleMode, scheduleYear, scheduleMonth0, natalDateStr, natalTimeStr, minTransitDate, maxTransitDate]);

  const scheduleCounts = useMemo(() => {
    let assiah = 0;
    let yetzirah = 0;
    let beriyah = 0;
    let atziluth = 0;
    let both = 0;
    let rest = 0;
    for (const it of scheduleItems) {
      if (it.worldCode === 'ASSIAH') assiah++;
      else if (it.worldCode === 'YETZIRAH') yetzirah++;
      else if (it.worldCode === 'BERIYAH') beriyah++;
      else if (it.worldCode === 'ATZILUTH') atziluth++;
      else if (it.worldCode === 'BOTH') both++;
      else rest++;
    }
    return { assiah, yetzirah, beriyah, atziluth, both, rest, total: scheduleItems.length };
  }, [scheduleItems]);

  const filteredScheduleItems = useMemo(() => {
    if (scheduleFilter === 'ALL') return scheduleItems;
    if (scheduleFilter === 'ACTIVE_ONLY') {
      return scheduleItems.filter((it) => it.worldCode !== 'REST');
    }
    return scheduleItems.filter((it) => it.worldCode === scheduleFilter);
  }, [scheduleItems, scheduleFilter]);

  // Interactive Breathwork Timer Effect
  useEffect(() => {
    if (!isBreathingActive || !dailyGuide) return;
    const { inhaleSec, holdSec, exhaleSec, recommendedRounds } = dailyGuide.breathGuide;

    const timer = setInterval(() => {
      setBreathSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;
        if (breathPhase === 'INHALE') {
          setBreathPhase('HOLD');
          return holdSec;
        }
        if (breathPhase === 'HOLD') {
          setBreathPhase('EXHALE');
          return exhaleSec;
        }
        if (breathRound >= recommendedRounds) {
          setIsBreathingActive(false);
          setBreathPhase('INHALE');
          setBreathRound(1);
          return inhaleSec;
        }
        setBreathRound((r) => r + 1);
        setBreathPhase('INHALE');
        return inhaleSec;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isBreathingActive, breathPhase, breathRound, dailyGuide]);

  const toggleBreathTimer = () => {
    if (!dailyGuide) return;
    if (isBreathingActive) {
      setIsBreathingActive(false);
      return;
    }
    setBreathPhase('INHALE');
    setBreathSecondsLeft(dailyGuide.breathGuide.inhaleSec);
    setBreathRound(1);
    setIsBreathingActive(true);
  };

  const [selectedSessionHz, setSelectedSessionHz] = useState<number | null>(null);

  const uniqueRecommendedChakras = dailyGuide
    ? dailyGuide.chakraPrescription.recommendedChakras
        .filter((c, idx, arr) => arr.findIndex((x) => x.hz === c.hz) === idx)
        .sort((a, b) => a.hz - b.hz)
    : [];

  const activeSessionHz =
    selectedSessionHz && uniqueRecommendedChakras.some((c) => c.hz === selectedSessionHz)
      ? selectedSessionHz
      : uniqueRecommendedChakras[0]?.hz || 528;

  const handleSelectSessionHz = (hz: number) => {
    setSelectedSessionHz(hz);
    if (playingChakraHz !== null && playingChakraHz !== hz) {
      toggleChakraFrequency(hz);
    }
  };

  const toggleHolisticSession = () => {
    if (!dailyGuide) return;
    if (isBreathingActive && playingChakraHz !== null) {
      setIsBreathingActive(false);
      stopChakraFrequency();
      return;
    }
    if (playingChakraHz !== activeSessionHz) {
      toggleChakraFrequency(activeSessionHz);
    }
    setBreathPhase('INHALE');
    setBreathSecondsLeft(dailyGuide.breathGuide.inhaleSec);
    setBreathRound(1);
    setIsBreathingActive(true);
  };

  const renderHoraRow = (slot: GuidePlanetaryHourSlot) => {
    return (
      <View
        key={`${slot.isDay ? 'd' : 'n'}-${slot.index}`}
        style={[
          styles.horaCard,
          slot.isCurrentNow
            ? { backgroundColor: 'rgba(16,185,129,0.16)', borderColor: '#10B981' }
            : slot.isGoldenForToday
              ? { backgroundColor: 'rgba(212,175,55,0.13)', borderColor: 'rgba(212,175,55,0.5)' }
              : { backgroundColor: 'rgba(0,0,0,0.45)', borderColor: 'rgba(255,255,255,0.1)' },
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 8 }}>
          <View
            style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: slot.color + '20',
              borderWidth: 1,
              borderColor: slot.color + '60',
              marginRight: 10,
            }}
          >
            <Text style={{ fontSize: 17, fontWeight: '900', color: slot.color }}>
              {slot.symbol}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
              <Text style={{ fontSize: 13.5, fontWeight: '800', color: '#FFF' }}>
                {slot.planetTr} Saati
              </Text>
              <Text style={{ fontSize: 10.5, color: '#9CA3AF', fontWeight: '600' }}>
                ({slot.isDay ? `☀️ Gündüz ${slot.index}.` : `🌙 Gece ${slot.index}.`})
              </Text>
              {slot.isCurrentNow && (
                <View
                  style={{
                    backgroundColor: '#10B981',
                    paddingHorizontal: 6,
                    paddingVertical: 1.5,
                    borderRadius: 6,
                  }}
                >
                  <Text style={{ fontSize: 9.5, fontWeight: '900', color: '#000' }}>
                    ŞU AN AKTİF
                  </Text>
                </View>
              )}
            </View>
            {slot.goldenReason ? (
              <Text style={{ fontSize: 11, color: '#FDE68A', marginTop: 2, fontWeight: '600' }}>
                ✦ {slot.goldenReason}
              </Text>
            ) : null}
          </View>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={{ fontSize: 12.5, fontWeight: '900', color: '#FFF' }}>
            {slot.startFormatted} - {slot.endFormatted}
          </Text>
          {slot.isGoldenForToday && (
            <Text style={{ fontSize: 10, color: '#FBBF24', fontWeight: '700', marginTop: 2 }}>
              ★ Altın Vakit
            </Text>
          )}
        </View>
      </View>
    );
  };

  return (
    <SacredBackground>
      {/* Hidden WebView Audio Synthesizer */}
      <View style={{ width: 0, height: 0, overflow: 'hidden', position: 'absolute' }}>
        <WebView
          ref={freqWebViewRef}
          originWhitelist={['*']}
          source={{ html: GUIDE_FREQ_WEBVIEW_HTML }}
          mediaPlaybackRequiresUserAction={false}
          javaScriptEnabled={true}
        />
      </View>

      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => {
            stopChakraFrequency();
            setIsBreathingActive(false);
            router.back();
          }}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={styles.headerTitle}>Günlük Meditasyon Rehberi</Text>
          <Text style={styles.headerSubtitle}>
            Çakra • Gezegen Saati • Nefes • Mudra • Yön • Taş
          </Text>
          {hasAccess && accessPlanLabel && (
            <View style={{ marginTop: 4, backgroundColor: 'rgba(16,185,129,0.18)', borderWidth: 1, borderColor: 'rgba(52,211,153,0.45)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2 }}>
              <Text style={{ fontSize: 10, fontWeight: '800', color: '#A7F3D0' }}>
                ✓ {accessPlanLabel}{accessExpiresAt ? ` • Bitiş: ${new Date(accessExpiresAt).toLocaleDateString('tr-TR')}` : ''}
              </Text>
            </View>
          )}
        </View>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {isAdminChecking ? (
          <View style={{ paddingVertical: 60, alignItems: 'center', gap: 10 }}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={{ fontSize: 13, fontWeight: '700', color: '#FDE68A' }}>
              Günlük Meditasyon Rehberiniz Açılıyor...
            </Text>
          </View>
        ) : !hasAccess ? (
          <View>
            <BlurView intensity={25} tint="dark" style={styles.formCard}>
              <View style={{ alignItems: 'center', paddingVertical: 10 }}>
                <View style={{ backgroundColor: 'rgba(245,158,11,0.2)', borderWidth: 1, borderColor: 'rgba(251,191,36,0.5)', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4, marginBottom: 8 }}>
                  <Text style={{ fontSize: 10, fontWeight: '900', color: '#FDE68A' }}>
                    🔥 KURUCU ÜYE LANSMAN FIRSATI • İLK 100 KİŞİYE %30 İNDİRİM
                  </Text>
                </View>
                <Text
                  style={{
                    fontSize: 17,
                    fontWeight: '900',
                    color: '#FFF',
                    textAlign: 'center',
                    marginBottom: 6,
                  }}
                >
                  Günlük Meditasyon Rehberi &amp; 365 Günlük Takvim
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    color: '#D1D5DB',
                    textAlign: 'center',
                    lineHeight: 17,
                    marginBottom: 10,
                  }}
                >
                  4 Âlem (0°00&apos;) aktif harita takviminizi, canlı Çakra Hz, Swara Nefes Sayacı ve Keldani Gezegen Saatlerinizi lansmana özel fiyatlarla hemen açın:
                </Text>

                <View style={{ width: '100%', backgroundColor: 'rgba(212,175,55,0.10)', borderWidth: 1, borderColor: 'rgba(212,175,55,0.38)', borderRadius: 12, padding: 10, marginBottom: 12 }}>
                  <Text style={{ fontSize: 11, color: '#E5E7EB', lineHeight: 16 }}>
                    ⏳ <Text style={{ fontWeight: '900', color: '#FDE68A' }}>Tam Yaşam Döngüsü Taraması:</Text> 1 aylık paketi seçseniz dahi erişim süreniz boyunca doğum tarihinizden itibaren geçmiş yıllarınızı ve gelecek yıllardaki tüm yaşam döngünüzü (120 yıla kadar) serbestçe inceleyebilirsiniz. Paket süresi, günlük canlı Çakra Hz, Swara Nefes ve Keldani Saati pratiklerinizin açık kalma süresidir.
                  </Text>
                </View>

                <View style={{ width: '100%', gap: 8, marginBottom: 12 }}>
                  {[
                    { id: 'daily-guide-1m', title: '1 Aylık Lansman (30 Gün)', oldPrice: '528 TL', price: '369 TL', sub: 'Kurucu üye %30 indirimli • Tek seferlik, otomatik yenilenmez', featured: false },
                    { id: 'daily-guide-3m', title: '3 Aylık Mevsimlik (90 Gün)', oldPrice: '1.584 TL', price: '1.050 TL', sub: 'Aylık 350 TL • Tek seferlik, otomatik yenilenmez', featured: false },
                    { id: 'daily-guide-12m', title: '⭐ Yıllık 365 Günlük Takvim', oldPrice: '3.960 TL', price: '2.999 TL', sub: 'Aylık 249 TL • Tek seferlik, otomatik yenilenmez', featured: true },
                  ].map((p) => {
                    const playItem = findPlayItemByTarget(p.id);
                    const displayPrice = playItem ? formatFallbackPrice(playItem, playStorePrices) : p.price;
                    const isBuyingThis = buyingPlanId === p.id;
                    return (
                      <TouchableOpacity
                        key={p.id}
                        disabled={!!buyingPlanId}
                        onPress={async () => {
                          if (Platform.OS !== 'android') {
                            Alert.alert(
                              'Bilgilendirme',
                              'Günlük Meditasyon Rehberi paketiniz hesabınıza tanımlandığında bu ekran otomatik olarak açılır.'
                            );
                            return;
                          }
                          setBuyingPlanId(p.id);
                          try {
                            const res = await buyWithGooglePlay(p.id);
                            if (res.requireLogin) {
                              Alert.alert('Giriş Gerekli', res.message, [
                                { text: 'Vazgeç', style: 'cancel' },
                                { text: 'Giriş Yap', onPress: () => router.push('/(auth)/login') },
                              ]);
                              return;
                            }
                            if (res.ok) {
                              await refreshDailyGuideAccess();
                              Alert.alert('✨ Erişim Açıldı', res.message);
                            } else if (!res.cancelled) {
                              Alert.alert('Bilgilendirme', res.message);
                            }
                          } finally {
                            setBuyingPlanId(null);
                          }
                        }}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: 12,
                          borderRadius: 12,
                          borderWidth: p.featured ? 1.5 : 1,
                          borderColor: p.featured ? '#D4AF37' : 'rgba(255,255,255,0.16)',
                          backgroundColor: p.featured ? 'rgba(212,175,55,0.18)' : 'rgba(255,255,255,0.06)',
                        }}
                      >
                        <View style={{ flex: 1, paddingRight: 8 }}>
                          <Text style={{ fontSize: 13, fontWeight: '900', color: '#FFF' }}>{p.title}</Text>
                          <Text style={{ fontSize: 10.5, color: '#6EE7B7', fontWeight: '700', marginTop: 2 }}>{p.sub}</Text>
                        </View>
                        <View style={{ alignItems: 'flex-end', minWidth: 68 }}>
                          {isBuyingThis ? (
                            <ActivityIndicator size="small" color="#FDE68A" />
                          ) : (
                            <>
                              <Text style={{ fontSize: 10, color: '#9CA3AF', textDecorationLine: 'line-through' }}>{p.oldPrice}</Text>
                              <Text style={{ fontSize: 15, fontWeight: '900', color: '#FDE68A' }}>{displayPrice}</Text>
                            </>
                          )}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => router.push('/(dashboard)/seviyeler')}
                  style={{ width: '100%', backgroundColor: 'rgba(88,28,135,0.35)', borderWidth: 1, borderColor: 'rgba(168,85,247,0.45)', borderRadius: 12, padding: 10, marginBottom: 10 }}
                >
                  <Text style={{ fontSize: 11, color: '#E9D5FF', textAlign: 'center', lineHeight: 16 }}>
                    👑 Sınav aşamalarını tamamlayarak <Text style={{ fontWeight: '900' }}>Usta Seviyesine (999 TL / Ay)</Text> yükselen üyelere Günlük Meditasyon Rehberi ve tüm analizler ücretsiz dahildir. Dereceleri inceleyin →
                  </Text>
                </TouchableOpacity>

                {Platform.OS === 'android' && (
                  <TouchableOpacity
                    activeOpacity={0.8}
                    disabled={restoringPlay}
                    onPress={async () => {
                      setRestoringPlay(true);
                      try {
                        const res = await restoreAndSyncGooglePlayPurchases();
                        await refreshDailyGuideAccess();
                        Alert.alert('Senkronizasyon', res.message);
                      } finally {
                        setRestoringPlay(false);
                      }
                    }}
                    style={{ marginBottom: 12 }}
                  >
                    <Text style={{ fontSize: 11.5, color: '#9CA3AF', textDecorationLine: 'underline' }}>
                      {restoringPlay ? 'Satın alımlar kontrol ediliyor...' : 'Google Play Satın Alımını Geri Yükle'}
                    </Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={[styles.calcBtn, { paddingHorizontal: 24, backgroundColor: 'rgba(255,255,255,0.12)' }]}
                  onPress={() => router.back()}
                >
                  <Text style={[styles.calcBtnText, { color: '#FFF' }]}>Geri Dön</Text>
                </TouchableOpacity>
              </View>
            </BlurView>
            {renderMethodologySeal()}
          </View>
        ) : !dailyGuide ? (
          <View>
            <BlurView intensity={25} tint="dark" style={styles.formCard}>
            <Text style={styles.sectionHeader}>1. Doğum Bilgileriniz (Natal)</Text>

            <Text style={styles.label}>Doğum Tarihi (YYYY-AA-GG)</Text>
            <TextInput
              style={styles.input}
              value={natalDateStr}
              onChangeText={(t) => handleFormatDate(t, setNatalDateStr)}
              placeholder="Örn: 1990-05-15"
              placeholderTextColor="#666"
              keyboardType="numeric"
              maxLength={10}
            />

            <Text style={styles.label}>Doğum Saati (SS:DD)</Text>
            <TextInput
              style={styles.input}
              value={natalTimeStr}
              onChangeText={(t) => handleFormatTime(t, setNatalTimeStr)}
              placeholder="Örn: 14:30"
              placeholderTextColor="#666"
              keyboardType="numeric"
              maxLength={5}
            />

            <Text style={styles.label}>Doğum Şehri</Text>
            <View style={{ zIndex: 1000, position: 'relative' }}>
              <TextInput
                style={styles.input}
                value={searchQuery}
                onChangeText={(t) => {
                  setSearchQuery(t);
                  setShowSuggestions(true);
                }}
                onFocus={() => setShowSuggestions(true)}
                placeholder="Doğum şehrinizi yazın..."
                placeholderTextColor="#666"
              />
              {showSuggestions && searchQuery.length >= 3 && suggestions.length > 0 && (
                <View style={styles.suggestionsContainer}>
                  <ScrollView keyboardShouldPersistTaps="always" style={{ maxHeight: 150 }}>
                    {suggestions.map((item, index) => (
                      <TouchableOpacity
                        key={index}
                        style={styles.suggestionItem}
                        onPress={() => {
                          setSelectedCityData(item);
                          setSearchQuery(
                            `${item.name}, ${item.admin1 || ''} ${item.country}`
                              .replace(/, \s*/g, ', ')
                              .trim()
                          );
                          setShowSuggestions(false);
                          Keyboard.dismiss();
                        }}
                      >
                        <Text style={styles.suggestionText}>
                          {item.name}, {item.admin1 ? `${item.admin1}, ` : ''}
                          {item.country}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              )}
            </View>

            <Text style={[styles.sectionHeader, { marginTop: 16, color: COLORS.secondary }]}>
              2. Uygulama Tarihi & Bulunduğunuz Şehir
            </Text>

            <Text style={styles.label}>Uygulama Tarihi (YYYY-AA-GG)</Text>
            <TextInput
              style={styles.input}
              value={transitDateStr}
              onChangeText={(t) => handleFormatDate(t, setTransitDateStr)}
              placeholder="Örn: 2026-11-21"
              placeholderTextColor="#666"
              keyboardType="numeric"
              maxLength={10}
            />

            <Text style={styles.label}>Referans Saat (SS:DD)</Text>
            <TextInput
              style={styles.input}
              value={transitTimeStr}
              onChangeText={(t) => handleFormatTime(t, setTransitTimeStr)}
              placeholder="Örn: 12:00"
              placeholderTextColor="#666"
              keyboardType="numeric"
              maxLength={5}
            />

            <Text style={styles.label}>Bulunduğunuz Şehir (Gezegen Saati İçin Opsiyonel)</Text>
            <View style={{ zIndex: 999, position: 'relative', marginBottom: 16 }}>
              <TextInput
                style={styles.input}
                value={transitSearchQuery}
                onChangeText={(t) => {
                  setTransitSearchQuery(t);
                  setShowTransitSuggestions(true);
                }}
                onFocus={() => setShowTransitSuggestions(true)}
                placeholder="Boş bırakılırsa doğum şehri alınır..."
                placeholderTextColor="#888"
              />
              {showTransitSuggestions &&
                transitSearchQuery.length >= 3 &&
                transitSuggestions.length > 0 && (
                  <View style={styles.suggestionsContainer}>
                    <ScrollView keyboardShouldPersistTaps="always" style={{ maxHeight: 150 }}>
                      {transitSuggestions.map((item, index) => (
                        <TouchableOpacity
                          key={index}
                          style={styles.suggestionItem}
                          onPress={() => {
                            setSelectedTransitCityData(item);
                            setTransitSearchQuery(
                              `${item.name}, ${item.admin1 || ''} ${item.country}`
                                .replace(/, \s*/g, ', ')
                                .trim()
                            );
                            setShowTransitSuggestions(false);
                            Keyboard.dismiss();
                          }}
                        >
                          <Text style={styles.suggestionText}>
                            {item.name}, {item.admin1 ? `${item.admin1}, ` : ''}
                            {item.country}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                )}
            </View>

            <TouchableOpacity
              style={styles.calcBtn}
              disabled={isLoading}
              onPress={() =>
                executeCalculation({
                  nDate: natalDateStr,
                  nTime: natalTimeStr,
                  nCity: selectedCityData,
                  tCity: selectedTransitCityData,
                  tDate: transitDateStr,
                  tTime: transitTimeStr,
                })
              }
            >
              {isLoading ? (
                <ActivityIndicator color="#000" />
              ) : (
                <>
                  <Ionicons name="book" size={18} color="#000" />
                  <Text style={styles.calcBtnText}>Günlük Meditasyon Rehberimi Aç</Text>
                </>
              )}
            </TouchableOpacity>
          </BlurView>
          {renderMethodologySeal()}
          </View>
        ) : (
          <View style={{ gap: 14 }}>
            {/* İleri / Geri Tarih Gezgini & Harita Değiştir Barı */}
            <View style={styles.navCard}>
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 10,
                }}
              >
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={{ fontSize: 11, color: '#9CA3AF' }}>Harita & Konum:</Text>
                  <Text style={{ fontSize: 13, fontWeight: '800', color: '#FFF' }}>
                    {natalDateStr} • {(selectedTransitCityData || selectedCityData)?.name}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => {
                    stopChakraFrequency();
                    setIsBreathingActive(false);
                    setTransitData(null);
                  }}
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.08)',
                    borderWidth: 1,
                    borderColor: 'rgba(255,255,255,0.18)',
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: 10,
                  }}
                >
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: COLORS.primary }}>
                    Bilgileri Değiştir
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <TouchableOpacity
                  disabled={isLoading || transitDateStr <= minTransitDate}
                  onPress={() => {
                    const prevD = shiftDateStrByDays(transitDateStr, -1);
                    if (prevD < minTransitDate) return;
                    setTransitDateStr(prevD);
                    void executeCalculation({
                      nDate: natalDateStr,
                      nTime: natalTimeStr,
                      nCity: selectedCityData,
                      tCity: selectedTransitCityData,
                      tDate: prevD,
                      tTime: transitTimeStr,
                    });
                  }}
                  style={[styles.dayStepBtn, (isLoading || transitDateStr <= minTransitDate) && { opacity: 0.4 }]}
                >
                  <Text style={styles.dayStepBtnText}>◀ -1 Gün</Text>
                </TouchableOpacity>

                <TextInput
                  style={[
                    styles.input,
                    {
                      flex: 1.4,
                      marginBottom: 0,
                      paddingVertical: 7,
                      paddingHorizontal: 10,
                      fontSize: 12.5,
                      textAlign: 'center',
                    },
                  ]}
                  value={transitDateStr}
                  onChangeText={(t) => handleFormatDate(t, setTransitDateStr)}
                  placeholder="YYYY-AA-GG"
                  placeholderTextColor="#666"
                  keyboardType="numeric"
                  maxLength={10}
                />

                <TextInput
                  style={[
                    styles.input,
                    {
                      flex: 0.85,
                      marginBottom: 0,
                      paddingVertical: 7,
                      paddingHorizontal: 8,
                      fontSize: 12.5,
                      textAlign: 'center',
                    },
                  ]}
                  value={transitTimeStr}
                  onChangeText={(t) => handleFormatTime(t, setTransitTimeStr)}
                  placeholder="SS:DD"
                  placeholderTextColor="#666"
                  keyboardType="numeric"
                  maxLength={5}
                />

                <TouchableOpacity
                  disabled={isLoading || transitDateStr >= maxTransitDate}
                  onPress={() => {
                    const nextD = shiftDateStrByDays(transitDateStr, 1);
                    if (nextD > maxTransitDate) return;
                    setTransitDateStr(nextD);
                    void executeCalculation({
                      nDate: natalDateStr,
                      nTime: natalTimeStr,
                      nCity: selectedCityData,
                      tCity: selectedTransitCityData,
                      tDate: nextD,
                      tTime: transitTimeStr,
                    });
                  }}
                  style={[styles.dayStepBtn, (isLoading || transitDateStr >= maxTransitDate) && { opacity: 0.4 }]}
                >
                  <Text style={styles.dayStepBtnText}>+1 Gün ▶</Text>
                </TouchableOpacity>
              </View>

              <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                <TouchableOpacity
                  disabled={isLoading}
                  onPress={() => {
                    const { dateStr: nD, timeStr: nT } = getLocalNowStrings();
                    setTransitDateStr(nD);
                    setTransitTimeStr(nT);
                    void executeCalculation({
                      nDate: natalDateStr,
                      nTime: natalTimeStr,
                      nCity: selectedCityData,
                      tCity: selectedTransitCityData,
                      tDate: nD,
                      tTime: nT,
                    });
                  }}
                  style={{
                    flex: 1,
                    backgroundColor: 'rgba(255,255,255,0.08)',
                    borderWidth: 1,
                    borderColor: 'rgba(255,255,255,0.15)',
                    borderRadius: 10,
                    paddingVertical: 8,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '700' }}>Bugün</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  disabled={isLoading}
                  onPress={() =>
                    executeCalculation({
                      nDate: natalDateStr,
                      nTime: natalTimeStr,
                      nCity: selectedCityData,
                      tCity: selectedTransitCityData,
                      tDate: transitDateStr,
                      tTime: transitTimeStr,
                    })
                  }
                  style={{
                    flex: 1.6,
                    backgroundColor: COLORS.primary,
                    borderRadius: 10,
                    paddingVertical: 8,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                  }}
                >
                  {isLoading ? (
                    <ActivityIndicator size="small" color="#000" />
                  ) : (
                    <Ionicons name="refresh" size={14} color="#000" />
                  )}
                  <Text style={{ color: '#000', fontSize: 12, fontWeight: '900' }}>
                    Tarihi Tara
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* 5'li Ezoterik Reçete Özeti (Çakra • Nefes • Topraklanma • Gezegen Saati • Renk) & 4 Adımlı Plan */}
            <View
              style={[
                styles.layerCard,
                {
                  borderColor: 'rgba(212,175,55,0.5)',
                  backgroundColor: 'rgba(212,175,55,0.08)',
                },
              ]}
            >
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 10,
                  flexWrap: 'wrap',
                  gap: 6,
                }}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '900', color: '#FDE68A' }}>
                  ✨ GÜNÜN 8&apos;Lİ EZOTERİK REÇETESİ ({appliedDateStr})
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                  <View
                    style={{
                      backgroundColor: 'rgba(255,255,255,0.1)',
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      borderRadius: 8,
                    }}
                  >
                    <Text style={{ fontSize: 10, fontWeight: '800', color: '#FFF' }}>
                      {dailyGuide.fivePillarSummary.activeWorldsSummary}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setShowSchedulePanel((prev) => !prev)}
                    style={{
                      backgroundColor: showSchedulePanel ? '#D4AF37' : 'rgba(212,175,55,0.18)',
                      borderWidth: 1,
                      borderColor: '#D4AF37',
                      paddingHorizontal: 9,
                      paddingVertical: 4,
                      borderRadius: 8,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    <Ionicons
                      name="calendar-outline"
                      size={12}
                      color={showSchedulePanel ? '#000' : '#FDE68A'}
                    />
                    <Text
                      style={{
                        fontSize: 10,
                        fontWeight: '900',
                        color: showSchedulePanel ? '#000' : '#FDE68A',
                      }}
                    >
                      {showSchedulePanel
                        ? 'Takvimi Kapat'
                        : '📅 Aylık / Yıllık Aktif Harita Takvimi'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* KOMPAKT BİLİNÇ MODU & FREKANS AYNASI ŞERİDİ (NOT DOKUN-AÇ) */}
              <View
                style={{
                  backgroundColor: 'rgba(0,0,0,0.55)',
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.1)',
                  borderRadius: 12,
                  padding: 10,
                  marginBottom: 10,
                }}
              >
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                  {[
                    { key: 'AUTO', label: '⚖️ Doğal' },
                    { key: 'GROUNDING_SHIELD', label: '🛡️ Dengeleme' },
                    { key: 'QUANTUM_ASCENSION', label: '⚡ Üst Bilinç' },
                  ].map((mBtn) => {
                    const isAct = consciousnessMode === mBtn.key;
                    return (
                      <TouchableOpacity
                        key={mBtn.key}
                        onPress={() => setConsciousnessMode(mBtn.key as ConsciousnessPracticeMode)}
                        style={{
                          paddingHorizontal: 10,
                          paddingVertical: 6,
                          borderRadius: 9,
                          borderWidth: 1,
                          backgroundColor: isAct ? '#D4AF37' : 'rgba(255,255,255,0.06)',
                          borderColor: isAct ? '#D4AF37' : 'rgba(255,255,255,0.14)',
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 10.5,
                            fontWeight: '900',
                            color: isAct ? '#000' : '#E5E7EB',
                          }}
                        >
                          {mBtn.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                  <TouchableOpacity
                    onPress={() => router.push('/(dashboard)/kisisel-analizler/frekans-aynasi' as any)}
                    style={{
                      backgroundColor: 'rgba(14, 165, 233, 0.2)',
                      borderWidth: 1,
                      borderColor: 'rgba(14, 165, 233, 0.45)',
                      borderRadius: 9,
                      paddingVertical: 6,
                      paddingHorizontal: 10,
                    }}
                  >
                    <Text style={{ fontSize: 10.5, fontWeight: '900', color: '#BAE6FD' }}>
                      ✦ {calibratedConsciousness ? `Kalibrasyon: ${calibratedConsciousness.kumbhakaSeconds} sn` : 'Frekans Aynası Testi →'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <View
                  style={{
                    marginTop: 8,
                    padding: 10,
                    borderRadius: 10,
                    borderWidth: 1,
                    backgroundColor:
                      consciousnessMode === 'GROUNDING_SHIELD'
                        ? 'rgba(16,185,129,0.12)'
                        : consciousnessMode === 'QUANTUM_ASCENSION'
                          ? 'rgba(99,102,241,0.12)'
                          : 'rgba(212,175,55,0.1)',
                    borderColor:
                      consciousnessMode === 'GROUNDING_SHIELD'
                        ? 'rgba(16,185,129,0.35)'
                        : consciousnessMode === 'QUANTUM_ASCENSION'
                          ? 'rgba(99,102,241,0.35)'
                          : 'rgba(212,175,55,0.3)',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      lineHeight: 16.5,
                      color:
                        consciousnessMode === 'GROUNDING_SHIELD'
                          ? '#A7F3D0'
                          : consciousnessMode === 'QUANTUM_ASCENSION'
                            ? '#C7D2FE'
                            : '#FDE68A',
                    }}
                  >
                    {dailyGuide.fivePillarSummary.frequencySafetyAlert}
                  </Text>
                </View>
              </View>

              {showSchedulePanel && (
                <View
                  style={{
                    backgroundColor: 'rgba(0,0,0,0.75)',
                    borderWidth: 1,
                    borderColor: 'rgba(212,175,55,0.45)',
                    borderRadius: 14,
                    padding: 12,
                    marginBottom: 12,
                  }}
                >
                  <Text style={{ fontSize: 10, fontWeight: '900', color: '#D4AF37' }}>
                    AYLIK & YILLIK AKTİF HARİTA LİSTESİ (0°00&apos; TAM DERECE TARAMASI)
                  </Text>
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: '900',
                      color: '#FFF',
                      marginTop: 2,
                      marginBottom: 8,
                    }}
                  >
                    Hangi Gün Hangi Harita Çalışıyor? (
                    {scheduleMode === 'month'
                      ? `${TR_MONTH_NAMES[scheduleMonth0]} ${scheduleYear}`
                      : `${scheduleYear} Tüm Yıl`}
                    )
                  </Text>

                  {/* Mod & Tarih Seçici */}
                  <View
                    style={{
                      flexDirection: 'row',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      marginBottom: 10,
                    }}
                  >
                    <View
                      style={{
                        flexDirection: 'row',
                        backgroundColor: 'rgba(255,255,255,0.06)',
                        borderRadius: 9,
                        padding: 2,
                      }}
                    >
                      <TouchableOpacity
                        onPress={() => setScheduleMode('month')}
                        style={{
                          paddingHorizontal: 10,
                          paddingVertical: 5,
                          borderRadius: 7,
                          backgroundColor: scheduleMode === 'month' ? '#D4AF37' : 'transparent',
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 11,
                            fontWeight: '800',
                            color: scheduleMode === 'month' ? '#000' : '#D1D5DB',
                          }}
                        >
                          Aylık (Gün Gün)
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => setScheduleMode('year')}
                        style={{
                          paddingHorizontal: 10,
                          paddingVertical: 5,
                          borderRadius: 7,
                          backgroundColor: scheduleMode === 'year' ? '#D4AF37' : 'transparent',
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 11,
                            fontWeight: '800',
                            color: scheduleMode === 'year' ? '#000' : '#D1D5DB',
                          }}
                        >
                          Yıllık (365 Gün)
                        </Text>
                      </TouchableOpacity>
                    </View>

                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      {scheduleMode === 'month' && (
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            backgroundColor: 'rgba(255,255,255,0.08)',
                            borderRadius: 8,
                            paddingHorizontal: 6,
                            paddingVertical: 4,
                          }}
                        >
                          <TouchableOpacity
                            onPress={() =>
                              setScheduleMonth0((m) => (m === 0 ? 11 : m - 1))
                            }
                            style={{ paddingHorizontal: 5 }}
                          >
                            <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 11 }}>
                              ◀
                            </Text>
                          </TouchableOpacity>
                          <Text
                            style={{
                              color: '#FDE68A',
                              fontWeight: '800',
                              fontSize: 11,
                              marginHorizontal: 4,
                            }}
                          >
                            {TR_MONTH_NAMES[scheduleMonth0]}
                          </Text>
                          <TouchableOpacity
                            onPress={() =>
                              setScheduleMonth0((m) => (m === 11 ? 0 : m + 1))
                            }
                            style={{ paddingHorizontal: 5 }}
                          >
                            <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 11 }}>
                              ▶
                            </Text>
                          </TouchableOpacity>
                        </View>
                      )}

                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          backgroundColor: 'rgba(255,255,255,0.08)',
                          borderRadius: 8,
                          paddingHorizontal: 6,
                          paddingVertical: 4,
                        }}
                      >
                        <TouchableOpacity
                          disabled={scheduleYear <= minScheduleYear}
                          onPress={() => setScheduleYear((y) => Math.max(minScheduleYear, y - 1))}
                          style={[{ paddingHorizontal: 5 }, scheduleYear <= minScheduleYear && { opacity: 0.3 }]}
                        >
                          <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 11 }}>◀</Text>
                        </TouchableOpacity>
                        <Text
                          style={{
                            color: '#FFF',
                            fontWeight: '800',
                            fontSize: 11,
                            marginHorizontal: 4,
                          }}
                        >
                          {scheduleYear}
                        </Text>
                        <TouchableOpacity
                          disabled={scheduleYear >= maxScheduleYear}
                          onPress={() => setScheduleYear((y) => Math.min(maxScheduleYear, y + 1))}
                          style={[{ paddingHorizontal: 5 }, scheduleYear >= maxScheduleYear && { opacity: 0.3 }]}
                        >
                          <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 11 }}>▶</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>

                  {/* Filtre Butonları */}
                  <View
                    style={{
                      flexDirection: 'row',
                      flexWrap: 'wrap',
                      gap: 6,
                      marginBottom: 10,
                    }}
                  >
                    {[
                      { key: 'ALL', label: `Tümü (${scheduleCounts.total})` },
                      {
                        key: 'ACTIVE_ONLY',
                        label: `⚡ Aktif Günler (${scheduleCounts.assiah +
                          scheduleCounts.yetzirah +
                          scheduleCounts.beriyah +
                          scheduleCounts.atziluth +
                          scheduleCounts.both
                          })`,
                      },
                      {
                        key: 'ASSIAH',
                        label: `1. Beden (Assiah): ${scheduleCounts.assiah}`,
                      },
                      {
                        key: 'YETZIRAH',
                        label: `2. Ruh (Drakonik): ${scheduleCounts.yetzirah}`,
                      },
                      {
                        key: 'BERIYAH',
                        label: `3. Zihin (Beriyah): ${scheduleCounts.beriyah}`,
                      },
                      {
                        key: 'ATZILUTH',
                        label: `4. Kudret (Atziluth): ${scheduleCounts.atziluth}`,
                      },
                      {
                        key: 'BOTH',
                        label: `Çoklu Harita: ${scheduleCounts.both}`,
                      },
                      {
                        key: 'REST',
                        label: `🌿 Doğal Akış: ${scheduleCounts.rest}`,
                      },
                    ].map((chip) => {
                      const active = scheduleFilter === chip.key;
                      return (
                        <TouchableOpacity
                          key={chip.key}
                          onPress={() => setScheduleFilter(chip.key as any)}
                          style={{
                            paddingHorizontal: 8,
                            paddingVertical: 4,
                            borderRadius: 8,
                            borderWidth: 1,
                            backgroundColor: active ? '#D4AF37' : 'rgba(255,255,255,0.06)',
                            borderColor: active ? '#D4AF37' : 'rgba(255,255,255,0.14)',
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 10,
                              fontWeight: '800',
                              color: active ? '#000' : '#E5E7EB',
                            }}
                          >
                            {chip.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  {/* Gün Gün Kaydırılabilir Liste */}
                  <ScrollView style={{ maxHeight: 280 }} nestedScrollEnabled>
                    {filteredScheduleItems.map((item) => {
                      const isSelected = item.dateStr === appliedDateStr;
                      const badgeColor =
                        item.worldCode === 'ASSIAH'
                          ? '#FBBF24'
                          : item.worldCode === 'YETZIRAH'
                            ? '#C084FC'
                            : item.worldCode === 'BERIYAH'
                              ? '#818CF8'
                              : item.worldCode === 'ATZILUTH'
                                ? '#FB7185'
                                : item.worldCode === 'BOTH'
                                  ? '#38BDF8'
                                  : '#34D399';

                      return (
                        <TouchableOpacity
                          key={item.dateStr}
                          onPress={() => {
                            setTransitDateStr(item.dateStr);
                            void executeCalculation({
                              nDate: natalDateStr,
                              nTime: natalTimeStr,
                              nCity: selectedCityData,
                              tCity: selectedTransitCityData,
                              tDate: item.dateStr,
                              tTime: transitTimeStr,
                            });
                          }}
                          style={{
                            backgroundColor: isSelected
                              ? 'rgba(212,175,55,0.2)'
                              : 'rgba(255,255,255,0.04)',
                            borderWidth: 1,
                            borderColor: isSelected ? '#D4AF37' : 'rgba(255,255,255,0.1)',
                            borderRadius: 10,
                            padding: 9,
                            marginBottom: 6,
                          }}
                        >
                          <View
                            style={{
                              flexDirection: 'row',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              flexWrap: 'wrap',
                              gap: 4,
                            }}
                          >
                            <Text style={{ fontSize: 11.5, fontWeight: '900', color: '#FFF' }}>
                              {item.dayOfMonth} {TR_MONTH_NAMES[item.monthIndex]} • {item.weekdayTr}
                            </Text>
                            <View
                              style={{
                                backgroundColor: badgeColor + '22',
                                borderWidth: 1,
                                borderColor: badgeColor + '70',
                                paddingHorizontal: 7,
                                paddingVertical: 2,
                                borderRadius: 6,
                              }}
                            >
                              <Text
                                style={{ fontSize: 9.5, fontWeight: '900', color: badgeColor }}
                              >
                                {item.worldBadgeLabel}
                              </Text>
                            </View>
                          </View>
                          <Text
                            style={{
                              fontSize: 10.5,
                              color: '#FDE68A',
                              fontWeight: '700',
                              marginTop: 3,
                            }}
                          >
                            ✦ {item.activeChakrasText}
                          </Text>
                          <Text style={{ fontSize: 10, color: '#D1D5DB', marginTop: 2 }}>
                            {item.triggerSummary}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              )}

              {/* TEK TIK BÜTÜNSEL SEANS KOKPİTİ (TEKRARSIZ ÖZET) */}
              <View
                style={{
                  backgroundColor: 'rgba(0,0,0,0.55)',
                  borderWidth: 1,
                  borderColor: 'rgba(212,175,55,0.35)',
                  borderRadius: 14,
                  padding: 11,
                  gap: 9,
                }}
              >
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {uniqueRecommendedChakras.map((chk) => {
                    const isSel = activeSessionHz === chk.hz;
                    return (
                      <TouchableOpacity
                        key={`m-cockpit-hz-${chk.hz}`}
                        onPress={() => handleSelectSessionHz(chk.hz)}
                        style={{
                          backgroundColor: isSel ? 'rgba(212,175,55,0.28)' : 'rgba(255,255,255,0.06)',
                          borderWidth: 1,
                          borderColor: isSel ? '#D4AF37' : 'rgba(255,255,255,0.14)',
                          paddingHorizontal: 8,
                          paddingVertical: 4,
                          borderRadius: 8,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 11,
                            fontWeight: '900',
                            color: isSel ? '#FDE68A' : '#D1D5DB',
                          }}
                        >
                          🎵 {chk.hz} Hz
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                  <TouchableOpacity
                    onPress={toggleBreathTimer}
                    style={{
                      backgroundColor: isBreathingActive ? 'rgba(14,165,233,0.32)' : 'rgba(14,165,233,0.16)',
                      borderWidth: 1,
                      borderColor: isBreathingActive ? '#38BDF8' : 'rgba(56,189,248,0.3)',
                      paddingHorizontal: 8,
                      paddingVertical: 4,
                      borderRadius: 8,
                    }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '800', color: '#BAE6FD' }}>
                      🌬️ {dailyGuide.breathGuide.inhaleSec}-{dailyGuide.breathGuide.holdSec}-{dailyGuide.breathGuide.exhaleSec} Nefes
                    </Text>
                  </TouchableOpacity>
                  {dailyGuide.planetaryHourGuide.nextGoldenHour && (
                    <View style={{ backgroundColor: 'rgba(245,158,11,0.16)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 }}>
                      <Text style={{ fontSize: 11, fontWeight: '800', color: '#FDE68A' }}>
                        ★ Altın Saat: {dailyGuide.planetaryHourGuide.nextGoldenHour.startFormatted}
                      </Text>
                    </View>
                  )}
                  <View style={{ backgroundColor: 'rgba(16,185,129,0.16)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 }}>
                    <Text style={{ fontSize: 11, fontWeight: '800', color: '#A7F3D0' }}>
                      🧭 {dailyGuide.directionTattvaGuide.compassDirectionTr.split(' (')[0]}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  onPress={toggleHolisticSession}
                  style={{
                    backgroundColor:
                      isBreathingActive && playingChakraHz !== null
                        ? 'rgba(239,68,68,0.25)'
                        : '#D4AF37',
                    borderWidth: isBreathingActive && playingChakraHz !== null ? 1 : 0,
                    borderColor: '#EF4444',
                    borderRadius: 11,
                    paddingVertical: 10,
                    alignItems: 'center',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12.5,
                      fontWeight: '900',
                      color: isBreathingActive && playingChakraHz !== null ? '#FCA5A5' : '#000',
                    }}
                  >
                    {isBreathingActive && playingChakraHz !== null
                      ? '⏹ Seansı Durdur'
                      : '▶ Tek Tık Bütünsel Seansı Başlat'}
                  </Text>
                </TouchableOpacity>

                {/* Canlı Pranayama Nefes Göstergesi — Tek Tıkla Başlayınca Anında Üstte Görünür */}
                {isBreathingActive && (
                  <View
                    style={{
                      marginTop: 12,
                      paddingTop: 12,
                      borderTopWidth: 1,
                      borderTopColor: 'rgba(56,189,248,0.28)',
                      alignItems: 'center',
                    }}
                  >
                    <Text style={{ fontSize: 10, fontWeight: '900', color: '#7DD3FC', marginBottom: 8, letterSpacing: 0.6 }}>
                      🌬️ CANLI PRANAYAMA SAYACI AKTİF
                    </Text>
                    <View
                      style={{
                        width: 116,
                        height: 116,
                        borderRadius: 58,
                        borderWidth: 3.5,
                        borderColor:
                          breathPhase === 'INHALE'
                            ? '#34D399'
                            : breathPhase === 'HOLD'
                              ? '#FBBF24'
                              : '#38BDF8',
                        backgroundColor:
                          breathPhase === 'INHALE'
                            ? 'rgba(16,185,129,0.18)'
                            : breathPhase === 'HOLD'
                              ? 'rgba(245,158,11,0.18)'
                              : 'rgba(14,165,233,0.16)',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: 8,
                      }}
                    >
                      <Text style={{ fontSize: 10.5, fontWeight: '900', color: '#E5E7EB' }}>
                        {breathPhase === 'INHALE' ? 'NEFES AL' : breathPhase === 'HOLD' ? 'TUT' : 'YAVAŞÇA VER'}
                      </Text>
                      <Text style={{ fontSize: 26, fontWeight: '900', color: '#FFF', marginVertical: 1 }}>
                        {breathSecondsLeft} sn
                      </Text>
                      <Text style={{ fontSize: 10, fontWeight: '800', color: '#BAE6FD' }}>
                        Tur {breathRound} / {dailyGuide.breathGuide.recommendedRounds}
                      </Text>
                    </View>
                    <Text style={{ fontSize: 11, color: '#D1D5DB', fontWeight: '700', textAlign: 'center' }}>
                      {dailyGuide.breathGuide.pranayamaName}
                    </Text>
                    <TouchableOpacity
                      onPress={toggleBreathTimer}
                      style={{
                        marginTop: 8,
                        paddingHorizontal: 14,
                        paddingVertical: 6,
                        borderRadius: 9,
                        backgroundColor: 'rgba(239,68,68,0.18)',
                        borderWidth: 1,
                        borderColor: 'rgba(239,68,68,0.45)',
                      }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '800', color: '#FCA5A5' }}>
                        ⏹ Nefes Sayacını Durdur
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </View>

            {/* 1. BÖLÜM: 🗝️ GÜNÜN HERMETİK MÜHRÜ (KABALA • TAROT DEKAN • RUNE • HUMAN DESIGN KAPISI — DOKUN-AÇ) */}
            <View style={[styles.layerCard, { borderColor: 'rgba(212,175,55,0.4)' }]}>
              <Text style={{ fontSize: 10, fontWeight: '900', color: '#D4AF37', marginBottom: 2 }}>
                🗝️ GÜNÜN HERMETİK MÜHRÜ • DOKUNARAK AÇIN
              </Text>
              <Text style={{ fontSize: 14, fontWeight: '900', color: '#FFF', marginBottom: 10 }}>
                Kabala, Dekan Tarotu, Rune &amp; Human Design Kapısı
              </Text>

              <View style={{ gap: 7 }}>
                <View style={{ flexDirection: 'row', gap: 7 }}>
                  <TouchableOpacity
                    onPress={() => setOpenHermeticTab((v) => (v === 'kabbalah' ? null : 'kabbalah'))}
                    style={{
                      flex: 1,
                      backgroundColor: openHermeticTab === 'kabbalah' ? 'rgba(168,85,247,0.2)' : 'rgba(0,0,0,0.5)',
                      borderWidth: 1,
                      borderColor: openHermeticTab === 'kabbalah' ? '#C084FC' : 'rgba(255,255,255,0.12)',
                      borderRadius: 12,
                      padding: 10,
                    }}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text style={{ fontSize: 9, fontWeight: '900', color: '#C084FC' }}>KABALA</Text>
                      <Text style={{ fontSize: 15, fontWeight: '900', color: dailyGuide.hermeticSeal.kabbalah.colorHex }}>
                        {dailyGuide.hermeticSeal.kabbalah.hebrewLetter}
                      </Text>
                    </View>
                    <Text style={{ fontSize: 12.5, fontWeight: '900', color: '#FFF', marginTop: 3 }} numberOfLines={1}>
                      {dailyGuide.hermeticSeal.kabbalah.sefirahName}
                    </Text>
                    <Text style={{ fontSize: 10, color: '#D1D5DB', marginTop: 2 }} numberOfLines={1}>
                      {dailyGuide.hermeticSeal.kabbalah.shortTag}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => setOpenHermeticTab((v) => (v === 'tarot' ? null : 'tarot'))}
                    style={{
                      flex: 1,
                      backgroundColor: openHermeticTab === 'tarot' ? 'rgba(245,158,11,0.2)' : 'rgba(0,0,0,0.5)',
                      borderWidth: 1,
                      borderColor: openHermeticTab === 'tarot' ? '#FBBF24' : 'rgba(255,255,255,0.12)',
                      borderRadius: 12,
                      padding: 10,
                    }}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text style={{ fontSize: 9, fontWeight: '900', color: '#FBBF24' }}>TAROT</Text>
                      <Text style={{ fontSize: 13 }}>{dailyGuide.hermeticSeal.tarotDecan.suitSymbol}</Text>
                    </View>
                    <Text style={{ fontSize: 12.5, fontWeight: '900', color: '#FFF', marginTop: 3 }} numberOfLines={1}>
                      {dailyGuide.hermeticSeal.tarotDecan.cardName}
                    </Text>
                    <Text style={{ fontSize: 10, color: '#D1D5DB', marginTop: 2 }} numberOfLines={1}>
                      {dailyGuide.hermeticSeal.tarotDecan.shortTag}
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={{ flexDirection: 'row', gap: 7 }}>
                  <TouchableOpacity
                    onPress={() => setOpenHermeticTab((v) => (v === 'rune' ? null : 'rune'))}
                    style={{
                      flex: 1,
                      backgroundColor: openHermeticTab === 'rune' ? 'rgba(6,182,212,0.2)' : 'rgba(0,0,0,0.5)',
                      borderWidth: 1,
                      borderColor: openHermeticTab === 'rune' ? '#22D3EE' : 'rgba(255,255,255,0.12)',
                      borderRadius: 12,
                      padding: 10,
                    }}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text style={{ fontSize: 9, fontWeight: '900', color: '#22D3EE' }}>RUNE</Text>
                      <Text style={{ fontSize: 15, fontWeight: '900', color: dailyGuide.hermeticSeal.rune.colorHex }}>
                        {dailyGuide.hermeticSeal.rune.glyph}
                      </Text>
                    </View>
                    <Text style={{ fontSize: 12.5, fontWeight: '900', color: '#FFF', marginTop: 3 }} numberOfLines={1}>
                      {dailyGuide.hermeticSeal.rune.name}
                    </Text>
                    <Text style={{ fontSize: 10, color: '#D1D5DB', marginTop: 2 }} numberOfLines={1}>
                      {dailyGuide.hermeticSeal.rune.shortTag}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => setOpenHermeticTab((v) => (v === 'humanDesign' ? null : 'humanDesign'))}
                    style={{
                      flex: 1,
                      backgroundColor: openHermeticTab === 'humanDesign' ? 'rgba(16,185,129,0.2)' : 'rgba(0,0,0,0.5)',
                      borderWidth: 1,
                      borderColor: openHermeticTab === 'humanDesign' ? '#34D399' : 'rgba(255,255,255,0.12)',
                      borderRadius: 12,
                      padding: 10,
                    }}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text style={{ fontSize: 9, fontWeight: '900', color: '#34D399' }} numberOfLines={1}>
                        HD • {dailyGuide.hermeticSeal.humanDesign.cityName.toLocaleUpperCase('tr-TR')}
                      </Text>
                      <Text style={{ fontSize: 11.5, fontWeight: '900', color: '#6EE7B7' }}>
                        {dailyGuide.hermeticSeal.humanDesign.sunGate}.{dailyGuide.hermeticSeal.humanDesign.sunLine}
                      </Text>
                    </View>
                    <Text style={{ fontSize: 12.5, fontWeight: '900', color: '#FFF', marginTop: 3 }} numberOfLines={1}>
                      {dailyGuide.hermeticSeal.humanDesign.sunGate}. Kapı: {dailyGuide.hermeticSeal.humanDesign.sunTitle}
                    </Text>
                    <Text style={{ fontSize: 10, color: '#D1D5DB', marginTop: 2 }} numberOfLines={1}>
                      {dailyGuide.hermeticSeal.humanDesign.shortTag}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {openHermeticTab && (
                <View
                  style={{
                    marginTop: 10,
                    backgroundColor: 'rgba(0,0,0,0.6)',
                    borderWidth: 1,
                    borderColor: 'rgba(255,255,255,0.14)',
                    borderRadius: 12,
                    padding: 11,
                    gap: 6,
                  }}
                >
                  {openHermeticTab === 'kabbalah' && (
                    <>
                      <Text style={{ fontSize: 12, fontWeight: '900', color: '#E9D5FF' }}>
                        {dailyGuide.hermeticSeal.kabbalah.hebrewLetter} {dailyGuide.hermeticSeal.kabbalah.sefirahName} — {dailyGuide.hermeticSeal.kabbalah.sefirahTitleTr} ({dailyGuide.hermeticSeal.kabbalah.moonSignPath})
                      </Text>
                      <Text style={{ fontSize: 11.5, color: '#A7F3D0', lineHeight: 17 }}>
                        <Text style={{ fontWeight: '900' }}>✦ Işık: </Text>{dailyGuide.hermeticSeal.kabbalah.lightLesson}
                      </Text>
                      <Text style={{ fontSize: 11.5, color: '#FECDD3', lineHeight: 17 }}>
                        <Text style={{ fontWeight: '900' }}>⚠ Gölge: </Text>{dailyGuide.hermeticSeal.kabbalah.shadowAlert}
                      </Text>
                      <Text style={{ fontSize: 11.5, color: '#FDE68A', fontStyle: 'italic', lineHeight: 17 }}>
                        🕯️ {dailyGuide.hermeticSeal.kabbalah.dailyIntention}
                      </Text>
                    </>
                  )}
                  {openHermeticTab === 'tarot' && (
                    <>
                      <Text style={{ fontSize: 12, fontWeight: '900', color: '#FDE68A' }}>
                        {dailyGuide.hermeticSeal.tarotDecan.suitSymbol} {dailyGuide.hermeticSeal.tarotDecan.cardName} • {dailyGuide.hermeticSeal.tarotDecan.decanSourceLabel}
                      </Text>
                      <Text style={{ fontSize: 10.5, color: '#FCD34D' }}>{dailyGuide.hermeticSeal.tarotDecan.solarDecanBadge}</Text>
                      <Text style={{ fontSize: 11.5, color: '#A7F3D0', lineHeight: 17 }}>
                        <Text style={{ fontWeight: '900' }}>✦ Işık: </Text>{dailyGuide.hermeticSeal.tarotDecan.lightLesson}
                      </Text>
                      <Text style={{ fontSize: 11.5, color: '#FECDD3', lineHeight: 17 }}>
                        <Text style={{ fontWeight: '900' }}>⚠ Gölge: </Text>{dailyGuide.hermeticSeal.tarotDecan.shadowAlert}
                      </Text>
                      <Text style={{ fontSize: 11.5, color: '#FDE68A', fontStyle: 'italic', lineHeight: 17 }}>
                        🕯️ {dailyGuide.hermeticSeal.tarotDecan.dailyIntention}
                      </Text>
                    </>
                  )}
                  {openHermeticTab === 'rune' && (
                    <>
                      <Text style={{ fontSize: 12, fontWeight: '900', color: '#A5F3FC' }}>
                        {dailyGuide.hermeticSeal.rune.glyph} {dailyGuide.hermeticSeal.rune.name} • {dailyGuide.hermeticSeal.rune.sourceLabel}
                      </Text>
                      <Text style={{ fontSize: 10.5, color: '#67E8F9' }}>{dailyGuide.hermeticSeal.rune.solarRuneBadge}</Text>
                      <Text style={{ fontSize: 11.5, color: '#A7F3D0', lineHeight: 17 }}>
                        <Text style={{ fontWeight: '900' }}>✦ Işık: </Text>{dailyGuide.hermeticSeal.rune.lightLesson}
                      </Text>
                      <Text style={{ fontSize: 11.5, color: '#FECDD3', lineHeight: 17 }}>
                        <Text style={{ fontWeight: '900' }}>⚠ Gölge: </Text>{dailyGuide.hermeticSeal.rune.shadowAlert}
                      </Text>
                      <Text style={{ fontSize: 11.5, color: '#FDE68A', fontStyle: 'italic', lineHeight: 17 }}>
                        🕯️ {dailyGuide.hermeticSeal.rune.dailyIntention}
                      </Text>
                    </>
                  )}
                  {openHermeticTab === 'humanDesign' && (
                    <>
                      <Text style={{ fontSize: 12, fontWeight: '900', color: '#A7F3D0' }}>
                        {dailyGuide.hermeticSeal.humanDesign.sunGate}. Kapı ({dailyGuide.hermeticSeal.humanDesign.sunTitle}) • {dailyGuide.hermeticSeal.humanDesign.sourceLabel}
                      </Text>
                      <Text style={{ fontSize: 10.5, color: '#6EE7B7', fontWeight: '700' }}>
                        {dailyGuide.hermeticSeal.humanDesign.personalStatusBadge}
                      </Text>
                      <Text style={{ fontSize: 11.5, color: '#A7F3D0', lineHeight: 17 }}>
                        <Text style={{ fontWeight: '900' }}>✦ Kişisel Kapı &amp; Armağan: </Text>{dailyGuide.hermeticSeal.humanDesign.lightLesson}
                      </Text>
                      <Text style={{ fontSize: 11.5, color: '#FECDD3', lineHeight: 17 }}>
                        <Text style={{ fontWeight: '900' }}>⚠ Gölge &amp; Koşullanma: </Text>{dailyGuide.hermeticSeal.humanDesign.shadowAlert}
                      </Text>
                      <Text style={{ fontSize: 11.5, color: '#FDE68A', fontStyle: 'italic', lineHeight: 17 }}>
                        🕯️ {dailyGuide.hermeticSeal.humanDesign.dailyIntention}
                      </Text>
                    </>
                  )}
                </View>
              )}
            </View>

            {/* 2. BÖLÜM: 🎵 ÇAKRA FREKANSI & CANLI NEFES SAYACI (DETAY DOKUN-AÇ) */}
            <View style={[styles.layerCard, { borderColor: 'rgba(14,165,233,0.4)' }]}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={{ fontSize: 10, fontWeight: '900', color: '#D4AF37' }}>🎵 ÇAKRA FREKANSI &amp; NEFES</Text>
                  <Text style={{ fontSize: 14.5, fontWeight: '900', color: '#FFF', marginTop: 2 }}>
                    {dailyGuide.fivePillarSummary.activeChakrasSummary}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => setShowChakraDetails((v) => !v)}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.08)', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 8 }}
                >
                  <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#E5E7EB' }}>{showChakraDetails ? 'Özet' : 'Detay'}</Text>
                  <Ionicons name={showChakraDetails ? 'chevron-up' : 'chevron-down'} size={12} color="#E5E7EB" />
                </TouchableOpacity>
              </View>

              {dailyGuide.chakraPrescription.recommendedChakras.map((item, idx) => {
                const isThisPlaying = playingChakraHz === item.hz;
                return (
                  <View
                    key={`m-chk-${item.chakraId}-${idx}`}
                    style={{
                      backgroundColor: 'rgba(0,0,0,0.5)',
                      borderRadius: 12,
                      padding: 10,
                      marginBottom: 8,
                      borderWidth: 1,
                      borderColor: isThisPlaying ? item.color : 'rgba(255,255,255,0.1)',
                    }}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <View style={{ flex: 1, marginRight: 8 }}>
                        <Text style={{ fontSize: 10, fontWeight: '800', color: item.color }} numberOfLines={1}>
                          {item.planetSource}
                        </Text>
                        <Text style={{ fontSize: 13.5, fontWeight: '800', color: '#FFF' }}>
                          {item.shortName} • {item.hz} Hz
                        </Text>
                      </View>
                      <TouchableOpacity
                        onPress={() => toggleChakraFrequency(item.hz)}
                        style={{
                          backgroundColor: isThisPlaying ? 'rgba(239,68,68,0.22)' : 'rgba(212,175,55,0.22)',
                          borderWidth: 1,
                          borderColor: isThisPlaying ? '#EF4444' : '#D4AF37',
                          borderRadius: 9,
                          paddingHorizontal: 10,
                          paddingVertical: 6,
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        <Ionicons name={isThisPlaying ? 'stop-circle' : 'play-circle'} size={15} color={isThisPlaying ? '#F87171' : '#FDE68A'} />
                        <Text style={{ fontSize: 11, fontWeight: '800', color: isThisPlaying ? '#F87171' : '#FDE68A' }}>
                          {isThisPlaying ? 'Durdur' : `${item.hz} Hz`}
                        </Text>
                      </TouchableOpacity>
                    </View>
                    {showChakraDetails && (
                      <Text style={{ fontSize: 11.5, color: '#D1D5DB', lineHeight: 17, marginTop: 6 }}>
                        {item.reason}
                      </Text>
                    )}
                  </View>
                );
              })}

              <TouchableOpacity
                onPress={() => setShowBreathSteps((v) => !v)}
                style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)' }}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#7DD3FC', flex: 1 }}>
                  🌬️ {dailyGuide.breathGuide.pranayamaName} — Adımlar
                </Text>
                <Ionicons name={showBreathSteps ? 'chevron-up' : 'chevron-down'} size={14} color="#7DD3FC" />
              </TouchableOpacity>
              {showBreathSteps && (
                <View style={{ marginTop: 8, gap: 5 }}>
                  <Text style={{ fontSize: 11.5, color: '#BAE6FD', lineHeight: 16 }}>{dailyGuide.breathGuide.whyThisBreath}</Text>
                  {dailyGuide.breathGuide.stepByStep.map((st, idx) => (
                    <Text key={`m-bst-${idx}`} style={{ fontSize: 11.5, color: '#E5E7EB', lineHeight: 17 }}>
                      <Text style={{ fontWeight: '900', color: '#38BDF8' }}>{idx + 1}. </Text>{st}
                    </Text>
                  ))}
                </View>
              )}
            </View>

            {/* 3. BÖLÜM: ⏳ KELDANİ GEZEGEN SAATLERİ (KOMPAKT + DOKUN-AÇ) */}
            <View style={[styles.layerCard, { borderColor: 'rgba(245,158,11,0.4)' }]}>
              <TouchableOpacity
                onPress={() => setShowHoraDetails((v) => !v)}
                style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}
              >
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={{ fontSize: 10, fontWeight: '900', color: '#FBBF24' }}>
                    ⏳ KELDANİ GEZEGEN SAATLERİ • ☀️ {dailyGuide.planetaryHourGuide.sunriseFormatted} / 🌙 {dailyGuide.planetaryHourGuide.sunsetFormatted}
                  </Text>
                  <Text style={{ fontSize: 13.5, fontWeight: '900', color: '#FFF', marginTop: 2 }}>
                    Günün Hâkimi: {dailyGuide.planetaryHourGuide.dayRulerSymbol} {dailyGuide.planetaryHourGuide.dayRulerTr}
                  </Text>
                </View>
                <Ionicons name={showHoraDetails ? 'chevron-up' : 'chevron-down'} size={16} color="#FDE68A" />
              </TouchableOpacity>

              {dailyGuide.planetaryHourGuide.nextGoldenHour && (
                <View
                  style={{
                    backgroundColor: 'rgba(212,175,55,0.16)',
                    borderWidth: 1,
                    borderColor: 'rgba(212,175,55,0.5)',
                    borderRadius: 12,
                    padding: 10,
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={{ fontSize: 9.5, fontWeight: '900', color: '#FDE68A' }}>★ ALTIN MEDİTASYON SAATİ</Text>
                    <Text style={{ fontSize: 13.5, fontWeight: '900', color: '#FFF', marginTop: 1 }}>
                      {dailyGuide.planetaryHourGuide.nextGoldenHour.symbol} {dailyGuide.planetaryHourGuide.nextGoldenHour.planetTr} Saati
                    </Text>
                  </View>
                  <Text style={{ fontSize: 12.5, fontWeight: '900', color: '#FDE68A' }}>
                    {dailyGuide.planetaryHourGuide.nextGoldenHour.startFormatted}–{dailyGuide.planetaryHourGuide.nextGoldenHour.endFormatted}
                  </Text>
                </View>
              )}

              {showHoraDetails && (
                <View style={{ marginTop: 10 }}>
                  <Text style={{ fontSize: 11.5, color: '#D1D5DB', lineHeight: 17, marginBottom: 8 }}>
                    {dailyGuide.planetaryHourGuide.guidanceText}
                  </Text>
                  {dailyGuide.planetaryHourGuide.goldenHours.map(renderHoraRow)}
                  <TouchableOpacity
                    onPress={() => setShowFullHoraTable((v) => !v)}
                    style={{
                      marginTop: 6,
                      backgroundColor: 'rgba(255,255,255,0.07)',
                      borderRadius: 9,
                      paddingVertical: 8,
                      alignItems: 'center',
                    }}
                  >
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#FDE68A' }}>
                      {showFullHoraTable ? '▲ 24 Saatlik Tabloyu Gizle' : '▼ 24 Saatlik Tam Tabloyu Gör'}
                    </Text>
                  </TouchableOpacity>
                  {showFullHoraTable && (
                    <View style={{ marginTop: 10 }}>
                      <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#FBBF24', marginBottom: 6 }}>☀️ Gündüz (1–12)</Text>
                      {dailyGuide.planetaryHourGuide.allDayHours.map(renderHoraRow)}
                      <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#818CF8', marginTop: 8, marginBottom: 6 }}>🌙 Gece (1–12)</Text>
                      {dailyGuide.planetaryHourGuide.allNightHours.map(renderHoraRow)}
                    </View>
                  )}
                </View>
              )}
            </View>

            {/* 4. BÖLÜM: ✨ SEMBOLİK PRATİK KARTLARI (4'LÜ DOKUN-AÇ) */}
            <View style={[styles.layerCard, { borderColor: 'rgba(168,85,247,0.38)' }]}>
              <Text style={{ fontSize: 10, fontWeight: '900', color: '#C084FC', marginBottom: 8 }}>
                ✨ SEMBOLİK PRATİKLER • TARİF İÇİN KARTA DOKUNUN
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
                {[
                  { key: 'mudra', label: '🤲 MUDRA', val: dailyGuide.fivePillarSummary.mudraMantraSummary, col: '#C084FC' },
                  { key: 'direction', label: '🧭 YÖN & TATTVA', val: dailyGuide.fivePillarSummary.directionGeometrySummary, col: '#34D399' },
                  { key: 'crystal', label: '💎 TAŞ & TÜTSÜ', val: dailyGuide.fivePillarSummary.crystalAromaSummary, col: '#FB7185' },
                  { key: 'color', label: '🎨 TOPRAKLANMA', val: dailyGuide.fivePillarSummary.groundingSummary, col: '#FBBF24' },
                ].map((card) => {
                  const active = openPracticeTab === card.key;
                  return (
                    <TouchableOpacity
                      key={card.key}
                      onPress={() => setOpenPracticeTab((v) => (v === card.key ? null : (card.key as any)))}
                      style={{
                        flex: 1,
                        minWidth: '47%',
                        backgroundColor: active ? card.col + '22' : 'rgba(0,0,0,0.5)',
                        borderWidth: 1,
                        borderColor: active ? card.col : 'rgba(255,255,255,0.12)',
                        borderRadius: 11,
                        padding: 9,
                      }}
                    >
                      <Text style={{ fontSize: 9.5, fontWeight: '900', color: card.col }}>{card.label}</Text>
                      <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#FFF', marginTop: 2 }} numberOfLines={1}>
                        {card.val}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {openPracticeTab === 'mudra' && (
                <View style={{ marginTop: 10, gap: 8 }}>
                  {dailyGuide.mudraMantraList.map((mm, idx) => (
                    <View key={`m-mm-${mm.chakraId}-${idx}`} style={{ backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 11, padding: 10, borderWidth: 1, borderColor: 'rgba(168,85,247,0.3)' }}>
                      <Text style={{ fontSize: 12.5, fontWeight: '900', color: '#FFF' }}>✋ {mm.mudraName} • 🕉️ {mm.bijaMantra} ({mm.mantraRepetitions})</Text>
                      <Text style={{ fontSize: 11.5, color: '#D1D5DB', lineHeight: 17, marginTop: 4 }}>{mm.handPosture}</Text>
                      <Text style={{ fontSize: 11, color: '#FDE68A', marginTop: 4 }}>{mm.mantraPronunciation} — {mm.meditationFocus}</Text>
                    </View>
                  ))}
                </View>
              )}

              {openPracticeTab === 'direction' && (
                <View style={{ marginTop: 10, backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 11, padding: 10, borderWidth: 1, borderColor: 'rgba(16,185,129,0.3)' }}>
                  <Text style={{ fontSize: 12.5, fontWeight: '900', color: '#6EE7B7' }}>
                    {dailyGuide.directionTattvaGuide.tattvaSymbol} {dailyGuide.directionTattvaGuide.compassDirectionTr} • {dailyGuide.directionTattvaGuide.tattvaName}
                  </Text>
                  <Text style={{ fontSize: 11.5, color: '#D1D5DB', lineHeight: 17, marginTop: 4 }}>
                    {dailyGuide.directionTattvaGuide.visualizationGuide}
                  </Text>
                </View>
              )}

              {openPracticeTab === 'crystal' && (
                <View style={{ marginTop: 10, backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 11, padding: 10, borderWidth: 1, borderColor: 'rgba(244,63,94,0.3)', gap: 5 }}>
                  <Text style={{ fontSize: 11.5, color: '#FFE4E6', fontWeight: '800' }}>
                    💎 {dailyGuide.crystalAromaGuide.primaryCrystals.join(' • ')}
                  </Text>
                  <Text style={{ fontSize: 11.5, color: '#FEF3C7', fontWeight: '700' }}>
                    🌿 {dailyGuide.crystalAromaGuide.incenseAndOils.join(' • ')}
                  </Text>
                  <Text style={{ fontSize: 11.5, color: '#D1D5DB', lineHeight: 17 }}>{dailyGuide.crystalAromaGuide.crystalPlacement}</Text>
                  <Text style={{ fontSize: 11.5, color: '#A7F3D0' }}>🍵 {dailyGuide.crystalAromaGuide.herbalTeaOrElixir}</Text>
                </View>
              )}

              {openPracticeTab === 'color' && (
                <View style={{ marginTop: 10, backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 11, padding: 10, borderWidth: 1, borderColor: 'rgba(245,158,11,0.3)', gap: 4 }}>
                  <Text style={{ fontSize: 12.5, fontWeight: '900', color: '#FDE68A' }}>
                    🎨 {dailyGuide.crystalAromaGuide.colorToneName} • {dailyGuide.crystalAromaGuide.groundingDurationLabel}
                  </Text>
                  <Text style={{ fontSize: 11.5, color: '#D1D5DB', lineHeight: 17 }}>{dailyGuide.crystalAromaGuide.colorReason}</Text>
                </View>
              )}
            </View>

            {/* 5. BÖLÜM: 3 SANİYELİK GÜNLÜK REZONANS AYNASI */}
            <View style={[styles.layerCard, { borderColor: 'rgba(56,189,248,0.4)' }]}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <Text style={{ fontSize: 10, fontWeight: '900', color: '#38BDF8' }}>✦ 3 SANİYELİK REZONANS AYNASI</Text>
                {resonanceStats.allTotal > 0 && (
                  <TouchableOpacity
                    onPress={() => setShowResonanceHistory((v) => !v)}
                    style={{ backgroundColor: 'rgba(16,185,129,0.2)', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}
                  >
                    <Text style={{ fontSize: 10, fontWeight: '800', color: '#6EE7B7' }}>
                      {resonanceStats.allTotal} gün • %{resonanceStats.rate} uyum
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
              <Text style={{ fontSize: 13, fontWeight: '900', color: '#FFF', marginBottom: 6 }}>
                Bugünün enerjisi sende nasıl yankı buldu?
              </Text>
              <View style={{ backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 10, padding: 9, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', marginBottom: 9, gap: 3 }}>
                <Text style={{ fontSize: 11.5, fontWeight: '900', color: '#FDE68A' }}>
                  {dailyGuide.hermeticSeal.kabbalah.shortTag} • {dailyGuide.hermeticSeal.tarotDecan.shortTag} • {dailyGuide.hermeticSeal.rune.shortTag} • {dailyGuide.hermeticSeal.humanDesign.shortTag}
                </Text>
                <Text style={{ fontSize: 11, color: '#D1D5DB', lineHeight: 16 }}>
                  ✦ {dailyGuide.hermeticSeal.tarotDecan.lightLesson} {dailyGuide.hermeticSeal.kabbalah.lightLesson}
                </Text>
              </View>

              <View style={{ flexDirection: 'row', gap: 6 }}>
                {(
                  [
                    { id: 'EXACT', label: '🎯 Birebir', col: '#34D399' },
                    { id: 'PARTIAL', label: '🌗 Kısmen', col: '#FBBF24' },
                    { id: 'DIFFERENT', label: '🌫️ Farklı', col: '#CBD5E1' },
                  ] as const
                ).map((opt) => {
                  const sel = resonanceLog[appliedDateStr]?.rating === opt.id;
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      onPress={() => saveResonanceEntry(opt.id)}
                      style={{
                        flex: 1,
                        paddingVertical: 8,
                        borderRadius: 10,
                        borderWidth: 1,
                        alignItems: 'center',
                        backgroundColor: sel ? opt.col : 'rgba(255,255,255,0.06)',
                        borderColor: sel ? opt.col : 'rgba(255,255,255,0.14)',
                      }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '900', color: sel ? '#000' : '#FFF' }}>
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {resonanceLog[appliedDateStr] && (
                <View style={{ marginTop: 8, gap: 4 }}>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <TextInput
                      style={[styles.input, { flex: 1, marginBottom: 0, paddingVertical: 8, fontSize: 12 }]}
                      value={resonanceNoteDraft}
                      onChangeText={setResonanceNoteDraft}
                      onEndEditing={() => void saveResonanceEntry(resonanceLog[appliedDateStr].rating, resonanceNoteDraft)}
                      placeholder="İsteğe bağlı 1 cümle not (hesabına kaydedilir)..."
                      placeholderTextColor="#6B7280"
                    />
                    <TouchableOpacity
                      onPress={() => void saveResonanceEntry(resonanceLog[appliedDateStr].rating, resonanceNoteDraft)}
                      style={{ backgroundColor: 'rgba(14,165,233,0.25)', borderWidth: 1, borderColor: '#38BDF8', borderRadius: 10, paddingHorizontal: 12, justifyContent: 'center' }}
                    >
                      <Text style={{ fontSize: 11.5, fontWeight: '900', color: '#BAE6FD' }}>
                        {resonanceSyncState === 'saving' ? '...' : '✓'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => void deleteResonanceEntry(appliedDateStr)}
                      style={{ backgroundColor: 'rgba(239,68,68,0.18)', borderWidth: 1, borderColor: 'rgba(239,68,68,0.45)', borderRadius: 10, paddingHorizontal: 10, justifyContent: 'center' }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '900', color: '#FCA5A5' }}>Sil</Text>
                    </TouchableOpacity>
                  </View>
                  <Text style={{ fontSize: 10, color: '#9CA3AF' }}>
                    {resonanceSyncState === 'saved'
                      ? '☁️ Hesabına kaydedildi — Web & Mobil senkron, yıllarca saklanır.'
                      : '☁️ Giriş yaptığın hesabında kalıcı olarak saklanır.'}
                  </Text>
                </View>
              )}

              {showResonanceHistory && resonanceStats.allTotal > 0 && (
                <View style={{ marginTop: 10, gap: 8 }}>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
                    <TouchableOpacity
                      onPress={() => setResonanceYearFilter('ALL')}
                      style={{
                        paddingHorizontal: 8,
                        paddingVertical: 4,
                        borderRadius: 8,
                        backgroundColor: resonanceYearFilter === 'ALL' ? '#38BDF8' : 'rgba(255,255,255,0.08)',
                      }}
                    >
                      <Text style={{ fontSize: 10, fontWeight: '900', color: resonanceYearFilter === 'ALL' ? '#000' : '#E5E7EB' }}>
                        Tümü ({resonanceStats.allTotal})
                      </Text>
                    </TouchableOpacity>
                    {resonanceStats.availableYears.map((yr) => (
                      <TouchableOpacity
                        key={yr}
                        onPress={() => setResonanceYearFilter(yr)}
                        style={{
                          paddingHorizontal: 8,
                          paddingVertical: 4,
                          borderRadius: 8,
                          backgroundColor: resonanceYearFilter === yr ? '#38BDF8' : 'rgba(255,255,255,0.08)',
                        }}
                      >
                        <Text style={{ fontSize: 10, fontWeight: '900', color: resonanceYearFilter === yr ? '#000' : '#E5E7EB' }}>
                          {yr}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    {resonanceStats.topSefirah && (
                      <View style={{ flex: 1, minWidth: '46%', backgroundColor: 'rgba(168,85,247,0.14)', borderRadius: 9, padding: 8 }}>
                        <Text style={{ fontSize: 9.5, fontWeight: '900', color: '#D8B4FE' }}>EN GÜÇLÜ SEFİRA</Text>
                        <Text style={{ fontSize: 11.5, fontWeight: '900', color: '#FFF', marginTop: 1 }}>
                          {resonanceStats.topSefirah.name} (%{resonanceStats.topSefirah.rate})
                        </Text>
                      </View>
                    )}
                    {resonanceStats.topWorld && (
                      <View style={{ flex: 1, minWidth: '46%', backgroundColor: 'rgba(245,158,11,0.14)', borderRadius: 9, padding: 8 }}>
                        <Text style={{ fontSize: 9.5, fontWeight: '900', color: '#FDE68A' }}>EN BELİRGİN ÂLEM</Text>
                        <Text style={{ fontSize: 11.5, fontWeight: '900', color: '#FFF', marginTop: 1 }} numberOfLines={1}>
                          {resonanceStats.topWorld.name} (%{resonanceStats.topWorld.rate})
                        </Text>
                      </View>
                    )}
                  </View>

                  <View style={{ gap: 6 }}>
                    {resonanceStats.entries.slice(0, 30).map((entry) => (
                      <TouchableOpacity
                        key={entry.dateStr}
                        onPress={() => {
                          setTransitDateStr(entry.dateStr);
                          void executeCalculation({
                            nDate: natalDateStr,
                            nTime: natalTimeStr,
                            nCity: selectedCityData,
                            tCity: selectedTransitCityData,
                            tDate: entry.dateStr,
                            tTime: transitTimeStr,
                          });
                        }}
                        style={{ backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 9, padding: 8, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' }}
                      >
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                          <Text style={{ fontSize: 11, fontWeight: '900', color: '#FFF' }}>{entry.dateStr}</Text>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                            <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#6EE7B7' }}>
                              {entry.rating === 'EXACT' ? '🎯 Birebir' : entry.rating === 'PARTIAL' ? '🌗 Kısmen' : '🌫️ Farklı'}
                            </Text>
                            <TouchableOpacity
                              onPress={() => void deleteResonanceEntry(entry.dateStr)}
                              style={{ backgroundColor: 'rgba(239,68,68,0.2)', borderWidth: 1, borderColor: 'rgba(239,68,68,0.45)', borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 }}
                            >
                              <Text style={{ fontSize: 9.5, fontWeight: '900', color: '#FCA5A5' }}>Sil</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                        <Text style={{ fontSize: 10, color: '#9CA3AF', marginTop: 2 }}>{entry.sealSummary}</Text>
                        {entry.note ? <Text style={{ fontSize: 10.5, color: '#E5E7EB', fontStyle: 'italic', marginTop: 2 }}>“{entry.note}”</Text> : null}
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}
            </View>

            {/* 6. BÖLÜM: KADİM BİLGELİK & METODOLOJİ MÜHRÜ (VARSAYILAN KAPALI AKORDEON) */}
            {renderMethodologySeal(true)}
          </View>
        )}

        <View style={{ height: 90 }} />
      </ScrollView>
    </SacredBackground>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 52,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212, 175, 55, 0.2)',
  },
  backButton: {
    padding: 6,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFF',
  },
  headerSubtitle: {
    fontSize: 11,
    color: COLORS.primary,
    marginTop: 2,
  },
  scrollContent: {
    padding: 14,
  },
  formCard: {
    padding: 18,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(10, 12, 20, 0.85)',
    overflow: 'hidden',
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.primary,
    marginBottom: 10,
  },
  label: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginBottom: 6,
  },
  input: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: '#FFF',
    fontSize: 14,
    marginBottom: 12,
  },
  suggestionsContainer: {
    backgroundColor: '#121624',
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 12,
    marginTop: -8,
    marginBottom: 12,
    overflow: 'hidden',
  },
  suggestionItem: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  suggestionText: {
    color: '#FFF',
    fontSize: 13,
  },
  calcBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 6,
  },
  calcBtnText: {
    color: '#000',
    fontWeight: '900',
    fontSize: 14,
  },
  navCard: {
    backgroundColor: 'rgba(12, 16, 26, 0.92)',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.35)',
  },
  dayStepBtn: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  dayStepBtnText: {
    color: '#FFF',
    fontSize: 11.5,
    fontWeight: '800',
  },
  layerCard: {
    backgroundColor: COLORS.cardBg,
    borderRadius: 18,
    padding: 15,
    borderWidth: 1.2,
    borderColor: COLORS.border,
  },
  horaCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 11,
    borderRadius: 13,
    borderWidth: 1,
    marginBottom: 7,
  },
  metaChip: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  metaChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#E5E7EB',
  },
});
