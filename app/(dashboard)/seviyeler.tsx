import SacredBackground from '@/components/SacredBackground';
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { COLORS, SIZES } from '@/src/theme';
import { useProgress } from '@/src/context/ProgressContext';
import { ROLE_LEVELS } from '@/src/core/auth/roles';
import {
  buyWithGooglePlay,
  fetchGooglePlayStorePrices,
  findPlayItemByTarget,
  formatFallbackPrice,
  openGooglePlaySubscriptionManagement,
  restoreAndSyncGooglePlayPurchases,
} from '@/src/core/iap/playBilling';

interface LevelDetail {
  title: string;
  roleKey: 'free' | 'apprentice' | 'journeyman' | 'master';
  sku?: string;
  defaultMonthlyTry?: number;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  badge: string;
  accessList: string[];
}

const LEVELS_DATA: LevelDetail[] = [
  {
    title: 'Arayışta',
    roleKey: 'free',
    icon: 'search-outline',
    color: '#8E8E93',
    badge: 'Ücretsiz Başlangıç Derecesi',
    accessList: [
      'Gezegen saatleri & Yıllık ay döngüleri',
      'Anlık gökyüzü etkileşimleri & Schumann Rezonansı',
      'Doğum haritası, Numeroloji ve İnsan Tasarımı temel görünümleri',
      'Çakra analizi, çakra bilgileri ve şifalandırma frekansları',
      'Nefes egzersizleri',
      'Hastalıkların duygusal nedenleri dersi ve başlangıç sınavları',
    ],
  },
  {
    title: 'Çırak Seviyesi',
    roleKey: 'apprentice',
    sku: 'gp_sub_apprentice_monthly',
    defaultMonthlyTry: 396,
    icon: 'school-outline',
    color: '#EF4444',
    badge: '1. Aşama Tekamül Derecesi',
    accessList: [
      'Tüm Kadim Derslerin Çıraklık (1. Derece) içerikleri ve sesli anlatımları',
      'Çıraklık derecesi sınavları',
      'Ezoterik Meclis Çıraklık Özel Kitap & Tefekkür Locası',
      'Arayış derecesi içeriklerinin tamamı ve seviye kaynak önerileri',
    ],
  },
  {
    title: 'Kalfa Seviyesi',
    roleKey: 'journeyman',
    sku: 'gp_sub_journeyman_monthly',
    defaultMonthlyTry: 639,
    icon: 'git-commit-outline',
    color: '#22C55E',
    badge: '2. Aşama Derinleşme Derecesi',
    accessList: [
      'Tüm Kadim Derslerin Çıraklık ve Kalfalık (1. & 2. Derece) içerikleri',
      'Kalfalık derecesi sınavları',
      'Human Design kapsamlı analiz erişimi',
      'Ezoterik Meclis Kalfalık Özel Locası (ve alt dereceler)',
      'Seviyeye uygun ileri kaynak önerileri',
    ],
  },
  {
    title: 'Usta Seviyesi (VIP)',
    roleKey: 'master',
    sku: 'gp_sub_master_monthly',
    defaultMonthlyTry: 999,
    icon: 'ribbon-outline',
    color: '#AF52DE',
    badge: '3. Aşama Mistik Üstatlık Derecesi',
    accessList: [
      'Günlük Meditasyon Rehberi & 365 Günlük 4 Âlem Takvimi (Ücretsiz Dahil)',
      'Kabalistik 4 Âlem, Kariyer, Astroloji, Numeroloji ve tüm kapsamlı analizler açık',
      'Kadim Uygulamalar (Mikrokozmik Yörünge vb.)',
      'Tüm derslerin Çıraklık, Kalfalık ve Ustalık (1., 2. & 3. Derece) içerikleri ve sınavları',
      'Ezoterik Meclis Ustalık Özel Locası ve tüm alt localara tam erişim',
    ],
  },
];

const ROLE_TITLE_TR: Record<string, string> = {
  free: 'Arayışta',
  apprentice: 'Çırak',
  journeyman: 'Kalfa',
  master: 'Usta (VIP)',
  admin: 'Yönetici',
};

