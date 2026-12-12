import SacredBackground from '@/components/SacredBackground';
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Easing, ImageBackground, Dimensions, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { COLORS, SIZES } from '@/src/theme';
import { useContent } from '@/src/core/content/useContent';
import { ANCIENT_BREATH_GUIDES } from '@/src/data/ancientBreathGuides';

const ESOTERIC_BG = require('@/assets/images/esoteric_bg_indigo.webp');
const { width } = Dimensions.get('window');

// TECHNIQUES içeriği DB'den gelir (/api/content/breathwork)

export default function BreathworkScreen() {
  const router = useRouter();
  const { data: techData } = useContent<any[]>('/api/content/breathwork');
  const TECHNIQUES = techData ?? [];
  const [isActive, setIsActive] = useState(false);
  const isActiveRef = useRef(false);
  const [selectedTech, setSelectedTech] = useState<any>(null);
  const [phase, setPhase] = useState('DURUYOR');
  const [timeLeft, setTimeLeft] = useState(0);
  const [cycleCount, setCycleCount] = useState(0);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isTechDetailOpen, setIsTechDetailOpen] = useState(false);
  
  // Animasyon Değerleri
  const scaleValue = useRef(new Animated.Value(1)).current;
  const opacityValue = useRef(new Animated.Value(0.5)).current;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const startBreathing = () => {
    setIsActive(true);
    isActiveRef.current = true;
    setCycleCount(0);
    runPhase(0);
  };

  const stopBreathing = () => {
    setIsActive(false);
    isActiveRef.current = false;
    setPhase('DURUYOR');
    setTimeLeft(0);
    if (timerRef.current) clearTimeout(timerRef.current);
    Animated.timing(scaleValue, { toValue: 1, duration: 1000, useNativeDriver: true }).start();
    Animated.timing(opacityValue, { toValue: 0.5, duration: 1000, useNativeDriver: true }).start();
  };

  const runPhase = (index: number) => {
    if (!isActiveRef.current) return;

    if (index >= selectedTech.phases.length) {
      setCycleCount(prev => prev + 1);
      index = 0; // Döngüyü başa sar
    }

    const currentPhase = selectedTech.phases[index];
    setPhase(currentPhase.name);
    setTimeLeft(currentPhase.time);

    let toScale = 1;
    let toOpacity = 0.5;

    if (currentPhase.name.includes('AL')) {
      toScale = 2.5;
      toOpacity = 1;
    } else if (currentPhase.name.includes('VER')) {
      toScale = 1;
      toOpacity = 0.5;
    } else if (currentPhase.name.includes('TUT')) {
      // Eğer bir önceki nefes alma ise büyük tut, nefes verme ise küçük tut
      toScale = index > 0 && selectedTech.phases[index - 1].name.includes('AL') ? 2.5 : 1;
      toOpacity = toScale === 2.5 ? 1 : 0.5;
    } else if (currentPhase.name === 'BEKLE') {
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
      })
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

  // Sayfadan çıkınca durdur
  useEffect(() => {
    return () => {
      stopBreathing();
    };
  }, []);

  // İçerik gelince ilk tekniği seç
  useEffect(() => {
    if (!selectedTech && TECHNIQUES.length > 0) setSelectedTech(TECHNIQUES[0]);
  }, [techData]);

  if (!selectedTech) {
    return (
      <SacredBackground>
        <View style={[styles.content, { justifyContent: 'center', alignItems: 'center' }]}>
          <Text style={{ color: COLORS.text }}>Yükleniyor...</Text>
        </View>
      </SacredBackground>
    );
  }

  return (
    <SacredBackground>

      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="close" size={32} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Nefes Egzersizi</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollBody} showsVerticalScrollIndicator={false}>
        {!isActive && (
          <BlurView intensity={30} tint="dark" style={styles.guideContainer}>
            <TouchableOpacity 
              style={styles.guideHeader} 
              onPress={() => setIsGuideOpen(!isGuideOpen)}
              activeOpacity={0.8}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Ionicons name="information-circle-outline" size={20} color="#FF9500" style={{ marginRight: 8 }} />
                <Text style={styles.guideTitle}>Nefes Çalışması Hatırlatmaları</Text>
              </View>
              <Ionicons 
                name={isGuideOpen ? "chevron-up" : "chevron-down"} 
                size={18} 
                color={COLORS.textMuted} 
              />
            </TouchableOpacity>

            {isGuideOpen && (
              <View style={styles.guideContent}>
                <Text style={styles.guideText}>• <Text style={{ fontWeight: 'bold', color: '#FFF' }}>Ortam:</Text> Sessiz, temiz ve havalandırılmış bir oda seçin.</Text>
                <Text style={styles.guideText}>• <Text style={{ fontWeight: 'bold', color: '#FFF' }}>Duruş:</Text> Enerji akışı için omurganız mutlaka dik olmalıdır.</Text>
                <Text style={styles.guideText}>• <Text style={{ fontWeight: 'bold', color: '#FFF' }}>Zorlama:</Text> Nefesinizi tutarken kendinizi asla aşırı zorlamayın.</Text>
                <Text style={styles.guideText}>• <Text style={{ fontWeight: 'bold', color: '#FFF' }}>Açlık:</Text> Egzersizleri aç karnına veya hafif yemekten 2 saat sonra yapın.</Text>
                <Text style={styles.guideText}>• <Text style={{ fontWeight: 'bold', color: '#FFF' }}>Tepkiler:</Text> Aşırı baş dönmesi hissettiğinizde normal nefese dönün.</Text>
              </View>
            )}
          </BlurView>
        )}

        {!isActive && (
          <View style={styles.techSelectionContainer}>
            <Text style={styles.subtitle}>Uygulamak istediğiniz tekniği seçin:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 15 }}>
              {TECHNIQUES.map(tech => (
                <TouchableOpacity 
                  key={tech.id} 
                  style={[styles.techCard, selectedTech.id === tech.id && styles.techCardActive]}
                  onPress={() => setSelectedTech(tech)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.techTitle, selectedTech.id === tech.id && { color: '#FF9500' }]}>{tech.name}</Text>
                  <Text style={styles.techDesc}>{tech.desc}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Seçili Tekniğin Detaylı Talimatı + Tıklanınca Açılır Kadim Rehber */}
        <View style={[styles.instructionContainer, isActive && { marginTop: 14 }]}>
          <Text style={styles.instructionTitle}>{selectedTech.name} Özeti:</Text>
          <Text style={styles.instructionText}>{selectedTech.instruction}</Text>

          {ANCIENT_BREATH_GUIDES[selectedTech.id] && (
            <View style={styles.techDetailWrap}>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => setIsTechDetailOpen((o) => !o)}
                style={styles.techDetailHeader}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, gap: 7 }}>
                  <Ionicons name="book-outline" size={17} color="#FDE047" />
                  <Text style={styles.techDetailBtnText}>
                    Nasıl Yapılır, Kadim Kökeni &amp; Uyarılar ({isTechDetailOpen ? 'Kapat' : 'Tıkla & Oku'})
                  </Text>
                </View>
                <Ionicons
                  name={isTechDetailOpen ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color="#FDE047"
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
                      🌬️ Hiç Bilmeyenler İçin Adım Adım:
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
        </View>

        <View style={styles.animationContainer}>
          {/* Arka plan parlaklığı */}
          <Animated.View 
            style={[
              styles.glowCircle, 
              { 
                transform: [{ scale: scaleValue }],
                opacity: opacityValue,
              }
            ]} 
          />
          
          {/* Sabit merkez daire ve Yazılar */}
          <View style={styles.centerCircle}>
            <Text style={styles.phaseText}>{phase}</Text>
            {isActive && <Text style={styles.timerText}>{timeLeft}</Text>}
          </View>

          {isActive && (
            <View style={styles.cycleBadge}>
              <Text style={styles.cycleText}>Tamamlanan Tur: {cycleCount}</Text>
            </View>
          )}
        </View>

        <TouchableOpacity 
          style={[styles.actionBtn, isActive ? styles.stopBtn : styles.startBtn]} 
          onPress={isActive ? stopBreathing : startBreathing}
          activeOpacity={0.8}
        >
          <Ionicons name={isActive ? "stop" : "play"} size={24} color="#FFF" style={{ marginRight: 10 }} />
          <Text style={styles.actionBtnText}>{isActive ? "DURDUR" : "BAŞLA"}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SacredBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  backBtn: {
    marginRight: 15,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FF9500',
  },
  content: {
    flex: 1,
    paddingTop: 20,
  },
  scrollBody: {
    paddingTop: 16,
    paddingBottom: 48,
    alignItems: 'center',
  },
  techSelectionContainer: {
    height: 118,
    marginBottom: 14,
    width: '100%',
  },
  techCard: {
    padding: 15,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: SIZES.radius,
    minWidth: 140,
    justifyContent: 'center',
    alignItems: 'center',
  },
  techCardActive: {
    backgroundColor: 'rgba(255, 149, 0, 0.1)',
    borderColor: '#FF9500',
  },
  techTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  techDesc: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  instructionContainer: {
    backgroundColor: 'rgba(0,0,0,0.45)',
    padding: 15,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.25)',
    width: width - 40,
    marginBottom: 16,
  },
  techDetailWrap: {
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
    color: '#FDE047',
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
  instructionTitle: {
    color: '#FF9500',
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  instructionText: {
    color: COLORS.text,
    fontSize: 13,
    lineHeight: 20,
    fontStyle: 'italic',
  },
  subtitle: {
    color: COLORS.textMuted,
    fontSize: 14,
    textAlign: 'center',
    fontStyle: 'italic',
    marginBottom: 15,
  },
  animationContainer: {
    height: 270,
    justifyContent: 'center',
    alignItems: 'center',
    width: width,
    marginVertical: 6,
  },
  glowCircle: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255, 149, 0, 0.2)',
    borderWidth: 2,
    borderColor: 'rgba(255, 149, 0, 0.5)',
  },
  centerCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderWidth: 1,
    borderColor: '#FF9500',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
    shadowColor: '#FF9500',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 20,
    elevation: 10,
  },
  phaseText: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: 'bold',
    letterSpacing: 2,
    marginBottom: 5,
  },
  timerText: {
    color: '#FF9500',
    fontSize: 32,
    fontWeight: 'bold',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingVertical: 15,
    borderRadius: 30,
    marginBottom: 50,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5,
  },
  startBtn: {
    backgroundColor: '#FF9500',
  },
  stopBtn: {
    backgroundColor: 'rgba(255, 59, 48, 0.8)',
  },
  actionBtnText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  cycleBadge: {
    position: 'absolute',
    bottom: 40,
    backgroundColor: 'rgba(255, 149, 0, 0.2)',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#FF9500',
  },
  cycleText: {
    color: '#FF9500',
    fontWeight: 'bold',
    fontSize: 14,
  },
  guideContainer: {
    width: width - 40,
    marginBottom: 15,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
  },
  guideHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
  },
  guideTitle: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: 'bold',
  },
  guideContent: {
    padding: 12,
    paddingTop: 0,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  guideText: {
    color: COLORS.textMuted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 6,
  }
});
