import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { showAnalysisLockedAlert } from '@/src/hooks/useAnalysisAccess';
import {
  buyWithGooglePlay,
  fetchGooglePlayStorePrices,
  findPlayItemByTarget,
  formatFallbackPrice,
  restoreAndSyncGooglePlayPurchases,
} from '@/src/core/iap/playBilling';

interface WebLockedAnalysisCardProps {
  title?: string;
  description?: string;
  analysisType?: string;
}

export default function WebLockedAnalysisCard({
  title = 'Kapsamlı Analiz & Detaylı Görünüm',
  analysisType,
}: WebLockedAnalysisCardProps) {
  const router = useRouter();
  const [storePrices, setStorePrices] = useState<Record<string, string>>({});
  const [buying, setBuying] = useState(false);
  const [restoring, setRestoring] = useState(false);

  const playItem = analysisType ? findPlayItemByTarget(analysisType) : null;

  useEffect(() => {
    if (Platform.OS !== 'android' || !playItem) return;
    let mounted = true;
    fetchGooglePlayStorePrices('inapp')
      .then((prices) => {
        if (mounted) setStorePrices(prices);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [playItem?.sku]);

  if (Platform.OS !== 'android' || !playItem) {
    return (
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => showAnalysisLockedAlert(title, analysisType)}
        style={styles.badge}
      >
        <Ionicons
          name={Platform.OS === 'ios' ? 'lock-closed-outline' : 'sparkles-outline'}
          size={15}
          color="#FDE68A"
        />
        <Text style={styles.badgeText}>
          {Platform.OS === 'ios'
            ? 'Kapsamlı analiz görünümü ileri seviye üyelik kapsamındadır'
            : 'Kapsamlı analiz görünümünü Usta Seviyesi üyelikle açabilirsiniz'}
        </Text>
      </TouchableOpacity>
    );
  }

  const priceLabel = formatFallbackPrice(playItem, storePrices);

  const handleBuy = async () => {
    if (buying) return;
    setBuying(true);
    try {
      const res = await buyWithGooglePlay(playItem.sku);
      if (res.requireLogin) {
        Alert.alert('Giriş Gerekli', res.message, [
          { text: 'Vazgeç', style: 'cancel' },
          { text: 'Giriş Yap', onPress: () => router.push('/(auth)/login') },
        ]);
        return;
      }
      if (!res.cancelled) {
        Alert.alert(res.ok ? '✨ Erişim Açıldı' : 'Bilgilendirme', res.message);
      }
    } finally {
      setBuying(false);
    }
  };

  const handleRestore = async () => {
    if (restoring) return;
    setRestoring(true);
    try {
      const res = await restoreAndSyncGooglePlayPurchases();
      Alert.alert('Senkronizasyon', res.message);
    } finally {
      setRestoring(false);
    }
  };

  return (
    <View style={styles.playCard}>
      <View style={styles.playHeaderRow}>
        <View style={styles.playIconBox}>
          <Ionicons name="lock-open-outline" size={18} color="#D4AF37" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.playTitle}>{title}</Text>
          <Text style={styles.playSub}>
            24 Saat Boyunca Sınırsız Sorgulama • Tek Seferlik Alım (Otomatik Yenilenmez)
          </Text>
        </View>
      </View>

      <Text style={styles.playDesc}>
        24 saat boyunca hem kendiniz hem de tüm yakınlarınız için sınırsız sayıda kapsamlı analiz yapabilirsiniz. Aynı hesabınızla web sitemizde de aktif olur.
      </Text>

      <TouchableOpacity
        activeOpacity={0.86}
        onPress={handleBuy}
        disabled={buying}
        style={styles.buyBtn}
      >
        {buying ? (
          <ActivityIndicator size="small" color="#0B0B10" />
        ) : (
          <>
            <Ionicons name="logo-google-playstore" size={16} color="#0B0B10" />
            <Text style={styles.buyBtnText}>
              Google Play ile 24 Saat Aç • {priceLabel}
            </Text>
          </>
        )}
      </TouchableOpacity>

      <View style={styles.footerRow}>
        <TouchableOpacity
          onPress={() => router.push('/(dashboard)/seviyeler')}
          activeOpacity={0.8}
        >
          <Text style={styles.footerLinkGold}>👑 Tekamül Dereceleri &amp; Usta Ayrıcalıkları</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={handleRestore} disabled={restoring} activeOpacity={0.8}>
          <Text style={styles.footerLinkMuted}>
            {restoring ? 'Kontrol ediliyor...' : 'Satın Alımı Geri Yükle'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    marginTop: 4,
    marginBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: 'rgba(212, 175, 55, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.45)',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FDE68A',
    textAlign: 'center',
  },
  playCard: {
    marginTop: 4,
    marginBottom: 16,
    backgroundColor: 'rgba(17, 15, 28, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.48)',
    borderRadius: 16,
    padding: 14,
  },
  playHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  playIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(212, 175, 55, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  playSub: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#6EE7B7',
    marginTop: 2,
  },
  playDesc: {
    fontSize: 11.5,
    color: '#D1D5DB',
    lineHeight: 16.5,
    marginBottom: 11,
  },
  buyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#D4AF37',
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 11,
  },
  buyBtnText: {
    fontSize: 12.5,
    fontWeight: '900',
    color: '#0B0B10',
  },
  footerRow: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  footerLinkGold: {
    fontSize: 11,
    fontWeight: '700',
    color: '#E9D5FF',
  },
  footerLinkMuted: {
    fontSize: 11,
    fontWeight: '600',
    color: '#9CA3AF',
    textDecorationLine: 'underline',
  },
});
