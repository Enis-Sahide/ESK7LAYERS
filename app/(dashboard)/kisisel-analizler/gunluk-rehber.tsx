import SacredBackground from '@/components/SacredBackground';
import React, { useState, useRef, useEffect, useMemo } from 'react';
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
} from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { WebView } from 'react-native-webview';
import AsyncStorage from '@react-native-async-storage/async-storage';
// @ts-ignore
import tzlookup from 'tz-lookup';
import { apiFetch } from '@/src/core/config';
import { getMe } from '@/src/core/api/client';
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
  const [isAdminChecking, setIsAdminChecking] = useState(true);
  const [hasAccess, setHasAccess] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [accessPlanLabel, setAccessPlanLabel] = useState<string | null>(null);
  const [accessExpiresAt, setAccessExpiresAt] = useState<string | null>(null);
  const today = new Date();
  const defaultTDate = today.toISOString().split('T')[0];
  const defaultTTime = today.toTimeString().slice(0, 5);

  useEffect(() => {
    (async () => {
      try {
        const me: any = await getMe();
        if (me?.user?.email) setUserEmail(me.user.email);
        if (me?.role === 'admin' || me?.role === 'master') {
          setHasAccess(true);
          setAccessPlanLabel(me?.role === 'admin' ? 'Yönetici (Sınırsız)' : 'Usta Üyelik (Ücretsiz Dahil)');
        } else {
          const res = await apiFetch('/api/user/unlocked-analyses');
          const data = await res.json();
          const types: string[] = data?.unlockedTypes || [];
          const unlocked = !!data?.isAllUnlocked || types.includes('daily-guide');
          setHasAccess(unlocked);
          if (data?.dailyGuidePlanLabel) setAccessPlanLabel(data.dailyGuidePlanLabel);
          if (data?.dailyGuideExpiresAt) setAccessExpiresAt(data.dailyGuideExpiresAt);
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
    if (params.tDate.length !== 10 || params.tTime.length !== 5) {
      Alert.alert('Eksik Bilgi', 'Lütfen uygulama tarihini YYYY-AA-GG ve saatini SS:DD formatında giriniz.');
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
            transitDateStr: params.tDate,
            transitTimeStr: params.tTime,
            autoLoad: false,
          })
        );
      } catch { }
    } catch (err: any) {
      Alert.alert('Hata', err.message || 'Günlük rehber hesaplanırken bir hata oluştu.');
    } finally {
      setIsLoading(false);
    }
  };

  const renderMethodologySeal = () => (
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
      <View
        style={{
          borderBottomWidth: 1,
          borderBottomColor: 'rgba(255,255,255,0.1)',
          paddingBottom: 10,
          marginBottom: 10,
        }}
      >
        <Text
          style={{
            fontSize: 10.5,
            fontWeight: '900',
            color: '#D4AF37',
            letterSpacing: 0.6,
          }}
        >
          ✨ KADİM BİLGELİK &amp; METODOLOJİ MÜHRÜ (HERKESE AÇIK BİLGİLENDİRME)
        </Text>
        <Text
          style={{
            fontSize: 15,
            fontWeight: '900',
            color: '#FFF',
            marginTop: 3,
          }}
        >
          Bu Analizin Ezoterik Değeri Nedir ve Nasıl Hesaplanır?
        </Text>
      </View>

      <Text
        style={{
          fontSize: 12,
          color: '#D1D5DB',
          lineHeight: 18,
          marginBottom: 10,
        }}
      >
        7Layers Günlük Meditasyon Rehberi, standart astroloji uygulamaları gibi genel burç yorumları üretmez veya herkese aynı jenerik meditasyonu önermez. Gökyüzündeki gerçek astronomik veriyi alıp kişiye özel uygulanabilir bir Teürjik Astro-Simya ve Enerji Tıbbı Reçetesine dönüştüren 5 temel kadim yasaya dayanır:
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
    </View>
  );
  useEffect(() => {
    const loadSavedContext = async () => {
      try {
        const savedCalRaw = await AsyncStorage.getItem('7layers_calibrated_consciousness_v1');
        if (savedCalRaw) {
          const parsedCal = JSON.parse(savedCalRaw);
          setCalibratedConsciousness(parsedCal);
          if (parsedCal?.recommendedMode) {
            setConsciousnessMode(parsedCal.recommendedMode as ConsciousnessPracticeMode);
          }
        }
        const raw = await AsyncStorage.getItem(DAILY_GUIDE_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          const nDate = parsed.natalDateStr || '1990-01-01';
          const nTime = parsed.natalTimeStr || '12:00';
          const nCity = parsed.selectedCityData || ASTRO_CITIES[0];
          const tCity = parsed.selectedTransitCityData || null;
          const tDate = parsed.transitDateStr || defaultTDate;
          const tTime = parsed.transitTimeStr || defaultTTime;

          setNatalDateStr(nDate);
          setNatalTimeStr(nTime);
          setSelectedCityData(nCity);
          setSearchQuery(`${nCity.name}, ${nCity.country || ''}`.replace(/,\s*$/, ''));
          if (tCity) {
            setSelectedTransitCityData(tCity);
            setTransitSearchQuery(`${tCity.name}, ${tCity.country || ''}`.replace(/,\s*$/, ''));
          }
          setTransitDateStr(tDate);
          setTransitTimeStr(tTime);

          if (parsed.autoLoad) {
            void executeCalculation({
              nDate,
              nTime,
              nCity,
              tCity,
              tDate,
              tTime,
            });
          }
        }
      } catch { }
    };
    void loadSavedContext();
  }, []);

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
      targetDate: targetDateObj,
      dateStr: appliedDateStr,
      lat: activeCity?.lat ?? activeCity?.latitude ?? 41.0082,
      lon: activeCity?.lon ?? activeCity?.longitude ?? 28.9784,
      cityName: activeCity?.name || 'İstanbul',
      natalBirthDate: `${natalDateStr}T${natalTimeStr || '12:00'}:00`,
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
    );
  }, [transitData, showSchedulePanel, scheduleMode, scheduleYear, scheduleMonth0, natalDateStr, natalTimeStr]);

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

  const toggleHolisticSession = () => {
    if (!dailyGuide) return;
    const primaryHz = dailyGuide.chakraPrescription.recommendedChakras[0]?.hz || 528;
    if (isBreathingActive && playingChakraHz !== null) {
      setIsBreathingActive(false);
      stopChakraFrequency();
      return;
    }
    if (playingChakraHz !== primaryHz) {
      toggleChakraFrequency(primaryHz);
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
          <View style={{ paddingVertical: 60, alignItems: 'center' }}>
            <ActivityIndicator size="large" color={COLORS.primary} />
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
                    marginBottom: 14,
                  }}
                >
                  4 Âlem (0°00&apos;) aktif harita takviminizi, canlı Çakra Hz, Swara Nefes Sayacı ve Keldani Gezegen Saatlerinizi lansmana özel fiyatlarla hemen açın:
                </Text>

                <View style={{ width: '100%', gap: 8, marginBottom: 12 }}>
                  {[
                    { id: 'daily-guide-1m', title: '1 Aylık Lansman (30 Gün)', oldPrice: '528 TL', price: '369 TL', sub: 'Kurucu üye %30 indirimli', featured: false },
                    { id: 'daily-guide-3m', title: '3 Aylık Mevsimlik (90 Gün)', oldPrice: '1.584 TL', price: '1.050 TL', sub: 'Aylık 350 TL • 1 Mevsim Döngüsü', featured: false },
                    { id: 'daily-guide-12m', title: '⭐ Yıllık 365 Günlük Takvim', oldPrice: '3.960 TL', price: '2.999 TL', sub: 'Aylık 249 TL • 4 Ay Hediye', featured: true },
                  ].map((p) => (
                    <TouchableOpacity
                      key={p.id}
                      onPress={() => {
                        const emailParam = userEmail ? `&email=${encodeURIComponent(userEmail)}` : '';
                        void Linking.openURL(`https://www.7layers.tr/checkout/guest?type=${p.id}${emailParam}`);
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
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 13, fontWeight: '900', color: '#FFF' }}>{p.title}</Text>
                        <Text style={{ fontSize: 10.5, color: '#6EE7B7', fontWeight: '700', marginTop: 2 }}>{p.sub}</Text>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text style={{ fontSize: 10, color: '#9CA3AF', textDecorationLine: 'line-through' }}>{p.oldPrice}</Text>
                        <Text style={{ fontSize: 15, fontWeight: '900', color: '#FDE68A' }}>{p.price}</Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={{ width: '100%', backgroundColor: 'rgba(88,28,135,0.35)', borderWidth: 1, borderColor: 'rgba(168,85,247,0.45)', borderRadius: 12, padding: 10, marginBottom: 12 }}>
                  <Text style={{ fontSize: 11, color: '#E9D5FF', textAlign: 'center', lineHeight: 16 }}>
                    👑 <Text style={{ fontWeight: '900' }}>Usta Seviyesi (999 TL / Ay)</Text> üyelerine Günlük Meditasyon Rehberi ve tüm 4 boyutlu analizler ücretsiz dahildir.
                  </Text>
                </View>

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
                  disabled={isLoading}
                  onPress={() => {
                    const prevD = shiftDateStrByDays(transitDateStr, -1);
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
                  style={styles.dayStepBtn}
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
                  disabled={isLoading}
                  onPress={() => {
                    const nextD = shiftDateStrByDays(transitDateStr, 1);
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
                  style={styles.dayStepBtn}
                >
                  <Text style={styles.dayStepBtnText}>+1 Gün ▶</Text>
                </TouchableOpacity>
              </View>

              <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                <TouchableOpacity
                  disabled={isLoading}
                  onPress={() => {
                    const nD = new Date().toISOString().split('T')[0];
                    const nT = new Date().toTimeString().slice(0, 5);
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

              {/* KABALİSTİK KAP (KELİ) & BİLİNÇ SEVİYESİ ADAPTASYON SEÇİCİSİ */}
              <View
                style={{
                  backgroundColor: 'rgba(0,0,0,0.65)',
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.12)',
                  borderRadius: 12,
                  padding: 10,
                  marginBottom: 10,
                }}
              >
                <Text style={{ fontSize: 9.5, fontWeight: '900', color: '#D4AF37', marginBottom: 4 }}>
                  🎚️ ŞU ANKİ BİLİNÇ & FREKANS DURUMUNUZA GÖRE REÇETE MODU
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                  {[
                    { key: 'AUTO', label: '⚖️ Doğal Mod' },
                    { key: 'GROUNDING_SHIELD', label: '🛡️ 1. Beden & Duygu Dengeleme (Stres Kalkanı)' },
                    { key: 'QUANTUM_ASCENSION', label: '⚡ 2. Üst Bilinç & Sıçrama (3./4. Harita)' },
                  ].map((mBtn) => {
                    const isAct = consciousnessMode === mBtn.key;
                    return (
                      <TouchableOpacity
                        key={mBtn.key}
                        onPress={() => setConsciousnessMode(mBtn.key as ConsciousnessPracticeMode)}
                        style={{
                          paddingHorizontal: 9,
                          paddingVertical: 5,
                          borderRadius: 8,
                          borderWidth: 1,
                          backgroundColor: isAct ? '#D4AF37' : 'rgba(255,255,255,0.06)',
                          borderColor: isAct ? '#D4AF37' : 'rgba(255,255,255,0.15)',
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 10,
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

                {/* FREKANS AYNASI KALİBRASYON ROZETİ & TEST YÖNLENDİRME BUTONU */}
                <View
                  style={{
                    backgroundColor: 'rgba(14, 165, 233, 0.12)',
                    borderWidth: 1,
                    borderColor: 'rgba(14, 165, 233, 0.35)',
                    borderRadius: 10,
                    padding: 9,
                    marginBottom: 8,
                  }}
                >
                  {calibratedConsciousness ? (
                    <Text style={{ fontSize: 10.5, color: '#E0F2FE', lineHeight: 15, marginBottom: 6 }}>
                      <Text style={{ fontWeight: '900', color: '#6EE7B7' }}>✓ Frekans Aynası Kalibrasyonunuz Aktif: </Text>
                      {calibratedConsciousness.verifiedWorldLabel} (Nefes: {calibratedConsciousness.kumbhakaSeconds} sn) •{' '}
                      <Text style={{ fontWeight: '800', color: '#FDE68A' }}>{calibratedConsciousness.recommendedModeLabel}</Text>
                    </Text>
                  ) : (
                    <Text style={{ fontSize: 10.5, color: '#E0F2FE', lineHeight: 15, marginBottom: 6 }}>
                      <Text style={{ fontWeight: '900', color: '#38BDF8' }}>🪞 Bilinç Seviyenizden Emin Değil misiniz? </Text>
                      5 eksenli kör kalibrasyon ve canlı Vagus / Kumbhaka nefes tutma testi ile aktif bilinç katmanınızı %100&apos;e yakın doğrulukla ölçün.
                    </Text>
                  )}
                  <TouchableOpacity
                    onPress={() => router.push('/(dashboard)/kisisel-analizler/frekans-aynasi' as any)}
                    style={{
                      backgroundColor: '#0EA5E9',
                      borderRadius: 8,
                      paddingVertical: 7,
                      paddingHorizontal: 10,
                      alignSelf: 'flex-start',
                    }}
                  >
                    <Text style={{ fontSize: 10.5, fontWeight: '900', color: '#000' }}>
                      🪞 {calibratedConsciousness ? 'Frekans Aynası Testini Yenile →' : 'Frekans Aynası Analizinde Test Et →'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <Text style={{ fontSize: 11, color: '#FDE68A', lineHeight: 16 }}>
                  {dailyGuide.fivePillarSummary.frequencySafetyAlert}
                </Text>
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
                          onPress={() => setScheduleYear((y) => y - 1)}
                          style={{ paddingHorizontal: 5 }}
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
                          onPress={() => setScheduleYear((y) => y + 1)}
                          style={{ paddingHorizontal: 5 }}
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

              {/* 5'li Hızlı Reçete Kartları */}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 10 }}>
                <View
                  style={{
                    flex: 1,
                    minWidth: '47%',
                    backgroundColor: 'rgba(0,0,0,0.55)',
                    borderWidth: 1,
                    borderColor: 'rgba(212,175,55,0.4)',
                    borderRadius: 12,
                    padding: 9,
                  }}
                >
                  <Text style={{ fontSize: 9.5, fontWeight: '900', color: '#D4AF37' }}>
                    1. AKTİF ÇAKRA DEVRESİ
                  </Text>
                  <Text style={{ fontSize: 12, fontWeight: '900', color: '#FFF', marginTop: 2 }}>
                    {dailyGuide.fivePillarSummary.activeChakrasSummary}
                  </Text>
                </View>

                <View
                  style={{
                    flex: 1,
                    minWidth: '47%',
                    backgroundColor: 'rgba(0,0,0,0.55)',
                    borderWidth: 1,
                    borderColor: 'rgba(14,165,233,0.4)',
                    borderRadius: 12,
                    padding: 9,
                  }}
                >
                  <Text style={{ fontSize: 9.5, fontWeight: '900', color: '#38BDF8' }}>
                    2. NEFES TEKNİĞİ
                  </Text>
                  <Text style={{ fontSize: 12, fontWeight: '900', color: '#FFF', marginTop: 2 }}>
                    {dailyGuide.fivePillarSummary.breathTypeSummary}
                  </Text>
                </View>

                <View
                  style={{
                    flex: 1,
                    minWidth: '47%',
                    backgroundColor: 'rgba(0,0,0,0.55)',
                    borderWidth: 1,
                    borderColor: 'rgba(16,185,129,0.4)',
                    borderRadius: 12,
                    padding: 9,
                  }}
                >
                  <Text style={{ fontSize: 9.5, fontWeight: '900', color: '#34D399' }}>
                    3. TOPRAKLANMA SÜRESİ
                  </Text>
                  <Text style={{ fontSize: 12, fontWeight: '900', color: '#FFF', marginTop: 2 }}>
                    {dailyGuide.fivePillarSummary.groundingSummary}
                  </Text>
                </View>

                <View
                  style={{
                    flex: 1,
                    minWidth: '47%',
                    backgroundColor: 'rgba(0,0,0,0.55)',
                    borderWidth: 1,
                    borderColor: 'rgba(245,158,11,0.4)',
                    borderRadius: 12,
                    padding: 9,
                  }}
                >
                  <Text style={{ fontSize: 9.5, fontWeight: '900', color: '#FBBF24' }}>
                    4. GEZEGEN SAATİ (HORA)
                  </Text>
                  <Text style={{ fontSize: 12, fontWeight: '900', color: '#FFF', marginTop: 2 }}>
                    {dailyGuide.directionTattvaGuide.rulingPlanetSymbol}{' '}
                    {dailyGuide.fivePillarSummary.planetaryHourSummary}
                  </Text>
                </View>

                <View
                  style={{
                    flex: 1,
                    minWidth: '47%',
                    backgroundColor: 'rgba(0,0,0,0.55)',
                    borderWidth: 1,
                    borderColor: 'rgba(244,63,94,0.4)',
                    borderRadius: 12,
                    padding: 9,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <View style={{ flex: 1, marginRight: 6 }}>
                    <Text style={{ fontSize: 9.5, fontWeight: '900', color: '#FB7185' }}>
                      5. GÜNÜN RENK REZONANSI
                    </Text>
                    <Text style={{ fontSize: 11.5, fontWeight: '900', color: '#FFF', marginTop: 2 }}>
                      {dailyGuide.fivePillarSummary.colorSummary}
                    </Text>
                  </View>
                  <View
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: 9,
                      backgroundColor: dailyGuide.fivePillarSummary.colorHex,
                      borderWidth: 1.5,
                      borderColor: '#FFF',
                    }}
                  />
                </View>

                <View
                  style={{
                    flex: 1,
                    minWidth: '47%',
                    backgroundColor: 'rgba(0,0,0,0.55)',
                    borderWidth: 1,
                    borderColor: 'rgba(20,184,166,0.4)',
                    borderRadius: 12,
                    padding: 9,
                  }}
                >
                  <Text style={{ fontSize: 9.5, fontWeight: '900', color: '#2DD4BF' }}>
                    6. MEDİTASYON YÖNÜ & GEOMETRİ
                  </Text>
                  <Text style={{ fontSize: 11.5, fontWeight: '900', color: '#FFF', marginTop: 2 }}>
                    🧭 {dailyGuide.fivePillarSummary.directionGeometrySummary}
                  </Text>
                </View>

                <View
                  style={{
                    flex: 1,
                    minWidth: '47%',
                    backgroundColor: 'rgba(0,0,0,0.55)',
                    borderWidth: 1,
                    borderColor: 'rgba(168,85,247,0.4)',
                    borderRadius: 12,
                    padding: 9,
                  }}
                >
                  <Text style={{ fontSize: 9.5, fontWeight: '900', color: '#C084FC' }}>
                    7. MUDRA & BİJA MANTRA
                  </Text>
                  <Text style={{ fontSize: 11.5, fontWeight: '900', color: '#FFF', marginTop: 2 }}>
                    🤲 {dailyGuide.fivePillarSummary.mudraMantraSummary}
                  </Text>
                </View>

                <View
                  style={{
                    flex: 1,
                    minWidth: '47%',
                    backgroundColor: 'rgba(0,0,0,0.55)',
                    borderWidth: 1,
                    borderColor: 'rgba(99,102,241,0.4)',
                    borderRadius: 12,
                    padding: 9,
                  }}
                >
                  <Text style={{ fontSize: 9.5, fontWeight: '900', color: '#818CF8' }}>
                    8. DOĞAL TAŞ & TÜTSÜ
                  </Text>
                  <Text style={{ fontSize: 11.5, fontWeight: '900', color: '#FFF', marginTop: 2 }}>
                    💎 {dailyGuide.fivePillarSummary.crystalAromaSummary}
                  </Text>
                </View>
              </View>

              {dailyGuide.crystalAromaGuide.dailyRitualChecklist.map((step, idx) => (
                <View
                  key={`m-step-${idx}`}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'flex-start',
                    backgroundColor: 'rgba(0,0,0,0.45)',
                    borderRadius: 12,
                    padding: 10,
                    marginBottom: 7,
                    borderWidth: 1,
                    borderColor: 'rgba(255,255,255,0.08)',
                  }}
                >
                  <Ionicons
                    name="checkmark-circle"
                    size={16}
                    color="#D4AF37"
                    style={{ marginRight: 8, marginTop: 1 }}
                  />
                  <Text style={{ fontSize: 12.5, color: '#E5E7EB', lineHeight: 18, flex: 1 }}>
                    {step}
                  </Text>
                </View>
              ))}
            </View>

            {/* KATMAN 1: GÜNLÜK DERECELİ ÇAKRA & CANLI FREKANS ÇALAR */}
            <View
              style={[
                styles.layerCard,
                {
                  borderColor:
                    dailyGuide.chakraPrescription.mode === 'NATURAL_REST'
                      ? 'rgba(16,185,129,0.45)'
                      : 'rgba(212,175,55,0.5)',
                },
              ]}
            >
              <Text style={{ fontSize: 10.5, fontWeight: '900', color: '#D4AF37', marginBottom: 3 }}>
                1. KATMAN • DİNA-GOCHAR GÜNLÜK DERECELİ ÇAKRA & FREKANS
              </Text>
              <Text style={{ fontSize: 16, fontWeight: '900', color: '#FFF', marginBottom: 6 }}>
                {dailyGuide.chakraPrescription.headline}
              </Text>
              <Text style={{ fontSize: 12.5, color: '#D1D5DB', lineHeight: 18, marginBottom: 12 }}>
                {dailyGuide.chakraPrescription.explanation}
              </Text>

              {dailyGuide.chakraPrescription.recommendedChakras.map((item, idx) => {
                const isThisPlaying = playingChakraHz === item.hz;
                return (
                  <View
                    key={`m-chk-${item.chakraId}-${idx}`}
                    style={{
                      backgroundColor: 'rgba(0,0,0,0.5)',
                      borderRadius: 14,
                      padding: 12,
                      marginBottom: 8,
                      borderWidth: 1,
                      borderColor: isThisPlaying ? item.color : 'rgba(255,255,255,0.1)',
                    }}
                  >
                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 6,
                      }}
                    >
                      <View style={{ flex: 1, marginRight: 8 }}>
                        <Text
                          style={{
                            fontSize: 10.5,
                            fontWeight: '800',
                            color: item.color,
                            marginBottom: 2,
                          }}
                        >
                          {dailyGuide.chakraPrescription.recommendedChakras.length > 1
                            ? `${idx + 1}. ÇAKRA ODAĞI • `
                            : ''}
                          {item.planetSource}
                        </Text>
                        <Text style={{ fontSize: 14, fontWeight: '800', color: '#FFF' }}>
                          {item.fullName} ({item.hz} Hz)
                        </Text>
                      </View>

                      <TouchableOpacity
                        onPress={() => toggleChakraFrequency(item.hz)}
                        style={{
                          backgroundColor: isThisPlaying
                            ? 'rgba(239,68,68,0.22)'
                            : 'rgba(212,175,55,0.22)',
                          borderWidth: 1.2,
                          borderColor: isThisPlaying ? '#EF4444' : '#D4AF37',
                          borderRadius: 10,
                          paddingHorizontal: 11,
                          paddingVertical: 7,
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 5,
                        }}
                      >
                        <Ionicons
                          name={isThisPlaying ? 'stop-circle' : 'play-circle'}
                          size={16}
                          color={isThisPlaying ? '#F87171' : '#FDE68A'}
                        />
                        <Text
                          style={{
                            fontSize: 11.5,
                            fontWeight: '800',
                            color: isThisPlaying ? '#F87171' : '#FDE68A',
                          }}
                        >
                          {isThisPlaying ? 'Durdur' : `${item.hz} Hz Aç`}
                        </Text>
                      </TouchableOpacity>
                    </View>
                    <Text style={{ fontSize: 12, color: '#D1D5DB', lineHeight: 17 }}>
                      {item.reason}
                    </Text>
                  </View>
                );
              })}
            </View>

            {/* KATMAN 2: O GÜN MEDİTASYON İÇİN EN ETKİLİ GEZEGEN SAATİ (HORA) */}
            <View style={[styles.layerCard, { borderColor: 'rgba(245,158,11,0.45)' }]}>
              <Text style={{ fontSize: 10.5, fontWeight: '900', color: '#FBBF24', marginBottom: 3 }}>
                2. KATMAN • KELDANİ GEZEGEN SAATİ (HORA) ZAMANLAYICISI
              </Text>
              <Text style={{ fontSize: 16, fontWeight: '900', color: '#FFF', marginBottom: 8 }}>
                En Etkili Meditasyon Vakitleri (
                {dailyGuide.planetaryHourGuide.targetPlanetsTr.join(' & ')})
              </Text>

              <View
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  gap: 6,
                  marginBottom: 10,
                }}
              >
                <View style={styles.metaChip}>
                  <Text style={styles.metaChipText}>
                    ☀️ Doğuş: {dailyGuide.planetaryHourGuide.sunriseFormatted}
                  </Text>
                </View>
                <View style={styles.metaChip}>
                  <Text style={styles.metaChipText}>
                    🌙 Batış: {dailyGuide.planetaryHourGuide.sunsetFormatted}
                  </Text>
                </View>
                <View style={styles.metaChip}>
                  <Text style={styles.metaChipText}>
                    Günün Hâkimi: {dailyGuide.planetaryHourGuide.dayRulerSymbol}{' '}
                    {dailyGuide.planetaryHourGuide.dayRulerTr}
                  </Text>
                </View>
              </View>

              <Text style={{ fontSize: 12.5, color: '#D1D5DB', lineHeight: 18, marginBottom: 12 }}>
                {dailyGuide.planetaryHourGuide.guidanceText}
              </Text>

              {dailyGuide.planetaryHourGuide.nextGoldenHour && (
                <View
                  style={{
                    backgroundColor: 'rgba(212,175,55,0.16)',
                    borderWidth: 1,
                    borderColor: '#D4AF37',
                    borderRadius: 14,
                    padding: 12,
                    marginBottom: 12,
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={{ fontSize: 10, fontWeight: '900', color: '#FDE68A' }}>
                      ★ ÖNERİLEN SIRADAKİ ALTIN MEDİTASYON SAATİ
                    </Text>
                    <Text style={{ fontSize: 15, fontWeight: '900', color: '#FFF', marginTop: 2 }}>
                      {dailyGuide.planetaryHourGuide.nextGoldenHour.symbol}{' '}
                      {dailyGuide.planetaryHourGuide.nextGoldenHour.planetTr} Saati
                    </Text>
                    <Text style={{ fontSize: 11, color: '#FDE68A', marginTop: 2 }}>
                      {dailyGuide.planetaryHourGuide.nextGoldenHour.goldenReason}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ fontSize: 13.5, fontWeight: '900', color: '#FDE68A' }}>
                      {dailyGuide.planetaryHourGuide.nextGoldenHour.startFormatted} -{' '}
                      {dailyGuide.planetaryHourGuide.nextGoldenHour.endFormatted}
                    </Text>
                    <Text style={{ fontSize: 10.5, color: '#D1D5DB', marginTop: 2 }}>
                      {dailyGuide.planetaryHourGuide.nextGoldenHour.isDay
                        ? '☀️ Gündüz'
                        : '🌙 Gece'}
                    </Text>
                  </View>
                </View>
              )}

              <Text
                style={{
                  fontSize: 11.5,
                  fontWeight: '800',
                  color: '#E5E7EB',
                  marginBottom: 8,
                }}
              >
                Günün Tüm Altın Meditasyon Vakitleri (
                {dailyGuide.planetaryHourGuide.goldenHours.length} Vakit):
              </Text>
              {dailyGuide.planetaryHourGuide.goldenHours.map(renderHoraRow)}

              <TouchableOpacity
                onPress={() => setShowFullHoraTable((v) => !v)}
                style={{
                  marginTop: 6,
                  backgroundColor: 'rgba(255,255,255,0.07)',
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.14)',
                  borderRadius: 10,
                  paddingVertical: 10,
                  alignItems: 'center',
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#FDE68A' }}>
                  {showFullHoraTable
                    ? '▲ 24 Saatlik Tam Gezegen Saatleri Tablosunu Gizle'
                    : '▼ 24 Saatlik Tam Gezegen Saatleri Tablosunu Gör'}
                </Text>
              </TouchableOpacity>

              {showFullHoraTable && (
                <View style={{ marginTop: 12 }}>
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '800',
                      color: '#FBBF24',
                      marginBottom: 6,
                    }}
                  >
                    ☀️ Gündüz Gezegen Saatleri (1 - 12)
                  </Text>
                  {dailyGuide.planetaryHourGuide.allDayHours.map(renderHoraRow)}

                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '800',
                      color: '#818CF8',
                      marginTop: 10,
                      marginBottom: 6,
                    }}
                  >
                    🌙 Gece Gezegen Saatleri (1 - 12)
                  </Text>
                  {dailyGuide.planetaryHourGuide.allNightHours.map(renderHoraRow)}
                </View>
              )}
            </View>

            {/* KATMAN 3: SWARA YOGA BURUN KANALI & CANLI PRANAYAMA NEFES SAYACI */}
            <View style={[styles.layerCard, { borderColor: 'rgba(14,165,233,0.45)' }]}>
              <Text style={{ fontSize: 10.5, fontWeight: '900', color: '#38BDF8', marginBottom: 3 }}>
                3. KATMAN • SWARA YOGA BURUN KANALI & PRANAYAMA NEFESİ
              </Text>
              <Text style={{ fontSize: 16, fontWeight: '900', color: '#FFF', marginBottom: 3 }}>
                {dailyGuide.breathGuide.pranayamaName}
              </Text>
              <Text style={{ fontSize: 12, color: '#7DD3FC', fontWeight: '700', marginBottom: 8 }}>
                {dailyGuide.breathGuide.activeNostrilBadge}
              </Text>
              <Text style={{ fontSize: 12.5, color: '#D1D5DB', lineHeight: 18, marginBottom: 12 }}>
                {dailyGuide.breathGuide.whyThisBreath}
              </Text>

              {/* İnteraktif Canlı Nefes Sayacı Kutusu */}
              <View
                style={{
                  backgroundColor: 'rgba(14,165,233,0.12)',
                  borderWidth: 1.2,
                  borderColor: isBreathingActive ? '#34D399' : 'rgba(14,165,233,0.4)',
                  borderRadius: 16,
                  padding: 14,
                  alignItems: 'center',
                  marginBottom: 12,
                }}
              >
                <Text style={{ fontSize: 10.5, fontWeight: '900', color: '#7DD3FC', marginBottom: 8 }}>
                  CANLI PRANAYAMA NEFES SAYACI ({dailyGuide.breathGuide.inhaleSec} -{' '}
                  {dailyGuide.breathGuide.holdSec} - {dailyGuide.breathGuide.exhaleSec} SN)
                </Text>

                <View
                  style={{
                    width: 116,
                    height: 116,
                    borderRadius: 58,
                    borderWidth: 3,
                    borderColor: !isBreathingActive
                      ? '#38BDF8'
                      : breathPhase === 'INHALE'
                        ? '#34D399'
                        : breathPhase === 'HOLD'
                          ? '#FBBF24'
                          : '#38BDF8',
                    backgroundColor: 'rgba(0,0,0,0.55)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 12,
                  }}
                >
                  {isBreathingActive ? (
                    <>
                      <Text style={{ fontSize: 11, fontWeight: '900', color: '#E5E7EB' }}>
                        {breathPhase === 'INHALE'
                          ? 'NEFES AL'
                          : breathPhase === 'HOLD'
                            ? 'MERKEZDE TUT'
                            : 'YAVAŞÇA VER'}
                      </Text>
                      <Text style={{ fontSize: 26, fontWeight: '900', color: '#FFF' }}>
                        {breathSecondsLeft} sn
                      </Text>
                      <Text style={{ fontSize: 10, fontWeight: '700', color: '#7DD3FC' }}>
                        Tur {breathRound} / {dailyGuide.breathGuide.recommendedRounds}
                      </Text>
                    </>
                  ) : (
                    <>
                      <Ionicons name="leaf-outline" size={26} color="#38BDF8" />
                      <Text style={{ fontSize: 12, fontWeight: '800', color: '#FFF', marginTop: 4 }}>
                        {dailyGuide.breathGuide.recommendedRounds} Tur
                      </Text>
                    </>
                  )}
                </View>

                <TouchableOpacity
                  onPress={toggleBreathTimer}
                  style={{
                    backgroundColor: isBreathingActive ? 'rgba(239,68,68,0.22)' : '#0EA5E9',
                    borderWidth: isBreathingActive ? 1 : 0,
                    borderColor: '#EF4444',
                    paddingHorizontal: 18,
                    paddingVertical: 10,
                    borderRadius: 12,
                    width: '100%',
                    alignItems: 'center',
                    marginBottom: 8,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12.5,
                      fontWeight: '900',
                      color: isBreathingActive ? '#FCA5A5' : '#000',
                    }}
                  >
                    {isBreathingActive
                      ? '⏹ Nefes Sayacını Durdur'
                      : '▶ Sadece Nefes Sayacını Başlat'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={toggleHolisticSession}
                  style={{
                    backgroundColor:
                      isBreathingActive && playingChakraHz !== null
                        ? 'rgba(239,68,68,0.22)'
                        : 'rgba(212,175,55,0.22)',
                    borderWidth: 1,
                    borderColor:
                      isBreathingActive && playingChakraHz !== null ? '#EF4444' : '#D4AF37',
                    paddingHorizontal: 14,
                    paddingVertical: 10,
                    borderRadius: 12,
                    width: '100%',
                    alignItems: 'center',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '900',
                      color:
                        isBreathingActive && playingChakraHz !== null ? '#FCA5A5' : '#FDE68A',
                    }}
                  >
                    {isBreathingActive && playingChakraHz !== null
                      ? '⏹ Bütünsel Seansı (Ses + Nefes) Durdur'
                      : `🧘 Bütünsel Seans (${dailyGuide.chakraPrescription.recommendedChakras[0]?.hz || 528
                      } Hz + Nefes) Başlat`}
                  </Text>
                </TouchableOpacity>
              </View>

              {dailyGuide.breathGuide.stepByStep.map((st, idx) => (
                <Text
                  key={`m-bst-${idx}`}
                  style={{ fontSize: 12, color: '#E5E7EB', lineHeight: 18, marginBottom: 6 }}
                >
                  <Text style={{ fontWeight: '900', color: '#38BDF8' }}>{idx + 1}. </Text>
                  {st}
                </Text>
              ))}
            </View>

            {/* KATMAN 4: PARMAK MÜHRÜ (HASTA MUDRA) & BİJA MANTRA */}
            <View style={[styles.layerCard, { borderColor: 'rgba(168,85,247,0.45)' }]}>
              <Text style={{ fontSize: 10.5, fontWeight: '900', color: '#C084FC', marginBottom: 3 }}>
                4. KATMAN • PARMAK MÜHRÜ (HASTA MUDRA) & BİJA MANTRA
              </Text>
              <Text style={{ fontSize: 16, fontWeight: '900', color: '#FFF', marginBottom: 10 }}>
                Sinir Sistemi & Meridyen Kilidi
              </Text>

              {dailyGuide.mudraMantraList.map((mm, idx) => (
                <View
                  key={`m-mm-${mm.chakraId}-${idx}`}
                  style={{
                    backgroundColor: 'rgba(0,0,0,0.5)',
                    borderRadius: 14,
                    padding: 12,
                    marginBottom: 10,
                    borderWidth: 1,
                    borderColor: mm.color + '55',
                  }}
                >
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 6,
                      marginBottom: 6,
                    }}
                  >
                    <Text style={{ fontSize: 11.5, fontWeight: '900', color: mm.color }}>
                      {mm.chakraShortName} ({mm.hz} Hz)
                    </Text>
                    <View
                      style={{
                        backgroundColor: 'rgba(212,175,55,0.18)',
                        borderWidth: 1,
                        borderColor: 'rgba(212,175,55,0.4)',
                        paddingHorizontal: 8,
                        paddingVertical: 3,
                        borderRadius: 8,
                      }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '900', color: '#FDE68A' }}>
                        🕉️ Mantra: {mm.bijaMantra} ({mm.mantraRepetitions})
                      </Text>
                    </View>
                  </View>

                  <Text style={{ fontSize: 14.5, fontWeight: '800', color: '#FFF', marginBottom: 3 }}>
                    ✋ {mm.mudraName}
                  </Text>
                  <Text style={{ fontSize: 12, color: '#D1D5DB', lineHeight: 18, marginBottom: 8 }}>
                    {mm.handPosture}
                  </Text>
                  <Text style={{ fontSize: 11.5, color: '#FDE68A', fontWeight: '700', marginBottom: 4 }}>
                    🔊 {mm.mantraPronunciation}
                  </Text>
                  <Text style={{ fontSize: 12, color: '#9CA3AF', lineHeight: 17 }}>
                    {mm.meditationFocus}
                  </Text>
                </View>
              ))}
            </View>

            {/* KATMAN 5: MEDİTASYON OTURUŞ YÖNÜ (DİG-SHUDDHİ) & TATTVA GEOMETRİSİ */}
            <View style={[styles.layerCard, { borderColor: 'rgba(16,185,129,0.45)' }]}>
              <Text style={{ fontSize: 10.5, fontWeight: '900', color: '#34D399', marginBottom: 3 }}>
                5. KATMAN • DİG-SHUDDHİ PUSULA YÖNÜ & TATTVA GEOMETRİSİ
              </Text>
              <Text style={{ fontSize: 16, fontWeight: '900', color: '#FFF', marginBottom: 10 }}>
                Oturuş Yönünüz: {dailyGuide.directionTattvaGuide.compassDirectionTr}
              </Text>

              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: 'rgba(0,0,0,0.5)',
                  borderRadius: 14,
                  padding: 12,
                  marginBottom: 10,
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.1)',
                }}
              >
                <View
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 14,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: dailyGuide.directionTattvaGuide.tattvaColorHex + '22',
                    borderWidth: 1,
                    borderColor: dailyGuide.directionTattvaGuide.tattvaColorHex + '66',
                    marginRight: 12,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 22,
                      fontWeight: '900',
                      color: dailyGuide.directionTattvaGuide.tattvaColorHex,
                    }}
                  >
                    {dailyGuide.directionTattvaGuide.tattvaSymbol}
                  </Text>
                  <Text
                    style={{
                      fontSize: 10,
                      fontWeight: '800',
                      color: dailyGuide.directionTattvaGuide.tattvaColorHex,
                    }}
                  >
                    {dailyGuide.directionTattvaGuide.compassCode} (
                    {dailyGuide.directionTattvaGuide.compassAngleDeg}°)
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#6EE7B7' }}>
                    {dailyGuide.directionTattvaGuide.sanskritDirectionName}
                  </Text>
                  <Text style={{ fontSize: 13.5, fontWeight: '800', color: '#FFF', marginTop: 2 }}>
                    {dailyGuide.directionTattvaGuide.tattvaName} •{' '}
                    {dailyGuide.directionTattvaGuide.tattvaGeometryName}
                  </Text>
                  <Text style={{ fontSize: 11.5, color: '#9CA3AF', marginTop: 2 }}>
                    {dailyGuide.directionTattvaGuide.tattvaElementTr}
                  </Text>
                </View>
              </View>

              <Text style={{ fontSize: 12.5, color: '#D1D5DB', lineHeight: 18 }}>
                {dailyGuide.directionTattvaGuide.visualizationGuide}
              </Text>
            </View>

            {/* KATMAN 6: DOĞAL TAŞ / KRİSTAL, TÜTSÜ & RENK REZONANSI */}
            <View style={[styles.layerCard, { borderColor: 'rgba(244,63,94,0.45)' }]}>
              <Text style={{ fontSize: 10.5, fontWeight: '900', color: '#FB7185', marginBottom: 3 }}>
                6. KATMAN • DOĞAL TAŞ, TÜTSÜ & FREKANS RENGİ REÇETESİ
              </Text>
              <Text style={{ fontSize: 16, fontWeight: '900', color: '#FFF', marginBottom: 10 }}>
                Günün Kristal, Aromaterapi & Bitki İksiri
              </Text>

              <View style={{ marginBottom: 10 }}>
                <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#FDA4AF', marginBottom: 6 }}>
                  💎 Önerilen Doğal Taşlar:
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {dailyGuide.crystalAromaGuide.primaryCrystals.map((cr, i) => (
                    <View
                      key={`m-cr-${i}`}
                      style={{
                        backgroundColor: 'rgba(244,63,94,0.15)',
                        borderWidth: 1,
                        borderColor: 'rgba(244,63,94,0.35)',
                        paddingHorizontal: 10,
                        paddingVertical: 5,
                        borderRadius: 8,
                      }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: '#FFE4E6' }}>
                        {cr}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>

              <View style={{ marginBottom: 10 }}>
                <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#FDE68A', marginBottom: 6 }}>
                  🌿 Tütsü & Uçucu Yağlar:
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {dailyGuide.crystalAromaGuide.incenseAndOils.map((inc, i) => (
                    <View
                      key={`m-inc-${i}`}
                      style={{
                        backgroundColor: 'rgba(245,158,11,0.15)',
                        borderWidth: 1,
                        borderColor: 'rgba(245,158,11,0.35)',
                        paddingHorizontal: 10,
                        paddingVertical: 5,
                        borderRadius: 8,
                      }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: '#FEF3C7' }}>
                        {inc}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>

              <View
                style={{
                  backgroundColor: 'rgba(0,0,0,0.45)',
                  borderRadius: 12,
                  padding: 12,
                  gap: 6,
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.08)',
                }}
              >
                <Text style={{ fontSize: 12, color: '#D1D5DB', lineHeight: 17 }}>
                  <Text style={{ fontWeight: '800', color: '#34D399' }}>Topraklanma Süresi: </Text>
                  {dailyGuide.crystalAromaGuide.groundingDurationLabel}
                </Text>
                <Text style={{ fontSize: 12, color: '#D1D5DB', lineHeight: 17 }}>
                  <Text style={{ fontWeight: '800', color: '#FDE68A' }}>Günün Frekans Rengi: </Text>
                  {dailyGuide.crystalAromaGuide.colorToneName}
                </Text>
                <Text style={{ fontSize: 11.5, color: '#9CA3AF', lineHeight: 16 }}>
                  {dailyGuide.crystalAromaGuide.colorReason}
                </Text>
                <Text style={{ fontSize: 12, color: '#D1D5DB', lineHeight: 17 }}>
                  <Text style={{ fontWeight: '800', color: '#FDA4AF' }}>Kristal Kullanımı: </Text>
                  {dailyGuide.crystalAromaGuide.crystalPlacement}
                </Text>
                <Text style={{ fontSize: 12, color: '#D1D5DB', lineHeight: 17 }}>
                  <Text style={{ fontWeight: '800', color: '#6EE7B7' }}>Önerilen Bitki Çayı: </Text>
                  {dailyGuide.crystalAromaGuide.herbalTeaOrElixir}
                </Text>
              </View>
            </View>

            {/* EN ALT BÖLÜM: BU ANALİZİN KADİM EZOTERİK DEĞERİ & MATEMATİKSEL TEMELİ */}
            {renderMethodologySeal()}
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
