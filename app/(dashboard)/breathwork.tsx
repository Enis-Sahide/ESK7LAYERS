import SacredBackground from '@/components/SacredBackground';
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Easing,
  Dimensions,
  ScrollView,
  BackHandler,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { WebView } from 'react-native-webview';
import { COLORS, SIZES } from '@/src/theme';
import { useContent } from '@/src/core/content/useContent';
import { useProgress } from '@/src/context/ProgressContext';
import { ROLE_LEVELS } from '@/src/core/auth/roles';
import { ANCIENT_BREATH_GUIDES } from '@/src/data/ancientBreathGuides';

const { width } = Dimensions.get('window');

const TONE_HTML = `<!DOCTYPE html><html><head><script>
let ctx=null;
function cue(f){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;if(!ctx)ctx=new C();if(ctx.state==='suspended')ctx.resume();const o=ctx.createOscillator();const g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(f,ctx.currentTime);g.gain.setValueAtTime(0.13,ctx.currentTime);g.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+0.4);o.connect(g);g.connect(ctx.destination);o.start();o.stop(ctx.currentTime+0.4);}catch(e){}}
</script></head><body></body></html>`;

interface MobileLabMeta {
  id: string;
  title: string;
  subtitle: string;
  origin: string;
  summary: string;
  requiredRole: 'apprentice' | 'journeyman' | 'master';
  route: string;
  color: string;
  icon: keyof typeof Ionicons.glyphMap;
}

