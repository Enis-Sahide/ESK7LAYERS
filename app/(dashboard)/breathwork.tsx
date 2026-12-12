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
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { COLORS, SIZES } from '@/src/theme';
import { useContent } from '@/src/core/content/useContent';
import { useProgress } from '@/src/context/ProgressContext';
import { ROLE_LEVELS } from '@/src/core/auth/roles';
import { ANCIENT_BREATH_GUIDES } from '@/src/data/ancientBreathGuides';

const { width } = Dimensions.get('window');

interface MobileLabMeta {
  id: string;
  title: string;
  subtitle: string;
  desc: string;
  requiredRole: 'apprentice' | 'journeyman' | 'master';
  route: string;
  color: string;
  icon: keyof typeof Ionicons.glyphMap;
}

const INTERACTIVE_LABS: MobileLabMeta[] = [
  {
    id: 'organ-sesleri',
    title: '6 Şifalı Organ Sesi (Liu Zi Jue)',
    subtitle: 'İnteraktif Taoist Organ & Duygu Laboratuvarı',
    desc: 'Akciğer, böbrek, karaciğer, kalp ve midedeki duygusal toksinleri 6 fonetik fısıltı ve İçsel Gülümseme ile temizleyin.',
    requiredRole: 'apprentice',
    route: '/(dashboard)/kadim-uygulamalar/organ-sesleri',
    color: '#2DD4BF',
    icon: 'leaf-outline',
  },
  {
    id: 'tummo',
    title: 'Tummo (İçsel Ateş & Vazo Nefesi)',
    subtitle: 'İnteraktif Tibet Termogenez & Kumbhaka',
    desc: '15 diyafram körük nefesi ve Vazo Kilidi (15/30/45 sn) ile Alt Dantian ateşini merkez kanalda yükseltin.',
    requiredRole: 'journeyman',
    route: '/(dashboard)/kadim-uygulamalar/tummo',
    color: '#FB923C',
    icon: 'flame-outline',
  },
  {
    id: 'mikrokozmik',
    title: 'Mikrokozmik Yörünge',
    subtitle: 'İnteraktif Du Mai & Ren Mai Meridyen Döngüsü',
    desc: 'Yükselen yaşam enerjisini dil köprüsü üzerinden omurga ve ön göğüs meridyenlerinde döndürüp mühürleyin.',
    requiredRole: 'journeyman',
    route: '/(dashboard)/kadim-uygulamalar/mikrokozmik',
    color: '#60A5FA',
    icon: 'pulse-outline',
  },
  {
    id: 'bone-marrow',
    title: 'Kemik İliği Nefesi (Xi Sui Jing)',
    subtitle: 'İnteraktif Gözenek Emilimi & Chi Presleme',
    desc: 'Avuç içi, ayak tabanı ve gözeneklerden çekilen ışığı omurga, kol-bacak kemikleri ve kristal saraya presleyin.',
    requiredRole: 'master',
    route: '/(dashboard)/kadim-uygulamalar/bone-marrow',
    color: '#FB7185',
    icon: 'water-outline',
  },
  {
    id: 'epifiz-pompa',
    title: 'Epifiz Kristal Pompa (Maha Bandha)',
    subtitle: 'İnteraktif Üçlü Kilit & Epifiz Aktivasyonu',
    desc: 'Kök, Karın ve Boğaz üçlü kilidiyle omurga sıvısı basıncını yükselterek Epifiz kristallerini (852 & 963 Hz) ateşleyin.',
    requiredRole: 'master',
    route: '/(dashboard)/kadim-uygulamalar/epifiz-pompa',
    color: '#A78BFA',
    icon: 'flash-outline',
  },
  {
    id: 'silva',
    title: 'Silva Teta Zihin Ekranı',
    subtitle: 'İnteraktif 6 Hz Teta İnişi & Zihin Aynası',
    desc: '20° göz açısı ve 3-2-1 inişiyle eski blokajı mavi lazerle silip beyaz çerçevede yeni gerçekliği mühürleyin.',
    requiredRole: 'master',
    route: '/(dashboard)/kadim-uygulamalar/silva',
    color: '#34D399',
    icon: 'hardware-chip-outline',
  },
  {
    id: 'rahmani',
    title: 'Kimatik Zikir & Sufi Nefes',
    subtitle: 'İnteraktif Habs-i Dem & Chladni Su Geometrisi',
    desc: '4-4-8 Sufi kalp nefesi ve çakra frekanslı esmalarla hücresel suyun geometrisini simetrik mandalalara hizalayın.',
    requiredRole: 'master',
    route: '/(dashboard)/kadim-uygulamalar/rahmani',
    color: '#D4AF37',
    icon: 'finger-print-outline',
  },
  {
    id: 'merkaba',
    title: '3D Merkaba Uyanışı',
    subtitle: 'İnteraktif Dişil / Eril Yıldız Tetrahedron',
    desc: 'Cinsiyet kutbunuza uygun 3D Yıldız Tetrahedron yönelimi, 18 nefes protokolü ve 34/21 Fibonacci ışık aracı.',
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
    title: '3. Kademe: Güneş, İçsel Ateş & Meridyen Döngüsü',
    lockLabel: 'Kalfa Seviyesi Gerekli',
    color: '#34D399',
  },
  {
    key: 'master',
    minLevel: 3,
    badge: '3. Derece • Usta Seviyesi',
    title: '4. Kademe: Yüksek İnisiyasyon & 3D Işık Bedeni',
    lockLabel: 'Usta Seviyesi Gerekli',
    color: '#C084FC',
  },
];

