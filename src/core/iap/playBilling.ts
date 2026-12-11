import { NativeModules, Platform, Linking } from 'react-native';
import { apiFetch, isAuthenticated } from '@/src/core/api/client';

export type PlayProductKind = 'inapp' | 'subs';

export interface PlayCatalogItem {
  sku: string;
  kind: PlayProductKind;
  internalTarget: string;
  analysisType?: string;
  membershipRole?: 'apprentice' | 'journeyman' | 'master';
  title: string;
  subtitle: string;
  defaultPriceTry: number;
  durationLabel: string;
}

export interface NativePlayProductDetails {
  sku: string;
  title: string;
  name: string;
  description: string;
  productType: string;
  formattedPrice: string;
  currency: string;
  priceMicros: number;
  offerToken: string;
  basePlanId: string;
}

export interface NativePlayPurchase {
  products: string[];
  sku: string;
  purchaseToken: string;
  orderId: string;
  purchaseState: number;
  isPurchased: boolean;
  isPending: boolean;
  isAcknowledged: boolean;
  isAutoRenewing: boolean;
}

export const PLAY_PACKAGE_NAME = 'com.enissahide.esk7layers';

export const PLAY_CATALOG: PlayCatalogItem[] = [
  // Günlük Meditasyon Rehberi (Tek Seferlik Süreli Alım)
  {
    sku: 'gp_daily_guide_1m',
    kind: 'inapp',
    internalTarget: 'daily-guide-1m',
    analysisType: 'daily-guide-1m',
    title: 'Günlük Meditasyon Rehberi (30 Gün)',
    subtitle: '1 Aylık Kurucu Lansman • Tek seferlik alım, otomatik yenilenmez',
    defaultPriceTry: 369,
    durationLabel: '30 Gün Erişim',
  },
  {
    sku: 'gp_daily_guide_3m',
    kind: 'inapp',
    internalTarget: 'daily-guide-3m',
    analysisType: 'daily-guide-3m',
    title: 'Günlük Meditasyon Rehberi (90 Gün)',
    subtitle: '3 Aylık Mevsimlik Paket • Tek seferlik alım, otomatik yenilenmez',
    defaultPriceTry: 1050,
    durationLabel: '90 Gün Erişim',
  },
  {
    sku: 'gp_daily_guide_12m',
    kind: 'inapp',
    internalTarget: 'daily-guide-12m',
    analysisType: 'daily-guide-12m',
    title: 'Günlük Meditasyon Rehberi (365 Gün)',
    subtitle: 'Yıllık 4 Âlem Takvimi • Tek seferlik alım, otomatik yenilenmez',
    defaultPriceTry: 2999,
    durationLabel: '365 Gün Erişim',
  },

  // 24 Saatlik Tekil Analizler (Tek Seferlik Alım)
  {
    sku: 'gp_analysis_astrology',
    kind: 'inapp',
    internalTarget: 'astrology',
    analysisType: 'astrology',
    title: 'Doğum Haritası Kapsamlı Analizi',
    subtitle: '24 saat boyunca sınırsız sorgulama • Otomatik yenilenmez',
    defaultPriceTry: 444,
    durationLabel: '24 Saat Sınırsız',
  },
  {
    sku: 'gp_analysis_career',
    kind: 'inapp',
    internalTarget: 'career',
    analysisType: 'career',
    title: 'Mesleki Yatkınlık & Kariyer Analizi',
    subtitle: '24 saat boyunca sınırsız sorgulama • Otomatik yenilenmez',
    defaultPriceTry: 444,
    durationLabel: '24 Saat Sınırsız',
  },
  {
    sku: 'gp_analysis_numerology',
    kind: 'inapp',
    internalTarget: 'numerology',
    analysisType: 'numerology',
    title: 'Numeroloji & Çakra Kapsamlı Analizi',
    subtitle: '24 saat boyunca sınırsız sorgulama • Otomatik yenilenmez',
    defaultPriceTry: 444,
    durationLabel: '24 Saat Sınırsız',
  },
  {
    sku: 'gp_analysis_human_design',
    kind: 'inapp',
    internalTarget: 'human-design',
    analysisType: 'human-design',
    title: 'Human Design Kapsamlı Yaşam Rehberi',
    subtitle: '24 saat boyunca sınırsız sorgulama • Otomatik yenilenmez',
    defaultPriceTry: 555,
    durationLabel: '24 Saat Sınırsız',
  },
  {
    sku: 'gp_analysis_incarnation',
    kind: 'inapp',
    internalTarget: 'incarnation',
    analysisType: 'incarnation',
    title: 'Karmik & Enkarnasyon Analizi',
    subtitle: '24 saat boyunca sınırsız sorgulama (Web + PDF erişimi) • Otomatik yenilenmez',
    defaultPriceTry: 888,
    durationLabel: '24 Saat Sınırsız',
  },
  {
    sku: 'gp_analysis_kabbalah',
    kind: 'inapp',
    internalTarget: 'kabbalah',
    analysisType: 'kabbalah',
    title: 'Kabalistik 4 Âlem Harita Analizi',
    subtitle: '24 saat boyunca sınırsız sorgulama • Otomatik yenilenmez',
    defaultPriceTry: 999,
    durationLabel: '24 Saat Sınırsız',
  },
  {
    sku: 'gp_analysis_cosmic_matrix',
    kind: 'inapp',
    internalTarget: 'cosmic-matrix',
    analysisType: 'cosmic-matrix',
    title: '7Layers Kozmik Matris Sentezi',
    subtitle: '24 saat boyunca sınırsız sorgulama (Web + PDF erişimi) • Otomatik yenilenmez',
    defaultPriceTry: 1111,
    durationLabel: '24 Saat Sınırsız',
  },

  // Seviye Abonelikleri (İptal Edilene Kadar Otomatik Yenilenir)
  {
    sku: 'gp_sub_apprentice_monthly',
    kind: 'subs',
    internalTarget: 'role:apprentice',
    membershipRole: 'apprentice',
    title: 'Çırak Seviyesi Üyeliği',
    subtitle: '1. Derece dersler, sınavlar ve Çıraklık locası • İptal edene kadar aylık yenilenir',
    defaultPriceTry: 396,
    durationLabel: 'Aylık Abonelik',
  },
  {
    sku: 'gp_sub_journeyman_monthly',
    kind: 'subs',
    internalTarget: 'role:journeyman',
    membershipRole: 'journeyman',
    title: 'Kalfa Seviyesi Üyeliği',
    subtitle: '1. ve 2. Derece dersler, Human Design detaylı analiz ve Kalfalık locası • İptal edene kadar aylık yenilenir',
    defaultPriceTry: 639,
    durationLabel: 'Aylık Abonelik',
  },
  {
    sku: 'gp_sub_master_monthly',
    kind: 'subs',
    internalTarget: 'role:master',
    membershipRole: 'master',
    title: 'Usta Seviyesi (VIP) Üyeliği',
    subtitle: 'Günlük Meditasyon Rehberi, tüm analizler ve tüm dersler dahil • İptal edene kadar aylık yenilenir',
    defaultPriceTry: 999,
    durationLabel: 'Aylık Abonelik',
  },
];

