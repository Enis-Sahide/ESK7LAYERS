import SacredBackground from '@/components/SacredBackground';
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
import { useProgress } from '@/src/context/ProgressContext';
import { useBirthProfile } from '@/src/hooks/useBirthProfile';
import { COLORS } from '@/src/theme';

export default function TekHarita4KatmanAdminScreen() {
  const router = useRouter();
  const { isAdmin } = useProgress();
  const birthProfile = useBirthProfile();
  const profileAppliedRef = useRef(false);

  const [fullName, setFullName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [birthTime, setBirthTime] = useState('12:00');
  const [birthCity, setBirthCity] = useState<any>(ASTRO_CITIES[0]);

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
    if (!fullName.trim() || birthDate.length < 10) {
      setError('Lütfen Ad Soyad ve Doğum Tarihi (YYYY-AA-GG) girin.');
      return;
    }
    setError(null);
    setIsLoading(true);
    try {
      const res: any = await apiFetch('/api/astrology/esoteric-single-chart', {
        method: 'POST',
        body: JSON.stringify({ fullName, birthDate, birthTime, birthCity }),
      });
      if (res?.coreBridge) {
        setResult(res);
      } else {
        setError(res?.error || 'Analiz hesaplanamadı.');
      }
    } catch (err: any) {
      setError(err?.message || 'Bağlantı hatası.');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isAdmin) {
    return (
      <SacredBackground>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={COLORS.primary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Admin Laboratuvarı</Text>
        </View>
        <View style={{ padding: 24, alignItems: 'center' }}>
          <Text style={{ color: '#FCA5A5', textAlign: 'center' }}>
            Bu ezoterik Ar-Ge modülü yalnızca Admin hesabına açıktır.
          </Text>
        </View>
      </SacredBackground>
    );
  }

  return (
    <SacredBackground>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 8 }}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            Tek Harita 4 Katman & 7 Işın
          </Text>
          <Text style={styles.headerSub}>Admin Lab • Halevi & Alice Bailey Ekolü</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <Text style={styles.fieldLabel}>Ad Soyad</Text>
          <TextInput
            style={styles.input}
            value={fullName}
            onChangeText={setFullName}
            placeholder="Ad Soyad"
            placeholderTextColor="#6B7280"
          />
          <Text style={styles.fieldLabel}>Doğum Tarihi (YYYY-AA-GG)</Text>
          <TextInput
            style={styles.input}
            value={birthDate}
            onChangeText={setBirthDate}
            placeholder="1988-04-21"
            placeholderTextColor="#6B7280"
          />
          <Text style={styles.fieldLabel}>Doğum Saati (SS:DD)</Text>
          <TextInput
            style={styles.input}
            value={birthTime}
            onChangeText={setBirthTime}
            placeholder="12:00"
            placeholderTextColor="#6B7280"
          />

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <TouchableOpacity style={styles.submitBtn} onPress={handleAnalyze} disabled={isLoading}>
            {isLoading ? (
              <ActivityIndicator color="#000" />
            ) : (
              <Text style={styles.submitBtnText}>Tek Harita 4 Katman & 7 Işın Çalıştır</Text>
            )}
          </TouchableOpacity>
        </View>

        {result && (
          <View style={{ marginTop: 14 }}>
            <View style={styles.card}>
              <Text style={styles.kicker}>ÜÇLÜ BİLİNÇ KÖPRÜSÜ</Text>
              <Text style={styles.bodyText}>{result.coreBridge.haleviBaileySynthesis}</Text>
              <Text style={[styles.subHead, { marginTop: 10 }]}>
                Yükselen {result.coreBridge.ascendantSoulPurpose.sign} • Ezoterik Yönetici:{' '}
                {result.coreBridge.ascendantSoulPurpose.rulership.esotericRuler}
              </Text>
              <Text style={styles.bodyText}>
                {result.coreBridge.ascendantSoulPurpose.rulership.soulAwakeningKey}
              </Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.kicker}>ALICE BAILEY • YEDİ IŞIN MİMARİSİ</Text>
              <Text style={styles.subHead}>Ruh Işını: {result.sevenRaysProfile.soulRay.title}</Text>
              <Text style={styles.bodyText}>{result.sevenRaysProfile.soulRay.quality}</Text>
              <Text style={[styles.subHead, { marginTop: 10 }]}>
                Kişilik Işını: {result.sevenRaysProfile.personalityRay.title}
              </Text>
              <Text style={styles.bodyText}>{result.sevenRaysProfile.personalityRay.quality}</Text>
            </View>

            {result.fourWorldsSingleWheel?.map((pl: any) => (
              <View key={pl.planetName} style={styles.card}>
                <Text style={styles.kicker}>{pl.sefirahCorrespondence}</Text>
                <Text style={styles.subHead}>
                  {pl.planetName} • {pl.sign} {pl.degreeFormatted} ({pl.house}. Ev)
                </Text>
                <Text style={styles.layerLine}>
                  <Text style={styles.layerTag}>1. Assiah: </Text>
                  {pl.assiahPhysical}
                </Text>
                <Text style={styles.layerLine}>
                  <Text style={styles.layerTag}>2. Yetzirah: </Text>
                  {pl.yetzirahPsychological}
                </Text>
                <Text style={styles.layerLine}>
                  <Text style={styles.layerTag}>3. Beriyah: </Text>
                  {pl.beriyahSoulIntent}
                </Text>
                <Text style={styles.layerLine}>
                  <Text style={styles.layerTag}>4. Atzilut: </Text>
                  {pl.atzilutArchetypal}
                </Text>
              </View>
            ))}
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
  headerSub: { fontSize: 11, color: '#A5B4FC', marginTop: 2 },
  scrollContent: { padding: 16 },
  card: {
    backgroundColor: 'rgba(12, 12, 22, 0.9)',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(129, 140, 248, 0.28)',
    padding: 16,
    marginBottom: 14,
  },
  fieldLabel: { fontSize: 11, fontWeight: '700', color: COLORS.primary, marginBottom: 5 },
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
  errorText: { color: '#FCA5A5', fontSize: 12, marginBottom: 10 },
  submitBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
  },
  submitBtnText: { color: '#000', fontWeight: '800', fontSize: 13 },
  kicker: { fontSize: 10, fontWeight: '800', color: COLORS.primary, letterSpacing: 1 },
  subHead: { fontSize: 15, fontWeight: '800', color: '#FFF', marginTop: 4, marginBottom: 6 },
  bodyText: { fontSize: 13, color: '#E5E7EB', lineHeight: 19 },
  layerLine: { fontSize: 12, color: '#D1D5DB', lineHeight: 18, marginTop: 6 },
  layerTag: { fontWeight: '800', color: '#FDE68A' },
});