export default function BreathworkScreen() {
  const router = useRouter();
  const { role } = useProgress();
  const userLevel = ROLE_LEVELS[role] ?? 0;

  const { data: techData } = useContent<any[]>('/api/content/breathwork');
  const TECHNIQUES = techData ?? [];

  const scrollRef = useRef<ScrollView>(null);
  const [isActive, setIsActive] = useState(false);
  const isActiveRef = useRef(false);
  const [selectedTech, setSelectedTech] = useState<any>(null);
  const [phase, setPhase] = useState('HAZIR');
  const [timeLeft, setTimeLeft] = useState(0);
  const [cycleCount, setCycleCount] = useState(0);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isTechDetailOpen, setIsTechDetailOpen] = useState(false);

  const scaleValue = useRef(new Animated.Value(1)).current;
  const opacityValue = useRef(new Animated.Value(0.5)).current;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const startBreathing = () => {
    if (!selectedTech) return;
    setIsActive(true);
    isActiveRef.current = true;
    setCycleCount(0);
    runPhase(0);
  };

  const stopBreathing = () => {
    setIsActive(false);
    isActiveRef.current = false;
    setPhase('HAZIR');
    setTimeLeft(0);
    if (timerRef.current) clearTimeout(timerRef.current);
    Animated.timing(scaleValue, { toValue: 1, duration: 700, useNativeDriver: true }).start();
    Animated.timing(opacityValue, { toValue: 0.5, duration: 700, useNativeDriver: true }).start();
  };

  const runPhase = (index: number) => {
    if (!isActiveRef.current || !selectedTech) return;

    if (index >= selectedTech.phases.length) {
      setCycleCount((prev) => prev + 1);
      index = 0;
    }

    const currentPhase = selectedTech.phases[index];
    setPhase(currentPhase.name);
    setTimeLeft(currentPhase.time);

    let toScale = 1;
    let toOpacity = 0.5;

    if (currentPhase.name.includes('AL')) {
      toScale = 2.35;
      toOpacity = 1;
    } else if (currentPhase.name.includes('VER')) {
      toScale = 1;
      toOpacity = 0.5;
    } else if (currentPhase.name.includes('TUT')) {
      toScale = index > 0 && selectedTech.phases[index - 1].name.includes('AL') ? 2.35 : 1;
      toOpacity = toScale === 2.35 ? 1 : 0.5;
    } else {
      toScale = 1;
      toOpacity = 0.5;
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
      if (isActiveRef.current) runPhase(index + 1);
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
      stopBreathing();
    };
  }, []);

  useEffect(() => {
    if (!selectedTech && TECHNIQUES.length > 0) {
      setSelectedTech(TECHNIQUES[0]);
    }
  }, [techData]);

  if (!selectedTech) {
    return (
      <SacredBackground>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Text style={{ color: COLORS.text }}>Yükleniyor...</Text>
        </View>
      </SacredBackground>
    );
  }

  return (
    <SacredBackground>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={26} color={COLORS.primary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Nefes &amp; İçsel Simya</Text>
          <Text style={styles.headerSub}>4 İnisiyasyon Kademesi • 19 Kadim Pratik</Text>
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.scrollBody}
        showsVerticalScrollIndicator={false}
      >
        {/* Genel Hatırlatmalar */}
        {!isActive && (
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
        )}

        {/* Aktif Pranayama Oynatıcı Kartı */}
        <View style={styles.playerCard}>
          <View style={styles.playerTopRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.activeBadge}>AKTİF PRANAYAMA SEÇİMİ</Text>
              <Text style={styles.activeTechName}>{selectedTech.name}</Text>
              <Text style={styles.activeTechDesc}>{selectedTech.desc}</Text>
            </View>
            {isActive && (
              <View style={styles.cyclePill}>
                <Text style={styles.cyclePillText}>Tur: {cycleCount}</Text>
              </View>
            )}
          </View>

          <Text style={styles.instructionText}>{selectedTech.instruction}</Text>

          {ANCIENT_BREATH_GUIDES[selectedTech.id] && (
            <View style={styles.techDetailWrap}>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => setIsTechDetailOpen((o) => !o)}
                style={styles.techDetailHeader}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, gap: 7 }}>
                  <Ionicons name="book-outline" size={16} color="#FDE68A" />
                  <Text style={styles.techDetailBtnText}>
                    Nasıl Yapılır, Kadim Kökeni &amp; Uyarılar ({isTechDetailOpen ? 'Kapat' : 'Oku'})
                  </Text>
                </View>
                <Ionicons
                  name={isTechDetailOpen ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color="#FDE68A"
                />
              </TouchableOpacity>

              {isTechDetailOpen && (
                <View style={styles.techDetailBody}>
                  <Text style={styles.techDetailLine}>
                    <Text style={{ color: '#FDE68A', fontWeight: '800' }}>📜 Kadim Köken: </Text>
                    {ANCIENT_BREATH_GUIDES[selectedTech.id].origin}
                  </Text>
                  <Text style={styles.techDetailLine}>
                    <Text style={{ color: '#FDE68A', fontWeight: '800' }}>🧘 Oturuş &amp; Tutuş: </Text>
                    {ANCIENT_BREATH_GUIDES[selectedTech.id].postureAndMudra}
                  </Text>
                  <View style={styles.techStepsBox}>
                    <Text style={{ color: '#FDE68A', fontWeight: '800', fontSize: 12, marginBottom: 4 }}>
                      🌬️ Adım Adım Uygulama Protokolü:
                    </Text>
                    {ANCIENT_BREATH_GUIDES[selectedTech.id].steps.map((st, idx) => (
                      <Text key={idx} style={styles.techStepItem}>
                        {st}
                      </Text>
                    ))}
                  </View>
                  <Text style={styles.techDetailLine}>
                    <Text style={{ color: '#FDE68A', fontWeight: '800' }}>⏱️ Önerilen Süre: </Text>
                    {ANCIENT_BREATH_GUIDES[selectedTech.id].durationTip}
                  </Text>
                  <View style={styles.techCautionBox}>
                    <Ionicons name="warning-outline" size={15} color="#FDE68A" style={{ marginTop: 1 }} />
                    <Text style={styles.techCautionText}>
                      <Text style={{ fontWeight: '800', color: '#FEF08A' }}>Dikkat: </Text>
                      {ANCIENT_BREATH_GUIDES[selectedTech.id].caution}
                    </Text>
                  </View>
                </View>
              )}
            </View>
          )}

          <View style={styles.animationContainer}>
            <Animated.View
              style={[
                styles.glowCircle,
                {
                  transform: [{ scale: scaleValue }],
                  opacity: opacityValue,
                },
              ]}
            />
            <View style={styles.centerCircle}>
              <Text style={styles.phaseText}>{phase}</Text>
              {isActive && <Text style={styles.timerText}>{timeLeft}</Text>}
            </View>
          </View>

          <TouchableOpacity
            style={[styles.actionBtn, isActive ? styles.stopBtn : styles.startBtn]}
            onPress={isActive ? stopBreathing : startBreathing}
            activeOpacity={0.85}
          >
            <Ionicons
              name={isActive ? 'stop' : 'play'}
              size={22}
              color="#FFF"
              style={{ marginRight: 8 }}
            />
            <Text style={styles.actionBtnText}>
              {isActive ? 'DURDUR' : `${selectedTech.name.toUpperCase()} BAŞLAT`}
            </Text>
          </TouchableOpacity>
        </View>

        {/* 4 İnisiyasyon Kademesi Altında Tüm 19 Pratik (Seçenek A) */}
        {!isActive && (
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

                  {/* Bu Kademedeki Pranayama Nefes Kartları */}
                  {tierTechs.map((tech) => {
                    const isSelected = selectedTech?.id === tech.id;
                    return (
                      <TouchableOpacity
                        key={tech.id}
                        activeOpacity={0.85}
                        onPress={() => {
                          if (!hasTierAccess) {
                            router.push('/(dashboard)/seviyeler');
                            return;
                          }
                          setSelectedTech(tech);
                          setIsTechDetailOpen(false);
                          scrollRef.current?.scrollTo({ y: 0, animated: true });
                        }}
                        style={[
                          styles.practiceCard,
                          isSelected && styles.practiceCardSelected,
                          !hasTierAccess && { opacity: 0.78 },
                        ]}
                      >
                        <View style={styles.cardHeaderRow}>
                          <View style={styles.cardIconCircle}>
                            <Ionicons name="leaf-outline" size={20} color="#FF9500" />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.cardTitle}>{tech.name}</Text>
                            <Text style={styles.cardSub}>{tech.desc}</Text>
                          </View>
                          {hasTierAccess ? (
                            <View
                              style={[
                                styles.selectBadge,
                                isSelected && { backgroundColor: '#FF9500' },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.selectBadgeText,
                                  isSelected && { color: '#000' },
                                ]}
                              >
                                {isSelected ? 'Seçili' : 'Seç'}
                              </Text>
                            </View>
                          ) : (
                            <Ionicons name="lock-closed" size={18} color="#F87171" />
                          )}
                        </View>

                        <View style={styles.phaseChipsRow}>
                          {tech.phases.map((p: any, idx: number) => (
                            <View key={idx} style={styles.phaseChip}>
                              <Text style={styles.phaseChipText}>
                                {p.name} {p.time}s
                              </Text>
                            </View>
                          ))}
                        </View>

                        {!hasTierAccess && (
                          <Text style={styles.lockedHint}>
                            🔒 {tier.lockLabel} • Seviyeleri İncelemek İçin Dokunun →
                          </Text>
                        )}
                      </TouchableOpacity>
                    );
                  })}

                  {/* Bu Kademedeki İnteraktif Simya Laboratuvarları */}
                  {tierLabs.map((lab) => (
                    <TouchableOpacity
                      key={lab.id}
                      activeOpacity={0.85}
                      onPress={() => {
                        if (!hasTierAccess) {
                          router.push('/(dashboard)/seviyeler');
                          return;
                        }
                        router.push(lab.route as any);
                      }}
                      style={[
                        styles.labItemCard,
                        { borderColor: `${lab.color}66` },
                        !hasTierAccess && { opacity: 0.8 },
                      ]}
                    >
                      <View style={styles.cardHeaderRow}>
                        <View
                          style={[
                            styles.cardIconCircle,
                            { backgroundColor: `${lab.color}22`, borderColor: `${lab.color}55` },
                          ]}
                        >
                          <Ionicons name={lab.icon} size={21} color={lab.color} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.labTagText, { color: lab.color }]}>
                            ✨ İNTERAKTİF LABORATUVAR
                          </Text>
                          <Text style={styles.cardTitle}>{lab.title}</Text>
                          <Text style={[styles.cardSub, { color: lab.color }]}>{lab.subtitle}</Text>
                        </View>
                        {hasTierAccess ? (
                          <Ionicons name="arrow-forward-circle" size={26} color={lab.color} />
                        ) : (
                          <Ionicons name="lock-closed" size={19} color="#F87171" />
                        )}
                      </View>

                      <Text style={styles.labDescText}>{lab.desc}</Text>

                      {hasTierAccess ? (
                        <Text style={[styles.labEnterHint, { color: lab.color }]}>
                          Laboratuvara Gir →
                        </Text>
                      ) : (
                        <Text style={styles.lockedHint}>
                          🔒 {tier.lockLabel} • Seviyeleri İncelemek İçin Dokunun →
                        </Text>
                      )}
                    </TouchableOpacity>
                  ))}
                </View>
              );
            })}
          </View>
        )}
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
    marginBottom: 14,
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
  playerCard: {
    width: width - 36,
    backgroundColor: 'rgba(10,12,18,0.85)',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,149,0,0.35)',
    padding: 16,
    marginBottom: 22,
    alignItems: 'center',
  },
  playerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    width: '100%',
    marginBottom: 8,
  },
  activeBadge: {
    color: '#FDE68A',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  activeTechName: {
    color: '#FFF',
    fontSize: 19,
    fontWeight: '800',
    marginTop: 2,
  },
  activeTechDesc: {
    color: '#FF9500',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 1,
  },
  cyclePill: {
    backgroundColor: 'rgba(255,149,0,0.2)',
    borderWidth: 1,
    borderColor: '#FF9500',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  cyclePillText: {
    color: '#FF9500',
    fontSize: 11.5,
    fontWeight: '800',
  },
  instructionText: {
    color: 'rgba(255,255,255,0.86)',
    fontSize: 12.5,
    lineHeight: 19,
    width: '100%',
  },
  techDetailWrap: {
    width: '100%',
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
    paddingTop: 10,
  },
  techDetailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  techDetailBtnText: {
    color: '#FDE68A',
    fontSize: 12,
    fontWeight: '800',
    flex: 1,
  },
  techDetailBody: {
    marginTop: 10,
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
  animationContainer: {
    height: 235,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    marginVertical: 8,
  },
  glowCircle: {
    position: 'absolute',
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: 'rgba(255, 149, 0, 0.2)',
    borderWidth: 2,
    borderColor: 'rgba(255, 149, 0, 0.5)',
  },
  centerCircle: {
    width: 132,
    height: 132,
    borderRadius: 66,
    backgroundColor: 'rgba(0,0,0,0.68)',
    borderWidth: 1.5,
    borderColor: '#FF9500',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
    zIndex: 10,
  },
  phaseText: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: 1,
    marginBottom: 4,
  },
  timerText: {
    color: '#FF9500',
    fontSize: 30,
    fontWeight: '900',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 26,
    paddingVertical: 13,
    borderRadius: 26,
    width: '100%',
  },
  startBtn: {
    backgroundColor: '#FF9500',
  },
  stopBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.88)',
  },
  actionBtnText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.6,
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
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    padding: 14,
    gap: 10,
  },
  practiceCardSelected: {
    borderColor: '#FF9500',
    backgroundColor: 'rgba(255,149,0,0.08)',
  },
  labItemCard: {
    backgroundColor: 'rgba(10,13,20,0.94)',
    borderRadius: 18,
    borderWidth: 1.2,
    padding: 15,
    gap: 8,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  cardIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255,149,0,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,149,0,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '800',
  },
  cardSub: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 1,
  },
  selectBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  selectBadgeText: {
    color: '#FFF',
    fontSize: 11,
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
  labDescText: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 12,
    lineHeight: 17.5,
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
