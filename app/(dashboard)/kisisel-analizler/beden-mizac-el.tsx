import SacredBackground from '@/components/SacredBackground';
import WebLockedAnalysisCard from '@/components/WebLockedAnalysisCard';
import InteractivePalmSvgAtlas from '@/components/InteractivePalmSvgAtlas';
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { apiFetch } from '@/src/core/config';
import { ASTRO_CITIES } from '@/src/features/astrology/api/astrologyClient';
import { useAnalysisAccess } from '@/src/hooks/useAnalysisAccess';
import { useProgress } from '@/src/context/ProgressContext';
import { useBirthProfile } from '@/src/hooks/useBirthProfile';
import { COLORS } from '@/src/theme';

const BODY_FRAMES = [
  { id: 'broad_balanced', label: 'Dengeli & Esnek' },
  { id: 'muscular_warm', label: 'Çevik & Kaslı' },
  { id: 'soft_cool', label: 'Yumuşak & Sakin' },
  { id: 'lean_dry', label: 'İnce & Kuru' },
];

const THERMALS = [
  { id: 'hot_moist', label: 'Sıcak & Nemli' },
  { id: 'hot_dry', label: 'Sıcak & Kuru' },
  { id: 'cold_moist', label: 'Soğuk & Nemli' },
  { id: 'cold_dry', label: 'Soğuk & Kuru' },
];

const RHYTHMS = [
  { id: 'steady_warm_social', label: 'Sosyal & Dengeli Uyku' },
  { id: 'fast_sharp_light', label: 'Hızlı İrade & Kısa Uyku' },
  { id: 'slow_deep_calm', label: 'Derin Uyku & Sükûnet' },
  { id: 'irregular_analytical_light', label: 'Analitik & Hafif Uyku' },
];

const PALM_SHAPES = [
  { id: 'fire_hand', label: 'Ateş Eli' },
  { id: 'earth_hand', label: 'Toprak Eli' },
  { id: 'air_hand', label: 'Hava Eli' },
  { id: 'water_hand', label: 'Su Eli' },
];

const MOUNTS = [
  { id: 'jupiter', label: '♃ Jüpiter' },
  { id: 'saturn', label: '♄ Satürn' },
  { id: 'apollo', label: '☉ Güneş' },
  { id: 'mercury', label: '☿ Merkür' },
  { id: 'venus', label: '♀ Venüs' },
  { id: 'luna', label: '☽ Ay' },
  { id: 'mars', label: '♂ Mars' },
];

