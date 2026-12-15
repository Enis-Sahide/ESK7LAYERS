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
import Svg, { Line } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { apiFetch } from '@/src/core/config';
import { ASTRO_CITIES } from '@/src/features/astrology/api/astrologyClient';
import { useAnalysisAccess } from '@/src/hooks/useAnalysisAccess';
import { useBirthProfile } from '@/src/hooks/useBirthProfile';

const INTENTIONS = [
  { id: 'abundance', label: 'Bolluk & Rızık' },
  { id: 'protection', label: 'Aura Kalkanı' },
  { id: 'love_harmony', label: 'Kalp Uyumu' },
  { id: 'wisdom_clarity', label: 'Sezgi & İlim' },
  { id: 'healing_vitality', label: 'Şifa & Güç' },
  { id: 'victory_career', label: 'Zafer & Kariyer' },
] as const;

export default function RuneTilsimScreen() {
  const router = useRouter();
  const { isUnlocked, loading: accessLoading } = useAnalysisAccess('rune-talisman');
  const birthProfile = useBirthProfile();
  const profileAppliedRef = useRef(false);

  const [fullName, setFullName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [birthTime, setBirthTime] = useState('12:00');
  const [birthCity, setBirthCity] = useState<any>(ASTRO_CITIES[0]);
  const [cityQuery, setCityQuery] = useState(ASTRO_CITIES[0].name);
  const [showCities, setShowCities] = useState(false);
  const [intention, setIntention] = useState<string>('abundance');

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);
  const [showLayerColors, setShowLayerColors] = useState(false);

  const LAYER_PALETTE = ['#F43F5E', '#F59E0B', '#38BDF8'] as const;

  useEffect(() => {
    if (!birthProfile || profileAppliedRef.current) return;
    if (birthProfile.fullName) setFullName(birthProfile.fullName);
    if (birthProfile.birthDate) setBirthDate(birthProfile.birthDate);
    if (birthProfile.birthTime) setBirthTime(birthProfile.birthTime);
    if (birthProfile.birthCity) {
      setBirthCity(birthProfile.birthCity);
      setCityQuery(birthProfile.birthCity.name);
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

  const handleAnalyze = async () => {
    if (!fullName.trim() || birthDate.length < 10) {
      setError('Lütfen Ad Soyad ve Doğum Tarihi (YYYY-AA-GG) bilgilerinizi girin.');
      return;
    }
    setError(null);
    setIsLoading(true);
    try {
      const res: any = await apiFetch('/api/astrology/rune-talisman', {
        method: 'POST',
        body: JSON.stringify({ fullName, birthDate, birthTime, birthCity, intention }),
      });
      if (res?.birthSolarRune) {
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

  const renderRune = (badge: string, r: any, showFull: boolean) => {
    if (!r) return null;
    return (
      <View style={styles.card}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 }}>
          <View style={styles.symbolBox}>
            <Text style={{ color: '#34D399', fontSize: 28, fontWeight: '800' }}>{r.symbol}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#34D399', fontSize: 10, fontWeight: '800' }}>{badge}</Text>
            <Text style={{ color: '#fff', fontSize: 18, fontWeight: '900' }}>{r.name}</Text>
            <Text style={{ color: '#9CA3AF', fontSize: 11 }}>{r.aettName}</Text>
          </View>
        </View>
        <Text style={{ color: '#FDE68A', fontSize: 11.5, marginBottom: 4 }}>
          Element: {r.element} • Taş: {r.stone}
          {r.tarot ? ` • Büyük Arkana: ${r.tarot}` : ''}
        </Text>
        {!!r.astrology && (
          <Text style={{ color: '#6EE7B7', fontSize: 11, marginBottom: 8 }}>
            🪐 {r.astrology}
          </Text>
        )}
        <Text style={styles.bodyText}>{r.meaning}</Text>
        {showFull && !!r.usage && (
          <View style={styles.subBox}>
            <Text style={{ color: '#34D399', fontSize: 11, fontWeight: '800', marginBottom: 2 }}>
              ✦ ŞİFA &amp; KULLANIM ALANI
            </Text>
            <Text style={styles.bodyText}>{r.usage}</Text>
          </View>
        )}
        {showFull && !!r.ritual && (
          <View style={[styles.subBox, { borderColor: 'rgba(212,175,55,0.28)', backgroundColor: 'rgba(212,175,55,0.06)' }]}>
            <Text style={{ color: '#FDE68A', fontSize: 11, fontWeight: '800', marginBottom: 2 }}>
              ✦ KADİM REHBERLİK &amp; BİTKİ ({r.plant})
            </Text>
            <Text style={styles.bodyText}>{r.ritual}</Text>
          </View>
        )}
      </View>
    );
  };

  return (
    <SacredBackground>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => (result ? setResult(null) : router.back())} style={{ padding: 6 }}>
          <Ionicons name="arrow-back" size={26} color="#D4AF37" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Kişisel Rune &amp; Bindrune</Text>
        <View style={{ width: 28 }} />
      </View>

      {accessLoading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color="#D4AF37" />
        </View>
      ) : !isUnlocked ? (
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.card}>
            <Text style={{ color: '#34D399', fontSize: 10.5, fontWeight: '900', letterSpacing: 0.7, marginBottom: 4 }}>
              ✦ ANALİZ İÇERİĞİ &amp; KADİM KUZEY METODOLOJİSİ REHBERİ
            </Text>
            <Text style={{ color: '#FFF', fontSize: 17, fontWeight: '900', marginBottom: 8 }}>
              Bu Analizin İçinde Neler Sunuluyor?
            </Text>
            <Text style={[styles.bodyText, { marginBottom: 12 }]}>
              Doğum anınızdaki Güneş, Ay ve Yükselen boylamlarınızın 24 Elder Futhark çarkındaki karşılıkları ve 6 niyet alanına özel vektörel Bindrune mühürleriniz çıkarılır:
            </Text>

            {[
              {
                t: '1. Öz Güneş (Doğum) Runeniz',
                d: '15° Güneş menzilinize göre ana yaşam enerjiniz, doğal taş, bitki ve Büyük Arkana rezonansınız.',
              },
              {
                t: '2. Yükselen (Saat) & Ruhsal Ay Runeleriniz',
                d: 'Doğum saati ve şehrinize göre dış aura kalkanınız ve bilinçaltı sezgi rününüz.',
              },
              {
                t: '3. Üç Aett (Freyja • Heimdall • Tyr) Dengesi',
                d: 'Yaratım, Dönüşüm ve Ruhsal Üstatlık aileleri arasındaki frekans dağılımınız.',
              },
              {
                t: '4. 6 Niyet Alanına Özel Vektörel Bindrune Mührü',
                d: 'Bolluk, Aura Kalkanı, Kalp Uyumu, Sezgi, Şifa ve Zafer için ortak-gövde ligatürlü çizimler ve renkli katman ayrımı.',
              },
              {
                t: '5. Çizim Yönü & Tılsım Aktivasyon Yasaları',
                d: 'Bilinç frekansına göre çizim yönü, kalınlık hiyerarşisi, çembersiz açık çizim ve nefes aktivasyonu.',
              },
            ].map((item, idx) => (
              <View
                key={idx}
                style={{
                  backgroundColor: 'rgba(255,255,255,0.03)',
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.08)',
                  borderRadius: 12,
                  padding: 11,
                  marginBottom: 8,
                }}
              >
                <Text style={{ color: '#FDE68A', fontSize: 12.5, fontWeight: '800', marginBottom: 3 }}>
                  {item.t}
                </Text>
                <Text style={styles.bodyText}>{item.d}</Text>
              </View>
            ))}
          </View>

          <WebLockedAnalysisCard
            analysisType="rune-talisman"
            title="Kişisel Rune & Bindrune Analizi (Tam Rapor)"
            description="24 saat boyunca hem kendiniz hem yakınlarınız için sınırsız Rune ve 6 niyet Bindrune mührü sorgulaması, renkli katman ayrımı ve Web üzerinden detaylı PDF indirme erişimi."
          />
        </ScrollView>
      ) : !result ? (
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <Text style={{ color: '#FDE68A', fontSize: 14, fontWeight: '800', marginBottom: 10 }}>
              Doğum Bilgileri
            </Text>
            <TextInput
              style={styles.input}
              placeholder="Ad Soyad"
              placeholderTextColor="#6B7280"
              value={fullName}
              onChangeText={setFullName}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TextInput
                style={[styles.input, { flex: 1.4 }]}
                placeholder="YYYY-AA-GG"
                placeholderTextColor="#6B7280"
                keyboardType="number-pad"
                maxLength={10}
                value={birthDate}
                onChangeText={(t) => setBirthDate(formatDate(t))}
              />
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="12:00"
                placeholderTextColor="#6B7280"
                keyboardType="number-pad"
                maxLength={5}
                value={birthTime}
                onChangeText={(t) => setBirthTime(formatTime(t))}
              />
            </View>
            <TextInput
              style={styles.input}
              placeholder="Doğum Şehri"
              placeholderTextColor="#6B7280"
              value={cityQuery}
              onFocus={() => setShowCities(true)}
              onChangeText={(t) => {
                setCityQuery(t);
                setShowCities(true);
              }}
            />
            {showCities &&
              ASTRO_CITIES.filter((c: any) => c.name.toLowerCase().includes(cityQuery.toLowerCase()))
                .slice(0, 6)
                .map((c: any) => (
                  <TouchableOpacity
                    key={`${c.name}-${c.lat}`}
                    style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)' }}
                    onPress={() => {
                      setBirthCity(c);
                      setCityQuery(c.name);
                      setShowCities(false);
                    }}
                  >
                    <Text style={{ color: '#fff', fontSize: 13 }}>{c.name}</Text>
                  </TouchableOpacity>
                ))}

            {error && <Text style={{ color: '#FB7185', fontSize: 12, marginBottom: 10 }}>{error}</Text>}
            <TouchableOpacity style={styles.submitBtn} onPress={handleAnalyze} disabled={isLoading}>
              {isLoading ? (
                <ActivityIndicator color="#000" />
              ) : (
                <Text style={styles.submitBtnText}>Kişisel Rune &amp; Tılsımımı Hesapla</Text>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          {(() => {
            const activeSeal =
              (Array.isArray(result.allBindrunes)
                ? result.allBindrunes.find((b: any) => b.intention === intention)
                : null) || result.bindrune;
            if (!result.isUnlocked || !activeSeal) return null;
            return (
              <View style={[styles.card, { alignItems: 'center' }]}>
                <Text style={{ color: '#D4AF37', fontSize: 10.5, fontWeight: '800', alignSelf: 'flex-start', marginBottom: 8 }}>
                  ✦ KİŞİSEL BİNDRUNE NİYET ODAĞINI SEÇİN (6 MÜHRÜNÜZ HAZIR)
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 14, width: '100%' }}>
                  {INTENTIONS.map((opt) => (
                    <TouchableOpacity
                      key={opt.id}
                      onPress={() => setIntention(opt.id)}
                      style={[styles.intentBtn, activeSeal.intention === opt.id && styles.intentBtnActive]}
                    >
                      <Text style={[styles.intentText, activeSeal.intention === opt.id && { color: '#34D399' }]}>
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={{ color: '#34D399', fontSize: 10.5, fontWeight: '800' }}>
                  KİŞİSEL VEKTÖREL BİNDRUNE MÜHRÜNÜZ • {activeSeal.intentionLabel}
                </Text>
                <Text style={{ color: '#fff', fontSize: 16, fontWeight: '900', textAlign: 'center', marginTop: 3 }}>
                  {activeSeal.title}
                </Text>
                <View style={styles.svgSealWrap}>
                  <Svg width={170} height={170} viewBox="0 0 200 200">
                    {(activeSeal.segments || []).map((seg: any, idx: number) => {
                      const owners: number[] =
                        Array.isArray(seg.owners) && seg.owners.length > 0 ? seg.owners : [1];
                      const isShared = owners.length > 1;
                      const tierWidth =
                        seg.weightTier === 'stafr'
                          ? '4.8'
                          : seg.weightTier === 'dominant'
                          ? '3.6'
                          : '2.35';
                      const primaryColor = showLayerColors
                        ? LAYER_PALETTE[owners[0] % 3]
                        : seg.weightTier === 'stafr'
                        ? '#FEF08A'
                        : '#FDE68A';
                      const secondaryColor =
                        showLayerColors && isShared ? LAYER_PALETTE[owners[1] % 3] : primaryColor;
                      return (
                        <React.Fragment key={idx}>
                          {showLayerColors && isShared && (
                            <Line
                              x1={seg.x1}
                              y1={seg.y1}
                              x2={seg.x2}
                              y2={seg.y2}
                              stroke={primaryColor}
                              strokeWidth="6.8"
                              strokeOpacity="0.55"
                              strokeLinecap="round"
                            />
                          )}
                          <Line
                            x1={seg.x1}
                            y1={seg.y1}
                            x2={seg.x2}
                            y2={seg.y2}
                            stroke={showLayerColors && isShared ? secondaryColor : primaryColor}
                            strokeWidth={showLayerColors && isShared ? '3.2' : tierWidth}
                            strokeOpacity={!showLayerColors && seg.weightTier === 'kvistr' ? '0.88' : '1'}
                            strokeDasharray={showLayerColors && isShared ? '5 3' : undefined}
                            strokeLinecap="round"
                          />
                        </React.Fragment>
                      );
                    })}
                  </Svg>
                </View>
                <TouchableOpacity
                  onPress={() => setShowLayerColors((p) => !p)}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 99,
                    backgroundColor: 'rgba(255,255,255,0.06)',
                    borderWidth: 1,
                    borderColor: 'rgba(212,175,55,0.4)',
                    marginBottom: 8,
                  }}
                >
                  <Text style={{ color: '#FDE68A', fontSize: 11, fontWeight: '800' }}>
                    {showLayerColors ? '✦ Saf Altın Mühür Görünümü' : '🎨 Birleşim Hatlarını Renkli Göster'}
                  </Text>
                </TouchableOpacity>
                {showLayerColors && (
                  <Text style={{ color: '#D1D5DB', fontSize: 10.5, textAlign: 'center', marginBottom: 6 }}>
                    <Text style={{ color: '#FB7185', fontWeight: '800' }}>● {activeSeal.formulaNames[0]}  </Text>
                    <Text style={{ color: '#FBBF24', fontWeight: '800' }}>● {activeSeal.formulaNames[1]}  </Text>
                    <Text style={{ color: '#38BDF8', fontWeight: '800' }}>● {activeSeal.formulaNames[2]}</Text>
                    {'\n'}(Çift renkli kesikli hat = Ortak Kenar)
                  </Text>
                )}
                {Array.isArray(activeSeal.formulaSymbols) && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 5 }}>
                    {activeSeal.formulaSymbols.map((sym: string, sIdx: number) => (
                      <React.Fragment key={sIdx}>
                        {sIdx > 0 && (
                          <Text style={{ color: '#34D399', fontSize: 13, fontWeight: '900' }}>•</Text>
                        )}
                        <View
                          style={{
                            paddingHorizontal: 9,
                            paddingVertical: 2,
                            borderRadius: 8,
                            backgroundColor: 'rgba(255,255,255,0.05)',
                            borderWidth: 1,
                            borderColor: 'rgba(212,175,55,0.35)',
                          }}
                        >
                          <Text style={{ color: '#FDE68A', fontSize: 17, fontWeight: '800' }}>{sym}</Text>
                        </View>
                      </React.Fragment>
                    ))}
                  </View>
                )}
                <Text style={{ color: '#FDE68A', fontSize: 12.5, fontWeight: '800', textAlign: 'center' }}>
                  {activeSeal.formulaNames.join(' • ')}
                </Text>
                <Text style={{ color: '#6EE7B7', fontSize: 10.5, fontWeight: '700', marginTop: 2 }}>
                  Merkez Denge &amp; Ortak Gövde
                </Text>
                <Text style={{ color: '#FDE68A', opacity: 0.78, fontSize: 10, marginBottom: 8, marginTop: 2, textAlign: 'center' }}>
                  (Kağıda yalnızca merkezdeki sembol çizilir • Çember çizilmez)
                </Text>
                <Text style={styles.bodyText}>
                  {String(activeSeal.consecrationGuide || '').replace(/\*\*/g, '')}
                </Text>
                {Array.isArray(activeSeal.jointFlowSteps) && (
                  <View style={[styles.subBox, { width: '100%', marginBottom: 8 }]}>
                    <Text style={{ color: '#FCD34D', fontSize: 11, fontWeight: '800', marginBottom: 4 }}>
                      ✦ MERKEZ DENGE &amp; ORTAK-GÖVDE BİRLEŞİM YAPISI
                    </Text>
                    {activeSeal.jointFlowSteps.map((step: string, sIdx: number) => (
                      <Text key={sIdx} style={[styles.bodyText, { marginBottom: 4 }]}>
                        {step}
                      </Text>
                    ))}
                  </View>
                )}
                <View style={[styles.subBox, { width: '100%' }]}>
                  <Text style={{ color: '#34D399', fontSize: 11, fontWeight: '800', marginBottom: 2 }}>
                    UYGULAMA &amp; TAŞIMA REHBERİ
                  </Text>
                  <Text style={styles.bodyText}>{activeSeal.carryingAdvice}</Text>
                </View>

                {activeSeal.drawingDoctrine && (
                  <View
                    style={[
                      styles.subBox,
                      {
                        width: '100%',
                        marginTop: 10,
                        backgroundColor: 'rgba(212,175,55,0.09)',
                        borderColor: 'rgba(212,175,55,0.38)',
                      },
                    ]}
                  >
                    <Text style={{ color: '#FDE68A', fontSize: 11, fontWeight: '900', marginBottom: 6 }}>
                      ⚖️ {activeSeal.drawingDoctrine.heading}
                    </Text>
                    <Text style={[styles.bodyText, { marginBottom: 6 }]}>
                      {activeSeal.drawingDoctrine.rootToCrownRule}
                    </Text>
                    <Text style={[styles.bodyText, { marginBottom: 6 }]}>
                      {activeSeal.drawingDoctrine.crownToRootMasterRule}
                    </Text>
                    <Text style={[styles.bodyText, { color: '#FCD34D', fontWeight: '600' }]}>
                      ⚠️ {activeSeal.drawingDoctrine.egoInertWarning}
                    </Text>
                    {activeSeal.drawingDoctrine.thicknessHierarchyRule ? (
                      <Text style={[styles.bodyText, { color: '#A7F3D0', marginTop: 6 }]}>
                        ✒️ {activeSeal.drawingDoctrine.thicknessHierarchyRule}
                      </Text>
                    ) : null}
                    {activeSeal.drawingDoctrine.openFieldNoCircleRule ? (
                      <Text style={[styles.bodyText, { color: '#BAE6FD', marginTop: 6 }]}>
                        ◯ {activeSeal.drawingDoctrine.openFieldNoCircleRule}
                      </Text>
                    ) : null}
                  </View>
                )}
              </View>
            );
          })()}

          {renderRune('1. ÖZ GÜNEŞ (DOĞUM) RUNENİZ', result.birthSolarRune, Boolean(result.isUnlocked))}

          {result.isUnlocked ? (
            <>
              {renderRune('2. YÜKSELEN (SAAT & AURA) RUNENİZ', result.ascendantHourRune, true)}
              {renderRune('3. RUHSAL AY (İÇ SEZGİ) RUNENİZ', result.soulLunarRune, true)}
              {result.aettBalance && (
                <View style={styles.card}>
                  <Text style={{ color: '#FDE68A', fontSize: 15, fontWeight: '900', marginBottom: 4 }}>
                    3 Rune Ailesi (Sekizli Tekâmül Kuşağı)
                  </Text>
                  <Text style={{ color: '#9CA3AF', fontSize: 11.5, lineHeight: 17, marginBottom: 8 }}>
                    24 Rune, 8’erli 3 tekâmül ailesine (Aett = Sekizli Hane) ayrılır:
                  </Text>
                  <Text style={{ color: '#D1D5DB', fontSize: 12, lineHeight: 19, marginBottom: 8 }}>
                    • 1. Madde &amp; Bereket (Freya • 1–8): %{result.aettBalance.freyaPercent}{'\n'}
                    • 2. Sınav &amp; Dönüşüm (Heimdall • 9–16): %{result.aettBalance.heimdallPercent}{'\n'}
                    • 3. Bilgelik &amp; Ustalık (Tyr • 17–24): %{result.aettBalance.tyrPercent}
                  </Text>
                  <Text style={{ color: '#FCD34D', fontSize: 13, fontWeight: '800', marginBottom: 4 }}>
                    {result.aettBalance.dominantAettTitle}
                  </Text>
                  <Text style={styles.bodyText}>{result.aettBalance.dominantAettSummary}</Text>
                </View>
              )}
            </>
          ) : (
            <WebLockedAnalysisCard
              analysisType="rune-talisman"
              title="Kişisel Rune & Bindrune (Tam Rapor)"
              description="Hedef niyetinize özel birleşik vektörel Bindrune çiziminizi, Yükselen ve Ay Runelerinizi, 3 Aett dağılımınızı ve PDF raporunu 24 saat sınırsız erişimle açın."
            />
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
  headerTitle: { color: '#D4AF37', fontSize: 17, fontWeight: '800' },
  scroll: { padding: 18, paddingBottom: 48 },
  card: {
    backgroundColor: 'rgba(14,17,28,0.9)',
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: 'rgba(52,211,153,0.28)',
    marginBottom: 14,
  },
  symbolBox: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: 'rgba(16,185,129,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(52,211,153,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  svgSealWrap: {
    width: 184,
    height: 184,
    borderRadius: 92,
    backgroundColor: '#0A0D16',
    borderWidth: 1.5,
    borderColor: 'rgba(212,175,55,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 14,
  },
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
  intentBtn: {
    paddingVertical: 8,
    paddingHorizontal: 11,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  intentBtnActive: {
    backgroundColor: 'rgba(16,185,129,0.18)',
    borderColor: '#34D399',
  },
  intentText: { color: '#9CA3AF', fontSize: 11.5, fontWeight: '700' },
  submitBtn: {
    backgroundColor: '#D4AF37',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  submitBtnText: { color: '#000', fontSize: 14, fontWeight: '900' },
  bodyText: { color: '#E5E7EB', fontSize: 12.5, lineHeight: 18.5 },
  subBox: {
    marginTop: 10,
    padding: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(16,185,129,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.25)',
  },
});
