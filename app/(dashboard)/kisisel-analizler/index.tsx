import SacredBackground from '@/components/SacredBackground';
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal, TextInput, ActivityIndicator, Alert, Linking, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SIZES } from '@/src/theme';
import { getMe, apiFetch } from '@/src/core/api/client';
import {
  buyWithGooglePlay,
  fetchGooglePlayStorePrices,
  findPlayItemByTarget,
  formatFallbackPrice,
  onPlayPurchaseVerified,
} from '@/src/core/iap/playBilling';

interface AnalysisTool {
  id: string;
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  route: string;
  color: string;
  isAvailable: boolean;
  isWebExclusive?: boolean;
  isAdminOnly?: boolean;
  strictAdminLab?: boolean;
  isUnderConstruction?: boolean;
  specialUnlockKey?: string;
}

const ANALYSIS_TOOLS: AnalysisTool[] = [
  // 1. TAMAMEN AÇIK & ÜCRETSİZ MODÜLLER
  {
    id: 'anlikgokyuzu',
    title: 'Anlık Gökyüzü (Transit)',
    description: '7Layers Kozmik Barometresi, anlık gökyüzü açıları ve kişisel transit sentezinizi inceleyin.',
    icon: 'compass-outline',
    route: '/(dashboard)/kisisel-analizler/anlik-gokyuzu',
    color: '#32ADE6',
    isAvailable: true,
  },
  {
    id: 'aydonguleri',
    title: 'Ay Döngüleri & Tutulmalar',
    description: 'Aktif Ay fazını, tutulma koridorlarını ve kişisel evinizdeki kadersel yansımalarını keşfedin.',
    icon: 'moon-outline',
    route: '/(dashboard)/kisisel-analizler/ay-donguleri',
    color: '#E5C158',
    isAvailable: true,
  },
  {
    id: 'frekansaynasi',
    title: 'Frekans Aynası (Canlı)',
    description: 'Günün gökyüzü transit sınavı karşısında hangi haritanızı çalıştırdığınızı anlık teşhis edin.',
    icon: 'sparkles-outline',
    route: '/(dashboard)/kisisel-analizler/frekans-aynasi',
    color: '#0EA5E9',
    isAvailable: true,
  },
  {
    id: 'chakraanalysis',
    title: 'Çakra Analizi',
    description: 'Doğum haritanız ve çakra enerjileriniz arasındaki ilişkiyi analiz edin ve blokajları keşfedin.',
    icon: 'scan-circle-outline',
    route: '/(dashboard)/chakra-analysis',
    color: '#FF2D55',
    isAvailable: true,
  },
  {
    id: 'druidtree',
    title: 'Kelt Druid Ağacı Analizi',
    description: '13 kutsal Ogham ağacındaki ruhsal arketipinizi, Ogham harfinizi ve topraklanma ritüelinizi analiz edin.',
    icon: 'leaf-outline',
    route: '/(dashboard)/kisisel-analizler/kelt-druid-agaci',
    color: '#10B981',
    isAvailable: true,
  },
  {
    id: 'gezegensaatleri',
    title: 'Gezegen Saatleri',
    description: 'Bulunduğunuz konuma göre gün doğumu ve gün batımıyla hesaplanan kadim gezegen saatlerini takip edin.',
    icon: 'hourglass-outline',
    route: '/(dashboard)/kisisel-analizler/gezegen-saatleri',
    color: '#F59E0B',
    isAvailable: true,
  },
  {
    id: 'schumann',
    title: 'Schumann Rezonansı',
    description: 'Dünyanın elektromanyetik kalp atışını ve zihinsel frekansınızla olan rezonansını canlı takip edin.',
    icon: 'pulse-outline',
    route: '/(dashboard)/kisisel-analizler/schumann',
    color: '#00E5FF',
    isAvailable: true,
  },
  {
    id: 'rectification',
    title: 'Doğum Saati Keşfi (Beta)',
    description: 'Kadersel yaşam olaylarınız ve mizaç analiziyle bilinmeyen doğum saatinizi tespit edin.',
    icon: 'time-outline',
    route: '/(dashboard)/kisisel-analizler/dogum-saati-belirleme',
    color: '#E0AA3E',
    isAvailable: true,
  },

  // 2. ÜCRETSİZ ÖN ÖZETLİ & KAPSAMLI ERİŞİMLİ MODÜLLER
  {
    id: 'astroloji',
    title: 'Doğum Haritası',
    description: 'Gezegenlerin doğum anınızdaki konumlarıyla ruhunuzun kozmik planını analiz edin.',
    icon: 'planet-outline',
    route: '/(dashboard)/kisisel-analizler/astroloji',
    color: '#D4AF37',
    isAvailable: true,
  },
  {
    id: 'humandesign',
    title: 'Human Design (Tasarımınız)',
    description: 'Doğum saati ve konumunuza göre enerji tipinizi, otoritenizi ve stratejinizi keşfedin.',
    icon: 'finger-print-outline',
    route: '/(dashboard)/kisisel-analizler/human-design',
    color: '#34C759',
    isAvailable: true,
  },
  {
    id: 'numeroloji',
    title: 'Numeroloji Analizi',
    description: 'İsim ve doğum tarihinizle Pisagor sayısal titreşimlerinizi ve yaşam yolu döngülerinizi analiz edin.',
    icon: 'infinite-outline',
    route: '/(dashboard)/kisisel-analizler/numeroloji',
    color: '#AF52DE',
    isAvailable: true,
  },
  {
    id: 'kariyer',
    title: 'Mesleki Yatkınlık & Kariyer',
    description: 'Gezegenlerinizin ve Drakonik ruh haritanızın senteziyle ideal meslek alanlarınızı ve servet rotanızı keşfedin.',
    icon: 'briefcase-outline',
    route: '/(dashboard)/kisisel-analizler/kariyer',
    color: '#EAB308',
    isAvailable: true,
  },

  // 3. ÖZEL ANALİZ MODÜLLERİ (EN ALT SIRA)
  {
    id: 'gunlukrehber',
    title: 'Günlük Meditasyon Rehberi',
    description: 'Kişisel günlük çakra frekansı, en etkili meditasyon saati, nefes sayacı, mudra, yön ve doğal taş reçeteniz.',
    icon: 'book-outline',
    route: '/(dashboard)/kisisel-analizler/gunluk-rehber',
    color: '#F59E0B',
    isAvailable: true,
    isAdminOnly: true,
    specialUnlockKey: 'daily-guide',
  },
  {
    id: 'iliskisinastri',
    title: 'İlişki & Ruhsal Kontrat (Sinastri)',
    description: 'Astrolojik karmik bağlar, Human Design birleşik 9 merkez kimyası ve Numeroloji çakra tamamlamasıyla çift uyumu.',
    icon: 'heart-circle-outline',
    route: '/(dashboard)/kisisel-analizler/iliski-sinastri',
    color: '#FB7185',
    isAvailable: true,
    specialUnlockKey: 'synastry',
  },
  {
    id: 'tarotarkana',
    title: 'Tarot Doğum & Yaşam Arkanası',
    description: '22 Büyük Arkana üzerinden Kişilik, Öz Ruh, Gölge Öğretmen, İsim İfade ve 3 Yıllık Dönüşüm Üçlemenizi keşfedin.',
    icon: 'albums-outline',
    route: '/(dashboard)/kisisel-analizler/tarot-arkana',
    color: '#EC4899',
    isAvailable: true,
    specialUnlockKey: 'tarot-arcana',
  },
  {
    id: 'runetilsim',
    title: 'Kişisel Rune & Bindrune',
    description: 'Doğum anınızın Elder Futhark runelerini ve niyetinize özel vektörel Bindrune mührünüzü oluşturun.',
    icon: 'diamond-outline',
    route: '/(dashboard)/kisisel-analizler/rune-tilsim',
    color: '#10B981',
    isAvailable: true,
    specialUnlockKey: 'rune-talisman',
  },
  {
    id: 'sembolkodlari',
    title: 'Üst Benlik Sembol & Mesaj Rehberi',
    description: 'Doğum anınıza ve isminize göre 4 rehber erk hayvanınızı ve kişisel Üst Benlik sayı-sembol mesajlarınızı keşfedin.',
    icon: 'key-outline',
    route: '/(dashboard)/kisisel-analizler/sembol-kodlari',
    color: '#F43F5E',
    isAvailable: true,
    specialUnlockKey: 'symbol-codes',
  },
  {
    id: 'incarnation',
    title: 'Karmik & Enkarnasyon',
    description: 'Önceki enkarnasyon kimliğiniz, karmik borçlarınız, Kraliyet Yıldızları ve Drakonik ruh hafızanız.',
    icon: 'flame-outline',
    route: '',
    color: '#FFD700',
    isAvailable: true,
    isWebExclusive: true,
    specialUnlockKey: 'incarnation',
  },
  {
    id: 'kabalistik4alem',
    title: 'Kabalistik 4 Alem',
    description: 'Hayat Ağacı 3 Sütun dengenizi ve varlığınızın dört bilinç âlemindeki izdüşümlerini keşfedin.',
    icon: 'git-network-outline',
    route: '/(dashboard)/kisisel-analizler/kabalistik-4-alem',
    color: '#D4AF37',
    isAvailable: true,
    specialUnlockKey: 'kabbalah',
  },
  {
    id: 'cosmic-matrix',
    title: '7Layers Kozmik Matris',
    description: 'Astroloji, Kabalistik 4 Alem, Human Design ve Kadim Rune sentezini tek matriste inceleyin.',
    icon: 'layers-outline',
    route: '',
    color: '#F59E0B',
    isAvailable: true,
    isWebExclusive: true,
    specialUnlockKey: 'cosmic-matrix',
  },
  {
    id: 'bedenmizacel',
    title: 'Beden Mizacı & Kadim El Analizi',
    description: 'İbn Sînâ 4 Mizaç dağılımınızı, interaktif İlm-i Kef 7 gezegen tepesi atlasını ve harita uyumunuzu inceleyin.',
    icon: 'hand-left-outline',
    route: '/(dashboard)/kisisel-analizler/beden-mizac-el',
    color: '#F59E0B',
    isAvailable: true,
    isUnderConstruction: true,
  },
  {
    id: 'tekharita4katman',
    title: 'Tek Harita 4 Katman & 7 Işın (Admin Lab)',
    description: 'Halevi & Alice Bailey ekolü tek doğum çarkında 4 Âlem okuması, ezoterik yöneticilikler ve 7 Işın sentezi.',
    icon: 'flask-outline',
    route: '/(dashboard)/kisisel-analizler/tek-harita-4-katman',
    color: '#818CF8',
    isAvailable: true,
    strictAdminLab: true,
  },
];