export function findPlayItemByTarget(targetRaw: string): PlayCatalogItem | null {
  const clean = (targetRaw || '').trim().toLowerCase();
  const normalized =
    clean === 'kariyer'
      ? 'career'
      : clean === 'human_design'
        ? 'human-design'
        : clean === 'cosmic_matrix'
          ? 'cosmic-matrix'
          : clean === 'daily-guide'
            ? 'daily-guide-1m'
            : clean;

  return (
    PLAY_CATALOG.find(
      (p) =>
        p.sku === normalized ||
        p.internalTarget === normalized ||
        p.analysisType === normalized ||
        (p.membershipRole && (`role:${p.membershipRole}` === normalized || p.membershipRole === normalized))
    ) ?? null
  );
}

type PurchaseVerifiedListener = () => void;
const verifiedListeners = new Set<PurchaseVerifiedListener>();

export function onPlayPurchaseVerified(listener: PurchaseVerifiedListener): () => void {
  verifiedListeners.add(listener);
  return () => {
    verifiedListeners.delete(listener);
  };
}

function notifyPurchaseVerified() {
  verifiedListeners.forEach((fn) => {
    try {
      fn();
    } catch {
      // ignore
    }
  });
}

function getNativeBilling() {
  if (Platform.OS !== 'android') return null;
  return NativeModules?.PlayBillingModule ?? null;
}