export default function LevelsScreen() {
  const router = useRouter();
  const { role, refresh } = useProgress();
  const [storePrices, setStorePrices] = useState<Record<string, string>>({});
  const [buyingSku, setBuyingSku] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(false);

  const currentLevelNum = ROLE_LEVELS[role] ?? 0;

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    let mounted = true;
    fetchGooglePlayStorePrices('subs')
      .then((prices) => {
        if (mounted) setStorePrices(prices);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const handleSubscribe = async (sku: string) => {
    if (buyingSku) return;
    setBuyingSku(sku);
    try {
      const res = await buyWithGooglePlay(sku);
      if (res.requireLogin) {
        Alert.alert('Giriş Gerekli', res.message, [
          { text: 'Vazgeç', style: 'cancel' },
          { text: 'Giriş Yap', onPress: () => router.push('/(auth)/login') },
        ]);
        return;
      }
      if (res.ok) {
        await refresh();
        Alert.alert('✨ Üyeliğiniz Aktifleştirildi', res.message);
      } else if (!res.cancelled) {
        Alert.alert('Bilgilendirme', res.message);
      }
    } finally {
      setBuyingSku(null);
    }
  };

  const handleRestore = async () => {
    if (restoring) return;
    setRestoring(true);
    try {
      const res = await restoreAndSyncGooglePlayPurchases();
      await refresh();
      Alert.alert('Abonelik Senkronizasyonu', res.message);
    } finally {
      setRestoring(false);
    }
  };

  return (
    <SacredBackground>
      <BlurView intensity={45} tint="dark" style={StyleSheet.absoluteFill} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(dashboard)'))}
          style={styles.backBtn}
        >
          <Ionicons name="arrow-back" size={26} color={COLORS.primary} />
        </TouchableOpacity>
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.headerTitle}>Tekamül Dereceleri</Text>
          <Text style={styles.headerSubtitle}>
            Mevcut Dereceniz: {ROLE_TITLE_TR[role] || 'Arayışta'}
          </Text>
        </View>
        <View style={{ width: 34 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Üyelik & Abonelik Bilgilendirme Kartı */}
        <BlurView intensity={30} tint="dark" style={styles.criteriaCard}>
          <View style={styles.criteriaHeader}>
            <Ionicons name="shield-checkmark" size={22} color={COLORS.primary} />
            <Text style={styles.criteriaTitle}>Seviye Üyelikleri &amp; Esnek Abonelik</Text>
          </View>
          <Text style={styles.criteriaText}>
            • Seçtiğiniz tekamül derecesinin tüm kadim dersleri, sesli anlatımları, özel Meclis locaları ve analiz ayrıcalıkları hem <Text style={{ color: '#FDE68A', fontWeight: 'bold' }}>mobil uygulamada</Text> hem de <Text style={{ color: '#FDE68A', fontWeight: 'bold' }}>7layers.tr web platformunda</Text> anında aktif olur.
          </Text>
          {Platform.OS === 'android' && (
            <Text style={[styles.criteriaText, { marginBottom: 0, fontSize: 12, color: '#9CA3AF' }]}>
              • Çırak, Kalfa ve Usta üyelikleri siz iptal edene kadar aylık olarak otomatik yenilenir. İstediğiniz an Google Play → Ödemeler ve Abonelikler ekranından tek dokunuşla iptal edebilirsiniz.
            </Text>
          )}
        </BlurView>

        {/* Dereceler Listesi */}
        {LEVELS_DATA.map((lvl) => {
          const cardLevelNum = ROLE_LEVELS[lvl.roleKey] ?? 0;
          const isCurrentRole = role === lvl.roleKey;
          const isAlreadyIncluded = currentLevelNum > cardLevelNum;
          const playItem = lvl.sku ? findPlayItemByTarget(lvl.sku) : null;
          const priceLabel = playItem
            ? formatFallbackPrice(playItem, storePrices)
            : lvl.defaultMonthlyTry
              ? `${lvl.defaultMonthlyTry} TL / Ay`
              : 'Ücretsiz';

          return (
            <View
              key={lvl.roleKey}
              style={[
                styles.levelCard,
                {
                  borderColor: isCurrentRole ? lvl.color : lvl.color + '45',
                  borderWidth: isCurrentRole ? 1.8 : 1,
                },
              ]}
            >
              <View style={styles.cardHeader}>
                <View
                  style={[
                    styles.iconWrapper,
                    { backgroundColor: lvl.color + '18', borderColor: lvl.color },
                  ]}
                >
                  <Ionicons name={lvl.icon} size={24} color={lvl.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardTitle, { color: lvl.color }]}>{lvl.title}</Text>
                  <Text style={styles.cardBadge}>{lvl.badge}</Text>
                </View>
                <View style={styles.pricePill}>
                  <Text style={[styles.pricePillText, { color: lvl.sku ? '#FDE68A' : '#D1D5DB' }]}>
                    {priceLabel}
                  </Text>
                </View>
              </View>

              <View style={styles.accessListContainer}>
                <Text style={styles.accessTitle}>Derece Ayrıcalıkları:</Text>
                {lvl.accessList.map((item, idx) => (
                  <View key={idx} style={styles.accessItem}>
                    <Ionicons
                      name="checkmark-circle-outline"
                      size={16}
                      color={lvl.color}
                      style={{ marginRight: 8, marginTop: 2 }}
                    />
                    <Text style={styles.accessText}>{item}</Text>
                  </View>
                ))}
              </View>

              {lvl.sku && Platform.OS === 'android' && (
                <View style={styles.actionArea}>
                  {isCurrentRole ? (
                    <View style={{ gap: 8 }}>
                      <View style={[styles.activeBadgeBox, { borderColor: lvl.color }]}>
                        <Ionicons name="checkmark-circle" size={16} color={lvl.color} />
                        <Text style={[styles.activeBadgeText, { color: '#FFFFFF' }]}>
                          Mevcut Aktif Dereceniz
                        </Text>
                      </View>
                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => openGooglePlaySubscriptionManagement(lvl.sku)}
                        style={styles.manageSubBtn}
                      >
                        <Text style={styles.manageSubBtnText}>
                          Google Play&apos;de Aboneliği Yönet / İptal Et
                        </Text>
                      </TouchableOpacity>
                    </View>
                  ) : isAlreadyIncluded ? (
                    <View style={styles.includedBox}>
                      <Text style={styles.includedBoxText}>
                        ✓ Üst dereceniz bu seviyenin tüm ayrıcalıklarını kapsıyor
                      </Text>
                    </View>
                  ) : (
                    <>
                      <TouchableOpacity
                        activeOpacity={0.86}
                        disabled={!!buyingSku}
                        onPress={() => handleSubscribe(lvl.sku!)}
                        style={[styles.subscribeBtn, { backgroundColor: lvl.color }]}
                      >
                        {buyingSku === lvl.sku ? (
                          <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                          <>
                            <Ionicons name="logo-google-playstore" size={16} color="#FFFFFF" />
                            <Text style={styles.subscribeBtnText}>
                              {currentLevelNum > 0 ? 'Bu Dereceye Yükselt' : 'Google Play ile Abone Ol'} • {priceLabel}
                            </Text>
                          </>
                        )}
                      </TouchableOpacity>
                      <Text style={styles.autoRenewNote}>
                        İptal edilene kadar aylık otomatik yenilenir • İstediğiniz an iptal edebilirsiniz
                      </Text>
                    </>
                  )}
                </View>
              )}
            </View>
          );
        })}

        {Platform.OS === 'android' && (
          <View style={styles.bottomActionsCard}>
            <TouchableOpacity
              activeOpacity={0.85}
              disabled={restoring}
              onPress={handleRestore}
              style={styles.restoreBtn}
            >
              {restoring ? (
                <ActivityIndicator size="small" color="#FDE68A" />
              ) : (
                <>
                  <Ionicons name="refresh-outline" size={16} color="#FDE68A" />
                  <Text style={styles.restoreBtnText}>
                    Satın Alımları Geri Yükle &amp; Senkronize Et
                  </Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => openGooglePlaySubscriptionManagement()}
              style={{ paddingVertical: 6 }}
            >
              <Text style={styles.manageLinkText}>
                Google Play Aboneliklerimi Görüntüle / İptal Et →
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>
    </SacredBackground>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 58,
    paddingHorizontal: 20,
    paddingBottom: 18,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212, 175, 55, 0.2)',
  },
  backBtn: { padding: 6, backgroundColor: 'rgba(212, 175, 55, 0.1)', borderRadius: 12 },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: COLORS.primary },
  headerSubtitle: { fontSize: 12, color: '#FDE68A', marginTop: 3, fontWeight: '700' },
  scrollContent: { padding: 18 },
  criteriaCard: {
    backgroundColor: 'rgba(212, 175, 55, 0.06)',
    borderRadius: SIZES.radius,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.32)',
    padding: 15,
    marginBottom: 20,
  },
  criteriaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  criteriaTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#FFF',
  },
  criteriaText: {
    fontSize: 12.5,
    color: '#E5E7EB',
    lineHeight: 19,
    marginBottom: 8,
  },
  levelCard: {
    backgroundColor: 'rgba(12, 12, 18, 0.82)',
    borderRadius: SIZES.radius,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
    paddingBottom: 12,
  },
  iconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: 16.5,
    fontWeight: 'bold',
  },
  cardBadge: {
    fontSize: 11.5,
    color: '#9CA3AF',
    marginTop: 2,
  },
  pricePill: {
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.35)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  pricePillText: {
    fontSize: 12,
    fontWeight: '900',
  },
  accessListContainer: {
    marginTop: 13,
  },
  accessTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.primary,
    marginBottom: 8,
  },
  accessItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 7,
  },
  accessText: {
    fontSize: 12.5,
    color: '#D1D5DB',
    flex: 1,
    lineHeight: 18,
  },
  actionArea: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  subscribeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  subscribeBtnText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  autoRenewNote: {
    marginTop: 7,
    fontSize: 10.5,
    color: '#9CA3AF',
    textAlign: 'center',
  },
  activeBadgeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  activeBadgeText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  manageSubBtn: {
    paddingVertical: 8,
    alignItems: 'center',
  },
  manageSubBtnText: {
    fontSize: 11.5,
    color: '#FDE68A',
    textDecorationLine: 'underline',
    fontWeight: '700',
  },
  includedBox: {
    paddingVertical: 8,
    alignItems: 'center',
  },
  includedBoxText: {
    fontSize: 11.5,
    color: '#6EE7B7',
    fontWeight: '700',
  },
  bottomActionsCard: {
    marginTop: 4,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    gap: 8,
  },
  restoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.4)',
    backgroundColor: 'rgba(212,175,55,0.12)',
    width: '100%',
  },
  restoreBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FDE68A',
  },
  manageLinkText: {
    fontSize: 11.5,
    color: '#9CA3AF',
    textDecorationLine: 'underline',
  },
});
