import { useState, useEffect, useCallback } from 'react';
import { Alert, Platform } from 'react-native';
import { useProgress } from '@/src/context/ProgressContext';
import { apiFetch, isAuthenticated } from '@/src/core/api/client';
import {
  buyWithGooglePlay,
  findPlayItemByTarget,
  onPlayPurchaseVerified,
} from '@/src/core/iap/playBilling';

interface UnlockedResponse {
  success: boolean;
  isAllUnlocked: boolean;
  unlockedTypes: string[];
  unlockedExpiries?: Record<string, string>;
}

export function useAnalysisAccess(analysisType: string) {
  const { role, isAdmin } = useProgress();
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const isMasterOrAdmin = role === 'admin' || role === 'master' || isAdmin;

  const checkAccess = useCallback(() => {
    if (isMasterOrAdmin) {
      setIsLoggedIn(true);
      setIsUnlocked(true);
      setLoading(false);
      return () => {};
    }

    let isMounted = true;

    isAuthenticated().then((authed) => {
      if (isMounted) setIsLoggedIn(authed);
      if (!authed) {
        if (isMounted) {
          setIsUnlocked(false);
          setLoading(false);
        }
        return;
      }

      apiFetch<UnlockedResponse>('/api/user/unlocked-analyses')
        .then((res) => {
          if (!isMounted) return;
          if (res?.isAllUnlocked) {
            setIsUnlocked(true);
            setExpiresAt(null);
          } else {
            const types = res?.unlockedTypes || [];
            const target = analysisType.toLowerCase();
            const hasAccess = types.includes(target);
            setIsUnlocked(hasAccess);
            setExpiresAt(res?.unlockedExpiries?.[target] || null);
          }
        })
        .catch((err) => {
          console.error('Error checking analysis access:', err);
          if (isMounted) setIsUnlocked(false);
        })
        .finally(() => {
          if (isMounted) setLoading(false);
        });
    });

    return () => {
      isMounted = false;
    };
  }, [isMasterOrAdmin, analysisType]);

  useEffect(() => {
    const cleanup = checkAccess();
    const unsubPlay = onPlayPurchaseVerified(() => {
      checkAccess();
    });
    return () => {
      cleanup();
      unsubPlay();
    };
  }, [checkAccess]);

  return { isUnlocked, isLoggedIn, loading, expiresAt, refreshAccess: checkAccess };
}

export function promptMobileLoginAlert(
  onNavigateLogin: () => void,
  message = 'Harita görseliniz oluşturuldu! Ücretsiz temel özetinizi okumak ve kapsamlı raporlara erişmek için lütfen giriş yapın veya ücretsiz üye olun.'
) {
  Alert.alert('Ücretsiz Üyelik Gerekli', message, [
    { text: 'Vazgeç', style: 'cancel' },
    { text: 'Giriş Yap / Üye Ol', onPress: onNavigateLogin },
  ]);
}

export function showAnalysisLockedAlert(
  title = 'Kapsamlı Analiz Görünümü',
  analysisType?: string
) {
  if (Platform.OS === 'android' && analysisType) {
    const item = findPlayItemByTarget(analysisType);
    if (item) {
      Alert.alert(
        title,
        `${item.title} (${item.defaultPriceTry} TL) paketini Google Play ile açarak 24 saat boyunca sınırsız analiz yapabilirsiniz. Süre sonunda otomatik yenilenmez.`,
        [
          { text: 'Vazgeç', style: 'cancel' },
          {
            text: `Google Play ile Aç (${item.defaultPriceTry} TL)`,
            onPress: async () => {
              const res = await buyWithGooglePlay(item.sku);
              if (!res.cancelled) {
                Alert.alert(res.ok ? 'Erişim Açıldı' : 'Bilgilendirme', res.message);
              }
            },
          },
        ]
      );
      return;
    }
  }

  Alert.alert(
    title,
    Platform.OS === 'ios'
      ? 'Bu kapsamlı analiz raporu ve ileri seviye katmanlar 7Layers ileri seviye üyelik hesabınıza tanımlandığında otomatik olarak açılır.'
      : 'Bu kapsamlı analiz raporunu üstteki Google Play satın alma kartından veya Usta Seviyesi üyelikle anında açabilirsiniz.',
    [{ text: 'Tamam', style: 'default' }]
  );
}
