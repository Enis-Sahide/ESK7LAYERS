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
import WebLockedAnalysisCard from '@/components/WebLockedAnalysisCard';
import { COLORS } from '@/src/theme';
import { getMe } from '@/src/core/api/client';
import { useAnalysisAccess } from '@/src/hooks/useAnalysisAccess';
import { useBirthProfile } from '@/src/hooks/useBirthProfile';
import {
  analyzePersonalSymbolCodes,
  splitSymbolGivenAndSurname,
  SymbolCodeAnalysisResult
} from '@/src/features/numerology/SymbolCodeEngine';

export default function SymbolCodesMobileScreen() {
  const router = useRouter();
  const { isUnlocked, isLoggedIn } = useAnalysisAccess('symbol-codes');
  const [accountName, setAccountName] = useState('');

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const me: any = await getMe();
        if (mounted && (me?.fullName || me?.name || me?.user?.fullName)) {
          setAccountName(me.fullName || me.name || me.user.fullName);
        }
      } catch {
        // misafir veya çevrimdışı kullanımda devam et
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const params = useLocalSearchParams<{
    name?: string;
    surname?: string;
    day?: string;
    month?: string;
    year?: string;
  }>();

  const initialSplit = splitSymbolGivenAndSurname(params.name || '', params.surname);
  const [firstName, setFirstName] = useState(initialSplit.givenNames);
  const [surname, setSurname] = useState(initialSplit.surname);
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
    const rawSavedName = birthProfile.fullName || accountName || '';
    const sp = splitSymbolGivenAndSurname(rawSavedName);
    const initGiven = firstName || sp.givenNames;
    const initSurname = surname || sp.surname;
    let d = day;
    let m = month;
    let y = year;
    let bh = birthHour;
    let bm = birthMinute;

    if (!firstName && !surname && rawSavedName) {
      setFirstName(sp.givenNames);
      setSurname(sp.surname);
    }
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
        initGiven || 'Misafir',
        formattedDate,
        timeStr,
        resolvedBirthLocation,
        initSurname
      );
      setResult(computed);
      setShowForm(false);
    } else {
      setShowForm(true);
    }
    profileAppliedRef.current = true;
  }, [birthProfile, accountName, resolvedBirthLocation]);

  const runAnalysis = (
    givenN: string,
    surN: string,
    d: string,
    m: string,
    y: string,
    bh?: string,
    bm?: string
  ) => {
    const cleanGiven = (givenN || 'Misafir').trim();
    const formattedDate = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const timeStr = bh && bh.trim() !== '' ? `${bh.trim()}:${(bm || '00').trim()}` : undefined;
    const computed = analyzePersonalSymbolCodes(
      cleanGiven,
      formattedDate,
      timeStr,
      resolvedBirthLocation,
      surN.trim()
    );
    setResult(computed);
    setShowForm(false);
  };

  useEffect(() => {
    if (params.day && params.month && params.year) {
      const sp = splitSymbolGivenAndSurname(params.name || '', params.surname);
      runAnalysis(sp.givenNames, sp.surname, params.day, params.month, params.year);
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
    runAnalysis(firstName, surname, day, month, year, birthHour, birthMinute);
  };

  const birthTimePortalItem = result?.codes.find((c) => c.id === 'birth-time-portal');

  return (
    <SacredBackground>
      {/* ÜST BAŞLIK */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#FFF" />
        </TouchableOpacity>
        <View style={{ alignItems: 'center', flex: 1 }}>
          <Text style={styles.headerTitle}>Üst Benlik Sembol & Mesaj Rehberi</Text>
          <Text style={styles.headerSubtitle}>Kişisel Sembol ve Eşzamanlı Mesaj Sözlüğü</Text>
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
              <Text style={{ color: '#9CA3AF', fontSize: 11 }}>Analiz Bilgisi:</Text>
              <Text style={{ color: '#FFF', fontSize: 13, fontWeight: '800', marginTop: 1 }}>
                {result.fullName && result.fullName !== 'Misafir' ? `${result.fullName} • ` : ''}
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
            <Text style={[styles.inputLabel, { color: '#FDE68A' }]}>
              Öz Adınız (Varsa 2. Adınız)
            </Text>
            <TextInput
              style={styles.textInput}
              value={firstName}
              onChangeText={setFirstName}
              placeholder="Örn: Ahmet veya Mehmet Ali"
              placeholderTextColor="rgba(255,255,255,0.35)"
            />

            <Text style={[styles.inputLabel, { color: '#FDE68A' }]}>Soyadınız</Text>
            <TextInput
              style={styles.textInput}
              value={surname}
              onChangeText={setSurname}
              placeholder="Örn: Yılmaz"
              placeholderTextColor="rgba(255,255,255,0.35)"
            />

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
            {!isLoggedIn ? (
              <View style={[styles.sectionCard, { borderColor: 'rgba(212,175,55,0.45)', alignItems: 'center' }]}>
                <Ionicons name="lock-closed" size={28} color={COLORS.primary} style={{ marginBottom: 8 }} />
                <Text style={[styles.sectionPill, { color: '#6EE7B7', textAlign: 'center' }]}>
                  1. REHBER HAYVANINIZ ({result.ancientHigherSelf.powerAnimals[0]?.animalName}) HESAPLANDI
                </Text>
                <Text style={[styles.sectionHeading, { textAlign: 'center', marginTop: 4 }]}>
                  Ücretsiz Temel Özetinizi Açmak İçin Giriş Yapın
                </Text>
                <Text style={[styles.sectionSub, { textAlign: 'center' }]}>
                  İlk Rehber Erk Hayvanınızın ve birincil Üst Benlik sayı işaretinizin temel mesajını ücretsiz okumak için giriş yapın veya ücretsiz hesabınızı açın.
                </Text>
                <TouchableOpacity
                  style={[styles.calcBtn, { width: '100%' }]}
                  onPress={() => router.push('/(auth)/login')}
                  activeOpacity={0.85}
                >
                  <Ionicons name="log-in-outline" size={18} color="#000" style={{ marginRight: 8 }} />
                  <Text style={styles.calcBtnText}>Ücretsiz Giriş Yap / Üye Ol</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                {!isUnlocked && (
                  <View style={{ marginBottom: 14 }}>
                    <WebLockedAnalysisCard
                      title="Üst Benlik Sembol & Mesaj Rehberi"
                      analysisType="symbol-codes"
                    />
                  </View>
                )}

                {/* 1. BÖLÜM: DOĞADA VE RÜYADA KARŞINIZA ÇIKAN 4 REHBER HAYVANINIZ */}
                <View style={[styles.sectionCard, { borderColor: 'rgba(16,185,129,0.4)' }]}>
                  <Text style={[styles.sectionPill, { color: '#6EE7B7' }]}>
                    1. BÖLÜM • REHBER ERK HAYVANI MESAJLARINIZ{!isUnlocked ? ' (1/4 ÜCRETSİZ ÖNİZLEME)' : ''}
                  </Text>
                  <Text style={styles.sectionHeading}>
                    Doğada ve Rüyada Size Mesaj Taşıyan 4 Rehber Hayvanınız
                  </Text>
                  <Text style={styles.sectionSub}>
                    {result.ancientHigherSelf.higherSelfIdentity.philosophicalSummary}
                  </Text>

                  {(isUnlocked
                    ? result.ancientHigherSelf.powerAnimals
                    : result.ancientHigherSelf.powerAnimals.slice(0, 1)
                  ).map((pa) => (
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
                          <Text style={{ fontWeight: '800', color: '#FFF' }}>✦ Temsil Ettiği Öz Güç: </Text>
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
                            Dikkat Uyarısı:{' '}
                          </Text>
                          {pa.shadowTest}
                        </Text>
                      </View>
                    </View>
                  ))}

                  {!isUnlocked &&
                    result.ancientHigherSelf.powerAnimals.slice(1).map((pa) => (
                      <View
                        key={pa.id}
                        style={[
                          styles.animalCard,
                          { borderColor: 'rgba(255,255,255,0.16)', borderStyle: 'dashed' }
                        ]}
                      >
                        <View style={styles.rowBetween}>
                          <Text style={[styles.badgeTag, { color: pa.color }]}>
                            {pa.traditionBadge}
                          </Text>
                          <Text style={{ color: '#FDE68A', fontSize: 11, fontWeight: '700' }}>
                            🔒 Kilitli
                          </Text>
                        </View>
                        <Text style={{ color: '#9CA3AF', fontSize: 11.5, marginTop: 6 }}>
                          {pa.systemTitle}
                        </Text>
                        <Text style={{ color: '#D1D5DB', fontSize: 12, marginTop: 6, lineHeight: 18 }}>
                          Bu kadim gelenekteki kişisel rehber hayvanınızı ve rüya/eşzamanlılık mesajını görmek için tam rehberi (333 TL • 24 Saat Sınırsız) açın.
                        </Text>
                      </View>
                    ))}
                </View>

                {/* 2. BÖLÜM: KİŞİSEL SAYI VE SEMBOL MESAJ SÖZLÜĞÜNÜZ */}
                <View style={[styles.sectionCard, { borderColor: 'rgba(212,175,55,0.4)' }]}>
                  <Text style={[styles.sectionPill, { color: '#FDE68A' }]}>
                    2. BÖLÜM • KİŞİSEL SAYI & SEMBOL MESAJ SÖZLÜĞÜNÜZ{!isUnlocked ? ' (1/6 ÜCRETSİZ ÖNİZLEME)' : ''}
                  </Text>
                  <Text style={styles.sectionHeading}>
                    Bu Sayı veya Sembolleri Gördüğünüzde Üst Benliğiniz Ne Mesaj Veriyor?
                  </Text>
                  <Text style={styles.sectionSub}>
                    Saatte, plakada, kapı numarasında, fişte veya rüyanızda size özel aşağıdaki 6 işaret dikkat çekecek şekilde karşınıza çıktığında, o anki anlamı ve uygulamanız gereken adım:
                  </Text>

                  {(isUnlocked
                    ? result.higherSelfSignMessages
                    : result.higherSelfSignMessages.slice(0, 1)
                  ).map((msg) => (
                    <View
                      key={msg.id}
                      style={[styles.animalCard, { borderColor: msg.color + '55' }]}
                    >
                      <View style={[styles.rowBetween, { flexWrap: 'wrap', gap: 6 }]}>
                        <Text style={[styles.badgeTag, { color: msg.color }]}>
                          {msg.roleBadge}
                        </Text>
                        <View style={[styles.signCodeBadge, { borderColor: msg.color + '66' }]}>
                          <Text style={styles.signCodeText}>{msg.signCode}</Text>
                        </View>
                      </View>

                      <Text style={styles.signTitle}>{msg.title}</Text>
                      <Text style={{ color: '#FDE68A', fontSize: 12, fontWeight: '600', marginBottom: 10 }}>
                        Eşlik Eden Sembol: <Text style={{ color: '#FFF' }}>{msg.associatedSymbol}</Text>
                      </Text>

                      <View style={styles.giftBox}>
                        <Text style={styles.boxBodyText}>
                          <Text style={{ fontWeight: '800', color: '#FDE68A' }}>
                            ✦ Karşınıza Çıktığında Üst Benliğinizin Mesajı:{'\n'}
                          </Text>
                          {msg.whenSeenMessage}
                        </Text>
                      </View>

                      <View style={styles.messageBox}>
                        <Text style={[styles.boxBodyText, { color: '#D1FAE5' }]}>
                          <Text style={{ fontWeight: '800', color: '#6EE7B7' }}>
                            ➜ O An Yapmanız Gereken Adım:{'\n'}
                          </Text>
                          {msg.immediateAction}
                        </Text>
                      </View>
                    </View>
                  ))}

                  {!isUnlocked &&
                    result.higherSelfSignMessages.slice(1).map((msg) => (
                      <View
                        key={msg.id}
                        style={[
                          styles.animalCard,
                          { borderColor: 'rgba(255,255,255,0.16)', borderStyle: 'dashed' }
                        ]}
                      >
                        <View style={styles.rowBetween}>
                          <Text style={[styles.badgeTag, { color: msg.color }]}>
                            {msg.roleBadge}
                          </Text>
                          <Text style={{ color: '#FDE68A', fontSize: 11, fontWeight: '700' }}>
                            🔒 Kilitli İşaret
                          </Text>
                        </View>
                        <Text style={{ color: '#D1D5DB', fontSize: 12, marginTop: 6, lineHeight: 18 }}>
                          Size özel bu saat/sayı kodunu gördüğünüzde Üst Benliğinizin verdiği mesajı ve eylem adımını okumak için tam rehberi açın.
                        </Text>
                      </View>
                    ))}
                </View>

                {!isUnlocked ? (
                  <View style={{ marginBottom: 14 }}>
                    <WebLockedAnalysisCard
                      title="Tüm 4 Erk Hayvanı & 6 Kişisel İşareti Aç"
                      analysisType="symbol-codes"
                    />
                  </View>
                ) : birthTimePortalItem ? (
                  <View style={[styles.sectionCard, { borderColor: 'rgba(45,212,191,0.4)' }]}>
                    <Text style={[styles.sectionPill, { color: '#5EEAD4' }]}>
                      3. BÖLÜM • DOĞDUĞUNUZ DAKİKANIN MESAJ KANALI
                    </Text>
                    <Text style={styles.sectionHeading}>
                      Gökyüzü Nöbetçi Gezegeniniz: {result.summaryMetrics.chaldeanHourPlanet} (
                      {result.summaryMetrics.isDayBirth ? 'Gündüz Doğumu' : 'Gece Doğumu'})
                    </Text>

                    <View style={[styles.giftBox, { marginTop: 8 }]}>
                      <Text style={styles.boxBodyText}>
                        <Text style={{ fontWeight: '800', color: '#5EEAD4' }}>
                          ✦ İşaretlerin En Açık Geldiği Vakitler:{' '}
                        </Text>
                        Doğduğunuz dakika gökyüzünde nöbette olan{' '}
                        {result.summaryMetrics.chaldeanHourPlanet} gezegeni sizin özel haberleşme kanalınızdır. Gün içinde bu gezegenin saatlerinde aklınıza düşen ani fikirler, gelen telefonlar ve karşılaştığınız semboller doğrudan yol gösterici mesaj taşır.
                      </Text>
                    </View>

                    <View style={[styles.giftBox, { marginTop: 8 }]}>
                      <Text style={styles.boxBodyText}>
                        <Text style={{ fontWeight: '800', color: '#FDE68A' }}>
                          ✦ {result.summaryMetrics.isDayBirth ? 'Gündüz Doğumu Mesaj Biçimi:' : 'Gece Doğumu Mesaj Biçimi:'}{' '}
                        </Text>
                        {result.summaryMetrics.isDayBirth
                          ? 'Güneş ufkun üzerindeyken doğduğunuz için üst benlik mesajlarınız size çoğunlukla dış dünyadan; insanların kurduğu bir cümle, karşınıza çıkan açık bir fırsat veya görsel bir sembol üzerinden gelir.'
                          : 'Güneş battıktan sonra doğduğunuz için en güçlü üst benlik mesajlarınız rüyalar, uykuya geçiş anındaki içe doğuşlar ve yalnız kaldığınızda beliren sessiz sezgiler üzerinden gelir.'}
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
                        Doğum Dakikası Gökyüzü Elçinizi ve Mesaj Alma Biçiminizi
                      </Text>{' '}
                      de görebilirsiniz.
                    </Text>
                  </TouchableOpacity>
                )}

                {/* EN ALTTA TEK BÜTÜN HALİNDE KAYNAKÇA KUTUSU */}
                <View style={styles.sourcesCard}>
                  <TouchableOpacity
                    onPress={() => setShowSources((p) => !p)}
                    style={styles.rowBetween}
                    activeOpacity={0.75}
                  >
                    <Text style={{ color: '#D1D5DB', fontSize: 12.5, fontWeight: '700' }}>
                      Yararlanılan Kaynaklar ve Ekoller
                    </Text>
                    <Ionicons
                      name={showSources ? 'chevron-up' : 'chevron-down'}
                      size={18}
                      color={COLORS.primary}
                    />
                  </TouchableOpacity>
                  {showSources && (
                    <View style={{ marginTop: 10 }}>
                      <Text style={styles.sourceItemText}>
                        Bu rehberdeki sembol ve sayı mesajları; Vedik astronomideki 27 Ay Durağı (Nakşatra) doğa arketipleri, Kaşgarlı Mahmud (Dîvânu Lugâti’t-Türk) ve Yusuf Has Hacib (Kutadgu Bilig) tarafından aktarılan 21 Mart ekinoksu esaslı 12 Hayvanlı Kadim Türk Takvimi, 260 günlük Maya Kutsal Doğum Takvimi (Tzolk&apos;in), Batlamyus ve El-Birûnî&apos;nin astronomik gezegen saatleri sistemi, İhvân-ı Safâ risalelerindeki 7 gezegen sayı kareleri, Pisagor sayı ilkeleri, Antik Çin Lo Shu matrisi, Cheiro&apos;nun Kalde bileşik sembol tabletleri ve Klasik Batı Numerolojisi literatürü (L. Dow Balliett, Juno Jordan, Faith Javane & Dusty Bunker, Matthew O. Goodwin, David A. Phillips) bir arada sentezlenerek hazırlanmıştır.
                      </Text>
                    </View>
                  )}
                </View>
              </>
            )}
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
    fontSize: 16.5,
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
  textInput: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: '#FFF',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 14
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
  signTitle: {
    color: '#FFFFFF',
    fontSize: 16.5,
    fontWeight: '800',
    marginTop: 6,
    marginBottom: 2
  },
  signCodeBadge: {
    backgroundColor: 'rgba(212,175,55,0.14)',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 4
  },
  signCodeText: {
    color: '#FDE68A',
    fontSize: 12.5,
    fontWeight: '900'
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
    lineHeight: 17.5
  }
});