export default function BedenMizacElScreen() {
  const router = useRouter();
  const { loading: accessLoading } = useAnalysisAccess('temperament-palmistry');
  const { role, isAdmin } = useProgress();
  const isStrictAdmin = isAdmin || role === 'admin';
  const birthProfile = useBirthProfile();
  const profileAppliedRef = useRef(false);

  const [fullName, setFullName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [birthTime, setBirthTime] = useState('12:00');
  const [birthCity, setBirthCity] = useState<any>(ASTRO_CITIES[0]);

  const [bodyFrame, setBodyFrame] = useState('broad_balanced');
  const [thermalTendency, setThermalTendency] = useState('hot_moist');
  const [digestionSleep, setDigestionSleep] = useState('steady_warm_social');
  const [palmShape, setPalmShape] = useState('air_hand');
  const [dominantMount, setDominantMount] = useState('jupiter');

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);

  useEffect(() => {
    if (!birthProfile || profileAppliedRef.current) return;
    if (birthProfile.fullName) setFullName(birthProfile.fullName);
    if (birthProfile.birthDate) setBirthDate(birthProfile.birthDate);
    if (birthProfile.birthTime) setBirthTime(birthProfile.birthTime);
    if (birthProfile.birthCity) setBirthCity(birthProfile.birthCity);
    profileAppliedRef.current = true;
  }, [birthProfile]);

  const handleAnalyze = async () => {
    if (!fullName.trim()) {
      setError('Lütfen Ad Soyad bilginizi girin.');
      return;
    }
    setError(null);
    setIsLoading(true);
    try {
      const res: any = await apiFetch('/api/astrology/temperament-palmistry', {
        method: 'POST',
        body: JSON.stringify({
          fullName,
          birthDate,
          birthTime,
          birthCity,
          questionnaire: {
            bodyFrame,
            thermalTendency,
            digestionSleep,
            palmShape,
            dominantMount,
            secondaryMount: 'apollo',
            lifeLineStyle: 'wide_deep',
            headLineStyle: 'curved_imaginative',
            heartLineStyle: 'balanced_loyal',
          },
        }),
      });
      if (res?.primaryTemperament) {
        setResult(res);
      } else {
        setError(res?.error || 'Analiz hesaplanamadı.');
      }
    } catch (err: any) {
      setError(err?.message || 'Bağlantı hatası oluştu.');
    } finally {
      setIsLoading(false);
    }
  };

  const renderChips = (
    label: string,
    items: { id: string; label: string }[],
    current: string,
    onSelect: (id: string) => void
  ) => (
    <View style={{ marginBottom: 14 }}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.chipRow}>
        {items.map((item) => {
          const active = current === item.id;
          return (
            <TouchableOpacity
              key={item.id}
              onPress={() => onSelect(item.id)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{item.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  return (
    <SacredBackground>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 8 }}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            Beden Mizacı & Kadim El Analizi
          </Text>
          <Text style={styles.headerSub}>İbn Sînâ 4 Mizaç • İlm-i Kef Atlası</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {accessLoading ? (
          <View style={{ paddingVertical: 40, alignItems: 'center' }}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        ) : !isStrictAdmin ? (
          <View style={[styles.formCard, { alignItems: 'center', paddingVertical: 28 }]}>
            <Ionicons name="hourglass-outline" size={34} color={COLORS.primary} style={{ marginBottom: 10 }} />
            <Text style={{ color: '#FDE68A', fontSize: 11, fontWeight: '900', letterSpacing: 0.8, marginBottom: 6 }}>
              YAPIM AŞAMASINDA
            </Text>
            <Text style={{ color: '#FFF', fontSize: 17, fontWeight: '900', textAlign: 'center', marginBottom: 8 }}>
              Bu Analiz Modülü Şu An Yapım Aşamasındadır
            </Text>
            <Text style={{ color: '#D1D5DB', fontSize: 12.5, lineHeight: 19, textAlign: 'center', marginBottom: 18 }}>
              İbn Sînâ 4 Hılt (Ahlât-ı Erbaa) mizaç ilmi ve İlm-i Kef kadim el analizi modülümüzün kaynak doğrulama ve görsel atlas çalışmaları devam etmektedir.
            </Text>
            <TouchableOpacity style={styles.submitBtn} onPress={() => router.back()}>
              <Text style={styles.submitBtnText}>← Analiz Merkezine Dön</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <InteractivePalmSvgAtlas highlightedMountId={dominantMount} />
            <View style={styles.formCard}>
            <Text style={styles.sectionTitle}>Beden & Avuç Gözlem Seçimleri</Text>

            <Text style={styles.fieldLabel}>Ad Soyad</Text>
            <TextInput
              style={styles.input}
              value={fullName}
              onChangeText={setFullName}
              placeholder="Adınız Soyadınız"
              placeholderTextColor="#6B7280"
            />

            <Text style={styles.fieldLabel}>Doğum Tarihi (Opsiyonel Harita Çapraz Uyumu • YYYY-AA-GG)</Text>
            <TextInput
              style={styles.input}
              value={birthDate}
              onChangeText={setBirthDate}
              placeholder="1990-05-15"
              placeholderTextColor="#6B7280"
            />

            {renderChips('1. Gövde & Doku Yapınız', BODY_FRAMES, bodyFrame, setBodyFrame)}
            {renderChips('2. Isı & Nem Tabiatınız (Keyfiye-i Erbaa)', THERMALS, thermalTendency, setThermalTendency)}
            {renderChips('3. Sindirim & Uyku Ritminiz', RHYTHMS, digestionSleep, setDigestionSleep)}
            {renderChips('4. Avuç Element Formunuz', PALM_SHAPES, palmShape, setPalmShape)}
            {renderChips('5. En Dolgun Gezegen Tepesi', MOUNTS, dominantMount, setDominantMount)}

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <TouchableOpacity style={styles.submitBtn} onPress={handleAnalyze} disabled={isLoading}>
              {isLoading ? (
                <ActivityIndicator color="#000" />
              ) : (
                <Text style={styles.submitBtnText}>Beden Mizacımı & El Haritamı Çözümle</Text>
              )}
            </TouchableOpacity>
            </View>
          </>
        )}

        {isStrictAdmin && result && (
          <View style={{ marginTop: 18 }}>
            <View style={styles.resultCard}>
              <Text style={styles.kicker}>AHLAT-I ERBAA • ANA MİZACINIZ</Text>
              <Text style={styles.resultTitle}>{result.primaryTemperament.title}</Text>
              <Text style={styles.resultSub}>
                {result.primaryTemperament.ottomanTitle} • {result.primaryTemperament.ayurvedaDosha}
              </Text>

              <View style={styles.scoreRow}>
                <Text style={styles.scoreBadge}>Demevî %{result.scores.demevi}</Text>
                <Text style={styles.scoreBadge}>Safravî %{result.scores.safravi}</Text>
                <Text style={styles.scoreBadge}>Balgamî %{result.scores.balgami}</Text>
                <Text style={styles.scoreBadge}>Sevdavî %{result.scores.sevdavi}</Text>
              </View>

              <Text style={styles.bodyText}>{result.primaryTemperament.summary}</Text>
            </View>

            {!result.isUnlocked ? (
              <WebLockedAnalysisCard
                analysisType="temperament-palmistry"
                title="Tam İlm-i Kef, İbn Sînâ Beslenme Reçetesi & Harita Çapraz Uyumu"
                description="Yardımcı mizaç terkibinizi, avuç çizgileri (Hayat, Akıl, Kalp) sentezinizi, mizacınıza özel şifalı besin/nefes reçetesini ve doğum haritası element karşılaştırmasını 24 saat sınırsız erişimle açın."
              />
            ) : (
              <>
                {result.secondaryTemperament && (
                  <View style={styles.resultCard}>
                    <Text style={styles.kicker}>2. KATMAN • YARDIMCI MİZAÇ TERKİBİ</Text>
                    <Text style={styles.cardHeading}>{result.secondaryTemperament.title}</Text>
                    <Text style={styles.bodyText}>{result.secondaryTemperament.blendSynthesis}</Text>
                  </View>
                )}

                {result.palmReading && (
                  <View style={styles.resultCard}>
                    <Text style={styles.kicker}>3. KATMAN • İLM-İ KEF & EL ÇİZGİLERİ</Text>
                    <Text style={styles.cardHeading}>{result.palmReading.handShape.title}</Text>
                    <Text style={styles.bodyText}>{result.palmReading.handShape.gift}</Text>
                    <Text style={[styles.bodyText, { marginTop: 8 }]}>
                      {result.palmReading.linesSynthesis.lifeLineInterpretation}
                    </Text>
                    <Text style={[styles.bodyText, { marginTop: 8 }]}>
                      {result.palmReading.linesSynthesis.headLineInterpretation}
                    </Text>
                    <Text style={[styles.bodyText, { marginTop: 8 }]}>
                      {result.palmReading.linesSynthesis.heartLineInterpretation}
                    </Text>
                  </View>
                )}

                {result.primaryTemperament.nutritionAndHerbs && (
                  <View style={styles.resultCard}>
                    <Text style={styles.kicker}>4. KATMAN • İBN SÎNÂ BESLENME & NEFES REÇETESİ</Text>
                    <Text style={styles.bodyText}>{result.primaryTemperament.nutritionAndHerbs}</Text>
                    <Text style={[styles.bodyText, { marginTop: 8 }]}>
                      {result.primaryTemperament.breathAndSpiritualPractice}
                    </Text>
                  </View>
                )}

                {result.natalCrossCheck && (
                  <View style={styles.resultCard}>
                    <Text style={styles.kicker}>5. KATMAN • DOĞUM HARİTASI × BEDEN MİZACI UYUMU</Text>
                    <Text style={styles.bodyText}>{result.natalCrossCheck.harmonyVerdict}</Text>
                    <Text style={[styles.bodyText, { marginTop: 8 }]}>
                      {result.natalCrossCheck.integrationAdvice}
                    </Text>
                  </View>
                )}
              </>
            )}
          </View>
        )}

        <View style={{ height: 60 }} />
      </ScrollView>
    </SacredBackground>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 56,
    paddingHorizontal: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212,175,55,0.2)',
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 18, fontWeight: '800', color: COLORS.primary },
  headerSub: { fontSize: 11, color: '#9CA3AF', marginTop: 2 },
  scrollContent: { padding: 16 },
  formCard: {
    backgroundColor: 'rgba(12, 12, 14, 0.85)',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.25)',
    padding: 16,
  },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: '#FFF', marginBottom: 12 },
  fieldLabel: { fontSize: 11, fontWeight: '700', color: COLORS.primary, marginBottom: 6 },
  input: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    color: '#FFF',
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    marginBottom: 12,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 11, fontWeight: '700', color: '#E5E7EB' },
  chipTextActive: { color: '#000' },
  errorText: { color: '#FCA5A5', fontSize: 12, marginBottom: 10 },
  submitBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 6,
  },
  submitBtnText: { color: '#000', fontWeight: '800', fontSize: 13 },
  resultCard: {
    backgroundColor: 'rgba(14, 12, 8, 0.9)',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.3)',
    padding: 16,
    marginBottom: 14,
  },
  kicker: { fontSize: 10, fontWeight: '800', color: COLORS.primary, letterSpacing: 1 },
  resultTitle: { fontSize: 19, fontWeight: '800', color: '#FFF', marginTop: 4 },
  resultSub: { fontSize: 11, color: '#FDE68A', marginTop: 2, marginBottom: 10 },
  cardHeading: { fontSize: 16, fontWeight: '800', color: '#FFF', marginTop: 4, marginBottom: 8 },
  scoreRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 },
  scoreBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
    backgroundColor: 'rgba(212,175,55,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.3)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  bodyText: { fontSize: 13, color: '#E5E7EB', lineHeight: 20 },
});