const INTERACTIVE_LABS: MobileLabMeta[] = [
  {
    id: 'organ-sesleri',
    title: '6 Şifalı Organ Sesi (Liu Zi Jue)',
    subtitle: 'Taoist Organ & Duygu Arındırma Laboratuvarı',
    origin: 'Taoist Qigong klasiği "Liu Zi Jue" (Sun Simiao & Tao Hongjing geleneği).',
    summary:
      'Karaciğer, Kalp, Dalak, Akciğer, Böbrek ve Üçlü Isıtıcı üzerindeki durgun ısı ve bastırılmış duyguları vokal rezonans nefesiyle tahliye eder.',
    requiredRole: 'apprentice',
    route: '/(dashboard)/kadim-uygulamalar/organ-sesleri',
    color: '#2DD4BF',
    icon: 'leaf-outline',
  },
  {
    id: 'tummo',
    title: 'Tummo (İçsel Ateş & Vazo Nefesi)',
    subtitle: 'Tibet Termogenez & Kumbhaka Laboratuvarı',
    origin: 'Naropa\'nın Altı Yogası (Vajrayana) — "Gtummo" (İçsel Ateş) & Kumbhaka.',
    summary:
      'Alt Dantian bölgesinde nefes ve pelvik-diyafram kilidini birleştirerek içsel termogenezi uyandırır ve zihinsel uyuşukluğu yakar.',
    requiredRole: 'journeyman',
    route: '/(dashboard)/kadim-uygulamalar/tummo',
    color: '#FB923C',
    icon: 'flame-outline',
  },
  {
    id: 'mikrokozmik',
    title: 'Mikrokozmik Yörünge',
    subtitle: 'Du Mai & Ren Mai Meridyen Döngüsü',
    origin: 'Taoist İçsel Simya (Nei Dan) — "Xiao Zhou Tian" (Küçük Göksel Döngü).',
    summary:
      'Nefes alırken enerjiyi omurga arkasından (Du Mai) tepeye çıkarır, dil köprüsüyle ön orta kanaldan (Ren Mai) göbek altına indirerek kaçağı mühürler.',
    requiredRole: 'journeyman',
    route: '/(dashboard)/kadim-uygulamalar/mikrokozmik',
    color: '#60A5FA',
    icon: 'pulse-outline',
  },
  {
    id: 'goz-kanali',
    title: 'Göz Kanalı Nefesi (Altın Çiçek)',
    subtitle: 'Optik Prana & Kristal Saray Simyası',
    origin: 'Taoist "Altın Çiçeğin Sırrı" (Tai Yi Jin Hua Zong Zhi) & Yogik Netra Prana.',
    summary:
      'Gözlerden dışarı sızan Shen ışığını optik sinir ve kiyazma üzerinden beyin merkezindeki Kristal Saray\'a (Hipofiz & Epifiz) geri çevirir.',
    requiredRole: 'master',
    route: '/(dashboard)/kadim-uygulamalar/goz-kanali',
    color: '#FBBF24',
    icon: 'eye-outline',
  },
  {
    id: 'bone-marrow',
    title: 'Kemik İliği Nefesi (Xi Sui Jing)',
    subtitle: 'Gözenek Emilimi & Chi Presleme Simyası',
    origin: 'Bodhidharma\'ya atfedilen Shaolin İçsel Simya klasiği "Xi Sui Jing".',
    summary:
      '6-6-6 ritmiyle gözeneklerden ve kemik uçlarından çekilen yaşam enerjisini yumuşak kas-fasya sarımıyla kemik iliğine presler.',
    requiredRole: 'master',
    route: '/(dashboard)/kadim-uygulamalar/bone-marrow',
    color: '#FB7185',
    icon: 'water-outline',
  },
  {
    id: 'epifiz-pompa',
    title: 'Epifiz Kristal Pompa (Maha Bandha)',
    subtitle: 'Üçlü Kilit & Serebrospinal Sıvı Aktivasyonu',
    origin: 'Hatha Yoga Pradipika & Kundalini Kriya — "Maha Bandha" (Üçlü Kilit).',
    summary:
      'Kök, karın ve boğaz kilitleriyle beyin-omurilik sıvısı dalgasını yukarı yönlendirerek epifiz kristallerini uyarır.',
    requiredRole: 'master',
    route: '/(dashboard)/kadim-uygulamalar/epifiz-pompa',
    color: '#A78BFA',
    icon: 'flash-outline',
  },
  {
    id: 'silva',
    title: 'Silva Teta Zihin Ekranı',
    subtitle: '6 Hz Teta İnişi & Zihin Aynası Kodlaması',
    origin: 'Derin Alfa/Teta beyin dalgası regülasyonu (6 Hz Binaural) & Zihin Aynası.',
    summary:
      '3-2-1 geri sayım nefesiyle analitik Beta zihnini 6 Hz Teta eşiğine indirir ve Zihin Aynası tekniğiyle bilinçaltı niyet kodlaması kurar.',
    requiredRole: 'master',
    route: '/(dashboard)/kadim-uygulamalar/silva',
    color: '#34D399',
    icon: 'hardware-chip-outline',
  },
  {
    id: 'rahmani',
    title: 'Kimatik Zikir & Sufi Nefes',
    subtitle: 'Habs-i Dem & Chladni Su Geometrisi',
    origin: 'Tasavvuf "Habs-i Dem" & Chladni Kimatik Ses Geometrisi.',
    summary:
      'Esma frekanslarıyla (Solfeggio çakra rezonansı) nefesi birleştirerek bedendeki hücresel suyun geometrik uyumunu canlandırır.',
    requiredRole: 'master',
    route: '/(dashboard)/kadim-uygulamalar/rahmani',
    color: '#D4AF37',
    icon: 'finger-print-outline',
  },
  {
    id: 'merkaba',
    title: '3D Merkaba Uyanışı',
    subtitle: 'Dişil / Eril Yıldız Tetrahedron & 18 Küresel Nefes',
    origin: 'Kadim Işık Bedeni Geometrisi — Yıldız Tetrahedron & 18 Nefeslik Prana Küresi.',
    summary:
      'Kadın ve erkek enerji kutbuna göre doğru yönde dönen üst/alt tetrahedronları 18 aşamalı küresel prana nefesiyle aktive eder.',
    requiredRole: 'master',
    route: '/(dashboard)/kadim-uygulamalar/merkaba',
    color: '#22D3EE',
    icon: 'cube-outline',
  },
];

const TIER_GROUPS: Array<{
  key: 'free' | 'apprentice' | 'journeyman' | 'master';
  minLevel: number;
  badge: string;
  title: string;
  lockLabel: string;
  color: string;
}> = [
  {
    key: 'free',
    minLevel: 0,
    badge: 'Arayışta • Herkese Açık',
    title: '1. Kademe: Temel Sinir Sistemi & Denge Nefesleri',
    lockLabel: 'Herkese Açık',
    color: '#F59E0B',
  },
  {
    key: 'apprentice',
    minLevel: 1,
    badge: '1. Derece • Çırak Seviyesi',
    title: '2. Kademe: Kanal Temizliği, Soğutma & Organ Arınması',
    lockLabel: 'Çırak Seviyesi Gerekli',
    color: '#FB7185',
  },
  {
    key: 'journeyman',
    minLevel: 2,
    badge: '2. Derece • Kalfa Seviyesi',
    title: '3. Kademe: Güneş-Ay, İçsel Ateş & Omurga Döngüsü',
    lockLabel: 'Kalfa Seviyesi Gerekli',
    color: '#34D399',
  },
  {
    key: 'master',
    minLevel: 3,
    badge: '3. Derece • Usta Seviyesi',
    title: '4. Kademe: Kristal Saray & 3D Işık Bedeni',
    lockLabel: 'Usta Seviyesi Gerekli',
    color: '#C084FC',
  },
];

