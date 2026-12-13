import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Keyboard,
  Alert
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import SacredBackground from '@/components/SacredBackground';
import { COLORS } from '@/src/theme';
import { getMe } from '@/src/core/api/client';
import { useBirthProfile } from '@/src/hooks/useBirthProfile';
import {
  analyzePersonalSymbolCodes,
  SymbolCodeAnalysisResult
} from '@/src/features/numerology/SymbolCodeEngine';

export default function SymbolCodesMobileScreen() {
  const router = useRouter();
  const [adminChecked, setAdminChecked] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const me: any = await getMe();
        const ok = me?.role === 'admin';
        if (mounted) {
          setIsAdmin(ok);
          setAdminChecked(true);
          if (!ok) {
            router.back();
          }
        }
      } catch {
        if (mounted) {
          setIsAdmin(false);
          setAdminChecked(true);
          router.back();
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, [router]);

  const params = useLocalSearchParams<{ name?: string; day?: string; month?: string; year?: string }>();

  const [fullName, setFullName] = useState(params.name || '');
  const [day, setDay] = useState(params.day || '');
  const [month, setMonth] = useState(params.month || '');
  const [year, setYear] = useState(params.year || '');
  const [birthHour, setBirthHour] = useState('');
  const [birthMinute, setBirthMinute] = useState('');
  const [result, setResult] = useState<SymbolCodeAnalysisResult | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [showSources, setShowSources] = useState(false);

  const birthProfile = useBirthProfile();
  const profileAppliedRef = React.useRef(false);

  const resolvedBirthLocation = React.useMemo(() => {
    const city = birthProfile?.birthCity;
    if (!city) return undefined;
    const lat = typeof city.lat === 'number' ? city.lat : city.latitude;
    const lon = typeof city.lon === 'number' ? city.lon : city.longitude;
    if (
      typeof lat === 'number' &&
      typeof lon === 'number' &&
      Number.isFinite(lat) &&
      Number.isFinite(lon)
    ) {
      return { lat, lon, name: city.name };
    }
    return undefined;
  }, [birthProfile]);

  useEffect(() => {
    if (!birthProfile || profileAppliedRef.current) return;
    const initName = fullName || birthProfile.fullName || 'Misafir';
    let d = day;
    let m = month;
    let y = year;
    let bh = birthHour;
    let bm = birthMinute;

    if (!fullName && birthProfile.fullName) setFullName(birthProfile.fullName);
    if (!year && birthProfile.birthDate) {
      const p = birthProfile.birthDate.split('-');
      if (p.length === 3) {
        y = p[0];
        m = p[1];
        d = p[2];
        setYear(p[0]);
        setMonth(p[1]);
        setDay(p[2]);
      }
    }
    if (!birthHour && birthProfile.birthTime) {
      const t = birthProfile.birthTime.split(':');
      if (t.length === 2) {
        bh = t[0];
        bm = t[1];
        setBirthHour(t[0]);
        setBirthMinute(t[1]);
      }
    }

    if (d && m && y) {
      const formattedDate = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const timeStr = bh && bh.trim() !== '' ? `${bh.trim()}:${(bm || '00').trim()}` : undefined;
      const computed = analyzePersonalSymbolCodes(
        initName,
        formattedDate,
        timeStr,
        resolvedBirthLocation
      );
      setResult(computed);
      setShowForm(false);
    } else {
      setShowForm(true);
    }
    profileAppliedRef.current = true;
  }, [birthProfile, resolvedBirthLocation]);

  const runAnalysis = (n: string, d: string, m: string, y: string, bh?: string, bm?: string) => {
    const cleanName = (n || 'Misafir').trim();
    const formattedDate = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const timeStr = bh && bh.trim() !== '' ? `${bh.trim()}:${(bm || '00').trim()}` : undefined;
    const computed = analyzePersonalSymbolCodes(
      cleanName,
      formattedDate,
      timeStr,
      resolvedBirthLocation
    );
    setResult(computed);
    setShowForm(false);
  };

  useEffect(() => {
    if (params.day && params.month && params.year) {
      runAnalysis(params.name || '', params.day, params.month, params.year);
    }
  }, [params.day, params.month, params.year]);

  const handleCalculate = () => {
    Keyboard.dismiss();
    const dNum = parseInt(day, 10);
    const mNum = parseInt(month, 10);
    const yNum = parseInt(year, 10);
    if (
      !day ||
      !month ||
      !year ||
      isNaN(dNum) ||
      isNaN(mNum) ||
      isNaN(yNum) ||
      dNum < 1 ||
      dNum > 31 ||
      mNum < 1 ||
      mNum > 12 ||
      yNum < 1900 ||
      yNum > 2100
    ) {
      Alert.alert('Eksik veya Geçersiz Tarih', 'Lütfen geçerli bir doğum tarihi (Gün, Ay, Yıl) girin.');
      return;
    }
    runAnalysis(fullName, day, month, year, birthHour, birthMinute);
  };

  if (!adminChecked || !isAdmin) {
    return <SacredBackground><View style={{ flex: 1 }} /></SacredBackground>;
  }

  const birthTimePortalItem = result?.codes.find((c) => c.id === 'birth-time-portal');

  return (
    <SacredBackground>
      {/* ÜST BAŞLIK */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#FFF" />
        </TouchableOpacity>
        <View style={{ alignItems: 'center', flex: 1 }}>
          <Text style={styles.headerTitle}>Erk Hayvanları & Sayı İşaretleri</Text>
          <Text style={styles.headerSubtitle}>Doğum Anınıza Özel Sembol Rehberi</Text>
        </View>
        <View style={{ width: 34 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ÖZET BAR VEYA GİRİŞ FORMU */}
        {result && !showForm ? (
          <View style={styles.summaryBar}>
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text style={{ color: '#9CA3AF', fontSize: 11 }}>Doğum Bilgisi:</Text>
              <Text style={{ color: '#FFF', fontSize: 13.5, fontWeight: '800', marginTop: 1 }}>
                {result.birthDate}
                {result.birthTime ? ` • Saat ${result.birthTime}` : ' • Saat girilmedi'}
                {resolvedBirthLocation?.name ? ` • ${resolvedBirthLocation.name}` : ''}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setShowForm(true)}
              style={styles.changeBtn}
              activeOpacity={0.8}
            >
              <Text style={styles.changeBtnText}>Bilgileri Değiştir</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.inputCard}>
            <Text style={styles.inputLabel}>Doğum Tarihiniz</Text>
            <View style={styles.dateRow}>
              <TextInput
                style={[styles.dateInput, { flex: 1 }]}
                value={day}
                onChangeText={setDay}
                placeholder="GG"
                placeholderTextColor="rgba(255,255,255,0.35)"
                keyboardType="number-pad"
                maxLength={2}
              />
              <Text style={styles.dateSlash}>/</Text>
              <TextInput
                style={[styles.dateInput, { flex: 1 }]}
                value={month}
                onChangeText={setMonth}
                placeholder="AA"
                placeholderTextColor="rgba(255,255,255,0.35)"
                keyboardType="number-pad"
                maxLength={2}
              />
              <Text style={styles.dateSlash}>/</Text>
              <TextInput
                style={[styles.dateInput, { flex: 1.4 }]}
                value={year}
                onChangeText={setYear}
                placeholder="YYYY"
                placeholderTextColor="rgba(255,255,255,0.35)"
                keyboardType="number-pad"
                maxLength={4}
              />
            </View>

            <Text style={[styles.inputLabel, { color: '#5EEAD4' }]}>
              Doğum Saatiniz (Opsiyonel)
            </Text>
            <View style={styles.dateRow}>
              <TextInput
                style={[styles.dateInput, { flex: 1 }]}
                value={birthHour}
                onChangeText={setBirthHour}
                placeholder="Saat (14)"
                placeholderTextColor="rgba(255,255,255,0.35)"
                keyboardType="number-pad"
                maxLength={2}
              />
              <Text style={styles.dateSlash}>:</Text>
              <TextInput
                style={[styles.dateInput, { flex: 1 }]}
                value={birthMinute}
                onChangeText={setBirthMinute}
                placeholder="Dakika (30)"
                placeholderTextColor="rgba(255,255,255,0.35)"
                keyboardType="number-pad"
                maxLength={2}
              />
            </View>

            <TouchableOpacity style={styles.calcBtn} onPress={handleCalculate} activeOpacity={0.85}>
              <Ionicons name="sparkles" size={17} color="#000" style={{ marginRight: 8 }} />
              <Text style={styles.calcBtnText}>Rehberimi Aç</Text>
            </TouchableOpacity>
          </View>
        )}

        {result && (
          <>
            {/* 1. BÖLÜM: DOĞADAKİ 4 REHBER HAYVANINIZ */}
            <View style={[styles.sectionCard, { borderColor: 'rgba(16,185,129,0.4)' }]}>
              <Text style={[styles.sectionPill, { color: '#6EE7B7' }]}>
                1. BÖLÜM • REHBER ERK HAYVANLARINIZ
              </Text>
              <Text style={styles.sectionHeading}>
                Sizi Temsil Eden ve Mesaj Taşıyan 4 Rehber Hayvanınız
              </Text>
              <Text style={styles.sectionSub}>
                {result.ancientHigherSelf.higherSelfIdentity.philosophicalSummary}
              </Text>

              {result.ancientHigherSelf.powerAnimals.map((pa) => (
                <View
                  key={pa.id}
                  style={[styles.animalCard, { borderColor: pa.color + '55' }]}
                >
                  <View style={styles.rowBetween}>
                    <Text style={[styles.badgeTag, { color: pa.color }]}>
                      {pa.traditionBadge}
                    </Text>
                    <Text style={{ color: '#9CA3AF', fontSize: 11 }}>{pa.cosmicCoordinate}</Text>
                  </View>

                  <Text style={{ color: '#9CA3AF', fontSize: 11.5, marginTop: 6 }}>
                    {pa.systemTitle}
                  </Text>
                  <Text style={[styles.animalTitle, { color: pa.color }]}>{pa.animalName}</Text>
                  <Text style={{ color: '#FDE68A', fontSize: 12, fontWeight: '600', marginBottom: 10 }}>
                    {pa.secondaryDetail}
                  </Text>

                  <View style={styles.giftBox}>
                    <Text style={styles.boxBodyText}>
                      <Text style={{ fontWeight: '800', color: '#FFF' }}>✦ Doğal Gücünüz: </Text>
                      {pa.coreGift}
                    </Text>
                  </View>

                  <View style={styles.messageBox}>
                    <Text style={[styles.boxBodyText, { color: '#D1FAE5' }]}>
                      <Text style={{ fontWeight: '800', color: '#6EE7B7' }}>
                        🌿 Karşınıza Çıktığında Mesajı:{' '}
                      </Text>
                      {pa.whenYouEncounterIt}
                    </Text>
                  </View>

                  <View style={styles.cautionBox}>
                    <Text style={[styles.boxBodyText, { color: '#FECDD3' }]}>
                      <Text style={{ fontWeight: '800', color: '#FDA4AF' }}>
                        Dikkat Edeceğiniz Nokta:{' '}
                      </Text>
                      {pa.shadowTest}
                    </Text>
                  </View>
                </View>
              ))}
            </View>

            {/* 2. BÖLÜM: KİŞİSEL SAYI İŞARETLERİNİZ */}
            <View style={[styles.sectionCard, { borderColor: 'rgba(212,175,55,0.4)' }]}>
              <Text style={[styles.sectionPill, { color: '#FDE68A' }]}>
                2. BÖLÜM • KİŞİSEL SAYI İŞARETLERİNİZ
              </Text>
              <Text style={styles.sectionHeading}>
                Günlük Hayatta Size Mesaj Taşıyan 3 Gerçek Sayınız
              </Text>
              <Text style={styles.sectionSub}>
                Herkes için aynı olan kalıp saat yorumları yerine; koruyucu gezegeninizin (
                {result.ancientHigherSelf.primaryKamea.planet}) kadim sayı tablosundan ve doğum tarihinizden çıkan kişisel sayılarınız:
              </Text>

              {result.ancientHigherSelf.sacredNumberSignatures.map((sig, idx) => (
                <View key={idx} style={styles.numberCard}>
                  <View style={styles.rowBetween}>
                    <View style={{ flex: 1, paddingRight: 10 }}>
                      <Text style={{ color: '#FDE68A', fontSize: 11, fontWeight: '600' }}>
                        {sig.subtitle}
                      </Text>
                      <Text style={styles.numberTitle}>{sig.label}</Text>
                    </View>
                    <View style={styles.numberBadge}>
                      <Text style={styles.numberBadgeText}>{sig.code}</Text>
                    </View>
                  </View>
                  <Text style={[styles.boxBodyText, { marginTop: 8 }]}>
                    {sig.meaningWhenSeen}
                  </Text>
                </View>
              ))}
            </View>

            {/* 3. BÖLÜM: DOĞUM SAATİ GÖKYÜZÜ NÖBETÇİNİZ */}
            {birthTimePortalItem ? (
              <View style={[styles.sectionCard, { borderColor: 'rgba(45,212,191,0.4)' }]}>
                <Text style={[styles.sectionPill, { color: '#5EEAD4' }]}>
                  3. BÖLÜM • DOĞDUĞUNUZ DAKİKANIN GÖKYÜZÜ ETKİSİ
                </Text>
                <Text style={styles.sectionHeading}>
                  Doğum Saati Gezegeniniz: {result.summaryMetrics.chaldeanHourPlanet} (
                  {result.summaryMetrics.isDayBirth ? 'Gündüz Doğumu' : 'Gece Doğumu'})
                </Text>

                <View style={[styles.giftBox, { marginTop: 8 }]}>
                  <Text style={styles.boxBodyText}>
                    <Text style={{ fontWeight: '800', color: '#5EEAD4' }}>
                      ✦ Gün İçindeki Şanslı Vakitleriniz:{' '}
                    </Text>
                    Doğduğunuz dakika gökyüzünde nöbette olan{' '}
                    {result.summaryMetrics.chaldeanHourPlanet} gezegeni önemli kararlar için doğal destekçinizdir. Gün içinde bu gezegenin saatleri sizin için ekstra akıcı çalışır.
                  </Text>
                </View>

                <View style={[styles.giftBox, { marginTop: 8 }]}>
                  <Text style={styles.boxBodyText}>
                    <Text style={{ fontWeight: '800', color: '#FDE68A' }}>
                      ✦ {result.summaryMetrics.isDayBirth ? 'Gündüz Doğumu:' : 'Gece Doğumu:'}{' '}
                    </Text>
                    {result.summaryMetrics.isDayBirth
                      ? 'Güneş ufkun üzerindeyken doğduğunuz için gücünüzü açık iletişimle, görünür olarak ve doğrudan harekete geçerek kullandığınızda en yüksek verimi alırsınız.'
                      : 'Güneş battıktan sonra doğduğunuz için en güçlü kararlarınız derin sezgiyle, sessiz hazırlıkla ve projelerinizi olgunlaşmadan önce herkese açmadığınızda başarıya ulaşır.'}
                  </Text>
                </View>
              </View>
            ) : (
              <TouchableOpacity
                onPress={() => setShowForm(true)}
                style={styles.addTimeBanner}
                activeOpacity={0.8}
              >
                <Ionicons name="time-outline" size={18} color="#5EEAD4" />
                <Text style={{ color: '#D1D5DB', fontSize: 12, flex: 1, lineHeight: 17 }}>
                  Doğum saatinizi biliyorsanız ekleyerek{' '}
                  <Text style={{ color: '#5EEAD4', fontWeight: '700' }}>
                    Doğum Dakikası Gezegeninizi ve Gece/Gündüz Doğumu
                  </Text>{' '}
                  etkinizi de açabilirsiniz.
                </Text>
              </TouchableOpacity>
            )}

            {/* KAPALI AÇILIR KAYNAK KUTUSU */}
            <View style={styles.sourcesCard}>
              <TouchableOpacity
                onPress={() => setShowSources((p) => !p)}
                style={styles.rowBetween}
                activeOpacity={0.75}
              >
                <Text style={{ color: '#D1D5DB', fontSize: 12.5, fontWeight: '700' }}>
                  Bu Hesaplamalar Hangi Kadim Kaynaklara Dayanır?
                </Text>
                <Ionicons
                  name={showSources ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={COLORS.primary}
                />
              </TouchableOpacity>
              {showSources && (
                <View style={{ marginTop: 10, gap: 6 }}>
                  <Text style={styles.sourceItemText}>
                    • <Text style={{ color: '#FFF', fontWeight: '700' }}>Duygu ve İçgüdü Hayvanı:</Text> Doğum anındaki gerçek Ay derecesinin 27 Ay Durağı sistemindeki karşılığından hesaplanır.
                  </Text>
                  <Text style={styles.sourceItemText}>
                    • <Text style={{ color: '#FFF', fontWeight: '700' }}>Yaşam Gücü Hayvanı:</Text> 21 Mart Bahar Ekinoksu esaslı 12 Hayvanlı Kadim Türk Takviminden (Kaşgarlı Mahmud & Kutadgu Bilig) hesaplanır.
                  </Text>
                  <Text style={styles.sourceItemText}>
                    • <Text style={{ color: '#FFF', fontWeight: '700' }}>Ruhsal İkiz Hayvanı:</Text> 260 günlük Maya Kutsal Doğum Takvimi gün mühründen hesaplanır.
                  </Text>
                  <Text style={styles.sourceItemText}>
                    • <Text style={{ color: '#FFF', fontWeight: '700' }}>Kişisel Sayı İşaretleri:</Text> Doğum saati Güneş doğuş/batış gezegen saatleri (El-Birûnî), İhvân-ı Safâ 7 Gezegen Sayı Kareleri ve Pisagor sayı ilkelerine dayanır.
                  </Text>
                </View>
              )}
            </View>
          </>
        )}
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
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212,175,55,0.18)'
  },
  backBtn: {
    padding: 6,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.05)'
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800'
  },
  headerSubtitle: {
    color: COLORS.primary,
    fontSize: 11,
    marginTop: 2
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 60
  },
  summaryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(12,14,22,0.92)',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    marginBottom: 14
  },
  changeBtn: {
    backgroundColor: 'rgba(212,175,55,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.4)',
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 7
  },
  changeBtnText: {
    color: '#FDE68A',
    fontSize: 11.5,
    fontWeight: '700'
  },
  inputCard: {
    backgroundColor: 'rgba(12,14,22,0.92)',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.3)',
    marginBottom: 14
  },
  inputLabel: {
    color: '#E5E7EB',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14
  },
  dateInput: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    borderRadius: 12,
    paddingVertical: 10,
    textAlign: 'center',
    color: '#FFF',
    fontSize: 14,
    fontWeight: '700'
  },
  dateSlash: {
    color: '#9CA3AF',
    fontSize: 16,
    marginHorizontal: 8
  },
  calcBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center'
  },
  calcBtnText: {
    color: '#000',
    fontSize: 14,
    fontWeight: '800'
  },
  sectionCard: {
    backgroundColor: 'rgba(11,13,20,0.94)',
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    marginBottom: 16
  },
  sectionPill: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 4
  },
  sectionHeading: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 6
  },
  sectionSub: {
    color: '#D1D5DB',
    fontSize: 12.5,
    lineHeight: 18,
    marginBottom: 6
  },
  animalCard: {
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    marginTop: 10
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  badgeTag: {
    fontSize: 11,
    fontWeight: '800'
  },
  animalTitle: {
    fontSize: 20,
    fontWeight: '900',
    marginVertical: 2
  },
  giftBox: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 12,
    padding: 11,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)'
  },
  messageBox: {
    backgroundColor: 'rgba(16,185,129,0.1)',
    borderRadius: 12,
    padding: 11,
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.28)',
    marginTop: 8
  },
  cautionBox: {
    backgroundColor: 'rgba(244,63,94,0.1)',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: 'rgba(244,63,94,0.25)',
    marginTop: 8
  },
  boxBodyText: {
    color: '#E5E7EB',
    fontSize: 12.5,
    lineHeight: 18.5
  },
  numberCard: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    marginTop: 10
  },
  numberTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    marginTop: 2
  },
  numberBadge: {
    backgroundColor: 'rgba(212,175,55,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.45)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6
  },
  numberBadgeText: {
    color: '#FDE68A',
    fontSize: 17,
    fontWeight: '900'
  },
  addTimeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(20,184,166,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(45,212,191,0.3)',
    borderRadius: 16,
    padding: 14,
    marginBottom: 16
  },
  sourcesCard: {
    backgroundColor: 'rgba(11,13,20,0.85)',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)'
  },
  sourceItemText: {
    color: '#9CA3AF',
    fontSize: 11.5,
    lineHeight: 17
  }
});
