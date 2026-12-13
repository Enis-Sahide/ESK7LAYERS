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
  SymbolCodeAnalysisResult,
  PersonalSymbolCodeItem,
  SourceTraditionType
} from '@/src/features/numerology/SymbolCodeEngine';

const SOURCE_BADGE_COLORS: Record<SourceTraditionType, { color: string; bg: string; border: string }> = {
  'Kadim Kaynak': { color: '#34D399', bg: 'rgba(52,211,153,0.12)', border: 'rgba(52,211,153,0.4)' },
  'Erken 20. yy Klasik': { color: '#D4AF37', bg: 'rgba(212,175,55,0.12)', border: 'rgba(212,175,55,0.4)' },
  '20. yy Batı Numerolojisi': { color: '#38BDF8', bg: 'rgba(56,189,248,0.12)', border: 'rgba(56,189,248,0.4)' },
  'Modern Sentez': { color: '#C084FC', bg: 'rgba(192,132,252,0.12)', border: 'rgba(192,132,252,0.4)' }
};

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
  const birthProfile = useBirthProfile();
  const profileAppliedRef = React.useRef(false);
  const [result, setResult] = useState<SymbolCodeAnalysisResult | null>(null);
  const [selectedBodyId, setSelectedBodyId] = useState<string>('body-karmic-soul');
  const [showAllExpanded, setShowAllExpanded] = useState<boolean>(false);

  const resolvedBirthLocation = React.useMemo(() => {
    const city = birthProfile?.birthCity;
    if (!city) return undefined;
    const lat = typeof city.lat === 'number' ? city.lat : city.latitude;
    const lon = typeof city.lon === 'number' ? city.lon : city.longitude;
    if (typeof lat === 'number' && typeof lon === 'number' && Number.isFinite(lat) && Number.isFinite(lon)) {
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
    if (d && m && y && !result) {
      const formattedDate = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const timeStr = bh && bh.trim() !== '' ? `${bh.trim()}:${(bm || '00').trim()}` : undefined;
      const computed = analyzePersonalSymbolCodes(initName, formattedDate, timeStr, resolvedBirthLocation);
      setResult(computed);
      if (timeStr) setSelectedBodyId('birth-time-portal');
    }
    profileAppliedRef.current = true;
  }, [birthProfile, resolvedBirthLocation]);

  const runAnalysis = (n: string, d: string, m: string, y: string, bh?: string, bm?: string) => {
    const cleanName = (n || 'Misafir').trim();
    const formattedDate = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const timeStr = bh && bh.trim() !== '' ? `${bh.trim()}:${(bm || '00').trim()}` : undefined;
    const computed = analyzePersonalSymbolCodes(cleanName, formattedDate, timeStr, resolvedBirthLocation);
    setResult(computed);
    if (timeStr) {
      setSelectedBodyId('birth-time-portal');
    }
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
    if (!day || !month || !year || isNaN(dNum) || isNaN(mNum) || isNaN(yNum) || dNum < 1 || dNum > 31 || mNum < 1 || mNum > 12 || yNum < 1900 || yNum > 2100) {
      Alert.alert('Eksik veya Geçersiz Tarih', 'Lütfen geçerli bir doğum tarihi (Gün, Ay, Yıl) girin.');
      return;
    }
    runAnalysis(fullName, day, month, year, birthHour, birthMinute);
  };

  const coreBodyCodes = result
    ? [
        result.codes.find((c) => c.id === 'body-karmic-soul'),
        result.codes.find((c) => c.id === 'body-field-code'),
        result.codes.find((c) => c.id === 'karmic-debt'),
        result.codes.find((c) => c.id === 'birth-code'),
        result.codes.find((c) => c.id === 'life-path'),
        result.codes.find((c) => c.id === 'planet-ruler'),
        result.codes.find((c) => c.id === 'birth-time-portal')
      ].filter((c): c is PersonalSymbolCodeItem => Boolean(c))
    : [];

  const renderDetailCard = (codeItem: PersonalSymbolCodeItem) => (
    <View
      key={codeItem.id}
      style={[styles.detailCard, { borderColor: codeItem.color + '66' }]}
    >
      <View style={styles.detailHeader}>
        <View style={{ flex: 1 }}>
          <View style={styles.detailBadgeRow}>
            <Text style={[styles.detailLayerBadge, { color: codeItem.color }]}>
              {codeItem.layerBadge}
            </Text>
            {codeItem.sourceOrigin && (() => {
              const b = SOURCE_BADGE_COLORS[codeItem.sourceOrigin.tradition] || SOURCE_BADGE_COLORS['Modern Sentez'];
              return (
                <View style={[styles.sourcePill, { backgroundColor: b.bg, borderColor: b.border }]}>
                  <Text style={[styles.sourcePillText, { color: b.color }]}>
                    {codeItem.sourceOrigin.tradition}
                  </Text>
                </View>
              );
            })()}
          </View>
          <Text style={styles.detailTitle}>
            {codeItem.title}:{' '}
            <Text style={{ color: codeItem.color }}>{codeItem.codeValue}</Text>
          </Text>
          <Text style={styles.detailArchetype}>{codeItem.archetypeTitle}</Text>
        </View>
      </View>

      <View style={styles.summaryBox}>
        <Text style={styles.summaryBoxHeading}>Bu Kod Sizin İçin Ne Anlama Geliyor?</Text>
        <Text style={styles.summaryBoxText}>{codeItem.summary}</Text>
      </View>

      <View style={styles.formulaBox}>
        <Text style={styles.formulaText}>
          <Text style={styles.formulaLabel}>Hesaplama: </Text>
          {codeItem.calculationFormula}
        </Text>
        {codeItem.sourceOrigin && (
          <Text style={[styles.formulaText, { marginTop: 4, color: '#9CA3AF' }]}>
            <Text style={styles.formulaLabel}>Kaynak ({codeItem.sourceOrigin.tradition}): </Text>
            {codeItem.sourceOrigin.citation}
          </Text>
        )}
      </View>

      {codeItem.sections.map((sec, sIdx) => (
        <View key={sIdx} style={styles.deepSectionBox}>
          <Text style={[styles.deepSectionHeading, { color: codeItem.color }]}>
            {sec.heading}
          </Text>
          <Text style={styles.deepSectionContent}>{sec.content}</Text>
        </View>
      ))}

      <View style={styles.triggerBox}>
        <Text style={styles.triggerTitle}>
          🏛️ KADİM KAYNAK SEMBOL & KUTSAL GEOMETRİ KARŞILIĞI
        </Text>
        <Text style={styles.triggerMeta}>
          <Text style={{ color: '#D4AF37', fontWeight: '700' }}>Kadim Sembol: </Text>
          {codeItem.higherSelfTrigger.totemSymbol}
        </Text>
        <Text style={styles.triggerMeta}>
          <Text style={{ color: '#D4AF37', fontWeight: '700' }}>Kutsal Geometri: </Text>
          {codeItem.higherSelfTrigger.geometricSymbol}
        </Text>
      </View>
    </View>
  );

  if (!adminChecked || !isAdmin) {
    return (
      <SacredBackground>
        <View style={{ flex: 1 }} />
      </SacredBackground>
    );
  }

  return (
    <SacredBackground>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            Üst Benlik Sembol & Kodlar
          </Text>
          <Text style={styles.headerSubtitle}>
            Beden Haritası Çekirdek Kodları & Saat Rehberi
          </Text>
        </View>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* GİRİŞ KARTI */}
        <View style={styles.inputCard}>
          <View style={styles.badgePill}>
            <Ionicons name="key-outline" size={13} color={COLORS.primary} />
            <Text style={styles.badgePillText}>BEDEN HARİTASI ÇEKİRDEK KODLARI</Text>
          </View>

          <Text style={styles.inputLabel}>Doğum Tarihiniz (Beden Haritası Kodları)</Text>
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

          <Text style={[styles.inputLabel, { color: '#2DD4BF' }]}>
            Doğum Saatiniz (Opsiyonel • İlk Nefes Kapısı & Keldani Nöbetçi Gezegen)
          </Text>
          <View style={styles.dateRow}>
            <TextInput
              style={[styles.dateInput, { flex: 1 }]}
              value={birthHour}
              onChangeText={setBirthHour}
              placeholder="Saat (Örn: 14)"
              placeholderTextColor="rgba(255,255,255,0.35)"
              keyboardType="number-pad"
              maxLength={2}
            />
            <Text style={styles.dateSlash}>:</Text>
            <TextInput
              style={[styles.dateInput, { flex: 1 }]}
              value={birthMinute}
              onChangeText={setBirthMinute}
              placeholder="Dakika (Örn: 26)"
              placeholderTextColor="rgba(255,255,255,0.35)"
              keyboardType="number-pad"
              maxLength={2}
            />
          </View>

          <TouchableOpacity style={styles.calcBtn} onPress={handleCalculate} activeOpacity={0.85}>
            <Ionicons name="sparkles" size={18} color="#000" style={{ marginRight: 8 }} />
            <Text style={styles.calcBtnText}>Kişisel Kodları & Sembolleri Çöz</Text>
          </TouchableOpacity>
        </View>

        {result && (
          <>
            {/* YENİ 1. BÖLÜM: 4 KADİM GELENEKTEN ASTRONOMİK ERK HAYVANLARINIZ */}
            <View style={[styles.sectionCard, { borderColor: 'rgba(16,185,129,0.45)' }]}>
              <Text style={[styles.sectionPill, { color: '#6EE7B7' }]}>
                4 KADİM KÜLTÜR • ASTRONOMİK ERK HAYVANLARINIZ (SYNTHEMATA)
              </Text>
              <Text style={styles.sectionHeading}>
                Üst Benlik Erk Hayvanlarınız & Doğadaki İşaret Dili
              </Text>
              <Text style={[styles.sectionSub, { color: '#FDE68A', fontWeight: '700', marginBottom: 4 }]}>
                Mühür: {result.ancientHigherSelf.higherSelfIdentity.daimonTitle}
              </Text>
              <Text style={styles.sectionSub}>
                {result.ancientHigherSelf.higherSelfIdentity.philosophicalSummary}
              </Text>

              {result.ancientHigherSelf.powerAnimals.map((pa) => (
                <View
                  key={pa.id}
                  style={[styles.syncCard, { borderColor: pa.color + '66', marginTop: 10 }]}
                >
                  <Text style={[styles.syncSourceTag, { color: pa.color }]}>
                    {pa.traditionBadge} • {pa.cosmicCoordinate}
                  </Text>
                  <Text style={{ color: '#9CA3AF', fontSize: 11, fontWeight: '600', marginTop: 2 }}>
                    {pa.systemTitle}
                  </Text>
                  <Text style={[styles.syncTitle, { color: pa.color, fontSize: 17, marginTop: 2 }]}>
                    {pa.animalName}
                  </Text>
                  <Text style={{ color: '#FDE68A', fontSize: 11.5, fontWeight: '700', marginTop: 2 }}>
                    {pa.secondaryDetail}
                  </Text>
                  <Text style={{ color: '#9CA3AF', fontSize: 11, marginTop: 2, marginBottom: 8 }}>
                    {pa.realmOrElement}
                  </Text>

                  <Text style={styles.syncWhenText}>
                    <Text style={{ fontWeight: '800', color: '#FFF' }}>✦ Ruhsal Erk & Yetenek: </Text>
                    {pa.coreGift}
                  </Text>

                  <View style={[styles.syncActionBox, { marginTop: 8 }]}>
                    <Text style={styles.syncActionText}>
                      <Text style={{ fontWeight: '800', color: '#6EE7B7' }}>
                        🦅 Karşınıza Çıktığında Mesajı:{' '}
                      </Text>
                      {pa.whenYouEncounterIt}
                    </Text>
                  </View>

                  <View
                    style={{
                      marginTop: 8,
                      padding: 10,
                      borderRadius: 10,
                      backgroundColor: 'rgba(244,63,94,0.12)',
                      borderWidth: 1,
                      borderColor: 'rgba(244,63,94,0.3)'
                    }}
                  >
                    <Text style={{ color: '#FECDD3', fontSize: 12, lineHeight: 17 }}>
                      <Text style={{ fontWeight: '800', color: '#FDA4AF' }}>⚠️ Gölge Sınavı: </Text>
                      {pa.shadowTest}
                    </Text>
                  </View>

                  <Text style={{ color: '#9CA3AF', fontSize: 10.5, marginTop: 8 }}>
                    Kaynak: {pa.sourceCitation}
                  </Text>
                </View>
              ))}
            </View>

            {/* YENİ 2. BÖLÜM: HAKİKİ KADİM GEZEGEN KAMEA (VEFK) & PİSAGOR SAYI MÜHÜRLERİ */}
            <View style={[styles.sectionCard, { borderColor: 'rgba(212,175,55,0.45)' }]}>
              <Text style={[styles.sectionPill, { color: '#FDE68A' }]}>
                İHVÂN-I SAFÂ • AGRİPPA • PİSAGOR ARİTMETİK TEOLOJİSİ
              </Text>
              <Text style={styles.sectionHeading}>
                7 Gezegen Kamea (Vefk) & Kadim Sayı Mühürleriniz
              </Text>
              <Text style={styles.sectionSub}>
                Modern &ldquo;melek sayısı&rdquo; kurgularından farklı olarak kadim gelenekte sayı mesajları, yönetici gezegeninizin Kutsal Kamea (Vefk) matris sabitleri ({result.ancientHigherSelf.primaryKamea.planet}: Satır Kodu {result.ancientHigherSelf.primaryKamea.rowConstant} • Toplam {result.ancientHigherSelf.primaryKamea.totalSum}) ve Pisagor Monad–Dekad yasaları üzerinden okunur:
              </Text>

              {result.ancientHigherSelf.sacredNumberSignatures.map((sig, idx) => (
                <View
                  key={idx}
                  style={[styles.syncCard, { borderColor: 'rgba(212,175,55,0.4)', marginTop: 10 }]}
                >
                  <View style={styles.syncHeaderRow}>
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <Text style={[styles.syncSourceTag, { color: '#34D399' }]}>
                        {sig.originTradition}
                      </Text>
                      <Text style={styles.syncTitle}>{sig.label}</Text>
                    </View>
                    <View style={[styles.syncCodeBadge, { borderColor: COLORS.primary }]}>
                      <Text style={[styles.syncCodeBadgeText, { color: '#FDE68A' }]}>
                        {sig.code}
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.syncWhenText, { marginTop: 6 }]}>{sig.meaningWhenSeen}</Text>
                </View>
              ))}
            </View>

            <TouchableOpacity
              onPress={() => setShowAllExpanded((p) => !p)}
              style={[
                styles.expandAllBanner,
                showAllExpanded && { borderColor: '#10B981', backgroundColor: 'rgba(16,185,129,0.15)' }
              ]}
            >
              <Ionicons
                name={showAllExpanded ? 'contract-outline' : 'book-outline'}
                size={16}
                color={showAllExpanded ? '#6EE7B7' : COLORS.primary}
              />
              <Text style={styles.expandAllBannerText}>
                {showAllExpanded
                  ? 'Seçili Kart Görünümüne Dön'
                  : 'Tüm Kodların Açıklamalarını Aynı Anda Aç'}
              </Text>
            </TouchableOpacity>

            {/* 1. BÖLÜM: BEDEN HARİTASI ÇEKİRDEK KODLARI */}
            <View style={[styles.sectionCard, { borderColor: 'rgba(56,189,248,0.4)' }]}>
              <Text style={[styles.sectionPill, { color: '#38BDF8' }]}>
                1. BÖLÜM • BEDEN HARİTASI ÇEKİRDEK KODLARINIZ ({result.birthDate}
                {result.birthTime ? ` • ${result.birthTime}` : ''})
              </Text>
              <Text style={styles.sectionHeading}>
                Beden Haritası 5 Çekirdek Giriş Kodunuz
              </Text>
              <Text style={styles.sectionSub}>
                Doğum tarihinizden hesaplanan ve günlük hayatta takip edebileceğiniz çekirdek Beden Haritası kodlarınız (Ruh Özü: {result.summaryMetrics.embeddedRuhKodu}, Matris Alanı: {result.summaryMetrics.birthMatrixFieldCode}, Karmik: {result.summaryMetrics.primaryKarmicCode}, Doğum & Yol: {result.summaryMetrics.lifePathCode}, Gezegen: {result.summaryMetrics.lifePathPlanetName}):
              </Text>

              <View style={styles.codesGrid}>
                {coreBodyCodes.map((item) => {
                  const isSelected = selectedBodyId === item.id && !showAllExpanded;
                  return (
                    <TouchableOpacity
                      key={item.id}
                      style={[
                        styles.codeGridItem,
                        isSelected && {
                          borderColor: '#38BDF8',
                          backgroundColor: 'rgba(56,189,248,0.14)'
                        }
                      ]}
                      onPress={() => {
                        setSelectedBodyId(item.id);
                        setShowAllExpanded(false);
                      }}
                      activeOpacity={0.82}
                    >
                      <Text style={[styles.codeShortTitle, { color: '#38BDF8' }]} numberOfLines={1}>
                        {item.shortTitle}
                      </Text>
                      <Text style={[styles.codeBigVal, { color: item.color }]} numberOfLines={1}>
                        {item.codeValue}
                      </Text>
                      <Text style={styles.codeSubLabel} numberOfLines={1}>
                        {item.subLabel}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {(showAllExpanded
                ? coreBodyCodes
                : [coreBodyCodes.find((c) => c.id === selectedBodyId) || coreBodyCodes[0]].filter(Boolean)
              ).map((item) => renderDetailCard(item!))}
            </View>

            {/* 2. BÖLÜM: GÜNLÜK HAYATTA KARŞINIZA ÇIKAN 3 ÇEKİRDEK EŞZAMANLILIK MESAJI */}
            <View style={styles.sectionCard}>
              <Text style={[styles.sectionPill, { color: '#38BDF8' }]}>
                2. BÖLÜM • BEDEN HARİTASI CANLI UYANIŞ & SAAT MESAJLARI
              </Text>
              <Text style={styles.sectionHeading}>
                Günlük Hayatta Takip Edeceğiniz 3 Çekirdek Saat & Eşzamanlılık Kodu
              </Text>
              <Text style={styles.sectionSub}>
                Üst Benliğiniz sizinle rastgele her sayı üzerinden değil, doğrudan yukarıdaki Beden Haritası çekirdek kodlarınız üzerinden konuşur:
              </Text>

              {result.synchronicitySignals.map((sig, idx) => (
                <View
                  key={idx}
                  style={[styles.syncCard, { borderColor: sig.color + '55' }]}
                >
                  <View style={styles.syncHeaderRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.syncSourceTag, { color: sig.color }]}>
                        {sig.sourceCodeName}
                      </Text>
                      <Text style={styles.syncTitle}>{sig.title}</Text>
                    </View>
                    <View style={[styles.syncCodeBadge, { borderColor: sig.color }]}>
                      <Text style={[styles.syncCodeBadgeText, { color: sig.color }]}>
                        {sig.code}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.syncTotemText}>
                    Eşleşen Sembol:{' '}
                    <Text style={{ color: '#FFF', fontWeight: '700' }}>{sig.symbolArchetype}</Text>
                  </Text>

                  <Text style={styles.syncWhenText}>{sig.whenYouSeeIt}</Text>

                  <View style={styles.syncActionBox}>
                    <Text style={styles.syncActionText}>
                      <Text style={{ fontWeight: '700', color: '#34D399' }}>Ne Yapmalısınız? </Text>
                      {sig.actionStep}
                    </Text>
                  </View>
                </View>
              ))}
            </View>

            {/* KAYNAK & METODOLOJİ ŞEFFAFLIĞI */}
            <View style={[styles.sectionCard, { borderColor: 'rgba(255,255,255,0.12)' }]}>
              <Text style={[styles.sectionPill, { color: COLORS.primary }]}>
                KAYNAK & METODOLOJİ ŞEFFAFLIĞI
              </Text>
              <View style={styles.methodologyItem}>
                <Text style={styles.methodologyText}>
                  <Text style={{ color: '#34D399', fontWeight: '800' }}>Kadim Kaynaklar (Hora • Nakşatra Yoni • 12 Hayvanlı Türk Takvimi • Maya Tzolk’in • Kamea): </Text>
                  Keldani nöbetçi gezegen (Batlamyus, El-Biruni), 27 Ay Nakşatrası 14 Yoni hayvanı (Brihat Parashara Hora Shastra), 21 Mart Nevruz bazlı 12 Hayvanlı Türk Ongun takvimi (Kaşgarlı Mahmud, Kutadgu Bilig), Maya 260 günlük Tzolk’in Nagual mührü (Popol Vuh, GMT 584283) ve 7 Gezegen Kamea/Synthemata sistemleri (İamblikhos De Mysteriis IX, İhvân-ı Safâ, Picatrix, Agrippa) birincil metinlere göre astronomik hesaplanır.
                </Text>
              </View>
              <View style={styles.methodologyItem}>
                <Text style={styles.methodologyText}>
                  <Text style={{ color: '#D4AF37', fontWeight: '800' }}>Erken 20. yy Klasik (Cheiro): </Text>
                  1–9 Gezegen yöneticileri ve Kalde 1–8 bileşik arketipleri Cheiro’s Book of Numbers (1926) ile Hermetik Kabala Sefira eşleştirmelerine dayanır.
                </Text>
              </View>
              <View style={styles.methodologyItem}>
                <Text style={styles.methodologyText}>
                  <Text style={{ color: '#38BDF8', fontWeight: '800' }}>20. yy Batı Pisagor Numerolojisi: </Text>
                  Yaşam Yolu, Doğum Günü, Ruh Güdüsü, Dışsal Aura, Karmik Borç (13/14/16/19), Köprü ve Olgunluk hesapları L. Dow Balliett (1908), Juno Jordan (1965) ve Matthew O. Goodwin (1981) sistematiğini takip eder.
                </Text>
              </View>
              <View style={[styles.methodologyItem, { marginBottom: 0 }]}>
                <Text style={styles.methodologyText}>
                  <Text style={{ color: '#C084FC', fontWeight: '800' }}>Modern Sentez: </Text>
                  Doğum Matrisi Eksik Alanı (Lo Shu 3×3 & David A. Phillips, 1992) üzerinden sınır/alan koruma yorumu ve saat eşzamanlılığı sembolleri çağdaş bir farkındalık sentezidir; antik el yazmalarında bu isimlerle geçmez.
                </Text>
              </View>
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
    fontSize: 18,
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
  inputCard: {
    backgroundColor: 'rgba(12,14,22,0.92)',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.3)',
    marginBottom: 14
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(212,175,55,0.12)',
    borderColor: 'rgba(212,175,55,0.35)',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 12,
    gap: 6
  },
  badgePillText: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6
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
  expandAllBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.35)',
    backgroundColor: 'rgba(212,175,55,0.1)',
    marginBottom: 14
  },
  expandAllBannerText: {
    color: '#FDE68A',
    fontSize: 12,
    fontWeight: '800'
  },
  sectionCard: {
    backgroundColor: 'rgba(12,14,22,0.95)',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.28)',
    marginBottom: 18
  },
  sectionPill: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 4
  },
  sectionHeading: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 4
  },
  sectionSub: {
    color: '#9CA3AF',
    fontSize: 12,
    lineHeight: 17,
    marginBottom: 12
  },
  codesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 10
  },
  codeGridItem: {
    width: '48.5%',
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)'
  },
  codeShortTitle: {
    fontSize: 10,
    fontWeight: '800'
  },
  codeBigVal: {
    fontSize: 22,
    fontWeight: '900',
    marginVertical: 4
  },
  codeSubLabel: {
    color: '#9CA3AF',
    fontSize: 10
  },
  detailCard: {
    backgroundColor: 'rgba(18,21,34,0.95)',
    borderRadius: 18,
    padding: 15,
    borderWidth: 1.5,
    marginTop: 8
  },
  detailHeader: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
    paddingBottom: 10,
    marginBottom: 12
  },
  detailBadgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4
  },
  sourcePill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2
  },
  sourcePillText: {
    fontSize: 9.5,
    fontWeight: '800',
    textTransform: 'uppercase'
  },
  formulaBox: {
    backgroundColor: 'rgba(0,0,0,0.52)',
    borderRadius: 12,
    padding: 11,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)'
  },
  formulaText: {
    color: '#D1D5DB',
    fontSize: 11.5,
    lineHeight: 17
  },
  formulaLabel: {
    color: '#F3F4F6',
    fontWeight: '700'
  },
  methodologyItem: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    marginBottom: 8
  },
  methodologyText: {
    color: '#D1D5DB',
    fontSize: 11.5,
    lineHeight: 17
  },
  detailLayerBadge: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    marginBottom: 4
  },
  detailTitle: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '800'
  },
  detailArchetype: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 3
  },
  summaryBox: {
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)'
  },
  summaryBoxHeading: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '800',
    marginBottom: 4,
    textTransform: 'uppercase'
  },
  summaryBoxText: {
    color: '#E5E7EB',
    fontSize: 12.5,
    lineHeight: 19
  },
  deepSectionBox: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)'
  },
  deepSectionHeading: {
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 5
  },
  deepSectionContent: {
    color: '#D1D5DB',
    fontSize: 12.5,
    lineHeight: 19
  },
  triggerBox: {
    backgroundColor: 'rgba(212,175,55,0.1)',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.35)',
    marginTop: 4
  },
  triggerTitle: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '800',
    marginBottom: 6
  },
  triggerMeta: {
    color: '#E5E7EB',
    fontSize: 12,
    marginBottom: 3
  },
  syncCard: {
    backgroundColor: 'rgba(0,0,0,0.45)',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    marginBottom: 12
  },
  syncHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8
  },
  syncSourceTag: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    marginBottom: 2
  },
  syncTitle: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '800'
  },
  syncCodeBadge: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: 'rgba(255,255,255,0.04)'
  },
  syncCodeBadgeText: {
    fontSize: 11,
    fontWeight: '900'
  },
  syncTotemText: {
    color: '#9CA3AF',
    fontSize: 11.5,
    marginBottom: 6
  },
  syncWhenText: {
    color: '#E5E7EB',
    fontSize: 12.5,
    lineHeight: 18,
    backgroundColor: 'rgba(255,255,255,0.04)',
    padding: 10,
    borderRadius: 10,
    marginBottom: 8
  },
  syncActionBox: {
    backgroundColor: 'rgba(16,185,129,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.3)',
    borderRadius: 10,
    padding: 10
  },
  syncActionText: {
    color: '#A7F3D0',
    fontSize: 12,
    lineHeight: 18
  }
});
