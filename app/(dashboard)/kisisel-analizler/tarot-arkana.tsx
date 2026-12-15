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
import { useAnalysisAccess } from '@/src/hooks/useAnalysisAccess';
import { useBirthProfile, splitSavedProfileName } from '@/src/hooks/useBirthProfile';

export default function TarotArkanaScreen() {
  const router = useRouter();
  const { isUnlocked, loading: accessLoading } = useAnalysisAccess('tarot-arcana');
  const birthProfile = useBirthProfile();
  const profileAppliedRef = useRef(false);

  const currentYear = new Date().getFullYear();
  const [givenName, setGivenName] = useState('');
  const [surname, setSurname] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [activeTimelineYear, setActiveTimelineYear] = useState(currentYear);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);

  useEffect(() => {
    if (!birthProfile || profileAppliedRef.current) return;
    const sp = splitSavedProfileName(birthProfile);
    if (sp.givenNames) setGivenName(sp.givenNames);
    if (sp.surname) setSurname(sp.surname);
    if (birthProfile.birthDate) setBirthDate(birthProfile.birthDate);
    profileAppliedRef.current = true;
  }, [birthProfile]);

  const formatDate = (text: string) => {
    const c = text.replace(/[^0-9]/g, '');
    if (c.length > 6) return `${c.slice(0, 4)}-${c.slice(4, 6)}-${c.slice(6, 8)}`;
    if (c.length > 4) return `${c.slice(0, 4)}-${c.slice(4)}`;
    return c;
  };

  const handleAnalyze = async () => {
    if (!givenName.trim() || !surname.trim() || birthDate.length < 10) {
      setError('Lütfen Öz Adınız (varsa 2. adınız), Soyadınız ve Doğum Tarihi (YYYY-AA-GG) bilgilerinizi girin.');
      return;
    }
    setError(null);
    setIsLoading(true);
    try {
      const res: any = await apiFetch('/api/astrology/tarot-arcana', {
        method: 'POST',
        body: JSON.stringify({
          givenName: givenName.trim(),
          surname: surname.trim(),
          birthDate,
        }),
      });
      if (res?.personalityArcana) {
        setResult(res);
        setActiveTimelineYear(res.personalInfo?.targetYear || currentYear);
      } else {
        setError(res?.error || 'Analiz hesaplanamadı.');
      }
    } catch (err: any) {
      setError(err?.message || 'Bağlantı hatası oluştu.');
    } finally {
      setIsLoading(false);
    }
  };

  const renderCard = (badge: string, card: any, showFull: boolean) => {
    if (!card) return null;
    const summaryText = card.positionSummary || card.essence;
    const primaryTitle = card.primaryBoxTitle || '✓ IŞIK & ÜSTATLIK HEDİYESİ';
    const primaryText = card.primaryBoxText || card.lightGift;
    const isPrimaryRose = card.primaryBoxTone === 'rose';

    const secondaryTitle = card.secondaryBoxTitle || '✗ GÖLGE & EŞİK SINAVI';
    const secondaryText = card.secondaryBoxText ?? card.shadowTrap;
    const isSecondaryEmerald = card.secondaryBoxTone === 'emerald';

    const practiceTitle = card.practiceTitle || 'Uygulama Anahtarı';
    const practiceText = card.practiceText ?? card.spiritualPractice;

    return (
      <View style={[styles.card, { borderColor: (card.color || '#D4AF37') + '55' }]}>
        <Text style={{ color: '#D4AF37', fontSize: 10, fontWeight: '800' }}>
          {(card.slotBadgeLabel || badge).toLocaleUpperCase('tr-TR')}
        </Text>
        <Text style={{ color: '#fff', fontSize: 17, fontWeight: '900', marginTop: 2 }}>
          {card.roman} — {card.name}
        </Text>
        <Text style={{ color: '#9CA3AF', fontSize: 11.5, marginTop: 2 }}>{card.subtitle}</Text>
        {!!card.calculationNote && (
          <Text style={{ color: '#FCD34D', fontSize: 10.5, fontWeight: '700', marginTop: 4 }}>
            {card.calculationNote}
          </Text>
        )}
        {showFull && (
          <Text style={{ color: '#A7F3D0', fontSize: 10.5, fontWeight: '600', marginTop: 3 }}>
            {card.hebrewLetter} • {card.treeOfLifePath}
          </Text>
        )}
        <Text style={[styles.bodyText, { marginTop: 10 }]}>{summaryText}</Text>

        <View style={isPrimaryRose ? styles.shadowBox : styles.giftBox}>
          <Text
            style={{
              color: isPrimaryRose ? '#FB7185' : '#34D399',
              fontSize: 11,
              fontWeight: '800',
              marginBottom: 2,
            }}
          >
            {primaryTitle}
          </Text>
          <Text style={styles.bodyText}>{primaryText}</Text>
        </View>

        {showFull && !!secondaryText && (
          <View style={isSecondaryEmerald ? styles.giftBox : styles.shadowBox}>
            <Text
              style={{
                color: isSecondaryEmerald ? '#34D399' : '#FB7185',
                fontSize: 11,
                fontWeight: '800',
                marginBottom: 2,
              }}
            >
              {secondaryTitle}
            </Text>
            <Text style={styles.bodyText}>{secondaryText}</Text>
          </View>
        )}

        {showFull && !!practiceText && (
          <Text style={[styles.bodyText, { marginTop: 8, color: '#FDE68A' }]}>
            ✦ {practiceTitle}: {practiceText}
          </Text>
        )}
      </View>
    );
  };

  const activeAnnualCard =
    (Array.isArray(result?.annualTimeline)
      ? result.annualTimeline.find((x: any) => x.year === activeTimelineYear)?.arcana
      : null) || result?.annualArcana;

  return (
    <SacredBackground>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => (result ? setResult(null) : router.back())} style={{ padding: 6 }}>
          <Ionicons name="arrow-back" size={26} color="#D4AF37" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Tarot Doğum &amp; Yaşam Arkanası</Text>
        <View style={{ width: 28 }} />
      </View>

      {accessLoading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color="#D4AF37" />
        </View>
      ) : !isUnlocked ? (
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.card}>
            <Text style={{ color: '#F472B6', fontSize: 10.5, fontWeight: '900', letterSpacing: 0.7, marginBottom: 4 }}>
              ✦ ANALİZ İÇERİĞİ &amp; KADİM METODOLOJİ REHBERİ
            </Text>
            <Text style={{ color: '#FFF', fontSize: 17, fontWeight: '900', marginBottom: 8 }}>
              Bu Analizin İçinde Neler Sunuluyor?
            </Text>
            <Text style={[styles.bodyText, { marginBottom: 12 }]}>
              Rastgele kart çekimi yerine; doğum tarihiniz, çift isim / soyisim harf kodlarınız ve 9 Tarot Takımyıldızı matematiğiyle değişmez arketip haritanız çıkarılır:
            </Text>

            {[
              {
                t: '1. Doğum & Dış Kişilik Arkanası',
                d: 'Doğum tarihinizin 4 bileşenli kadim indirgemesiyle (AA + GG + Yüzyıl + YY) karakter sahneniz ve yetenek kapınız.',
              },
              {
                t: '2. Öz Ruh (Kök) Arkanası',
                d: 'Görünür kimliğinizin ardında çalışan saf ruhsal çekirdeğiniz ve içsel pusulanız.',
              },
              {
                t: '3. Gizli Faktör • Gölge Öğretmen Arkanası',
                d: 'Takımyıldız ailenizde gizli kalan kör nokta öğretmeniniz ve Gece Kuşağı simyanız.',
              },
              {
                t: '4. Pisagor Öz Ad & Soyad İfade Arkanası',
                d: 'Çift isminiz ve soyadınız ayrı ayrı kodlanarak çözümlenen söz ve mesleki ifade mührünüz.',
              },
              {
                t: `5. 3 Yıllık Dönüşüm Üçlemesi (${currentYear - 1} • ${currentYear} • ${currentYear + 1})`,
                d: 'Geçen yılın devri, bu yılın aktif büyüme sınavı ve gelecek yılın hazırlık kapısı.',
              },
              {
                t: '6. Hayat Ağacı 22 Patika Sentezi',
                d: 'İbrani harf karşılıkları, Sefirot patikaları ve somut günlük uygulama anahtarları.',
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
            analysisType="tarot-arcana"
            title="Tarot Doğum & Yaşam Arkanası (Tam Rapor)"
            description="24 saat boyunca hem kendiniz hem yakınlarınız için sınırsız 5 katmanlı Büyük Arkana sorgulaması, 3 Yıllık Dönüşüm Üçlemesi, Hayat Ağacı 22 Patika sentezi ve Web üzerinden detaylı PDF indirme erişimi."
          />
        </ScrollView>
      ) : !result ? (
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <Text style={{ color: '#FDE68A', fontSize: 14, fontWeight: '800', marginBottom: 10 }}>
              Doğum &amp; İsim Bilgileriniz
            </Text>
            <TextInput
              style={styles.input}
              placeholder="Öz Adınız (Varsa 2. Adınız)"
              placeholderTextColor="#6B7280"
              value={givenName}
              onChangeText={setGivenName}
            />
            <TextInput
              style={styles.input}
              placeholder="Soyadınız"
              placeholderTextColor="#6B7280"
              value={surname}
              onChangeText={setSurname}
            />
            <TextInput
              style={styles.input}
              placeholder="Doğum Tarihi (YYYY-AA-GG)"
              placeholderTextColor="#6B7280"
              keyboardType="number-pad"
              maxLength={10}
              value={birthDate}
              onChangeText={(t) => setBirthDate(formatDate(t))}
            />
            {error && <Text style={{ color: '#FB7185', fontSize: 12, marginBottom: 10 }}>{error}</Text>}
            <TouchableOpacity style={styles.submitBtn} onPress={handleAnalyze} disabled={isLoading}>
              {isLoading ? (
                <ActivityIndicator color="#000" />
              ) : (
                <Text style={styles.submitBtnText}>Doğum &amp; Yaşam Arkanamı Çözümle</Text>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          {renderCard('1. DOĞUM & DIŞ KİŞİLİK ARKANASI', result.personalityArcana, Boolean(result.isUnlocked))}

          {result.isUnlocked ? (
            <>
              {renderCard('2. ÖZ RUH (KÖK) ARKANASI', result.soulArcana, true)}
              {renderCard('3. GİZLİ FAKTÖR • GÖLGE ÖĞRETMEN ARKANASI', result.shadowArcana, true)}
              {renderCard('4. İSİM İFADE ARKANASI', result.nameArcana, true)}

              {Array.isArray(result.annualTimeline) && result.annualTimeline.length > 1 && (
                <View style={styles.card}>
                  <Text style={{ color: '#D4AF37', fontSize: 11, fontWeight: '800', marginBottom: 8 }}>
                    ✦ 3 YILLIK DÖNÜŞÜM ÜÇLEMENİZ (GEÇEN YIL • BU YIL • GELECEK YIL)
                  </Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
                    {result.annualTimeline.map((item: any) => (
                      <TouchableOpacity
                        key={item.year}
                        onPress={() => setActiveTimelineYear(item.year)}
                        style={[
                          styles.yearTab,
                          activeTimelineYear === item.year && styles.yearTabActive,
                        ]}
                      >
                        <Text
                          style={{
                            color: activeTimelineYear === item.year ? '#FDE68A' : '#9CA3AF',
                            fontSize: 11.5,
                            fontWeight: '800',
                          }}
                        >
                          {item.periodLabel ? `${item.periodLabel}: ` : ''}{item.year} ({item.arcana?.roman})
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}

              {renderCard(
                `5. ${activeTimelineYear} YILLIK DÖNÜŞÜM ARKANASI`,
                activeAnnualCard,
                true
              )}

              <View style={styles.card}>
                <Text style={{ color: '#FDE68A', fontSize: 15, fontWeight: '900', marginBottom: 6 }}>
                  ✦ Hayat Ağacı Patika Sentezi &amp; Yol Haritası
                </Text>
                <Text style={[styles.bodyText, { marginBottom: 10 }]}>
                  {String(result.trinitySynthesis || '').replace(/\*\*/g, '')}
                </Text>
                {Array.isArray(result.actionGuidance) &&
                  result.actionGuidance.map((g: string, idx: number) => (
                    <Text key={idx} style={[styles.bodyText, { color: '#A7F3D0', marginBottom: 5 }]}>
                      ✓ {g}
                    </Text>
                  ))}
              </View>
            </>
          ) : (
            <WebLockedAnalysisCard
              analysisType="tarot-arcana"
              title="Tarot Doğum & Yaşam Arkanası (Tam Rapor)"
              description="Öz Ruh, Gölge Öğretmen, İsim İfade, 3 Yıllık Dönüşüm Üçlemesini (Geçen Yıl – Bu Yıl – Gelecek Yıl), Hayat Ağacı 22 Patika sentezini ve detaylı PDF raporunu 24 saat sınırsız erişimle açın."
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
    borderColor: 'rgba(212,175,55,0.28)',
    marginBottom: 14,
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
  submitBtn: {
    backgroundColor: '#D4AF37',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  submitBtnText: { color: '#000', fontSize: 14, fontWeight: '900' },
  bodyText: { color: '#E5E7EB', fontSize: 12.5, lineHeight: 18.5 },
  giftBox: {
    marginTop: 10,
    padding: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(16,185,129,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.25)',
  },
  shadowBox: {
    marginTop: 10,
    padding: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(244,63,94,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(244,63,94,0.28)',
  },
  yearTab: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  yearTabActive: {
    backgroundColor: 'rgba(212,175,55,0.2)',
    borderColor: '#D4AF37',
  },
});