export default function AnalysisHubScreen() {
  const router = useRouter();
  const [selectedWebTool, setSelectedWebTool] = useState<AnalysisTool | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isAllUnlocked, setIsAllUnlocked] = useState(false);
  const [unlockedTypes, setUnlockedTypes] = useState<string[]>([]);
  const [hasDailyGuideAccess, setHasDailyGuideAccess] = useState(false);
  const [selectedDailyGuidePlan, setSelectedDailyGuidePlan] = useState<'daily-guide-1m' | 'daily-guide-3m' | 'daily-guide-12m'>('daily-guide-12m');
  const [showDailyGuideLockModal, setShowDailyGuideLockModal] = useState(false);
  const [showContactFormInModal, setShowContactFormInModal] = useState(false);
  const [reqName, setReqName] = useState('');
  const [reqEmail, setReqEmail] = useState('');
  const [reqMessage, setReqMessage] = useState(
    'Merhaba, Günlük Meditasyon Rehberi analizinden faydalanmak istiyorum. Erişim açıldığında bilgilendirilmek üzere talebimi iletmek isterim.'
  );
  const [sendingReq, setSendingReq] = useState(false);
  const [buyingModalPlan, setBuyingModalPlan] = useState(false);
  const [buyingWebTool, setBuyingWebTool] = useState(false);
  const [playStorePrices, setPlayStorePrices] = useState<Record<string, string>>({});

  const refreshHubAccess = React.useCallback(async () => {
    try {
      const me: any = await getMe();
      const isMasterOrAdmin = me?.role === 'admin' || me?.role === 'master';
      setIsAdmin(me?.role === 'admin');
      if (me?.user?.fullName) setReqName(me.user.fullName);
      if (me?.user?.email) setReqEmail(me.user.email);
      if (isMasterOrAdmin) {
        setIsAllUnlocked(true);
        setHasDailyGuideAccess(true);
      } else {
        try {
          const unlocked: any = await apiFetch('/api/user/unlocked-analyses');
          const types: string[] = unlocked?.unlockedTypes || [];
          const allOpen = Boolean(unlocked?.isAllUnlocked);
          setIsAllUnlocked(allOpen);
          setUnlockedTypes(types);
          setHasDailyGuideAccess(allOpen || types.includes('daily-guide'));
        } catch {
          setIsAllUnlocked(false);
          setUnlockedTypes([]);
          setHasDailyGuideAccess(false);
        }
      }
    } catch {
      setIsAdmin(false);
      setIsAllUnlocked(false);
      setUnlockedTypes([]);
      setHasDailyGuideAccess(false);
    }
  }, []);

  useEffect(() => {
    void refreshHubAccess();
    if (Platform.OS === 'android') {
      fetchGooglePlayStorePrices('inapp')
        .then((prices) => setPlayStorePrices(prices))
        .catch(() => {});
    }
    const unsub = onPlayPurchaseVerified(() => {
      void refreshHubAccess();
    });
    return unsub;
  }, [refreshHubAccess]);

  const handlePress = (tool: AnalysisTool) => {
    if (!tool.isAvailable) return;
    if (tool.isUnderConstruction && !isAdmin) {
      Alert.alert(
        'Yapım Aşamasında',
        'Beden Mizacı & Kadim El Analizi şu an yapım aşamasındadır, çalışmalar tamamlandığında açılacaktır.'
      );
      return;
    }
    if (tool.isAdminOnly && !hasDailyGuideAccess) {
      setShowContactFormInModal(false);
      setShowDailyGuideLockModal(true);
      return;
    }
    if (tool.isWebExclusive) {
      setSelectedWebTool(tool);
      return;
    }
    router.push(tool.route as any);
  };

  const handleSendDailyGuideRequest = async () => {
    if (!reqName.trim() || !reqEmail.trim() || !reqMessage.trim()) {
      Alert.alert('Eksik Bilgi', 'Lütfen adınızı, e-posta adresinizi ve mesajınızı giriniz.');
      return;
    }
    setSendingReq(true);
    try {
      const res: any = await apiFetch('/api/contact', {
        method: 'POST',
        body: JSON.stringify({
          name: reqName.trim(),
          email: reqEmail.trim(),
          subjectCategory: 'Analiz Raporu & Sipariş Desteği',
          message: reqMessage.trim(),
        }),
      });
      if (res?.success) {
        setShowDailyGuideLockModal(false);
        Alert.alert('Talebiniz Alındı', 'Günlük Meditasyon Rehberi talebiniz İletişim masamıza başarıyla iletildi.');
      } else {
        Alert.alert('Bilgi', res?.error || 'Talebiniz gönderilemedi, lütfen tekrar deneyin.');
      }
    } catch (e: any) {
      Alert.alert('Hata', e?.message || 'Bağlantı hatası oluştu.');
    } finally {
      setSendingReq(false);
    }
  };

  return (
    <SacredBackground>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={26} color={COLORS.primary} />
        </TouchableOpacity>
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.headerTitle}>Ruhsal Analiz Merkezi</Text>
          <Text style={styles.headerSubtitle}>Astroloji, Kabala, Numeroloji &amp; Human Design</Text>
        </View>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {ANALYSIS_TOOLS.filter((tool) => !tool.strictAdminLab || isAdmin).map((tool) => {
          const isConstructionBlocked = Boolean(tool.isUnderConstruction && !isAdmin);
          const isSpecialLocked = Boolean(
            !tool.isUnderConstruction &&
              tool.specialUnlockKey &&
              !isAllUnlocked &&
              !unlockedTypes.includes(tool.specialUnlockKey)
          );
          return (
          <TouchableOpacity
            key={tool.id}
            style={[
              styles.toolCard,
              (!tool.isAvailable || isConstructionBlocked) && { opacity: 0.65 },
            ]}
            onPress={() => handlePress(tool)}
            activeOpacity={isConstructionBlocked ? 1 : 0.82}
            disabled={!tool.isAvailable}
          >
            <View style={[styles.iconContainer, { backgroundColor: tool.color + '18', borderColor: tool.color + '55' }]}>
              <Ionicons name={tool.icon} size={24} color={tool.color} />
            </View>
            <View style={styles.cardContent}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                <Text style={[styles.cardTitle, { color: '#FFFFFF', flexShrink: 1 }]}>{tool.title}</Text>
                {tool.isUnderConstruction ? (
                  <View style={[styles.webBadge, { backgroundColor: 'rgba(255,255,255,0.08)', borderColor: 'rgba(255,255,255,0.2)' }]}>
                    <Ionicons name="hourglass-outline" size={10} color="#FCD34D" />
                    <Text style={[styles.webBadgeText, { color: '#E2E8F0' }]}>
                      {isAdmin ? 'Yapım Aşamasında (Admin)' : 'Yapım Aşamasında'}
                    </Text>
                  </View>
                ) : (
                  isSpecialLocked && (
                    <View style={styles.webBadge}>
                      <Ionicons name="lock-closed" size={10} color="#FDE68A" />
                      <Text style={styles.webBadgeText}>Özel Analiz</Text>
                    </View>
                  )
                )}
              </View>
              <Text style={styles.cardDesc} numberOfLines={2}>
                {tool.description}
              </Text>
            </View>

            {tool.isAvailable && (
              <Ionicons
                name={
                  isConstructionBlocked
                    ? 'hourglass-outline'
                    : isSpecialLocked
                    ? 'lock-closed'
                    : 'chevron-forward'
                }
                size={18}
                color={
                  isConstructionBlocked
                    ? '#94A3B8'
                    : isSpecialLocked
                    ? '#F59E0B'
                    : COLORS.textMuted
                }
                style={{ marginLeft: 8 }}
              />
            )}
          </TouchableOpacity>
          );
        })}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Günlük Meditasyon Rehberi Kilit & İletişim Talep Penceresi */}
      <Modal
        visible={showDailyGuideLockModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDailyGuideLockModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalIconBox}>
              <Ionicons name="lock-closed" size={26} color="#D4AF37" />
            </View>
            <Text style={styles.modalTitle}>Günlük Meditasyon Rehberi</Text>
            {!showContactFormInModal ? (
              <>
                <View style={{ backgroundColor: 'rgba(245,158,11,0.18)', borderWidth: 1, borderColor: 'rgba(251,191,36,0.45)', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4, marginBottom: 8 }}>
                  <Text style={{ fontSize: 9.5, fontWeight: '900', color: '#FDE68A', textAlign: 'center' }}>
                    🔥 KURUCU ÜYE LANSMAN FIRSATI • %30 İNDİRİM
                  </Text>
                </View>

                {/* 3'LÜ LANSMAN PAKET SEÇİMİ (SEÇENEK A) */}
                <View style={{ width: '100%', gap: 6, marginBottom: 10 }}>
                  {[
                    { id: 'daily-guide-1m' as const, title: '1 Aylık Lansman (30 Gün)', oldPrice: '528 TL', price: '369 TL', sub: 'Kurucu üye %30 indirimli', featured: false },
                    { id: 'daily-guide-3m' as const, title: '3 Aylık Mevsimlik (90 Gün)', oldPrice: '1.584 TL', price: '1.050 TL', sub: 'Aylık 350 TL • 1 Mevsim', featured: false },
                    { id: 'daily-guide-12m' as const, title: '⭐ Yıllık 365 Günlük Takvim', oldPrice: '3.960 TL', price: '2.999 TL', sub: 'Aylık 249 TL • 4 Ay Hediye', featured: true },
                  ].map((p) => {
                    const isSel = selectedDailyGuidePlan === p.id;
                    return (
                      <TouchableOpacity
                        key={p.id}
                        onPress={() => setSelectedDailyGuidePlan(p.id)}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: 9,
                          borderRadius: 10,
                          borderWidth: isSel ? 1.5 : 1,
                          borderColor: isSel ? '#D4AF37' : p.featured ? 'rgba(212,175,55,0.45)' : 'rgba(255,255,255,0.12)',
                          backgroundColor: isSel ? 'rgba(212,175,55,0.2)' : 'rgba(255,255,255,0.04)',
                        }}
                      >
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 11.5, fontWeight: '900', color: '#FFF' }}>{p.title}</Text>
                          <Text style={{ fontSize: 9.5, color: '#6EE7B7', fontWeight: '700' }}>{p.sub}</Text>
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                          <Text style={{ fontSize: 9.5, color: '#9CA3AF', textDecorationLine: 'line-through' }}>{p.oldPrice}</Text>
                          <Text style={{ fontSize: 13.5, fontWeight: '900', color: '#FDE68A' }}>{p.price}</Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                  <Text style={{ fontSize: 10, color: '#D8B4FE', textAlign: 'center', fontWeight: '700', marginTop: 2 }}>
                    👑 Usta Seviyesi (999 TL / Ay) üyelerine ücretsiz dahildir.
                  </Text>
                </View>

                {/* HERKESE AÇIK REHBER İÇERİĞİ & KAZANIM VİTRİNİ */}
                <ScrollView
                  style={{
                    maxHeight: 280,
                    width: '100%',
                    backgroundColor: 'rgba(212,175,55,0.08)',
                    borderWidth: 1,
                    borderColor: 'rgba(212,175,55,0.35)',
                    borderRadius: 14,
                    padding: 12,
                    marginBottom: 14,
                  }}
                  showsVerticalScrollIndicator={true}
                >
                  <Text style={{ fontSize: 10, fontWeight: '900', color: '#D4AF37', marginBottom: 2 }}>
                    ✨ REHBER İÇERİĞİ &amp; DENEYİM ÖZETİ
                  </Text>
                  <Text style={{ fontSize: 13, fontWeight: '900', color: '#FFF', marginBottom: 6 }}>
                    Bu Rehber Size Neler Sunar?
                  </Text>
                  <Text style={{ fontSize: 11, color: '#D1D5DB', lineHeight: 16, marginBottom: 8 }}>
                    7Layers Günlük Meditasyon Rehberi herkese aynı jenerik egzersizi önermez; doğum verileriniz ve bulunduğunuz konuma göre o güne özel kişisel pratik reçetenizi hazırlar:
                  </Text>

                  <View style={{ backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 10, padding: 9, marginBottom: 6 }}>
                    <Text style={{ fontSize: 11, fontWeight: '900', color: '#FDE68A', marginBottom: 2 }}>
                      1. Kişisel Aktif Günler &amp; Doğal Dinlenme Dengesi
                    </Text>
                    <Text style={{ fontSize: 10.5, color: '#D1D5DB', lineHeight: 15 }}>
                      Hangi günlerde derin ruhsal çalışma yapmanız, hangi günlerde ise enerji bedeninizi yormadan 🌿 Doğal Akış dinlenmesinde kalmanız gerektiğini netleştirir.
                    </Text>
                  </View>

                  <View style={{ backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 10, padding: 9, marginBottom: 6 }}>
                    <Text style={{ fontSize: 11, fontWeight: '900', color: '#C084FC', marginBottom: 2 }}>
                      2. Dört Bilinç Katmanında Aylık &amp; Yıllık Takvim
                    </Text>
                    <Text style={{ fontSize: 10.5, color: '#D1D5DB', lineHeight: 15 }}>
                      Beden, Ruh, Yüksek Zihin ve Öz İrade katmanlarınızdaki kişisel kırılma ve açılım günlerini hem aylık hem de yıllık takvim halinde tek ekranda listeler.
                    </Text>
                  </View>

                  <View style={{ backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 10, padding: 9, marginBottom: 6 }}>
                    <Text style={{ fontSize: 11, fontWeight: '900', color: '#FBBF24', marginBottom: 2 }}>
                      3. Şehrinize Özel Altın Meditasyon Vakti
                    </Text>
                    <Text style={{ fontSize: 10.5, color: '#D1D5DB', lineHeight: 15 }}>
                      Bulunduğunuz şehre göre gün içindeki en yüksek rezonanslı zaman pencerelerini ve önemli göksel kavşak günlerini sizin için işaretler.
                    </Text>
                  </View>

                  <View style={{ backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 10, padding: 9, marginBottom: 6 }}>
                    <Text style={{ fontSize: 11, fontWeight: '900', color: '#38BDF8', marginBottom: 2 }}>
                      4. Canlı Frekans, Nefes &amp; Bütünsel Pratik Paketi
                    </Text>
                    <Text style={{ fontSize: 10.5, color: '#D1D5DB', lineHeight: 15 }}>
                      Canlı Çakra Hz Ses Sentezleyicisi, interaktif Nefes Sayacı, Topraklanma süresi, Mudra, Yön, Doğal Taş ve Renk uyumlamasını bir arada sunar.
                    </Text>
                  </View>

                  <View style={{ backgroundColor: 'rgba(127,29,29,0.35)', borderRadius: 10, padding: 9, marginBottom: 4 }}>
                    <Text style={{ fontSize: 11, fontWeight: '900', color: '#FCA5A5', marginBottom: 2 }}>
                      5. Sinir Sistemini Koruyan Akıllı Seans Kalkanı
                    </Text>
                    <Text style={{ fontSize: 10.5, color: '#F3F4F6', lineHeight: 15 }}>
                      O günkü stres ve yorgunluk durumunuza göre sizi yorabilecek aşırı yüklemeleri filtreler; ihtiyacınıza göre 🛡️ Dengeleme Kalkanı veya ⚡ Derinleşme Modunu önerir.
                    </Text>
                  </View>
                </ScrollView>

                <View style={{ flexDirection: 'row', gap: 8, width: '100%' }}>
                  <TouchableOpacity
                    style={[
                      styles.modalCloseBtn,
                      {
                        flex: 0.9,
                        backgroundColor: 'rgba(255,255,255,0.08)',
                        borderWidth: 1,
                        borderColor: 'rgba(255,255,255,0.15)',
                      },
                    ]}
                    onPress={() => setShowDailyGuideLockModal(false)}
                    activeOpacity={0.85}
                  >
                    <Text style={[styles.modalCloseBtnText, { color: '#E5E7EB' }]}>Kapat</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.modalCloseBtn,
                      {
                        flex: 1.2,
                        backgroundColor: 'rgba(212,175,55,0.18)',
                        borderWidth: 1,
                        borderColor: 'rgba(212,175,55,0.45)',
                      },
                    ]}
                    onPress={() => {
                      setShowDailyGuideLockModal(false);
                      router.push('/(dashboard)/kisisel-analizler/gunluk-rehber' as any);
                    }}
                    activeOpacity={0.85}
                  >
                    <Text style={[styles.modalCloseBtnText, { color: '#FDE68A', fontSize: 11.5 }]}>
                      İçeriği İncele
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.modalCloseBtn, { flex: 1.4 }]}
                    disabled={buyingModalPlan}
                    onPress={async () => {
                      if (Platform.OS !== 'android') {
                        setShowDailyGuideLockModal(false);
                        Alert.alert(
                          'Bilgilendirme',
                          'Günlük Meditasyon Rehberi paketiniz hesabınıza tanımlandığında otomatik olarak açılır.'
                        );
                        return;
                      }
                      setBuyingModalPlan(true);
                      try {
                        const res = await buyWithGooglePlay(selectedDailyGuidePlan);
                        if (res.requireLogin) {
                          setShowDailyGuideLockModal(false);
                          Alert.alert('Giriş Gerekli', res.message, [
                            { text: 'Vazgeç', style: 'cancel' },
                            { text: 'Giriş Yap', onPress: () => router.push('/(auth)/login') },
                          ]);
                          return;
                        }
                        if (res.ok) {
                          setHasDailyGuideAccess(true);
                          setShowDailyGuideLockModal(false);
                          Alert.alert('✨ Erişim Açıldı', res.message, [
                            {
                              text: 'Rehberi Aç',
                              onPress: () => router.push('/(dashboard)/kisisel-analizler/gunluk-rehber' as any),
                            },
                          ]);
                        } else if (!res.cancelled) {
                          Alert.alert('Bilgilendirme', res.message);
                        }
                      } finally {
                        setBuyingModalPlan(false);
                      }
                    }}
                    activeOpacity={0.85}
                  >
                    {buyingModalPlan ? (
                      <ActivityIndicator size="small" color="#000" />
                    ) : (
                      <Text style={[styles.modalCloseBtnText, { fontSize: 11.5 }]}>
                        Google Play ile Aç ({(() => {
                          const item = findPlayItemByTarget(selectedDailyGuidePlan);
                          if (item) return formatFallbackPrice(item, playStorePrices);
                          return selectedDailyGuidePlan === 'daily-guide-12m' ? '2.999 TL' : selectedDailyGuidePlan === 'daily-guide-3m' ? '1.050 TL' : '369 TL';
                        })()})
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <View style={{ width: '100%', gap: 10 }}>
                <TextInput
                  value={reqName}
                  onChangeText={setReqName}
                  placeholder="Adınız Soyadınız"
                  placeholderTextColor="#6B7280"
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.05)',
                    borderWidth: 1,
                    borderColor: 'rgba(255,255,255,0.15)',
                    borderRadius: 10,
                    paddingHorizontal: 12,
                    paddingVertical: 9,
                    color: '#FFFFFF',
                    fontSize: 13,
                  }}
                />
                <TextInput
                  value={reqEmail}
                  onChangeText={setReqEmail}
                  placeholder="E-Posta Adresiniz"
                  placeholderTextColor="#6B7280"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.05)',
                    borderWidth: 1,
                    borderColor: 'rgba(255,255,255,0.15)',
                    borderRadius: 10,
                    paddingHorizontal: 12,
                    paddingVertical: 9,
                    color: '#FFFFFF',
                    fontSize: 13,
                  }}
                />
                <TextInput
                  value={reqMessage}
                  onChangeText={setReqMessage}
                  placeholder="Mesajınız"
                  placeholderTextColor="#6B7280"
                  multiline
                  numberOfLines={3}
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.05)',
                    borderWidth: 1,
                    borderColor: 'rgba(255,255,255,0.15)',
                    borderRadius: 10,
                    paddingHorizontal: 12,
                    paddingVertical: 9,
                    color: '#FFFFFF',
                    fontSize: 12.5,
                    minHeight: 74,
                    textAlignVertical: 'top',
                  }}
                />
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
                  <TouchableOpacity
                    style={[
                      styles.modalCloseBtn,
                      {
                        flex: 1,
                        backgroundColor: 'rgba(255,255,255,0.08)',
                        borderWidth: 1,
                        borderColor: 'rgba(255,255,255,0.15)',
                      },
                    ]}
                    onPress={() => setShowDailyGuideLockModal(false)}
                    disabled={sendingReq}
                  >
                    <Text style={[styles.modalCloseBtnText, { color: '#E5E7EB' }]}>İptal</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.modalCloseBtn, { flex: 1.3 }]}
                    onPress={handleSendDailyGuideRequest}
                    disabled={sendingReq}
                  >
                    {sendingReq ? (
                      <ActivityIndicator size="small" color="#000" />
                    ) : (
                      <Text style={styles.modalCloseBtnText}>Mesajı Gönder</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* 7Layers Kozmik Matris & Karmik Enkarnasyon Bilgilendirme Penceresi */}
      <Modal
        visible={!!selectedWebTool}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedWebTool(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalIconBox}>
              <Ionicons name="desktop-outline" size={28} color="#D4AF37" />
            </View>
            <Text style={styles.modalTitle}>{selectedWebTool?.title}</Text>
            <ScrollView
              style={{
                maxHeight: 240,
                width: '100%',
                backgroundColor: 'rgba(212,175,55,0.08)',
                borderWidth: 1,
                borderColor: 'rgba(212,175,55,0.3)',
                borderRadius: 12,
                padding: 11,
                marginBottom: 12,
              }}
              showsVerticalScrollIndicator={true}
            >
              <Text style={{ fontSize: 10, fontWeight: '900', color: '#FDE68A', marginBottom: 6 }}>
                ✨ BU KAPSAMLI DOSYADA NELER VAR?
              </Text>
              {(selectedWebTool?.id === 'cosmic-matrix'
                ? [
                    '1. Dört Bilinç Katmanı: Beden, Ruh, Yüksek Zihin ve Öz İrade katmanlarında karşılaştırmalı varlık haritanız.',
                    '2. Enerji Akış Yönü: Yeteneklerinizin içe mi yoksa dışa mı çalıştığının yargısız tespiti ve denge anahtarları.',
                    '3. Çoklu Sistem Sentezi: Farklı kadim disiplinlerin tek bir bütünsel yaşam tablosunda çapraz doğrulaması.',
                    '4. Türkçe PDF Raporu & 24 Saat Erişim: Web üzerinden indirilebilir PDF + yakınlarınız için sınırsız sorgulama.',
                  ]
                : [
                    '1. Geçmiş Yaşam Arketipi: Ruhunuzun aşina olduğu eski roller, doğal yetenekler ve konfor alanı izleri.',
                    '2. Karmik Düğümler: İlişkilerde ve seçimlerde tekrar eden sınavların kök nedeni ve dönüşüm adımları.',
                    '3. Kozmik Köken & Yıldız İzleri: Doğum anınızdaki özel yıldız hizalanmaları ve ruhsal hafıza katmanınız.',
                    '4. Yaşam Misyonu & Türkçe PDF: Gelecek evrim yönünüz + 24 saat boyunca yakınlarınız için sınırsız PDF raporu.',
                  ]
              ).map((item, idx) => (
                <View
                  key={idx}
                  style={{
                    backgroundColor: 'rgba(0,0,0,0.45)',
                    borderRadius: 9,
                    padding: 8,
                    marginBottom: 5,
                  }}
                >
                  <Text style={{ fontSize: 10.5, color: '#E5E7EB', lineHeight: 15 }}>{item}</Text>
                </View>
              ))}
            </ScrollView>
            <Text style={styles.modalDesc}>
              Bu kapsamlı çok katmanlı PDF sentez raporu geniş ekran okuma deneyimi için <Text style={{ color: '#FDE68A', fontWeight: '700' }}>7Layers web platformunda</Text> görüntülenir ve indirilir.
              {Platform.OS === 'android'
                ? ' Dilerseniz 24 saatlik sınırsız erişim hakkınızı Google Play üzerinden hemen hesabınıza tanımlayabilirsiniz (otomatik yenilenmez).'
                : ''}
            </Text>
            {Platform.OS === 'android' && selectedWebTool?.id && findPlayItemByTarget(selectedWebTool.id) && (
              <TouchableOpacity
                style={[styles.modalCloseBtn, { marginBottom: 8, width: '100%' }]}
                disabled={buyingWebTool}
                activeOpacity={0.85}
                onPress={async () => {
                  if (!selectedWebTool?.id) return;
                  setBuyingWebTool(true);
                  try {
                    const res = await buyWithGooglePlay(selectedWebTool.id);
                    if (res.requireLogin) {
                      setSelectedWebTool(null);
                      Alert.alert('Giriş Gerekli', res.message, [
                        { text: 'Vazgeç', style: 'cancel' },
                        { text: 'Giriş Yap', onPress: () => router.push('/(auth)/login') },
                      ]);
                      return;
                    }
                    if (res.ok) {
                      setSelectedWebTool(null);
                      Alert.alert(
                        '✨ Erişim Hesabınıza Tanımlandı',
                        `${res.message} Aynı e-posta hesabınızla 7layers.tr web sitemize giriş yaparak 24 saat boyunca sınırsız rapor oluşturabilirsiniz.`
                      );
                    } else if (!res.cancelled) {
                      Alert.alert('Bilgilendirme', res.message);
                    }
                  } finally {
                    setBuyingWebTool(false);
                  }
                }}
              >
                {buyingWebTool ? (
                  <ActivityIndicator size="small" color="#000" />
                ) : (
                  <Text style={styles.modalCloseBtnText}>
                    Google Play ile 24 Saat Aç •{' '}
                    {formatFallbackPrice(findPlayItemByTarget(selectedWebTool.id)!, playStorePrices)}
                  </Text>
                )}
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={[
                styles.modalCloseBtn,
                Platform.OS === 'android'
                  ? { backgroundColor: 'rgba(255,255,255,0.12)', width: '100%' }
                  : {},
              ]}
              onPress={() => setSelectedWebTool(null)}
              activeOpacity={0.85}
            >
              <Text
                style={[
                  styles.modalCloseBtnText,
                  Platform.OS === 'android' ? { color: '#FFF' } : {},
                ]}
              >
                Kapat
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212, 175, 55, 0.2)',
  },
  backBtn: { padding: 5 },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: COLORS.primary },
  headerSubtitle: { fontSize: 11.5, color: COLORS.textMuted, marginTop: 3 },
  scrollContent: { padding: 16 },
  toolCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(12, 12, 18, 0.8)',
    borderRadius: SIZES.radius,
    padding: 15,
    marginBottom: 11,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  iconContainer: {
    width: 46,
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  cardContent: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  cardDesc: {
    fontSize: 12,
    color: COLORS.textMuted,
    lineHeight: 17,
  },
  webBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(212, 175, 55, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.4)',
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 8,
  },
  webBadgeText: {
    fontSize: 10,
    color: '#FDE68A',
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.82)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#0F111A',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.45)',
    padding: 24,
    alignItems: 'center',
  },
  modalIconBox: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: 'rgba(212, 175, 55, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 10,
  },
  modalDesc: {
    fontSize: 13.5,
    color: '#D1D5DB',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  modalCloseBtn: {
    width: '100%',
    backgroundColor: '#D4AF37',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalCloseBtnText: {
    color: '#000000',
    fontSize: 14,
    fontWeight: 'bold',
  },
});