function classifyBreathPhase(name: string): 'inhale' | 'hold' | 'exhale' | 'rest' {
  if (
    name.includes('AL') ||
    name.includes('DOLUM') ||
    name.includes('IŞIK ÇEK') ||
    name.includes('YUKARI')
  ) {
    return 'inhale';
  }
  if (
    name.includes('TUT') ||
    name.includes('PRES') ||
    name.includes('KİLİDİ') ||
    name.includes('ODAK')
  ) {
    return 'hold';
  }
  if (
    name.includes('VER') ||
    name.includes('İÇ ÇEK') ||
    name.includes('YAY') ||
    name.includes('AT') ||
    name.includes('AŞAĞI')
  ) {
    return 'exhale';
  }
  return 'rest';
}

export default function BreathworkScreen() {
  const router = useRouter();
  const webviewRef = useRef<WebView>(null);
  const { role } = useProgress();
  const userLevel = ROLE_LEVELS[role] ?? 0;

  const { data: techData } = useContent<any[]>('/api/content/breathwork?v=3');
  const TECHNIQUES = techData ?? [];

  const [activeTech, setActiveTech] = useState<any>(null);
  const [isActive, setIsActive] = useState(false);
  const isActiveRef = useRef(false);
  const [phase, setPhase] = useState('HAZIR');
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [cycleCount, setCycleCount] = useState(0);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [openCardGuideId, setOpenCardGuideId] = useState<string | null>(null);
  const [isTechDetailOpen, setIsTechDetailOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const soundRef = useRef(soundEnabled);
  const scaleValue = useRef(new Animated.Value(1)).current;
  const opacityValue = useRef(new Animated.Value(0.45)).current;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);

  const playCue = (phaseName: string) => {
    if (!soundRef.current) return;
    const kind = classifyBreathPhase(phaseName);
    const freq =
      kind === 'inhale' ? 432 : kind === 'hold' ? 528 : kind === 'exhale' ? 396 : 285;
    webviewRef.current?.injectJavaScript(`cue(${freq});true;`);
  };

  const stopBreathing = () => {
    setIsActive(false);
    isActiveRef.current = false;
    setPhase('HAZIR');
    setPhaseIdx(0);
    setTimeLeft(activeTech ? activeTech.phases[0].time : 0);
    if (timerRef.current) clearTimeout(timerRef.current);
    Animated.timing(scaleValue, { toValue: 1, duration: 400, useNativeDriver: true }).start();
    Animated.timing(opacityValue, { toValue: 0.45, duration: 400, useNativeDriver: true }).start();
  };

  const openTechScreen = (tech: any) => {
    stopBreathing();
    setActiveTech(tech);
    setPhase('HAZIR');
    setPhaseIdx(0);
    setTimeLeft(tech.phases[0].time);
    setCycleCount(0);
    setIsTechDetailOpen(false);
  };

  const closeTechScreen = () => {
    stopBreathing();
    setActiveTech(null);
    setCycleCount(0);
  };

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (activeTech) {
        closeTechScreen();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [activeTech]);

  const startBreathing = () => {
    if (!activeTech) return;
    setIsActive(true);
    isActiveRef.current = true;
    runPhase(0, activeTech);
  };

  const runPhase = (index: number, techObj: any) => {
    if (!isActiveRef.current || !techObj) return;

    if (index >= techObj.phases.length) {
      setCycleCount((prev) => prev + 1);
      index = 0;
    }

    const currentPhase = techObj.phases[index];
    setPhaseIdx(index);
    setPhase(currentPhase.name);
    setTimeLeft(currentPhase.time);
    playCue(currentPhase.name);

    // Kompakt, zarif nefes genleşmesi (taşma yapmayan 1.0 -> 1.25 aralığı)
    let toScale = 1;
    let toOpacity = 0.45;

    const kind = classifyBreathPhase(currentPhase.name);
    if (kind === 'inhale') {
      toScale = 1.26;
      toOpacity = 0.95;
    } else if (kind === 'exhale') {
      toScale = 1;
      toOpacity = 0.45;
    } else if (kind === 'hold') {
      const prevKind =
        index > 0 ? classifyBreathPhase(techObj.phases[index - 1].name) : 'inhale';
      toScale = prevKind === 'inhale' ? 1.26 : 1;
      toOpacity = toScale === 1.26 ? 0.95 : 0.45;
    }

    Animated.parallel([
      Animated.timing(scaleValue, {
        toValue: toScale,
        duration: currentPhase.time * 1000,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(opacityValue, {
        toValue: toOpacity,
        duration: currentPhase.time * 1000,
        useNativeDriver: true,
      }),
    ]).start();

    timerRef.current = setTimeout(() => {
      if (isActiveRef.current) runPhase(index + 1, techObj);
    }, currentPhase.time * 1000);
  };

  useEffect(() => {
    if (!isActive) return;
    const interval = setInterval(() => {
      setTimeLeft((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [isActive, phase]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      isActiveRef.current = false;
    };
  }, []);

  if (TECHNIQUES.length === 0) {
    return (
      <SacredBackground>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Text style={{ color: COLORS.text }}>Yükleniyor...</Text>
        </View>
      </SacredBackground>
    );
  }

  // ── ODAKLANMIŞ AYRI PRANAYAMA UYGULAMA EKRANI ───────────────────────
  if (activeTech) {
    const guide = ANCIENT_BREATH_GUIDES[activeTech.id];

    return (
      <SacredBackground>
        <WebView
          ref={webviewRef}
          source={{ html: TONE_HTML }}
          style={{ width: 0, height: 0, opacity: 0 }}
          originWhitelist={['*']}
          javaScriptEnabled
          mediaPlaybackRequiresUserAction={false}
        />

        <View style={styles.labHeader}>
          <TouchableOpacity onPress={closeTechScreen} style={styles.iconBtn}>
            <Ionicons name="arrow-back" size={24} color={COLORS.primary} />
          </TouchableOpacity>
          <View style={{ flex: 1, alignItems: 'center', paddingHorizontal: 8 }}>
            <Text style={styles.labHeaderTitle} numberOfLines={1}>
              {activeTech.name}
            </Text>
            <Text style={styles.labHeaderSub} numberOfLines={1}>
              {activeTech.desc}
            </Text>
          </View>
          <TouchableOpacity onPress={() => setSoundEnabled((s) => !s)} style={styles.iconBtn}>
            <Ionicons
              name={soundEnabled ? 'volume-high' : 'volume-mute'}
              size={22}
              color="#FDE68A"
            />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.scrollBody} showsVerticalScrollIndicator={false}>
          {guide && (
            <View style={styles.accordionWrap}>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => setIsTechDetailOpen((o) => !o)}
                style={styles.accordionHeader}
              >
                <View style={styles.accordionIconBox}>
                  <Ionicons name="book-outline" size={18} color="#FDE68A" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.accordionTitle}>
                    Uygulama Protokolü &amp; Uyarılar ({isTechDetailOpen ? 'Kapat' : 'Tıkla & Oku'})
                  </Text>
                  <Text style={styles.accordionSub}>
                    Kadim köken, el/dil duruşu ve adım adım uygulama sırası
                  </Text>
                </View>
                <Ionicons
                  name={isTechDetailOpen ? 'chevron-up' : 'chevron-down'}
                  size={20}
                  color="#FDE68A"
                />
              </TouchableOpacity>

              {isTechDetailOpen && (
                <View style={styles.accordionBody}>
                  <Text style={styles.techDetailLine}>
                    <Text style={{ color: '#FDE68A', fontWeight: '800' }}>📜 Kadim Köken: </Text>
                    {guide.origin}
                  </Text>
                  <Text style={styles.techDetailLine}>
                    <Text style={{ color: '#FDE68A', fontWeight: '800' }}>🧘 Oturuş &amp; Tutuş: </Text>
                    {guide.postureAndMudra}
                  </Text>
                  <View style={styles.techStepsBox}>
                    <Text style={{ color: '#FDE68A', fontWeight: '800', fontSize: 12, marginBottom: 4 }}>
                      🌬️ Adım Adım Uygulama Protokolü:
                    </Text>
                    {guide.steps.map((st, idx) => (
                      <Text key={idx} style={styles.techStepItem}>
                        {st}
                      </Text>
                    ))}
                  </View>
                  <Text style={styles.techDetailLine}>
                    <Text style={{ color: '#FDE68A', fontWeight: '800' }}>⏱️ Önerilen Süre: </Text>
                    {guide.durationTip}
                  </Text>
                  <View style={styles.techCautionBox}>
                    <Ionicons name="warning-outline" size={15} color="#FDE68A" style={{ marginTop: 1 }} />
                    <Text style={styles.techCautionText}>
                      <Text style={{ fontWeight: '800', color: '#FEF08A' }}>Dikkat: </Text>
                      {guide.caution}
                    </Text>
                  </View>
                </View>
              )}
            </View>
          )}

          {/* Kompakt Oynatıcı Kartı */}
          <View style={styles.focusedPlayerCard}>
            <View style={styles.topStatsRow}>
              <Text style={styles.statPill}>Tamamlanan Tur: {cycleCount}</Text>
              <View style={styles.phaseChipsRow}>
                {activeTech.phases.map((p: any, idx: number) => (
                  <View
                    key={idx}
                    style={[
                      styles.phaseChip,
                      isActive && idx === phaseIdx && styles.phaseChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.phaseChipText,
                        isActive && idx === phaseIdx && { color: '#000', fontWeight: '900' },
                      ]}
                    >
                      {p.name} {p.time}s
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            <Text style={styles.focusedPhaseTitle}>
              {!isActive ? 'Hazır Olduğunuzda Başlatın' : phase}
            </Text>

            {/* Kompakt & Zarif Kutsal Halka Nefes Küresi (170px) */}
            <View style={styles.compactOrbWrap}>
              <Animated.View
                style={[
                  styles.outerRing,
                  {
                    transform: [{ scale: scaleValue }],
                    opacity: opacityValue,
                  },
                ]}
              />
              <Animated.View
                style={[
                  styles.compactOrbCore,
                  {
                    transform: [{ scale: scaleValue }],
                  },
                ]}
              >
                <Text style={styles.orbPhaseLabel}>{isActive ? phase : 'SÜRE'}</Text>
                <Text style={styles.orbTimerText}>
                  {timeLeft}
                  <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)' }}> sn</Text>
                </Text>
              </Animated.View>
            </View>

            <View style={styles.controlsRow}>
              <TouchableOpacity
                style={styles.roundPlayBtn}
                onPress={isActive ? stopBreathing : startBreathing}
                activeOpacity={0.85}
              >
                <Ionicons name={isActive ? 'pause' : 'play'} size={28} color="#000" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.roundResetBtn}
                onPress={() => {
                  stopBreathing();
                  setCycleCount(0);
                }}
                activeOpacity={0.85}
              >
                <Ionicons name="refresh" size={21} color="#FFF" />
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </SacredBackground>
    );
  }

  // ── 4 KADEMELİ ANA LİSTE EKRANI ─────────────────────────────────────
  return (
    <SacredBackground>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Nefes &amp; İçsel Simya</Text>
          <Text style={styles.headerSub}>
            4 İnisiyasyon Kademesi • {TECHNIQUES.length + INTERACTIVE_LABS.length} Kadim Pratik
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollBody} showsVerticalScrollIndicator={false}>
        <BlurView intensity={30} tint="dark" style={styles.guideContainer}>
          <TouchableOpacity
            style={styles.guideHeader}
            onPress={() => setIsGuideOpen(!isGuideOpen)}
            activeOpacity={0.8}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <Ionicons
                name="information-circle-outline"
                size={20}
                color="#FF9500"
                style={{ marginRight: 8 }}
              />
              <Text style={styles.guideTitle}>Nefes ve Enerji Çalışması Kuralları</Text>
            </View>
            <Ionicons
              name={isGuideOpen ? 'chevron-up' : 'chevron-down'}
              size={18}
              color={COLORS.textMuted}
            />
          </TouchableOpacity>

          {isGuideOpen && (
            <View style={styles.guideContent}>
              <Text style={styles.guideText}>
                • <Text style={{ fontWeight: 'bold', color: '#FFF' }}>Ortam:</Text> Sessiz, temiz ve havalandırılmış bir oda seçin.
              </Text>
              <Text style={styles.guideText}>
                • <Text style={{ fontWeight: 'bold', color: '#FFF' }}>Dik Omurga &amp; Dil:</Text> Omurganız dik olsun; aksi belirtilmedikçe dil ucu üst damağa hafifçe değsin.
              </Text>
              <Text style={styles.guideText}>
                • <Text style={{ fontWeight: 'bold', color: '#FFF' }}>Açlık:</Text> Karın pompası ve kilit içeren pratikleri aç karnına veya yemekten 2 saat sonra yapın.
              </Text>
              <Text style={styles.guideText}>
                • <Text style={{ fontWeight: 'bold', color: '#FFF' }}>Güvenlik:</Text> Baş dönmesi hissettiğinizde zorlamayın, doğal nefese dönün.
              </Text>
            </View>
          )}
        </BlurView>

        <View style={styles.tiersWrapper}>
          {TIER_GROUPS.map((tier) => {
            const tierTechs = TECHNIQUES.filter((t) => (t.requiredRole || 'free') === tier.key);
            const tierLabs = INTERACTIVE_LABS.filter((l) => l.requiredRole === tier.key);
            const hasTierAccess = tier.minLevel === 0 || userLevel >= tier.minLevel;

            if (tierTechs.length === 0 && tierLabs.length === 0) return null;

            return (
              <View key={tier.key} style={styles.tierSection}>
                <View style={[styles.tierHeaderBox, { borderColor: `${tier.color}55` }]}>
                  <View style={styles.tierBadgeRow}>
                    <Text style={[styles.tierBadgeText, { color: tier.color }]}>{tier.badge}</Text>
                    <Text style={styles.tierStatusText}>
                      {hasTierAccess ? '✓ Açık' : '🔒 Kilitli'}
                    </Text>
                  </View>
                  <Text style={styles.tierTitle}>{tier.title}</Text>
                </View>

                {/* Pranayama Nefes Kartları — Minimal "Başlık + Tıkla & Oku" */}
                {tierTechs.map((tech) => {
                  const isExpanded = openCardGuideId === tech.id;
                  const guide = ANCIENT_BREATH_GUIDES[tech.id];

                  return (
                    <View
                      key={tech.id}
                      style={[styles.practiceCard, !hasTierAccess && { opacity: 0.86 }]}
                    >
                      <View style={styles.cardHeaderRow}>
                        <TouchableOpacity
                          activeOpacity={0.82}
                          style={styles.cardTitleTouch}
                          onPress={() => {
                            if (!hasTierAccess) {
                              router.push('/(dashboard)/seviyeler');
                              return;
                            }
                            openTechScreen(tech);
                          }}
                        >
                          <View
                            style={[
                              styles.cardIconCircle,
                              !hasTierAccess && {
                                backgroundColor: 'rgba(248,113,113,0.12)',
                                borderColor: 'rgba(248,113,113,0.35)',
                              },
                            ]}
                          >
                            <Ionicons
                              name={hasTierAccess ? 'play' : 'lock-closed'}
                              size={15}
                              color={hasTierAccess ? '#FF9500' : '#F87171'}
                            />
                          </View>
                          <Text style={styles.cardTitle} numberOfLines={1}>
                            {tech.name}
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          activeOpacity={0.82}
                          onPress={() =>
                            setOpenCardGuideId((prev) => (prev === tech.id ? null : tech.id))
                          }
                          style={styles.readPillBtn}
                        >
                          <Text style={styles.readPillText}>
                            {isExpanded ? 'KAPAT' : 'TIKLA & OKU'}
                          </Text>
                          <Ionicons
                            name={isExpanded ? 'chevron-up' : 'chevron-down'}
                            size={12}
                            color="#FDE68A"
                          />
                        </TouchableOpacity>
                      </View>

                      {isExpanded && (
                        <View style={styles.cardExpandBody}>
                          {!!tech.desc && <Text style={styles.cardExpandSub}>{tech.desc}</Text>}

                          {Array.isArray(tech.phases) && tech.phases.length > 0 && (
                            <View style={styles.phaseChipsRow}>
                              {tech.phases.map((p: any, idx: number) => (
                                <View key={idx} style={styles.phaseChip}>
                                  <Text style={styles.phaseChipText}>
                                    {p.name} {p.time}s
                                  </Text>
                                </View>
                              ))}
                            </View>
                          )}

                          {guide && (
                            <>
                              <Text style={styles.techDetailLine}>
                                <Text style={{ color: '#FDE68A', fontWeight: '800' }}>
                                  📜 Kadim Köken:{' '}
                                </Text>
                                {guide.origin}
                              </Text>
                              <Text style={styles.techDetailLine}>
                                <Text style={{ color: '#FDE68A', fontWeight: '800' }}>
                                  🧘 Oturuş &amp; Tutuş:{' '}
                                </Text>
                                {guide.postureAndMudra}
                              </Text>
                              <View style={styles.techStepsBox}>
                                <Text
                                  style={{
                                    color: '#FDE68A',
                                    fontWeight: '800',
                                    fontSize: 11.5,
                                    marginBottom: 3,
                                  }}
                                >
                                  🌬️ Adım Adım Uygulama Protokolü:
                                </Text>
                                {guide.steps.map((st, idx) => (
                                  <Text key={idx} style={styles.techStepItem}>
                                    {st}
                                  </Text>
                                ))}
                              </View>
                              <Text style={styles.techDetailLine}>
                                <Text style={{ color: '#FDE68A', fontWeight: '800' }}>
                                  ⏱️ Önerilen Süre:{' '}
                                </Text>
                                {guide.durationTip}
                              </Text>
                              <View style={styles.techCautionBox}>
                                <Ionicons
                                  name="warning-outline"
                                  size={14}
                                  color="#FDE68A"
                                  style={{ marginTop: 1 }}
                                />
                                <Text style={styles.techCautionText}>
                                  <Text style={{ fontWeight: '800', color: '#FEF08A' }}>
                                    Dikkat:{' '}
                                  </Text>
                                  {guide.caution}
                                </Text>
                              </View>
                            </>
                          )}

                          <TouchableOpacity
                            activeOpacity={0.85}
                            onPress={() => {
                              if (!hasTierAccess) {
                                router.push('/(dashboard)/seviyeler');
                                return;
                              }
                              openTechScreen(tech);
                            }}
                            style={styles.expandActionRow}
                          >
                            <Text style={styles.expandActionText}>
                              {hasTierAccess
                                ? 'Uygulamayı Başlat →'
                                : `🔒 ${tier.lockLabel} • Seviyeyi Aç →`}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>
                  );
                })}

                {/* İnteraktif Simya Laboratuvar Kartları — Minimal "Başlık + Tıkla & Oku" */}
                {tierLabs.map((lab) => {
                  const labKey = `lab:${lab.id}`;
                  const isExpanded = openCardGuideId === labKey;

                  return (
                    <View
                      key={lab.id}
                      style={[
                        styles.labItemCard,
                        { borderColor: `${lab.color}55` },
                        !hasTierAccess && { opacity: 0.86 },
                      ]}
                    >
                      <View style={styles.cardHeaderRow}>
                        <TouchableOpacity
                          activeOpacity={0.82}
                          style={styles.cardTitleTouch}
                          onPress={() => {
                            if (!hasTierAccess) {
                              router.push('/(dashboard)/seviyeler');
                              return;
                            }
                            router.push(lab.route as any);
                          }}
                        >
                          <View
                            style={[
                              styles.cardIconCircle,
                              hasTierAccess
                                ? {
                                    backgroundColor: `${lab.color}20`,
                                    borderColor: `${lab.color}55`,
                                  }
                                : {
                                    backgroundColor: 'rgba(248,113,113,0.12)',
                                    borderColor: 'rgba(248,113,113,0.35)',
                                  },
                            ]}
                          >
                            <Ionicons
                              name={hasTierAccess ? lab.icon : 'lock-closed'}
                              size={16}
                              color={hasTierAccess ? lab.color : '#F87171'}
                            />
                          </View>
                          <Text style={styles.cardTitle} numberOfLines={1}>
                            {lab.title}
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          activeOpacity={0.82}
                          onPress={() =>
                            setOpenCardGuideId((prev) => (prev === labKey ? null : labKey))
                          }
                          style={styles.readPillBtn}
                        >
                          <Text style={styles.readPillText}>
                            {isExpanded ? 'KAPAT' : 'TIKLA & OKU'}
                          </Text>
                          <Ionicons
                            name={isExpanded ? 'chevron-up' : 'chevron-down'}
                            size={12}
                            color="#FDE68A"
                          />
                        </TouchableOpacity>
                      </View>

                      {isExpanded && (
                        <View style={styles.cardExpandBody}>
                          <Text style={[styles.cardExpandSub, { color: lab.color }]}>
                            {lab.subtitle}
                          </Text>
                          <Text style={styles.techDetailLine}>
                            <Text style={{ color: '#FDE68A', fontWeight: '800' }}>
                              📜 Kadim Köken:{' '}
                            </Text>
                            {lab.origin}
                          </Text>
                          <Text style={styles.techDetailLine}>{lab.summary}</Text>

                          <TouchableOpacity
                            activeOpacity={0.85}
                            onPress={() => {
                              if (!hasTierAccess) {
                                router.push('/(dashboard)/seviyeler');
                                return;
                              }
                              router.push(lab.route as any);
                            }}
                            style={styles.expandActionRow}
                          >
                            <Text
                              style={[
                                styles.expandActionText,
                                hasTierAccess && { color: lab.color },
                              ]}
                            >
                              {hasTierAccess
                                ? 'Laboratuvara Gir →'
                                : `🔒 ${tier.lockLabel} • Seviyeyi Aç →`}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>
            );
          })}
        </View>
      </ScrollView>
    </SacredBackground>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 56,
    paddingHorizontal: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  labHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 56,
    paddingHorizontal: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212,175,55,0.25)',
  },
  iconBtn: {
    padding: 8,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  labHeaderTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FDE68A',
  },
  labHeaderSub: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.65)',
    marginTop: 1,
  },
  backBtn: {
    marginRight: 14,
    padding: 7,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FF9500',
  },
  headerSub: {
    fontSize: 11.5,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  scrollBody: {
    padding: 18,
    paddingBottom: 56,
    alignItems: 'center',
  },
  guideContainer: {
    width: width - 36,
    marginBottom: 16,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
  },
  guideHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 13,
  },
  guideTitle: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: 'bold',
  },
  guideContent: {
    padding: 13,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
  },
  guideText: {
    color: COLORS.textMuted,
    fontSize: 11.5,
    lineHeight: 17,
    marginTop: 5,
  },
  accordionWrap: {
    width: width - 36,
    backgroundColor: 'rgba(16,14,10,0.92)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.4)',
    marginBottom: 14,
    overflow: 'hidden',
  },
  accordionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 13,
  },
  accordionIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(212,175,55,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  accordionTitle: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '800',
  },
  accordionSub: {
    color: 'rgba(253,230,138,0.7)',
    fontSize: 11,
    marginTop: 2,
  },
  accordionBody: {
    padding: 13,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
    gap: 8,
  },
  techDetailLine: {
    color: 'rgba(255,255,255,0.86)',
    fontSize: 12,
    lineHeight: 17.5,
  },
  techStepsBox: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    gap: 4,
  },
  techStepItem: {
    color: '#F3F4F6',
    fontSize: 11.8,
    lineHeight: 17,
  },
  techCautionBox: {
    flexDirection: 'row',
    gap: 7,
    backgroundColor: 'rgba(251,191,36,0.12)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(251,191,36,0.32)',
    padding: 9,
  },
  techCautionText: {
    flex: 1,
    color: 'rgba(254,240,138,0.92)',
    fontSize: 11.3,
    lineHeight: 16.5,
  },
  focusedPlayerCard: {
    width: width - 36,
    backgroundColor: 'rgba(10,12,18,0.86)',
    borderRadius: 26,
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.32)',
    padding: 18,
    alignItems: 'center',
  },
  topStatsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: 12,
  },
  statPill: {
    color: '#FDE68A',
    fontSize: 11,
    fontWeight: '800',
    backgroundColor: 'rgba(212,175,55,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.35)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  focusedPhaseTitle: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 6,
  },
  compactOrbWrap: {
    width: 175,
    height: 175,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 10,
  },
  outerRing: {
    position: 'absolute',
    width: 146,
    height: 146,
    borderRadius: 73,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(212,175,55,0.45)',
    backgroundColor: 'rgba(212,175,55,0.06)',
  },
  compactOrbCore: {
    width: 114,
    height: 114,
    borderRadius: 57,
    backgroundColor: 'rgba(14,14,18,0.94)',
    borderWidth: 2,
    borderColor: '#D4AF37',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  orbPhaseLabel: {
    color: '#FDE68A',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    textAlign: 'center',
    marginBottom: 2,
  },
  orbTimerText: {
    color: '#FFF',
    fontSize: 28,
    fontWeight: '900',
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginTop: 6,
  },
  roundPlayBtn: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: '#D4AF37',
    alignItems: 'center',
    justifyContent: 'center',
  },
  roundResetBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tiersWrapper: {
    width: width - 36,
    gap: 22,
  },
  tierSection: {
    gap: 10,
  },
  tierHeaderBox: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 16,
    borderWidth: 1,
    padding: 13,
  },
  tierBadgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  tierBadgeText: {
    fontSize: 10.5,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  tierStatusText: {
    color: 'rgba(255,255,255,0.65)',
    fontSize: 11,
    fontWeight: '700',
  },
  tierTitle: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '800',
  },
  practiceCard: {
    backgroundColor: 'rgba(15,18,26,0.88)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  labItemCard: {
    backgroundColor: 'rgba(10,13,20,0.94)',
    borderRadius: 16,
    borderWidth: 1.1,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTitleTouch: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  cardIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,149,0,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,149,0,0.32)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    flex: 1,
    color: '#FFF',
    fontSize: 14,
    fontWeight: '800',
  },
  readPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(212,175,55,0.13)',
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.32)',
  },
  readPillText: {
    color: '#FDE68A',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  cardExpandBody: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.09)',
    gap: 8,
  },
  cardExpandSub: {
    color: '#FDE68A',
    fontSize: 12,
    fontWeight: '700',
  },
  expandActionRow: {
    paddingTop: 4,
    alignItems: 'flex-end',
  },
  expandActionText: {
    color: '#FF9500',
    fontSize: 12,
    fontWeight: '800',
  },
  phaseChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  phaseChip: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 8,
  },
  phaseChipActive: {
    backgroundColor: '#FDE047',
    borderColor: '#FEF08A',
  },
  phaseChipText: {
    color: '#FDE68A',
    fontSize: 10.5,
    fontWeight: '700',
  },
  labTagText: {
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.6,
    marginBottom: 1,
  },
  labEnterHint: {
    fontSize: 12,
    fontWeight: '800',
    marginTop: 2,
  },
  lockedHint: {
    color: '#FDE047',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
});
