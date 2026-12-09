import SacredBackground from '@/components/SacredBackground';
import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Alert, KeyboardAvoidingView, Platform, Modal, ActivityIndicator, Keyboard } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
// @ts-ignore
import tzlookup from 'tz-lookup';
import { AstroCity } from '@/src/features/astrology/api/astrologyClient';
import { apiFetch } from '@/src/core/api/client';
import { COLORS, SIZES } from '@/src/theme';
import { useBirthProfile } from '@/src/hooks/useBirthProfile';

const DAILY_GUIDE_STORAGE_KEY = '7layers_daily_guide_context_v1';
const CALIBRATED_CONSCIOUSNESS_KEY = '7layers_calibrated_consciousness_v1';

type WorldKey = 'assiah' | 'yetzirah' | 'beriyah' | 'atzilut';
type NostrilKey = 'PINGALA' | 'IDA' | 'SUSHUMNA';
type LungProfileKey = 'STANDARD' | 'SENSITIVE' | 'ATHLETE';
type BreathRecoveryKey = 'CALM' | 'GASPED';
type SomaticStateKey = 'RELAXED' | 'TENSE';
type ShadowCheckKey = 'SURRENDER' | 'SPIRITUAL_EGO' | 'CONTROL';
type RecommendedGuideMode = 'AUTO' | 'GROUNDING_SHIELD' | 'QUANTUM_ASCENSION';

export interface CalibratedConsciousnessRecord {
  calibratedAt: string;
  selectedWorld: WorldKey;
  verifiedWorld: WorldKey;
  verifiedLevelNum: 1 | 2 | 3 | 4;
  verifiedWorldLabel: string;
  kumbhakaSeconds: number;
  effectiveKumbhakaSeconds: number;
  nostril: NostrilKey;
  egoFilterTriggered: boolean;
  filterReasons: string[];
  recommendedMode: RecommendedGuideMode;
  recommendedModeLabel: string;
  diagnosisSummary: string;
  whatNotToDo: string;
}

const AVAILABLE_COUNTRIES = [
  'Türkiye', 'Almanya', 'Amerika Birleşik Devletleri', 'İngiltere', 'Fransa', 
  'Hollanda', 'Avusturya', 'Belçika', 'İsviçre', 'Azerbaycan', 'Kıbrıs'
];