export function isGooglePlayBillingAvailable(): boolean {
  return Platform.OS === 'android' && Boolean(getNativeBilling());
}

export async function fetchGooglePlayStorePrices(
  kind?: PlayProductKind
): Promise<Record<string, string>> {
  const mod = getNativeBilling();
  if (!mod) return {};

  const priceMap: Record<string, string> = {};
  const kindsToQuery: PlayProductKind[] = kind ? [kind] : ['inapp', 'subs'];

  for (const k of kindsToQuery) {
    const skus = PLAY_CATALOG.filter((p) => p.kind === k).map((p) => p.sku);
    if (skus.length === 0) continue;
    try {
      const details: NativePlayProductDetails[] = await mod.queryProducts(skus, k);
      if (Array.isArray(details)) {
        for (const d of details) {
          if (d?.sku && d?.formattedPrice) {
            priceMap[d.sku] = d.formattedPrice;
          }
        }
      }
    } catch {
      // Mağazada henüz tanımlı değilse varsayılan TL fiyatı gösterilir
    }
  }

  return priceMap;
}

export function formatFallbackPrice(item: PlayCatalogItem, storePrices?: Record<string, string>): string {
  const live = storePrices?.[item.sku];
  if (live) {
    return item.kind === 'subs' ? `${live} / Ay` : live;
  }
  return item.kind === 'subs' ? `${item.defaultPriceTry} TL / Ay` : `${item.defaultPriceTry} TL`;
}

export interface BuyWithGooglePlayResult {
  ok: boolean;
  cancelled?: boolean;
  pending?: boolean;
  requireLogin?: boolean;
  message: string;
  role?: string;
  expiryTime?: string | null;
}

export async function buyWithGooglePlay(targetOrSku: string): Promise<BuyWithGooglePlayResult> {
  if (Platform.OS !== 'android') {
    return {
      ok: false,
      message: 'Google Play ödemeleri yalnızca Android uygulamasında kullanılabilir.',
    };
  }

  const authed = await isAuthenticated();
  if (!authed) {
    return {
      ok: false,
      requireLogin: true,
      message: 'Satın aldığınız paketin hem mobil hem web hesabınıza tanımlanması için lütfen önce giriş yapın veya ücretsiz kayıt olun.',
    };
  }

  const item = findPlayItemByTarget(targetOrSku);
  if (!item) {
    return {
      ok: false,
      message: `Ürün tanımı bulunamadı: ${targetOrSku}`,
    };
  }

  const mod = getNativeBilling();
  if (!mod) {
    return {
      ok: false,
      message: 'Google Play Billing modülü bu derlemede bulunamadı. Lütfen uygulamanın en güncel Google Play sürümünü kullanın.',
    };
  }

  try {
    // Abonelik yükseltmesi/değişikliği varsa mevcut abonelik token'ını bul
    let oldSubToken: string | null = null;
    if (item.kind === 'subs') {
      try {
        const activeSubs: NativePlayPurchase[] = await mod.getActivePurchases('subs');
        const otherSub = Array.isArray(activeSubs)
          ? activeSubs.find((p) => p.isPurchased && p.sku && p.sku !== item.sku)
          : null;
        if (otherSub?.purchaseToken) {
          oldSubToken = otherSub.purchaseToken;
        }
      } catch {
        // ignore
      }
    }

    const purchase: NativePlayPurchase = await mod.purchaseProduct(
      item.sku,
      item.kind,
      oldSubToken
    );

    if (purchase?.isPending) {
      return {
        ok: false,
        pending: true,
        message:
          'Ödemeniz Google Play tarafından işleniyor. İşlem onaylandığında erişiminiz otomatik olarak açılacaktır.',
      };
    }

    if (!purchase?.purchaseToken) {
      return {
        ok: false,
        message: 'Google Play satın alma belirteci (purchaseToken) alınamadı.',
      };
    }

    const verifyRes = await apiFetch<{
      success: boolean;
      data: {
        shouldConsumeOnClient: boolean;
        message: string;
        role?: string;
        expiryTime?: string | null;
      };
    }>('/api/payment/google-play/verify', {
      method: 'POST',
      body: JSON.stringify({
        sku: purchase.sku || item.sku,
        purchaseToken: purchase.purchaseToken,
        orderId: purchase.orderId || null,
      }),
    });

    if (item.kind === 'inapp' || verifyRes?.data?.shouldConsumeOnClient) {
      await mod.consumePurchase(purchase.purchaseToken).catch(() => false);
    } else if (item.kind === 'subs' && !purchase.isAcknowledged) {
      await mod.acknowledgePurchase(purchase.purchaseToken).catch(() => false);
    }

    notifyPurchaseVerified();

    return {
      ok: true,
      message: verifyRes?.data?.message || `${item.title} erişiminiz başarıyla açıldı!`,
      role: verifyRes?.data?.role,
      expiryTime: verifyRes?.data?.expiryTime,
    };
  } catch (err: any) {
    const code = String(err?.code || '');
    const msg = String(err?.message || 'Satın alma işlemi tamamlanamadı.');

    if (code === 'E_USER_CANCELLED' || msg.toLowerCase().includes('iptal')) {
      return {
        ok: false,
        cancelled: true,
        message: 'Satın alma işlemi iptal edildi.',
      };
    }

    return {
      ok: false,
      message: msg,
    };
  }
}

