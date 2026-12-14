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
import { useBirthProfile } from '@/src/hooks/useBirthProfile';

export default function TarotArkanaScreen() {
  const router = useRouter();
  const { isLoggedIn, loading: accessLoading } = useAnalysisAccess('tarot-arcana');
  const birthProfile = useBirthProfile();
  const profileAppliedRef = useRef(false);

  const [fullName, setFullName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [targetYear, setTargetYear] = useState(String(new Date().getFullYear()));
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);

  useEffect(() => {
    if (!birthProfile || profileAppliedRef.current) return;
    if (birthProfile.fullName) setFullName(birthProfile.fullName);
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
    if (!fullName.trim() || birthDate.length < 10) {
      setError('Lütfen Ad Soyad ve Doğum Tarihi (YYYY-AA-GG) bilgilerinizi girin.');
      return;
    }
    setError(null);
    setIsLoading(true);
    try {
      const res: any = await apiFetch('/api/astrology/tarot-arcana', {
        method: 'POST',
        body: JSON.stringify({
          fullName,
          birthDate,
          targetYear: Number(targetYear) || new Date().getFullYear(),
        }),
      });
      if (res?.personalityArcana) {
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

  const renderCard = (badge: string, card: any, showFull: boolean) => {
    if (!card) return null;
    return (
      <View style={[styles.card, { borderColor: (card.color || '#D4AF37') + '55' }]}>
        <Text style={{ color: '#D4AF37', fontSize: 10, fontWeight: '800' }}>{badge}</Text>
        <Text style={{ color: '#fff', fontSize: 17, fontWeight: '900', marginTop: 2 }}>
          {card.roman} — {card.name}
        </Text>
        <Text style={{ color: '#9CA3AF', fontSize: 11.5, marginTop: 2 }}>{card.subtitle}</Text>
        {showFull && (
          <Text style={{ color: '#FDE68A', fontSize: 11, fontWeight: '700', marginTop: 4 }}>
            {card.hebrewLetter} • {card.treeOfLifePath}
          </Text>
        )}
        <Text style={[styles.bodyText, { marginTop: 10 }]}>{card.essence}</Text>
        <View style={styles.giftBox}>
          <Text style={{ color: '#34D399', fontSize: 11, fontWeight: '800', marginBottom: 2 }}>
            ✓ IŞIK &amp; ÜSTATLIK HEDİYESİ
          </Text>
          <Text style={styles.bodyText}>{card.lightGift}</Text>
        </View>
        {showFull && !!card.shadowTrap && (
          <View style={styles.shadowBox}>
            <Text style={{ color: '#FB7185', fontSize: 11, fontWeight: '800', marginBottom: 2 }}>
              ✗ GÖLGE &amp; EŞİK SINAVI
            </Text>
            <Text style={styles.bodyText}>{card.shadowTrap}</Text>
          </View>
        )}
        {showFull && !!card.spiritualPractice && (
          <Text style={[styles.bodyText, { marginTop: 8, color: '#FDE68A' }]}>
            ✦ Uygulama Anahtarı: {card.spiritualPractice}
          </Text>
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
        <Text style={styles.headerTitle}>Tarot Doğum &amp; Yaşam Arkanası</Text>
        <View style={{ width: 28 }} />
      </View>

      {accessLoading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color="#D4AF37" />
        </View>
      ) : !isLoggedIn ? (
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.card}>
            <Text style={{ color: '#FDE68A', fontSize: 16, fontWeight: '900', marginBottom: 6 }}>
              Ücretsiz Önizleme İçin Giriş Yapın
            </Text>
            <Text style={styles.bodyText}>
              Doğum &amp; Kişilik Arkananızı ücretsiz önizlemek için giriş yapın.
            </Text>
            <TouchableOpacity
              style={[styles.submitBtn, { marginTop: 14 }]}
              onPress={() => router.push('/(auth)/login')}
            >
              <Text style={styles.submitBtnText}>Ücretsiz Giriş Yap</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      ) : !result ? (
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <Text style={{ color: '#FDE68A', fontSize: 14, fontWeight: '800', marginBottom: 10 }}>
              Doğum &amp; İsim Bilgileriniz
            </Text>
            <TextInput
              style={styles.input}
              placeholder="Ad Soyad"
              placeholderTextColor="#6B7280"
              value={fullName}
              onChangeText={setFullName}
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
            <TextInput
              style={styles.input}
              placeholder="Dönüşüm Yılı (Örn: 2026)"
              placeholderTextColor="#6B7280"
              keyboardType="number-pad"
              maxLength={4}
              value={targetYear}
              onChangeText={setTargetYear}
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
          {renderCard('1. DOĞUM & KİŞİLİK ARKANASI', result.personalityArcana, Boolean(result.isUnlocked))}

          {result.isUnlocked ? (
            <>
              {renderCard('2. ÖZ RUH ARKANASI', result.soulArcana, true)}
              {renderCard('3. GÖLGE & KARMİK EŞİK ARKANASI', result.shadowArcana, true)}
              {renderCard('4. İSİM İFADE ARKANASI', result.nameArcana, true)}
              {renderCard(`5. ${result.personalInfo.targetYear} YILLIK DÖNÜŞÜM ARKANASI`, result.annualArcana, true)}
              <View style={styles.card}>
                <Text style={{ color: '#FDE68A', fontSize: 15, fontWeight: '900', marginBottom: 6 }}>
                  ✦ Hayat Ağacı Patika Sentezi
                </Text>
                <Text style={styles.bodyText}>{String(result.trinitySynthesis || '').replace(/\*\*/g, '')}</Text>
              </View>
            </>
          ) : (
            <WebLockedAnalysisCard
              analysisType="tarot-arcana"
              title="Tarot Doğum & Yaşam Arkanası (Tam Rapor)"
              description="Öz Ruh, Gölge Sınavı, İsim İfade, Yıllık Dönüşüm Arkanalarını, Hayat Ağacı 22 Patika sentezini ve PDF raporunu 24 saat sınırsız erişimle açın."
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
    marginTop: 8,
    padding: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(244,63,94,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(244,63,94,0.25)',
  },
});