export default function FrekansAynasiScreen() {
  const router = useRouter();

  const [dateStr, setDateStr] = useState('');
  const [timeStr, setTimeStr] = useState('');
  const [country, setCountry] = useState('Türkiye');
  const [showCountryModal, setShowCountryModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  
  const [isLoading, setIsLoading] = useState(false);
  const [activeConsciousness, setActiveConsciousness] = useState<any>(null);

  // Interactive Consciousness & Nervous System Calibration State (Blind 5-Axis Cross-Verification)
  const [selectedWorldReaction, setSelectedWorldReaction] = useState<WorldKey | null>(null);
  const [selectedNostril, setSelectedNostril] = useState<NostrilKey>('IDA');
  const [kumbhakaSeconds, setKumbhakaSeconds] = useState<number>(26);
  const [lungProfile, setLungProfile] = useState<LungProfileKey>('STANDARD');
  const [breathRecovery, setBreathRecovery] = useState<BreathRecoveryKey>('CALM');
  const [somaticState, setSomaticState] = useState<SomaticStateKey>('RELAXED');
  const [shadowCheck, setShadowCheck] = useState<ShadowCheckKey | null>(null);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);
  const [timerElapsed, setTimerElapsed] = useState<number>(0);
  const [calibrationResult, setCalibrationResult] = useState<CalibratedConsciousnessRecord | null>(null);

  const dateInputRef = useRef<TextInput>(null);
  const timeInputRef = useRef<TextInput>(null);

  const [selectedCityData, setSelectedCityData] = useState<AstroCity | null>(null);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const birthProfile = useBirthProfile();
  const profileAppliedRef = useRef(false);

  useEffect(() => {
    if (!birthProfile || profileAppliedRef.current) return;
    if (!dateStr && birthProfile.birthDate) setDateStr(birthProfile.birthDate);
    if (!timeStr && birthProfile.birthTime) setTimeStr(birthProfile.birthTime);
    if (!selectedCityData && birthProfile.birthCity) {
      setSelectedCityData(birthProfile.birthCity as AstroCity);
      setSearchQuery(birthProfile.birthCity.name || '');
    }
    profileAppliedRef.current = true;
  }, [birthProfile]);

  useEffect(() => {
    const loadSavedInfo = async () => {
      try {
        const raw = await AsyncStorage.getItem(DAILY_GUIDE_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed.natalDateStr) setDateStr(parsed.natalDateStr);
          if (parsed.natalTimeStr) setTimeStr(parsed.natalTimeStr);
          if (parsed.selectedCityData) {
            setSelectedCityData(parsed.selectedCityData);
            setSearchQuery(parsed.selectedCityData.name || '');
          }
        }
      } catch { }
    };
    void loadSavedInfo();
  }, []);

  useEffect(() => {
    if (!isTimerRunning) return;
    const interval = setInterval(() => {
      setTimerElapsed((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isTimerRunning]);

  const handleToggleKumbhakaTimer = () => {
    if (isTimerRunning) {
      setIsTimerRunning(false);
      const finalSec = Math.max(5, timerElapsed);
      setKumbhakaSeconds(finalSec);
    } else {
      setTimerElapsed(0);
      setIsTimerRunning(true);
    }
  };

  const computeAndSaveCalibration = async () => {
    if (!selectedWorldReaction || !shadowCheck) {
      Alert.alert('Eksik Yanıt', 'Lütfen 1. Eksendeki içsel tepki sorusunu ve 5. Eksendeki kriz sorusunu yanıtlayınız.');
      return;
    }

    const psychMap: Record<WorldKey, 1 | 2 | 3 | 4> = {
      assiah: 1,
      yetzirah: 2,
      beriyah: 3,
      atzilut: 4,
    };
    const psychLevel = psychMap[selectedWorldReaction];
    const filterReasons: string[] = [];

    let effectiveSec = kumbhakaSeconds;
    if (breathRecovery === 'GASPED') {
      effectiveSec = Math.round(effectiveSec * 0.65);
      filterReasons.push(
        `Nefes sonunda hızlı soluma/zorlama tespit edildiği için ham nefes süreniz (${kumbhakaSeconds} sn) gerçek Vagus BOLT eşiği olan ${effectiveSec} saniyeye indirildi.`
      );
    }
    if (lungProfile === 'SENSITIVE') {
      effectiveSec += 14;
      filterReasons.push(
        `Solunum hassasiyeti / sigara / yaş faktörü nedeniyle fiziksel akciğer kısıtınız haksız yere frekansınızı düşürmesin diye +14 sn Vagus toleransı eklendi (Dengelenmiş BOLT: ${effectiveSec} sn).`
      );
    } else if (lungProfile === 'ATHLETE') {
      effectiveSec = Math.max(12, effectiveSec - 10);
      filterReasons.push(
        `Sporcu / nefes antrenmanı geçmişiniz nedeniyle fiziksel akciğer kapasitenizin ruhsal bilinci yapay olarak yüksek göstermemesi için -10 sn bazal kondisyon düzeltmesi uygulandı.`
      );
    }

    let bioScore: 1 | 2 | 3 | 4 = 1;
    if (effectiveSec < 20) {
      bioScore = 1;
    } else if (effectiveSec < 36) {
      bioScore = 2;
    } else if (effectiveSec < 50) {
      bioScore = 3;
    } else {
      bioScore = selectedNostril === 'SUSHUMNA' ? 4 : 3;
    }

    const nostrilScore = selectedNostril === 'SUSHUMNA' ? 4 : selectedNostril === 'IDA' ? 2.5 : 1.5;
    if (selectedNostril === 'PINGALA' && effectiveSec < 25) {
      bioScore = 1;
      filterReasons.push(
        'Sağ burun kanalınız (Pingala / Sempatik sinir sistemi) baskın ve Vagus nefes eşiğiniz düşük olduğu için sinir sisteminiz 1. Assiah yükünde.'
      );
    }

    const somaticScore = somaticState === 'RELAXED' ? 3.5 : 1.5;
    let bioCeiling: 1 | 2 | 3 | 4 = bioScore;
    if (somaticState === 'TENSE' && bioCeiling > 2) {
      bioCeiling = 2;
      filterReasons.push(
        'Nefes süreniz yüksek olsa da çene, omuz veya mide çukurunuzda somatik beden gerilimi bulunduğu için sinir sisteminizin savunmada olduğu tespit edildi (Maksimum 2. Yetzirah).'
      );
    }

    let shadowScore = 4;
    let shadowCeiling: 1 | 2 | 3 | 4 = 4;
    if (shadowCheck === 'CONTROL') {
      shadowScore = 1;
      shadowCeiling = 1;
      if (psychLevel > 1) {
        filterReasons.push(
          'Kriz sorusunda kontrol/mücadele tepkisi seçildiği için 1. Assiah (Reaktif Madde) haritasının aktif olduğu doğrulandı.'
        );
      }
    } else if (shadowCheck === 'SPIRITUAL_EGO') {
      shadowScore = 2;
      shadowCeiling = 2;
      if (psychLevel >= 3) {
        filterReasons.push(
          'Kriz sorusunda "İlahi adalet/karma onlara dersini verir" (Kabalistik Klipot / Bastırılmış Kırgınlık) şıkkı seçildiği için 2. Yetzirah düzeyi tespit edildi.'
        );
      }
    }

    const weightedRaw =
      psychLevel * 0.25 +
      shadowScore * 0.25 +
      bioScore * 0.25 +
      nostrilScore * 0.15 +
      somaticScore * 0.10;
    const weightedRounded = Math.max(1, Math.min(4, Math.round(weightedRaw))) as 1 | 2 | 3 | 4;

    const verifiedLevelNum = Math.min(weightedRounded, bioCeiling, shadowCeiling) as 1 | 2 | 3 | 4;
    const egoFilterTriggered = verifiedLevelNum < psychLevel || filterReasons.length > 0;

    const levelToWorld: Record<1 | 2 | 3 | 4, WorldKey> = {
      1: 'assiah',
      2: 'yetzirah',
      3: 'beriyah',
      4: 'atzilut',
    };
    const worldLabels: Record<1 | 2 | 3 | 4, string> = {
      1: '1. Âlem: Assiah (Fiziksel Beden & Hayatta Kalma Haritası)',
      2: '2. Âlem: Yetzirah (Duygusal Astral & Ruh Haritası)',
      3: '3. Âlem: Beriyah (Yüksek Gözlemci Zihin / 9. Harmonik Harita)',
      4: '4. Âlem: Atziluth (Güneş Merkezli Kudret & Birlik Haritası)',
    };

    let recommendedMode: RecommendedGuideMode = 'AUTO';
    let recommendedModeLabel = '⚖️ Haritanın Doğal Modu';
    if (verifiedLevelNum === 1 || (verifiedLevelNum === 2 && (effectiveSec < 26 || somaticState === 'TENSE'))) {
      recommendedMode = 'GROUNDING_SHIELD';
      recommendedModeLabel = '🛡️ 1. Beden & Duygu Dengeleme (Stres / Yorgunluk Kalkanı)';
    } else if (verifiedLevelNum >= 3 && effectiveSec >= 38 && somaticState === 'RELAXED' && shadowCheck === 'SURRENDER') {
      recommendedMode = 'QUANTUM_ASCENSION';
      recommendedModeLabel = '⚡ 2. Üst Bilinç & Sıçrama (3. Zihin / 4. Kudret Haritası)';
    }

    const diagnosisSummary = egoFilterTriggered
      ? `5 Eksenli Kör Kalibrasyon Analizi (Dengelenmiş BOLT Nefes: ${effectiveSec} sn, Swara Nadi, Somatik Beden Tarayıcısı ve Kriz Gölge Testi) sonucunda şu an %100'e yakın doğrulukla ${verifiedLevelNum}. Âlem (${worldLabels[verifiedLevelNum]}) frekansında olduğunuz tespit edildi. ${filterReasons.join(' ')}`
      : `5 Eksenli Kör Kalibrasyon Matrisinin tüm eksenleri (Kondisyon ayarlı Vagus/BOLT nefes eşiğiniz: ${effectiveSec} sn, Swara burun açıklığınız, gevşemiş somatik bedeniniz ve egosuz teslimiyet bilinciniz) birbiriyle tam uyum içinde! Şu an %100'e yakın doğrulukla ${worldLabels[verifiedLevelNum]} frekansını çalıştırıyorsunuz.`;

    const whatNotToDoMap: Record<1 | 2 | 3 | 4, string> = {
      1: 'YAPILMAMASI GEREKENLER (1. ASSİAH UYARISI): Bugün kesinlikle 852 Hz / 963 Hz üst çakra (Alın & Tepe) yüklemesi yapmayın, uzun nefes tutma (Kumbhaka) zorlamalarından ve 4. Kudret (Heliosentrik) soyut sıçrama pratiklerinden uzak durun. Sinir sisteminiz sempatik yükteyken üst çakra zorlaması baş ağrısı, baş dönmesi, uykusuzluk ve anksiyete (Şevirat Ha-Kelim) yaratır. Sadece 396 Hz / 528 Hz, 4-2-8 yavaş nefes verme ve 20+ dk çıplak ayak topraklanma uygulayın.',
      2: 'YAPILMAMASI GEREKENLER (2. YETZİRAH UYARISI): Duygusal dalgalanma devam ederken agresif ateş nefesleri (Kapalabhati / Bhastrika) veya sert 963 Hz Tepe çakrası yüklemesi yapmayın. Önce Kalp (639 Hz) ve Kök/Sakral dengesini kurun.',
      3: 'YAPILMAMASI GEREKENLER (3. BERİYAH UYARISI): Zihniniz 9. Harmonik yüksek gözlemci frekansında açıkken, meditasyon sırasında zihninizi gündelik para/gelecek kaygısına, "bana zarar gelmesin" korkusuna veya şikâyet/kurban bilincine odaklamayın. Dünyevi korku niyetleri açılan 3. Göz (852 Hz) sezgi ve ilham akışını anında kapatır.',
      4: 'YAPILMAMASI GEREKENLER (4. ATZİLUTH UYARISI): Sushumna kanalınız ve yüksek Prana kapasiteniz açıkken "illa benim kafamdaki plan, benim istediğim şekilde olsun" inadı ve kontrol hırsıyla niyet etmeyin. 4. Kudret haritası yalnızca tam teslimiyette çalışır; ayrıca meditasyon sonunda o yüksek enerjiyi gerçek hayatınıza indirmek için en az 15 dk topraklanmayı asla atlamayın.',
    };

    const record: CalibratedConsciousnessRecord = {
      calibratedAt: new Date().toISOString(),
      selectedWorld: selectedWorldReaction,
      verifiedWorld: levelToWorld[verifiedLevelNum],
      verifiedLevelNum,
      verifiedWorldLabel: worldLabels[verifiedLevelNum],
      kumbhakaSeconds,
      effectiveKumbhakaSeconds: effectiveSec,
      nostril: selectedNostril,
      egoFilterTriggered,
      filterReasons,
      recommendedMode,
      recommendedModeLabel,
      diagnosisSummary,
      whatNotToDo: whatNotToDoMap[verifiedLevelNum],
    };

    setCalibrationResult(record);
    try {
      await AsyncStorage.setItem(CALIBRATED_CONSCIOUSNESS_KEY, JSON.stringify(record));
      if (dateStr && timeStr && selectedCityData) {
        const existingRaw = await AsyncStorage.getItem(DAILY_GUIDE_STORAGE_KEY);
        const existing = existingRaw ? JSON.parse(existingRaw) : {};
        const { transitDateStr: _td, transitTimeStr: _tt, ...cleanExisting } = existing;
        await AsyncStorage.setItem(
          DAILY_GUIDE_STORAGE_KEY,
          JSON.stringify({
            ...cleanExisting,
            natalDateStr: dateStr,
            natalTimeStr: timeStr,
            selectedCityData,
            autoLoad: true,
          })
        );
      }
    } catch { }
  };

  // Geocoding city search
  useEffect(() => {
    if (searchQuery.trim().length < 3) {
      setSuggestions([]);
      return;
    }

    const fetchCities = async () => {
      try {
        const query = searchQuery + (country ? `, ${country}` : '');
        const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(query)}`, {
          headers: {
            'User-Agent': '7LayersApp/1.0 (Contact: admin@7layers.com)',
            'Accept-Language': 'tr-TR'
          }
        });
        if (response.ok) {
          const data = await response.json();
          if (data && Array.isArray(data)) {
            const mapped = data.map((item: any) => {
              const parts = item.display_name.split(',').map((s: string) => s.trim());
              const name = item.name || parts[0];
              const countryName = parts[parts.length - 1] || '';
              const admin1 = parts.length > 2 ? parts[1] : '';
              const latNum = parseFloat(item.lat);
              const lonNum = parseFloat(item.lon);
              let tz = 'Europe/Istanbul';
              try {
                tz = tzlookup(latNum, lonNum);
              } catch (e) {
                console.error("tzlookup error:", e);
              }
              return {
                name,
                lat: latNum,
                lon: lonNum,
                tz,
                country: countryName,
                admin1
              };
            });
            setSuggestions(mapped);
          }
        }
      } catch (error) {
        console.error("Geocoding Error:", error);
      }
    };

    const debounceTimer = setTimeout(fetchCities, 500);
    return () => clearTimeout(debounceTimer);
  }, [searchQuery, country]);

  const handleDateChange = (text: string) => {
    let cleaned = text.replace(/\D/g, '');
    let formatted = '';
    if (cleaned.length > 0) formatted = cleaned.substring(0, 4);
    if (cleaned.length > 4) formatted += '-' + cleaned.substring(4, 6);
    if (cleaned.length > 6) formatted += '-' + cleaned.substring(6, 8);
    setDateStr(formatted);
    if (cleaned.length === 8) timeInputRef.current?.focus();
  };

  const handleTimeChange = (text: string) => {
    let cleaned = text.replace(/\D/g, '');
    let formatted = '';
    if (cleaned.length > 0) formatted = cleaned.substring(0, 2);
    if (cleaned.length > 2) formatted += ':' + cleaned.substring(2, 4);
    setTimeStr(formatted);
  };

  const handleCalculate = async () => {
    if (!selectedCityData) {
      Alert.alert("Eksik Bilgi", "Lütfen doğum şehri arayıp seçiniz.");
      return;
    }
    if (!dateStr || !timeStr) {
      Alert.alert("Eksik Bilgi", "Lütfen doğum tarihi ve saatini doldurunuz.");
      return;
    }

    setIsLoading(true);
    setCalibrationResult(null);
    setSelectedWorldReaction(null);
    setShadowCheck(null);
    try {
      const data = await apiFetch('/api/astrology/kabbalah', {
        method: 'POST',
        body: JSON.stringify({
          localDate: dateStr,
          localTime: timeStr,
          cityData: selectedCityData
        })
      });

      if (!data.success) {
        throw new Error(data.error || "Hesaplama hatası");
      }

      const ac = data.data?.kabbalahAnalysis?.activeConsciousness;
      if (!ac) {
        throw new Error("Frekans analizi verisi oluşturulamadı.");
      }

      setActiveConsciousness(ac);
    } catch (error: any) {
      console.error('Frekans Aynası hesaplama hatası:', error);
      Alert.alert("Hata", error.message || 'Frekans aynası oluşturulurken bir hata meydana geldi.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <SacredBackground>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity 
              style={{ position: 'absolute', left: 0, top: 2, padding: 5 }} 
              onPress={() => router.back()}
            >
              <Ionicons name="arrow-back" size={28} color={COLORS.primary} />
            </TouchableOpacity>
            <Text style={styles.title}>Frekans Aynası</Text>
            <Text style={styles.subtitle}>Hangi Haritanızı Çalıştırıyorsunuz?</Text>
          </View>

          {/* Form Card (When no result) */}
          {!activeConsciousness && (
            <View style={styles.formCard}>
              <View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 16}}>
                <Ionicons name="sparkles" size={22} color="#0EA5E9" style={{marginRight: 8}} />
                <Text style={styles.formTitle}>Doğum Bilgilerinizi Girin</Text>
              </View>

              <Text style={styles.formDesc}>
                Canlı gökyüzü transitlerinin haritanıza uyguladığı kozmik sınavı ve tutumunuzun hangi alemi aktive ettiğini görmek için doğum bilgilerinizi girin:
              </Text>

              {/* Country Selection */}
              <Text style={styles.inputLabel}>DOĞUM ÜLKESİ</Text>
              <TouchableOpacity 
                style={styles.inputContainer} 
                onPress={() => setShowCountryModal(true)}
              >
                <Ionicons name="globe-outline" size={20} color={COLORS.primary} style={styles.inputIcon} />
                <Text style={styles.inputText}>{country}</Text>
                <Ionicons name="chevron-down" size={20} color="#9CA3AF" style={{marginLeft: 'auto'}} />
              </TouchableOpacity>

              {/* City Search */}
              <Text style={styles.inputLabel}>DOĞUM ŞEHRİ</Text>
              <View style={styles.inputContainer}>
                <Ionicons name="location-outline" size={20} color={COLORS.primary} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Şehir / İlçe arayın..."
                  placeholderTextColor="#6B7280"
                  value={searchQuery}
                  onChangeText={(txt) => {
                    setSearchQuery(txt);
                    setShowSuggestions(true);
                    if (selectedCityData && selectedCityData.name !== txt) {
                      setSelectedCityData(null);
                    }
                  }}
                  onFocus={() => setShowSuggestions(true)}
                />
              </View>

              {/* City Suggestions Dropdown */}
              {showSuggestions && suggestions.length > 0 && (
                <View style={styles.suggestionsContainer}>
                  {suggestions.map((item, index) => (
                    <TouchableOpacity
                      key={index}
                      style={styles.suggestionItem}
                      onPress={() => {
                        setSelectedCityData(item);
                        setSearchQuery(item.name + (item.admin1 ? `, ${item.admin1}` : ''));
                        setShowSuggestions(false);
                        Keyboard.dismiss();
                      }}
                    >
                      <Ionicons name="location-sharp" size={16} color={COLORS.primary} style={{marginRight: 8}} />
                      <Text style={styles.suggestionText} numberOfLines={1}>
                        {item.name} {item.admin1 ? `(${item.admin1})` : ''} - {item.country}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              {/* Date Input */}
              <Text style={styles.inputLabel}>DOĞUM TARİHİ (YYYY-AA-GG)</Text>
              <View style={styles.inputContainer}>
                <Ionicons name="calendar-outline" size={20} color={COLORS.primary} style={styles.inputIcon} />
                <TextInput
                  ref={dateInputRef}
                  style={styles.input}
                  placeholder="1990-05-15"
                  placeholderTextColor="#6B7280"
                  value={dateStr}
                  onChangeText={handleDateChange}
                  keyboardType="numeric"
                  maxLength={10}
                />
              </View>

              {/* Time Input */}
              <Text style={styles.inputLabel}>DOĞUM SAATİ (SS:DD)</Text>
              <View style={styles.inputContainer}>
                <Ionicons name="time-outline" size={20} color={COLORS.primary} style={styles.inputIcon} />
                <TextInput
                  ref={timeInputRef}
                  style={styles.input}
                  placeholder="14:30"
                  placeholderTextColor="#6B7280"
                  value={timeStr}
                  onChangeText={handleTimeChange}
                  keyboardType="numeric"
                  maxLength={5}
                />
              </View>

              <TouchableOpacity 
                style={[styles.calcButton, (!selectedCityData || !dateStr || !timeStr) && { opacity: 0.6 }]} 
                onPress={handleCalculate}
                disabled={isLoading || !selectedCityData || !dateStr || !timeStr}
              >
                {isLoading ? (
                  <ActivityIndicator color="#000" />
                ) : (
                  <>
                    <Ionicons name="sparkles" size={18} color="#000" style={{marginRight: 8}} />
                    <Text style={styles.calcButtonText}>FREKANSIMI TEŞHİS ET</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          )}

          {/* Results: Active Consciousness & Frequency Mirror */}
          {activeConsciousness && (
            <View style={{marginTop: 8}}>
              {/* Aktif Bilinç Boyutu & Frekans Aynası Kartı */}
              <View style={styles.activeConsciousnessCard}>
                <View style={styles.acHeaderRow}>
                  <View style={styles.acBadge}>
                    <Text style={styles.acBadgeText}>CANLI GÖKYÜZÜ AYNASI</Text>
                  </View>
                </View>
                <View style={{flexDirection: 'row', alignItems: 'center', marginTop: 6, marginBottom: 12}}>
                  <View style={styles.acIconWrap}>
                    <Ionicons name="sparkles" size={20} color="#0EA5E9" />
                  </View>
                  <View style={{flex: 1, marginLeft: 10}}>
                    <Text style={styles.acMainTitle}>Kozmik Sınav & Frekans Aynanız</Text>
                    <Text style={styles.acSubTitle}>Hangi Haritanızı Çalıştırıyorsunuz?</Text>
                  </View>
                </View>

                {/* Sınav Kutusu */}
                <View style={styles.acAdviceBox}>
                  <View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 4}}>
                    <View style={styles.acChallengeBadge}>
                      <Text style={styles.acChallengeBadgeText}>GÜNCEL SINAV</Text>
                    </View>
                    <Text style={styles.acChallengeTitle}>
                      {activeConsciousness.currentTheme || activeConsciousness.title}
                    </Text>
                  </View>
                  <Text style={styles.acChallengeDesc}>
                    {activeConsciousness.cosmicChallenge || activeConsciousness.explanation}
                  </Text>
                  <View style={styles.acTriggerBox}>
                    <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: 'rgba(56, 189, 248, 0.2)'}}>
                      <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
                        <Ionicons name="sparkles" size={14} color="#38BDF8" />
                        <Text style={{fontSize: 12, fontWeight: '700', color: '#38BDF8', letterSpacing: 0.5}}>GÖKSEL REHBERLİK</Text>
                      </View>
                      <View style={{backgroundColor: 'rgba(56, 189, 248, 0.15)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 10, borderWidth: 1, borderColor: 'rgba(56, 189, 248, 0.25)'}}>
                        <Text style={{fontSize: 9, color: '#38BDF8', fontWeight: '600'}}>Aktif Transit</Text>
                      </View>
                    </View>
                    <Text style={styles.acTriggerText}>
                      {activeConsciousness.transitSummary || activeConsciousness.reason}
                    </Text>
                  </View>
                </View>

                {/* Frekans Aynası 4 Alem (Sadece Kör Test Tamamlandıktan Sonra Açılır) */}
                {activeConsciousness.spectrum && calibrationResult && (
                  <View style={styles.acSpectrumContainer}>
                    <Text style={styles.acSpectrumHeading}>🪞 4 Âlem Frekans Aynası &amp; Tespit Edilen Haritanız</Text>
                    <Text style={styles.acSpectrumSub}>
                      Kör kalibrasyon testinizin sonucuna göre şu an aktif olarak çalıştırdığınız harita 🎯 AKTİF HARİTANIZ rozetiyle işaretlenmiştir; diğer 3 âlem ise aynı sınavın diğer bilinç katmanlarındaki karşılığını gösterir:
                    </Text>

                    {/* 1. Assiah */}
                    <View
                      style={[
                        styles.acSpectrumCard,
                        {
                          borderColor: calibrationResult?.verifiedWorld === 'assiah' ? '#EF4444' : 'rgba(239, 68, 68, 0.4)',
                          borderWidth: calibrationResult?.verifiedWorld === 'assiah' ? 2 : 1,
                          backgroundColor: calibrationResult?.verifiedWorld === 'assiah' ? 'rgba(239, 68, 68, 0.22)' : 'rgba(239, 68, 68, 0.08)',
                        },
                      ]}
                    >
                      <View style={styles.acCardHeaderRow}>
                        <Text style={[styles.acCardTitle, { color: '#EF4444' }]}>1. Assiah (Madde)</Text>
                        <Text
                          style={[
                            styles.acLevelTag,
                            {
                              color: calibrationResult?.verifiedWorld === 'assiah' ? '#000' : '#F87171',
                              backgroundColor: calibrationResult?.verifiedWorld === 'assiah' ? '#EF4444' : 'rgba(239, 68, 68, 0.2)',
                            },
                          ]}
                        >
                          {calibrationResult?.verifiedWorld === 'assiah' ? '🎯 AKTİF HARİTANIZ' : 'REAKTİF DÜZEY'}
                        </Text>
                      </View>
                      <Text style={styles.acLevelHeading}>{activeConsciousness.spectrum.assiah.title}</Text>
                      <Text style={styles.acReactionText}>{activeConsciousness.spectrum.assiah.reaction}</Text>
                      <View style={[styles.acDiagnosisBox, { borderColor: 'rgba(239, 68, 68, 0.2)' }]}>
                        <Text style={styles.acDiagnosisText}>
                          <Text style={{fontWeight: 'bold', color: '#EF4444'}}>Teşhis: </Text>
                          {activeConsciousness.spectrum.assiah.diagnosis}
                        </Text>
                      </View>
                    </View>

                    {/* 2. Yetzirah */}
                    <View
                      style={[
                        styles.acSpectrumCard,
                        {
                          borderColor: calibrationResult?.verifiedWorld === 'yetzirah' ? '#38BDF8' : 'rgba(14, 165, 233, 0.4)',
                          borderWidth: calibrationResult?.verifiedWorld === 'yetzirah' ? 2 : 1,
                          backgroundColor: calibrationResult?.verifiedWorld === 'yetzirah' ? 'rgba(14, 165, 233, 0.22)' : 'rgba(14, 165, 233, 0.08)',
                        },
                      ]}
                    >
                      <View style={styles.acCardHeaderRow}>
                        <Text style={[styles.acCardTitle, { color: '#0EA5E9' }]}>2. Yetzirah (Duygu)</Text>
                        <Text
                          style={[
                            styles.acLevelTag,
                            {
                              color: calibrationResult?.verifiedWorld === 'yetzirah' ? '#000' : '#38BDF8',
                              backgroundColor: calibrationResult?.verifiedWorld === 'yetzirah' ? '#38BDF8' : 'rgba(14, 165, 233, 0.2)',
                            },
                          ]}
                        >
                          {calibrationResult?.verifiedWorld === 'yetzirah' ? '🎯 AKTİF HARİTANIZ' : 'DUYGUSAL ŞİFA'}
                        </Text>
                      </View>
                      <Text style={styles.acLevelHeading}>{activeConsciousness.spectrum.yetzirah.title}</Text>
                      <Text style={styles.acReactionText}>{activeConsciousness.spectrum.yetzirah.reaction}</Text>
                      <View style={[styles.acDiagnosisBox, { borderColor: 'rgba(14, 165, 233, 0.2)' }]}>
                        <Text style={styles.acDiagnosisText}>
                          <Text style={{fontWeight: 'bold', color: '#0EA5E9'}}>Teşhis: </Text>
                          {activeConsciousness.spectrum.yetzirah.diagnosis}
                        </Text>
                      </View>
                    </View>

                    {/* 3. Beriyah */}
                    <View
                      style={[
                        styles.acSpectrumCard,
                        {
                          borderColor: calibrationResult?.verifiedWorld === 'beriyah' ? '#FBBF24' : 'rgba(245, 158, 11, 0.4)',
                          borderWidth: calibrationResult?.verifiedWorld === 'beriyah' ? 2 : 1,
                          backgroundColor: calibrationResult?.verifiedWorld === 'beriyah' ? 'rgba(245, 158, 11, 0.22)' : 'rgba(245, 158, 11, 0.08)',
                        },
                      ]}
                    >
                      <View style={styles.acCardHeaderRow}>
                        <Text style={[styles.acCardTitle, { color: '#F59E0B' }]}>3. Beriyah (Zihin)</Text>
                        <Text
                          style={[
                            styles.acLevelTag,
                            {
                              color: calibrationResult?.verifiedWorld === 'beriyah' ? '#000' : '#FBBF24',
                              backgroundColor: calibrationResult?.verifiedWorld === 'beriyah' ? '#FBBF24' : 'rgba(245, 158, 11, 0.2)',
                            },
                          ]}
                        >
                          {calibrationResult?.verifiedWorld === 'beriyah' ? '🎯 AKTİF HARİTANIZ' : 'BİLGE İRADE'}
                        </Text>
                      </View>
                      <Text style={styles.acLevelHeading}>{activeConsciousness.spectrum.beriyah.title}</Text>
                      <Text style={styles.acReactionText}>{activeConsciousness.spectrum.beriyah.reaction}</Text>
                      <View style={[styles.acDiagnosisBox, { borderColor: 'rgba(245, 158, 11, 0.2)' }]}>
                        <Text style={styles.acDiagnosisText}>
                          <Text style={{fontWeight: 'bold', color: '#F59E0B'}}>Teşhis: </Text>
                          {activeConsciousness.spectrum.beriyah.diagnosis}
                        </Text>
                      </View>
                    </View>

                    {/* 4. Atzilut */}
                    <View
                      style={[
                        styles.acSpectrumCard,
                        {
                          borderColor: calibrationResult?.verifiedWorld === 'atzilut' ? '#C084FC' : 'rgba(168, 85, 247, 0.4)',
                          borderWidth: calibrationResult?.verifiedWorld === 'atzilut' ? 2 : 1,
                          backgroundColor: calibrationResult?.verifiedWorld === 'atzilut' ? 'rgba(168, 85, 247, 0.22)' : 'rgba(168, 85, 247, 0.08)',
                        },
                      ]}
                    >
                      <View style={styles.acCardHeaderRow}>
                        <Text style={[styles.acCardTitle, { color: '#A855F7' }]}>4. Atzilut (Kudret)</Text>
                        <Text
                          style={[
                            styles.acLevelTag,
                            {
                              color: calibrationResult?.verifiedWorld === 'atzilut' ? '#000' : '#C084FC',
                              backgroundColor: calibrationResult?.verifiedWorld === 'atzilut' ? '#C084FC' : 'rgba(168, 85, 247, 0.2)',
                            },
                          ]}
                        >
                          {calibrationResult?.verifiedWorld === 'atzilut' ? '🎯 AKTİF HARİTANIZ' : 'KOZMİK BİRLİK'}
                        </Text>
                      </View>
                      <Text style={styles.acLevelHeading}>{activeConsciousness.spectrum.atzilut.title}</Text>
                      <Text style={styles.acReactionText}>{activeConsciousness.spectrum.atzilut.reaction}</Text>
                      <View style={[styles.acDiagnosisBox, { borderColor: 'rgba(168, 85, 247, 0.2)' }]}>
                        <Text style={styles.acDiagnosisText}>
                          <Text style={{fontWeight: 'bold', color: '#A855F7'}}>Teşhis: </Text>
                          {activeConsciousness.spectrum.atzilut.diagnosis}
                        </Text>
                      </View>
                    </View>
                  </View>
                )}

                {/* KÖR BİLİNÇ & SİNİR SİSTEMİ KALİBRASYON TESTİ (%100'E YAKIN 5 EKSENLİ ÇAPRAZ DOĞRULAMA) */}
                <View style={{ backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: 'rgba(212,175,55,0.4)', marginTop: 8 }}>
                  <Text style={{ fontSize: 10, fontWeight: '900', color: '#D4AF37', marginBottom: 2 }}>
                    🧪 %100&apos;E YAKIN ÇAPRAZ DOĞRULAMALI KÖR BİLİNÇ KALİBRASYON TESTİ
                  </Text>
                  <Text style={{ fontSize: 14, fontWeight: '900', color: '#FFF', marginBottom: 4 }}>
                    Şu An Gerçekte Hangi Haritanızı Çalıştırdığınızı Ölçün
                  </Text>
                  <Text style={{ fontSize: 11.5, color: '#D1D5DB', lineHeight: 16, marginBottom: 10 }}>
                    Önyargısız (kör) ölçüm için aşağıdaki şıklarda hangi cevabın hangi haritaya ait olduğu gizlenmiştir. 5 bağımsız ekseni yanıtlayın; sistem gerçek aktif haritanızı hesaplasın:
                  </Text>

                  {/* 1. Eksen: Kör İçsel Tepki Seçimi (Kitabi Metinlerden Bağımsız Doğal İç Ses Cümleleri) */}
                  {activeConsciousness.spectrum && (
                    <View style={{ marginBottom: 12 }}>
                      <Text style={{ fontSize: 11, fontWeight: '800', color: '#38BDF8', marginBottom: 6 }}>
                        1. Eksen: Yukarıdaki Göksel Sınav Karşısında Şu An İçinizden Geçen En Dürüst İç Ses Hangisi? (Kör Seçim)
                      </Text>
                      <View style={{ gap: 6 }}>
                        {[
                          {
                            key: 'beriyah' as WorldKey,
                            code: 'Seçenek A',
                            text: '"Yaşadığım bu sürecin zorlayıcı yanlarını görüyorum ama \'Neden başıma geldi?\' diye dövünmek yerine \'Bu olay bana hangi alışkanlığımı değiştirmemi veya neyi fark etmemi öğretiyor?\' diye sakin bir gözle bakabiliyorum."',
                          },
                          {
                            key: 'assiah' as WorldKey,
                            code: 'Seçenek B',
                            text: '"Zihnim sürekli bu konuyu nasıl çözeceğimle, olası aksiliklerle veya karşı tarafın hatasıyla meşgul; bir an önce somut bir müdahale yapıp kontrolü elime almazsam işler sarpa saracakmış gibi hissediyorum."',
                          },
                          {
                            key: 'atzilut' as WorldKey,
                            code: 'Seçenek C',
                            text: '"Bu konuda üzerime düşeni yaptım ve artık sonucun nasıl olacağına dair hiçbir endişem ya da inadım kalmadı; her şeyin tam olması gerektiği gibi aktığını biliyorum ve içimde derin bir sessizlik var."',
                          },
                          {
                            key: 'yetzirah' as WorldKey,
                            code: 'Seçenek D',
                            text: '"Dışarıdan güçlü durmaya çalışsam da bu gündem duygusal olarak beni yoruyor; aslında en çok anlaşılmaya, içimdeki kırgınlığın yatışmasına ve kendimi güvende hissetmeye ihtiyacım olduğunu fark ediyorum."',
                          },
                        ].map((opt) => (
                          <TouchableOpacity
                            key={opt.key}
                            onPress={() => setSelectedWorldReaction(opt.key)}
                            style={{
                              padding: 10,
                              borderRadius: 10,
                              borderWidth: 1,
                              borderColor: selectedWorldReaction === opt.key ? '#38BDF8' : 'rgba(255,255,255,0.12)',
                              backgroundColor: selectedWorldReaction === opt.key ? 'rgba(14,165,233,0.22)' : 'rgba(255,255,255,0.05)',
                            }}
                          >
                            <Text style={{ fontSize: 11, fontWeight: '900', color: '#38BDF8', marginBottom: 2 }}>
                              {opt.code} {selectedWorldReaction === opt.key ? '• ✓ SEÇİLDİ' : ''}
                            </Text>
                            <Text style={{ fontSize: 11, color: '#E5E7EB', lineHeight: 15 }}>{opt.text}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>
                  )}

                  {/* 2. Eksen: Swara Nadi */}
                  <Text style={{ fontSize: 11, fontWeight: '800', color: '#FDE68A', marginBottom: 6 }}>
                    2. Eksen: Şu An Hangi Burun Deliğiniz Daha Açık?
                  </Text>
                  <View style={{ gap: 6, marginBottom: 12 }}>
                    {[
                      { key: 'PINGALA' as NostrilKey, title: '🔥 Sağ Burun Daha Açık (Pingala)', sub: 'Sempatik Sinir Sistemi' },
                      { key: 'IDA' as NostrilKey, title: '🌙 Sol Burun Daha Açık (İda)', sub: 'Parasempatik Sistem' },
                      { key: 'SUSHUMNA' as NostrilKey, title: '⚖️ İkisi Eşit ve Dengeli (Sushumna)', sub: 'Merkez Kanal' },
                    ].map((nOpt) => (
                      <TouchableOpacity
                        key={nOpt.key}
                        onPress={() => setSelectedNostril(nOpt.key)}
                        style={{
                          padding: 10,
                          borderRadius: 10,
                          borderWidth: 1,
                          borderColor: selectedNostril === nOpt.key ? '#D4AF37' : 'rgba(255,255,255,0.12)',
                          backgroundColor: selectedNostril === nOpt.key ? 'rgba(212,175,55,0.2)' : 'rgba(255,255,255,0.05)',
                        }}
                      >
                        <Text style={{ fontSize: 12, fontWeight: '800', color: '#FFF' }}>{nOpt.title}</Text>
                        <Text style={{ fontSize: 10.5, color: '#9CA3AF', marginTop: 2 }}>{nOpt.sub}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  {/* 3. Eksen: Kumbhaka Kronometresi (Etiketsiz Saniye) */}
                  <Text style={{ fontSize: 11, fontWeight: '800', color: '#38BDF8', marginBottom: 4 }}>
                    3. Eksen: Prana / Kumbhaka (Zorlanmadan Nefes Tutma) Sürenizi Ölçün
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                    <TouchableOpacity
                      onPress={handleToggleKumbhakaTimer}
                      style={{
                        flex: 1,
                        backgroundColor: isTimerRunning ? '#EF4444' : '#38BDF8',
                        paddingVertical: 10,
                        paddingHorizontal: 12,
                        borderRadius: 10,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                      }}
                    >
                      <Ionicons name={isTimerRunning ? 'stop' : 'play'} size={14} color={isTimerRunning ? '#FFF' : '#000'} />
                      <Text style={{ fontSize: 12, fontWeight: '900', color: isTimerRunning ? '#FFF' : '#000' }}>
                        {isTimerRunning ? `Durdur (${timerElapsed} sn)` : 'Nefes Kronometresini Başlat'}
                      </Text>
                    </TouchableOpacity>
                    <View style={{ backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)', alignItems: 'center' }}>
                      <Text style={{ fontSize: 9, color: '#9CA3AF' }}>Ölçülen</Text>
                      <Text style={{ fontSize: 13, fontWeight: '900', color: '#FFF' }}>{kumbhakaSeconds} sn</Text>
                    </View>
                  </View>

                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                    {[
                      { sec: 15, label: '20 sn Altı' },
                      { sec: 26, label: '20 - 35 sn' },
                      { sec: 43, label: '36 - 49 sn' },
                      { sec: 56, label: '50+ sn' },
                    ].map((bOpt) => (
                      <TouchableOpacity
                        key={bOpt.sec}
                        onPress={() => {
                          setIsTimerRunning(false);
                          setKumbhakaSeconds(bOpt.sec);
                        }}
                        style={{
                          paddingHorizontal: 9,
                          paddingVertical: 6,
                          borderRadius: 8,
                          borderWidth: 1,
                          borderColor: Math.abs(kumbhakaSeconds - bOpt.sec) <= 5 ? '#38BDF8' : 'rgba(255,255,255,0.12)',
                          backgroundColor: Math.abs(kumbhakaSeconds - bOpt.sec) <= 5 ? 'rgba(56,189,248,0.2)' : 'rgba(255,255,255,0.05)',
                        }}
                      >
                        <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#FFF' }}>{bOpt.label}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  {/* 4A: Fiziksel Akciğer & Kondisyon Bazal Filtresi */}
                  <Text style={{ fontSize: 11, fontWeight: '800', color: '#34D399', marginBottom: 6 }}>
                    4A. Fiziksel Akciğer &amp; Kondisyon Durumunuz
                  </Text>
                  <View style={{ gap: 6, marginBottom: 12 }}>
                    {[
                      { key: 'STANDARD' as LungProfileKey, title: '⚖️ Standart Akciğer Kapasitesi', sub: 'Standart Vagus / BOLT eşikleri uygulanır' },
                      { key: 'SENSITIVE' as LungProfileKey, title: '🫁 Solunum Hassasiyeti / Sigara / Astım / 55+ Yaş', sub: 'Fiziksel kısıt nedeniyle adalet toleransı eklenir' },
                      { key: 'ATHLETE' as LungProfileKey, title: '🏊 Sporcu / Yüzücü / Nefes Antrenmanlı', sub: 'Fiziksel kondisyon farkı dengelenir' },
                    ].map((lp) => (
                      <TouchableOpacity
                        key={lp.key}
                        onPress={() => setLungProfile(lp.key)}
                        style={{
                          padding: 9,
                          borderRadius: 10,
                          borderWidth: 1,
                          borderColor: lungProfile === lp.key ? '#34D399' : 'rgba(255,255,255,0.12)',
                          backgroundColor: lungProfile === lp.key ? 'rgba(16,185,129,0.2)' : 'rgba(255,255,255,0.05)',
                        }}
                      >
                        <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#FFF' }}>{lp.title}</Text>
                        <Text style={{ fontSize: 10, color: '#9CA3AF', marginTop: 1 }}>{lp.sub}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  {/* 4B: Kurtarma Nefesi & Somatik Beden Zırhı */}
                  <Text style={{ fontSize: 11, fontWeight: '800', color: '#FBBF24', marginBottom: 6 }}>
                    4B. Nefes Sonu &amp; Beden Kasları Kontrolü
                  </Text>
                  <View style={{ gap: 6, marginBottom: 12 }}>
                    <TouchableOpacity
                      onPress={() => setBreathRecovery(breathRecovery === 'CALM' ? 'GASPED' : 'CALM')}
                      style={{
                        padding: 9,
                        borderRadius: 10,
                        borderWidth: 1,
                        borderColor: breathRecovery === 'CALM' ? '#38BDF8' : '#F87171',
                        backgroundColor: breathRecovery === 'CALM' ? 'rgba(14,165,233,0.15)' : 'rgba(239,68,68,0.2)',
                      }}
                    >
                      <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#FFF' }}>
                        {breathRecovery === 'CALM'
                          ? '✓ Nefesi Bırakınca Sessiz ve Normal Nefes Aldım (Zorlamadım)'
                          : '⚠️ Nefesi Bırakınca Derin "Oh" Çektim / Son Saniyeleri Zorla Tuttum'}
                      </Text>
                      <Text style={{ fontSize: 10, color: '#D1D5DB', marginTop: 2 }}>
                        Değiştirmek için dokunun
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => setSomaticState(somaticState === 'RELAXED' ? 'TENSE' : 'RELAXED')}
                      style={{
                        padding: 9,
                        borderRadius: 10,
                        borderWidth: 1,
                        borderColor: somaticState === 'RELAXED' ? '#34D399' : '#FBBF24',
                        backgroundColor: somaticState === 'RELAXED' ? 'rgba(16,185,129,0.15)' : 'rgba(245,158,11,0.2)',
                      }}
                    >
                      <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#FFF' }}>
                        {somaticState === 'RELAXED'
                          ? '✓ Çenem, Omuzlarım ve Mide Çukurum Tamamen Gevşek'
                          : '⚠️ Dişlerimde/Çenemde, Omuzlarımda veya Midemde Hafif Sıkılık Var'}
                      </Text>
                      <Text style={{ fontSize: 10, color: '#D1D5DB', marginTop: 2 }}>
                        Değiştirmek için dokunun
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* 5. Eksen: Kör Kriz Sorusu (Etiketsiz) */}
                  <Text style={{ fontSize: 11, fontWeight: '800', color: '#C084FC', marginBottom: 4 }}>
                    5. Eksen: Bu Konu Hiç Sizin İstediğiniz Gibi Çözülmezse İçinizden Geçen En Dürüst İlk His Hangisi Olur? (Kör Seçim)
                  </Text>
                  <View style={{ gap: 6, marginBottom: 12 }}>
                    {[
                      {
                        key: 'SPIRITUAL_EGO' as ShadowCheckKey,
                        code: '1. Yanıt',
                        desc: '"Ben zaten elimden geleni yaptım ve onlardan daha olgunum; ilahi adalet veya karma yakında herkese hak ettiği dersi verir diye düşünürüm."',
                      },
                      {
                        key: 'CONTROL' as ShadowCheckKey,
                        code: '2. Yanıt',
                        desc: '"Haksızlığa veya işlerin sarpa sarmasına kolay kolay razı olamam; içimde stres/öfke uyanır ve sonucu değiştirmek için sonuna kadar zorlarım."',
                      },
                      {
                        key: 'SURRENDER' as ShadowCheckKey,
                        code: '3. Yanıt',
                        desc: '"Kimsenin ders almasını beklemem; kendi planımın bozulmasında bile şu an göremediğim daha yüksek bir hayır olduğunu kabul edip iç huzurumu korurum."',
                      },
                    ].map((sOpt) => (
                      <TouchableOpacity
                        key={sOpt.key}
                        onPress={() => setShadowCheck(sOpt.key)}
                        style={{
                          padding: 10,
                          borderRadius: 10,
                          borderWidth: 1,
                          borderColor: shadowCheck === sOpt.key ? '#C084FC' : 'rgba(255,255,255,0.12)',
                          backgroundColor: shadowCheck === sOpt.key ? 'rgba(168,85,247,0.22)' : 'rgba(255,255,255,0.05)',
                        }}
                      >
                        <Text style={{ fontSize: 11, fontWeight: '900', color: '#C084FC', marginBottom: 2 }}>
                          {sOpt.code} {shadowCheck === sOpt.key ? '• ✓ SEÇİLDİ' : ''}
                        </Text>
                        <Text style={{ fontSize: 10.5, color: '#E5E7EB', lineHeight: 14.5 }}>{sOpt.desc}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <TouchableOpacity
                    onPress={() => void computeAndSaveCalibration()}
                    style={{
                      backgroundColor: '#D4AF37',
                      borderRadius: 12,
                      paddingVertical: 12,
                      paddingHorizontal: 14,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                    }}
                  >
                    <Ionicons name="pulse" size={16} color="#000" />
                    <Text style={{ fontSize: 12, fontWeight: '900', color: '#000', textAlign: 'center' }}>
                      5 EKSENLİ KÖR KALİBRASYON İLE AKTİF HARİTAMI HESAPLA
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* 3. ADIM KALİBRASYON SONUÇ KARTI */}
                {calibrationResult && (
                  <View style={{ backgroundColor: 'rgba(6, 78, 59, 0.35)', borderRadius: 14, padding: 14, borderWidth: 1.5, borderColor: '#34D399', marginTop: 12 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, flexWrap: 'wrap', gap: 4 }}>
                      <Text style={{ fontSize: 10, fontWeight: '900', color: '#6EE7B7' }}>
                        ✓ FREKANS AYNASI KALİBRASYON MÜHRÜ AKTİF
                      </Text>
                      <View style={{ backgroundColor: calibrationResult.egoFilterTriggered ? 'rgba(245,158,11,0.25)' : 'rgba(16,185,129,0.25)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 }}>
                        <Text style={{ fontSize: 9.5, fontWeight: '900', color: calibrationResult.egoFilterTriggered ? '#FDE68A' : '#A7F3D0' }}>
                          {calibrationResult.egoFilterTriggered ? '🛡️ Çapraz Biyolojik & Gölge Koruması' : '✓ %100\'e Yakın Çok Eksenli Uyum'}
                        </Text>
                      </View>
                    </View>

                    <Text style={{ fontSize: 13.5, fontWeight: '900', color: '#FFF', marginBottom: 6 }}>
                      Doğrulanmış Seviyeniz: {calibrationResult.verifiedWorldLabel}
                    </Text>
                    <Text style={{ fontSize: 11.5, color: '#E5E7EB', lineHeight: 17, marginBottom: 10 }}>
                      {calibrationResult.diagnosisSummary}
                    </Text>

                    <View style={{ backgroundColor: 'rgba(127, 29, 29, 0.45)', borderRadius: 10, padding: 10, borderWidth: 1, borderColor: 'rgba(248, 113, 113, 0.4)', marginBottom: 10 }}>
                      <Text style={{ fontSize: 11, color: '#FECACA', lineHeight: 16 }}>
                        ⚠️ {calibrationResult.whatNotToDo}
                      </Text>
                    </View>

                    <Text style={{ fontSize: 11, color: '#FDE68A', fontWeight: '800', marginBottom: 10 }}>
                      Önerilen Reçete Modu: {calibrationResult.recommendedModeLabel}
                    </Text>

                    <TouchableOpacity
                      onPress={() => router.push('/(dashboard)/kisisel-analizler/gunluk-rehber' as any)}
                      style={{
                        backgroundColor: '#34D399',
                        borderRadius: 12,
                        paddingVertical: 12,
                        paddingHorizontal: 14,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                      }}
                    >
                      <Ionicons name="leaf" size={16} color="#000" />
                      <Text style={{ fontSize: 12, fontWeight: '900', color: '#000' }}>
                        🧘 Bu Bilinç Seviyesiyle Günlük Meditasyon Rehberini Aç
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}

                <Text style={styles.acFootnote}>
                  ⚠️ Ezoterik İlke: Bir kriz anındaki bilinçli tutumunuz ve sinir sisteminizin Prana kapasitesi o an hangi haritanızı çalıştırdığınızı belirler. Kalibrasyon sonucunuz Günlük Meditasyon Rehberi ile otomatik senkronize edilir.
                </Text>
              </View>

              {/* Action Buttons */}
              <View style={{gap: 10, marginTop: 16}}>
                <TouchableOpacity
                  style={[styles.kabbalahNavBtn, { borderColor: 'rgba(52, 211, 153, 0.4)', backgroundColor: 'rgba(16, 185, 129, 0.12)' }]}
                  onPress={() => router.push('/(dashboard)/kisisel-analizler/gunluk-rehber' as any)}
                >
                  <View style={{flexDirection: 'row', alignItems: 'center', flex: 1}}>
                    <Ionicons name="leaf" size={18} color="#34D399" style={{marginRight: 10}} />
                    <View style={{ flex: 1 }}>
                      <Text style={{color: '#FFF', fontWeight: 'bold', fontSize: 13}}>Günlük Meditasyon Rehberi</Text>
                      <Text style={{color: '#9CA3AF', fontSize: 11}}>Ölçülen bilinç seviyenize göre 8 sütunlu günlük çakra, nefes ve saat reçeteniz</Text>
                    </View>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color="#34D399" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.kabbalahNavBtn}
                  onPress={() => router.push('/(dashboard)/kisisel-analizler/kabalistik-4-alem' as any)}
                >
                  <View style={{flexDirection: 'row', alignItems: 'center', flex: 1}}>
                    <Ionicons name="moon" size={18} color="#D4AF37" style={{marginRight: 10}} />
                    <View>
                      <Text style={{color: '#FFF', fontWeight: 'bold', fontSize: 13}}>Kabalistik 4 Alem Haritanız</Text>
                      <Text style={{color: '#9CA3AF', fontSize: 11}}>Tropikal, Drakonik, Harmonik ve Helyosentrik haritalarınız</Text>
                    </View>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color="#D4AF37" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.reCalcBtn}
                  onPress={() => setActiveConsciousness(null)}
                >
                  <Ionicons name="refresh" size={16} color="#FFF" style={{marginRight: 6}} />
                  <Text style={{color: '#FFF', fontWeight: '600', fontSize: 13}}>Bilgileri Değiştir / Yeniden Sorgula</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

        </ScrollView>

        {/* Country Modal */}
        <Modal visible={showCountryModal} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Ülke Seçin</Text>
                <TouchableOpacity onPress={() => setShowCountryModal(false)}>
                  <Ionicons name="close" size={24} color="#333" />
                </TouchableOpacity>
              </View>
              <ScrollView>
                {AVAILABLE_COUNTRIES.map((item, idx) => (
                  <TouchableOpacity 
                    key={idx} 
                    style={styles.modalOption}
                    onPress={() => {
                      setCountry(item);
                      setShowCountryModal(false);
                      setSearchQuery('');
                      setSelectedCityData(null);
                    }}
                  >
                    <Text style={styles.modalOptionText}>{item}</Text>
                    {country === item && <Ionicons name="checkmark" size={20} color={COLORS.primary} />}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>
        </Modal>

      </SacredBackground>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    padding: 20,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 60,
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
    position: 'relative',
    width: '100%',
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFF',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    color: '#0EA5E9',
    marginTop: 4,
    textAlign: 'center',
  },
  formCard: {
    backgroundColor: 'rgba(20, 20, 25, 0.85)',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(14, 165, 233, 0.25)',
  },
  formTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFF',
  },
  formDesc: {
    fontSize: 12,
    color: '#9CA3AF',
    lineHeight: 18,
    marginBottom: 16,
  },
  inputLabel: {
    color: '#9CA3AF',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 12,
    height: 48,
    marginBottom: 14,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    color: '#FFF',
    fontSize: 14,
  },
  inputText: {
    color: '#FFF',
    fontSize: 14,
  },
  suggestionsContainer: {
    backgroundColor: 'rgba(15, 23, 42, 0.98)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.primary,
    marginTop: -10,
    marginBottom: 14,
    maxHeight: 180,
    overflow: 'hidden',
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  suggestionText: {
    color: '#FFF',
    fontSize: 13,
    flex: 1,
  },
  calcButton: {
    backgroundColor: '#0EA5E9',
    borderRadius: 14,
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  calcButtonText: {
    color: '#000',
    fontSize: 14,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  activeConsciousnessCard: {
    backgroundColor: 'rgba(14, 165, 233, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(14, 165, 233, 0.3)',
    borderRadius: 16,
    padding: 16,
    marginVertical: 8,
  },
  acHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  acBadge: {
    backgroundColor: 'rgba(14, 165, 233, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(14, 165, 233, 0.3)',
  },
  acBadgeText: {
    color: '#0EA5E9',
    fontSize: 10,
    fontWeight: 'bold',
  },
  acIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(14, 165, 233, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  acMainTitle: {
    color: '#0EA5E9',
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  acSubTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  acAdviceBox: {
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  acChallengeBadge: {
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginRight: 8,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
  },
  acChallengeBadgeText: {
    color: '#F59E0B',
    fontSize: 9,
    fontWeight: 'bold',
  },
  acChallengeTitle: {
    color: '#0EA5E9',
    fontSize: 14,
    fontWeight: 'bold',
    flex: 1,
  },
  acChallengeDesc: {
    color: '#E5E7EB',
    fontSize: 13,
    lineHeight: 18,
    marginTop: 6,
    marginBottom: 8,
  },
  acTriggerBox: {
    backgroundColor: 'rgba(14, 165, 233, 0.1)',
    borderRadius: 8,
    padding: 8,
    borderWidth: 1,
    borderColor: 'rgba(14, 165, 233, 0.2)',
  },
  acTriggerText: {
    color: '#BAE6FD',
    fontSize: 11,
    lineHeight: 16,
  },
  acSpectrumContainer: {
    marginTop: 14,
  },
  acSpectrumHeading: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 3,
  },
  acSpectrumSub: {
    color: '#9CA3AF',
    fontSize: 11,
    lineHeight: 15,
    marginBottom: 10,
  },
  acSpectrumCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    marginBottom: 10,
  },
  acCardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  acCardTitle: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  acLevelTag: {
    fontSize: 9,
    fontWeight: 'bold',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  acLevelHeading: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  acReactionText: {
    color: '#D1D5DB',
    fontSize: 12,
    lineHeight: 17,
    marginBottom: 8,
  },
  acDiagnosisBox: {
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    borderRadius: 8,
    borderWidth: 1,
    padding: 8,
  },
  acDiagnosisText: {
    color: '#E5E7EB',
    fontSize: 11,
    lineHeight: 16,
  },
  acFootnote: {
    color: '#9CA3AF',
    fontSize: 10,
    lineHeight: 15,
    marginTop: 8,
    fontStyle: 'italic',
  },
  kabbalahNavBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(212, 175, 55, 0.1)',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.3)',
  },
  reCalcBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  modalOverlay: { 
    flex: 1, 
    backgroundColor: 'rgba(0,0,0,0.6)', 
    justifyContent: 'flex-end' 
  },
  modalContent: { 
    backgroundColor: '#FFF', 
    borderTopLeftRadius: 20, 
    borderTopRightRadius: 20, 
    height: '50%', 
    padding: 20 
  },
  modalHeader: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    marginBottom: 20 
  },
  modalTitle: { 
    fontSize: 18, 
    fontWeight: 'bold', 
    color: '#333' 
  },
  modalOption: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    paddingVertical: 15, 
    borderBottomWidth: 1, 
    borderBottomColor: '#EEE' 
  },
  modalOptionText: { 
    fontSize: 16, 
    color: '#333' 
  }
});