/**
 * Yarım kalan (uygulama kapanması / bağlantı kopması) veya başka cihazdan alınmış
 * aktif Google Play tekil ürün ve aboneliklerini sunucuyla senkronize eder.
 */
export async function restoreAndSyncGooglePlayPurchases(): Promise<{
  ok: boolean;
  syncedCount: number;
  message: string;
}> {
  if (Platform.OS !== 'android') {
    return {
      ok: false,
      syncedCount: 0,
      message: 'Google Play geri yükleme yalnızca Android cihazlarda kullanılabilir.',
    };
  }

  const authed = await isAuthenticated();
  if (!authed) {
    return {
      ok: false,
      syncedCount: 0,
      message: 'Satın alımlarınızı senkronize etmek için lütfen önce hesabınıza giriş yapın.',
    };
  }

  const mod = getNativeBilling();
  if (!mod) {
    return {
      ok: false,
      syncedCount: 0,
      message: 'Google Play Billing modülü bu sürümde aktif değil.',
    };
  }

  let syncedCount = 0;

  for (const kind of ['subs', 'inapp'] as PlayProductKind[]) {
    let purchases: NativePlayPurchase[] = [];
    try {
      purchases = await mod.getActivePurchases(kind);
    } catch {
      continue;
    }

    if (!Array.isArray(purchases)) continue;

    for (const p of purchases) {
      if (!p?.isPurchased || !p?.purchaseToken) continue;
      const sku = p.sku || p.products?.[0] || '';
      if (!sku) continue;

      try {
        const res = await apiFetch<{
          success: boolean;
          data: { shouldConsumeOnClient: boolean };
        }>('/api/payment/google-play/verify', {
          method: 'POST',
          body: JSON.stringify({
            sku,
            purchaseToken: p.purchaseToken,
            orderId: p.orderId || null,
          }),
        });

        if (res?.success) {
          syncedCount += 1;
          if (kind === 'inapp' || res?.data?.shouldConsumeOnClient) {
            await mod.consumePurchase(p.purchaseToken).catch(() => false);
          } else if (kind === 'subs' && !p.isAcknowledged) {
            await mod.acknowledgePurchase(p.purchaseToken).catch(() => false);
          }
        }
      } catch {
        // Tekil doğrulama hatasında diğerlerini denemeye devam et
      }
    }
  }

  // Sunucu tarafındaki mevcut abonelik durumunu da tazele
  await apiFetch('/api/payment/google-play/verify').catch(() => null);
  notifyPurchaseVerified();

  return {
    ok: true,
    syncedCount,
    message:
      syncedCount > 0
        ? `${syncedCount} adet Google Play satın alımınız hesabınızla başarıyla senkronize edildi.`
        : 'Hesabınız ve abonelik durumunuz Google Play ile kontrol edilip güncellendi.',
  };
}

export function openGooglePlaySubscriptionManagement(sku?: string) {
  const base = 'https://play.google.com/store/account/subscriptions';
  const url = sku
    ? `${base}?sku=${encodeURIComponent(sku)}&package=${encodeURIComponent(PLAY_PACKAGE_NAME)}`
    : `${base}?package=${encodeURIComponent(PLAY_PACKAGE_NAME)}`;
  void Linking.openURL(url);
}
