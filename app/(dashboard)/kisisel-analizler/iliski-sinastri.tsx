import SacredBackground from '@/components/SacredBackground';
import WebLockedAnalysisCard from '@/components/WebLockedAnalysisCard';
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
import { useBirthProfile, splitSavedProfileName } from '@/src/hooks/useBirthProfile';

const CONTEXT_OPTIONS = [
  { id: 'romantic', label: 'Romantik İlişki' },
  { id: 'marriage', label: 'Evlilik & Yoldaşlık' },
  { id: 'soul_bond', label: 'Ruhsal Kontrat' },
  { id: 'partnership', label: 'İş Ortaklığı' },
] as const;

export default function IliskiSinastriScreen() {
  const router = useRouter();
  const { loading: accessLoading } = useAnalysisAccess('synastry');
  const { role, isAdmin } = useProgress();
  const isStrictAdmin = isAdmin || role === 'admin';
  const birthProfile = useBirthProfile();
  const profileAppliedRef = useRef(false);

  const [contextType, setContextType] = useState<string>('romantic');

  const [givenNameA, setGivenNameA] = useState('');
  const [surnameA, setSurnameA] = useState('');
  const [dateA, setDateA] = useState('');
  const [timeA, setTimeA] = useState('12:00');
  const [cityA, setCityA] = useState<any>(ASTRO_CITIES[0]);
  const [cityQueryA, setCityQueryA] = useState(ASTRO_CITIES[0].name);
  const [showCitiesA, setShowCitiesA] = useState(false);

  const [givenNameB, setGivenNameB] = useState('');
  const [surnameB, setSurnameB] = useState('');
  const [dateB, setDateB] = useState('');
  const [timeB, setTimeB] = useState('12:00');
  const [cityB, setCityB] = useState<any>(ASTRO_CITIES[0]);
  const [cityQueryB, setCityQueryB] = useState(ASTRO_CITIES[0].name);
  const [showCitiesB, setShowCitiesB] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'contract' | 'astro' | 'hd' | 'numerology'>('contract');

  useEffect(() => {
    if (!birthProfile || profileAppliedRef.current) return;
    const sp = splitSavedProfileName(birthProfile);
    if (sp.givenNames) setGivenNameA(sp.givenNames);
    if (sp.surname) setSurnameA(sp.surname);
    if (birthProfile.birthDate) setDateA(birthProfile.birthDate);
    if (birthProfile.birthTime) setTimeA(birthProfile.birthTime);
    if (birthProfile.birthCity) {
      setCityA(birthProfile.birthCity);
      setCityQueryA(birthProfile.birthCity.name);
    }
    profileAppliedRef.current = true;
  }, [birthProfile]);

  const formatDate = (text: string) => {
    const c = text.replace(/[^0-9]/g, '');
    if (c.length > 6) return `${c.slice(0, 4)}-${c.slice(4, 6)}-${c.slice(6, 8)}`;
    if (c.length > 4) return `${c.slice(0, 4)}-${c.slice(4)}`;
    return c;
  };

  const formatTime = (text: string) => {
    const c = text.replace(/[^0-9]/g, '');
    if (c.length > 2) return `${c.slice(0, 2)}:${c.slice(2, 4)}`;
    return c;
  };

  const filterCities = (q: string) => {
    const clean = q.trim().toLowerCase();
    if (!clean) return ASTRO_CITIES.slice(0, 8);
    return ASTRO_CITIES.filter((c: any) => c.name.toLowerCase().includes(clean)).slice(0, 8);
  };

  const handleAnalyze = async () => {
    if (
      !givenNameA.trim() ||
      !surnameA.trim() ||
      dateA.length < 10 ||
      !givenNameB.trim() ||
      !surnameB.trim() ||
      dateB.length < 10
    ) {
      setError('Lütfen her iki kişinin de Öz Ad (varsa 2. Ad), Soyad ve Doğum Tarihi (YYYY-AA-GG) bilgilerini girin.');
      return;
    }
    setError(null);
    setIsLoading(true);
    try {
      const fullA = `${givenNameA.trim()} ${surnameA.trim()}`.trim();
      const fullB = `${givenNameB.trim()} ${surnameB.trim()}`.trim();
      const res: any = await apiFetch('/api/astrology/synastry', {
        method: 'POST',
        body: JSON.stringify({
          contextType,
          personA: {
            fullName: fullA,
            givenName: givenNameA.trim(),
            surname: surnameA.trim(),
            birthDate: dateA,
            birthTime: timeA || '12:00',
            birthCity: cityA,
          },
          personB: {
            fullName: fullB,
            givenName: givenNameB.trim(),
            surname: surnameB.trim(),
            birthDate: dateB,
            birthTime: timeB || '12:00',
            birthCity: cityB,
          },
        }),
      });
      if (res?.data) {
        setResult(res.data);
        setActiveTab('contract');
      } else {
        setError(res?.error || 'Analiz hesaplanamadı.');
      }
    } catch (err: any) {
      setError(err?.message || 'Bağlantı hatası oluştu.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SacredBackground>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => (result ? setResult(null) : router.back())}
          style={{ padding: 6 }}
        >
          <Ionicons name="arrow-back" size={26} color="#D4AF37" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>İlişki &amp; Ruhsal Kontrat</Text>
        <View style={{ width: 28 }} />
      </View>

      {accessLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#D4AF37" />
        </View>
      ) : !isStrictAdmin ? (
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={[styles.card, { alignItems: 'center', paddingVertical: 28 }]}>
            <Ionicons name="hourglass-outline" size={34} color="#FDA4AF" style={{ marginBottom: 10 }} />
            <Text style={{ color: '#FDE68A', fontSize: 11, fontWeight: '900', letterSpacing: 0.8, marginBottom: 6 }}>
              YAPIM AŞAMASINDA
            </Text>
            <Text style={{ color: '#FFF', fontSize: 17, fontWeight: '900', textAlign: 'center', marginBottom: 8 }}>
              Bu Analiz Modülü Şu An Yapım Aşamasındadır
            </Text>
            <Text style={{ color: '#D1D5DB', fontSize: 12.5, lineHeight: 19, textAlign: 'center', marginBottom: 18 }}>
              İlişki &amp; Ruhsal Kontrat (Sinastri) üçlü sentez modülümüzün kadim kaynak ve hesaplama doğrulama çalışmaları devam etmektedir.
            </Text>
            <TouchableOpacity style={styles.submitBtn} onPress={() => router.back()}>
              <Text style={styles.submitBtnText}>← Analiz Merkezine Dön</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      ) : !result ? (
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Text style={styles.sectionLabel}>İNCELENECEK BAĞ TÜRÜ</Text>
          <View style={styles.contextRow}>
            {CONTEXT_OPTIONS.map((opt) => (
              <TouchableOpacity
                key={opt.id}
                onPress={() => setContextType(opt.id)}
                style={[styles.contextBtn, contextType === opt.id && styles.contextBtnActive]}
              >
                <Text style={[styles.contextBtnText, contextType === opt.id && styles.contextBtnTextActive]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Person A */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>1. Kişi Bilgileri</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TextInput
                style={[styles.input, { flex: 1.25 }]}
                placeholder="Öz Ad (Varsa 2. Ad)"
                placeholderTextColor="#6B7280"
                value={givenNameA}
                onChangeText={setGivenNameA}
              />
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="Soyad"
                placeholderTextColor="#6B7280"
                value={surnameA}
                onChangeText={setSurnameA}
              />
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TextInput
                style={[styles.input, { flex: 1.4 }]}
                placeholder="YYYY-AA-GG"
                placeholderTextColor="#6B7280"
                keyboardType="number-pad"
                maxLength={10}
                value={dateA}
                onChangeText={(t) => setDateA(formatDate(t))}
              />
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="12:00"
                placeholderTextColor="#6B7280"
                keyboardType="number-pad"
                maxLength={5}
                value={timeA}
                onChangeText={(t) => setTimeA(formatTime(t))}
              />
            </View>
            <TextInput
              style={styles.input}
              placeholder="Doğum Şehri"
              placeholderTextColor="#6B7280"
              value={cityQueryA}
              onFocus={() => setShowCitiesA(true)}
              onChangeText={(t) => {
                setCityQueryA(t);
                setShowCitiesA(true);
              }}
            />
            {showCitiesA &&
              filterCities(cityQueryA).map((c: any) => (
                <TouchableOpacity
                  key={`a-${c.name}-${c.lat}`}
                  style={styles.cityRow}
                  onPress={() => {
                    setCityA(c);
                    setCityQueryA(c.name);
                    setShowCitiesA(false);
                  }}
                >
                  <Text style={{ color: '#fff', fontSize: 13 }}>{c.name}</Text>
                </TouchableOpacity>
              ))}
          </View>

          {/* Person B */}
          <View style={[styles.card, { borderColor: 'rgba(251,113,133,0.35)' }]}>
            <Text style={[styles.cardTitle, { color: '#FDA4AF' }]}>2. Kişi (Partner / Ortak) Bilgileri</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TextInput
                style={[styles.input, { flex: 1.25 }]}
                placeholder="Öz Ad (Varsa 2. Ad)"
                placeholderTextColor="#6B7280"
                value={givenNameB}
                onChangeText={setGivenNameB}
              />
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="Soyad"
                placeholderTextColor="#6B7280"
                value={surnameB}
                onChangeText={setSurnameB}
              />
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TextInput
                style={[styles.input, { flex: 1.4 }]}
                placeholder="YYYY-AA-GG"
                placeholderTextColor="#6B7280"
                keyboardType="number-pad"
                maxLength={10}
                value={dateB}
                onChangeText={(t) => setDateB(formatDate(t))}
              />
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="12:00"
                placeholderTextColor="#6B7280"
                keyboardType="number-pad"
                maxLength={5}
                value={timeB}
                onChangeText={(t) => setTimeB(formatTime(t))}
              />
            </View>
            <TextInput
              style={styles.input}
              placeholder="Doğum Şehri"
              placeholderTextColor="#6B7280"
              value={cityQueryB}
              onFocus={() => setShowCitiesB(true)}
              onChangeText={(t) => {
                setCityQueryB(t);
                setShowCitiesB(true);
              }}
            />
            {showCitiesB &&
              filterCities(cityQueryB).map((c: any) => (
                <TouchableOpacity
                  key={`b-${c.name}-${c.lat}`}
                  style={styles.cityRow}
                  onPress={() => {
                    setCityB(c);
                    setCityQueryB(c.name);
                    setShowCitiesB(false);
                  }}
                >
                  <Text style={{ color: '#fff', fontSize: 13 }}>{c.name}</Text>
                </TouchableOpacity>
              ))}
          </View>

          {error && <Text style={styles.errorText}>{error}</Text>}

          <TouchableOpacity style={styles.submitBtn} onPress={handleAnalyze} disabled={isLoading}>
            {isLoading ? (
              <ActivityIndicator color="#000" />
            ) : (
              <Text style={styles.submitBtnText}>İlişki &amp; Ruhsal Kontratı Hesapla</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.card}>
            <Text style={{ color: '#FDA4AF', fontSize: 11, fontWeight: '800' }}>{result.contextLabel}</Text>
            <Text style={{ color: '#fff', fontSize: 18, fontWeight: '900', marginTop: 3 }}>
              {result.personA.fullName} &amp; {result.personB.fullName}
            </Text>
            <Text style={{ color: '#FDE68A', fontSize: 14, fontWeight: '800', marginTop: 4 }}>
              ✦ {result.contractArchetype} (%{result.overallScore})
            </Text>
            <Text style={{ color: '#D1D5DB', fontSize: 12, marginTop: 4, lineHeight: 18 }}>
              {result.contractMotto}
            </Text>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
            {[
              { id: 'contract' as const, label: '1. Ruhsal Kontrat' },
              { id: 'astro' as const, label: '2. Astrolojik Sinastri' },
              { id: 'hd' as const, label: '3. HD Çift Mekaniği' },
              { id: 'numerology' as const, label: '4. İsim & Çakra' },
            ].map((t) => (
              <TouchableOpacity
                key={t.id}
                onPress={() => setActiveTab(t.id)}
                style={[styles.tabBtn, activeTab === t.id && styles.tabBtnActive]}
              >
                <Text style={[styles.tabBtnText, activeTab === t.id && styles.tabBtnTextActive]}>
                  {t.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {activeTab === 'contract' && (
            <View style={{ gap: 12 }}>
              {[...(result.astroSynastry.draconicSoulBridges || []), ...(result.astroSynastry.karmicContractItems || [])].map(
                (item: any, idx: number) => (
                  <View key={idx} style={styles.card}>
                    <Text style={{ color: '#FDE68A', fontSize: 13, fontWeight: '800', marginBottom: 4 }}>
                      {item.title}
                    </Text>
                    <Text style={styles.bodyText}>{item.interpretation}</Text>
                  </View>
                )
              )}
              <View style={[styles.card, { borderColor: 'rgba(52,211,153,0.35)' }]}>
                <Text style={{ color: '#34D399', fontSize: 13, fontWeight: '800', marginBottom: 6 }}>
                  ✓ İlişkinin Altın Kuralları
                </Text>
                {(result.goldenRules || []).map((g: string, i: number) => (
                  <Text key={i} style={[styles.bodyText, { marginBottom: 5 }]}>• {g}</Text>
                ))}
              </View>
              <View style={[styles.card, { borderColor: 'rgba(251,113,133,0.35)' }]}>
                <Text style={{ color: '#FB7185', fontSize: 13, fontWeight: '800', marginBottom: 6 }}>
                  ⚠ Gölge Uyarıları
                </Text>
                {(result.shadowWarnings || []).map((s: string, i: number) => (
                  <Text key={i} style={[styles.bodyText, { marginBottom: 5 }]}>• {s}</Text>
                ))}
              </View>
            </View>
          )}

          {activeTab === 'astro' && (
            <View style={{ gap: 12 }}>
              <View style={styles.card}>
                <Text style={{ color: '#FDE68A', fontSize: 13, fontWeight: '800', marginBottom: 4 }}>
                  Element &amp; Ev İzdüşümleri
                </Text>
                <Text style={[styles.bodyText, { marginBottom: 8 }]}>
                  {result.astroSynastry.elementHarmonySummary}
                </Text>
                {(result.astroSynastry.houseOverlayHighlights || []).map((ov: string, i: number) => (
                  <Text key={i} style={[styles.bodyText, { marginBottom: 4 }]}>✦ {ov}</Text>
                ))}
              </View>
              {(result.astroSynastry.keyAspects || []).map((asp: any, idx: number) => (
                <View key={idx} style={styles.card}>
                  <Text style={{ color: '#fff', fontSize: 13, fontWeight: '800', marginBottom: 4 }}>
                    {asp.title}
                  </Text>
                  <Text style={styles.bodyText}>{asp.interpretation}</Text>
                </View>
              ))}
            </View>
          )}

          {activeTab === 'hd' && (
            <View style={{ gap: 12 }}>
              <View style={styles.card}>
                <Text style={{ color: '#FDE68A', fontSize: 13, fontWeight: '800', marginBottom: 4 }}>
                  {result.hdComposite.compositeFormula}
                </Text>
                <Text style={[styles.bodyText, { marginBottom: 6 }]}>
                  {result.hdComposite.compositeFormulaMeaning}
                </Text>
                <Text style={styles.bodyText}>{result.hdComposite.typeAndAuthorityGuide}</Text>
              </View>
              {(result.hdComposite.connections || []).map((c: any, idx: number) => (
                <View key={idx} style={styles.card}>
                  <Text style={{ color: '#FDE68A', fontSize: 13, fontWeight: '800' }}>
                    {c.connectionLabel} ({c.gates[0]}–{c.gates[1]})
                  </Text>
                  <Text style={{ color: '#9CA3AF', fontSize: 11, marginVertical: 3 }}>{c.ownerNote}</Text>
                  <Text style={styles.bodyText}>{c.interpretation}</Text>
                </View>
              ))}
            </View>
          )}

          {activeTab === 'numerology' && (
            <View style={{ gap: 12 }}>
              <View style={styles.card}>
                <Text style={{ color: '#34D399', fontSize: 13, fontWeight: '800', marginBottom: 4 }}>
                  {result.numerologyHarmony.lifePathSynergyTitle}
                </Text>
                <Text style={styles.bodyText}>{result.numerologyHarmony.lifePathSynergyText}</Text>
              </View>
              {(result.numerologyHarmony.chakraCompletionList || []).map((ch: any, idx: number) => (
                <View key={idx} style={styles.card}>
                  <Text style={{ color: '#FDE68A', fontSize: 13, fontWeight: '800', marginBottom: 3 }}>
                    {ch.chakraName}
                  </Text>
                  <Text style={styles.bodyText}>{ch.effect}</Text>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      )}
    </SacredBackground>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 58,
    paddingHorizontal: 18,
    paddingBottom: 12,
  },
  headerTitle: { color: '#D4AF37', fontSize: 18, fontWeight: '800' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll: { padding: 18, paddingBottom: 48 },
  sectionLabel: { color: '#D4AF37', fontSize: 11, fontWeight: '800', marginBottom: 8 },
  contextRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  contextBtn: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  contextBtnActive: {
    backgroundColor: 'rgba(212,175,55,0.2)',
    borderColor: '#D4AF37',
  },
  contextBtnText: { color: '#9CA3AF', fontSize: 12, fontWeight: '700' },
  contextBtnTextActive: { color: '#FDE68A' },
  card: {
    backgroundColor: 'rgba(14,17,28,0.9)',
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.28)',
    marginBottom: 14,
  },
  cardTitle: { color: '#FDE68A', fontSize: 14, fontWeight: '800', marginBottom: 10 },
  input: {
    backgroundColor: 'rgba(0,0,0,0.45)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#fff',
    fontSize: 13,
    marginBottom: 10,
  },
  cityRow: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  errorText: { color: '#FB7185', fontSize: 12, marginBottom: 12, textAlign: 'center' },
  submitBtn: {
    backgroundColor: '#D4AF37',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  submitBtnText: { color: '#000', fontSize: 14, fontWeight: '900' },
  tabBtn: {
    paddingVertical: 8,
    paddingHorizontal: 13,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    marginRight: 8,
  },
  tabBtnActive: { backgroundColor: 'rgba(212,175,55,0.2)', borderColor: '#D4AF37' },
  tabBtnText: { color: '#9CA3AF', fontSize: 12, fontWeight: '700' },
  tabBtnTextActive: { color: '#FDE68A' },
  bodyText: { color: '#E5E7EB', fontSize: 12.5, lineHeight: 18.5 },
});
