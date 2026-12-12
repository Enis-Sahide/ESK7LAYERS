import SacredBackground from '@/components/SacredBackground';
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform, UIManager, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { COLORS, SIZES } from '@/src/theme';
import Svg, { Path, Circle, Text as SvgText } from 'react-native-svg';
import { WebView } from 'react-native-webview';

const TONE_HTML = `<!DOCTYPE html><html><head><script>
let ctx=null;
function cue(f){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;if(!ctx)ctx=new C();if(ctx.state==='suspended')ctx.resume();const o=ctx.createOscillator();const g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(f,ctx.currentTime);g.gain.setValueAtTime(0.13,ctx.currentTime);g.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+0.42);o.connect(g);g.connect(ctx.destination);o.start();o.stop(ctx.currentTime+0.42);}catch(e){}}
</script></head><body></body></html>`;

const { width } = Dimensions.get('window');

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function MicrocosmicOrbitScreen() {
  const router = useRouter();
  const webviewRef = useRef<WebView>(null);
  
  const [isActive, setIsActive] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [phase, setPhase] = useState<'IDLE' | 'INHALE' | 'HOLD_TOP' | 'EXHALE' | 'HOLD_BOTTOM'>('IDLE');
  const [progress, setProgress] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [cycles, setCycles] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const soundRef = useRef(soundEnabled);

  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);

  const playChime = (freq: number) => {
    if (!soundRef.current) return;
    webviewRef.current?.injectJavaScript(`cue(${freq});true;`);
  };
  
  const INHALE_MS = 6000;
  const HOLD_TOP_MS = 2000;
  const EXHALE_MS = 6000;
  const HOLD_BOTTOM_MS = 2000;

  const phaseRef = useRef(phase);
  const activeRef = useRef(isActive);
  
  useEffect(() => {
    phaseRef.current = phase;
    activeRef.current = isActive;
  }, [phase, isActive]);

  useEffect(() => {
    if (!isActive) {
      setPhase('IDLE');
      setProgress(0);
      setTimeLeft(0);
      setCycles(0);
      return;
    }

    let animationFrame: number;
    let startTime = Date.now();
    let currentDuration = INHALE_MS;
    
    if (phaseRef.current === 'IDLE') {
      setPhase('INHALE');
      phaseRef.current = 'INHALE';
      setCycles(0);
      playChime(432);
    } else {
      if (phaseRef.current === 'INHALE') currentDuration = INHALE_MS;
      if (phaseRef.current === 'HOLD_TOP') currentDuration = HOLD_TOP_MS;
      if (phaseRef.current === 'EXHALE') currentDuration = EXHALE_MS;
      if (phaseRef.current === 'HOLD_BOTTOM') currentDuration = HOLD_BOTTOM_MS;
    }

    const tick = () => {
      if (!activeRef.current) return;
      
      const now = Date.now();
      const elapsed = now - startTime;
      let p = elapsed / currentDuration;

      if (p >= 1) {
        p = 0;
        startTime = now;
        if (phaseRef.current === 'INHALE') {
          setPhase('HOLD_TOP');
          currentDuration = HOLD_TOP_MS;
          playChime(528);
        } else if (phaseRef.current === 'HOLD_TOP') {
          setPhase('EXHALE');
          currentDuration = EXHALE_MS;
          playChime(396);
        } else if (phaseRef.current === 'EXHALE') {
          setPhase('HOLD_BOTTOM');
          currentDuration = HOLD_BOTTOM_MS;
          playChime(285);
        } else if (phaseRef.current === 'HOLD_BOTTOM') {
          setPhase('INHALE');
          currentDuration = INHALE_MS;
          setCycles(c => c + 1);
          playChime(432);
        }
      }

      setProgress(p);
      setTimeLeft(Math.ceil((currentDuration - elapsed) / 1000));
      animationFrame = requestAnimationFrame(tick);
    };

    animationFrame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animationFrame);
  }, [isActive]);

  const getInstruction = () => {
    switch (phase) {
      case 'IDLE': return 'Hazır olduğunuzda Mikrokozmik Yörüngeyi başlatın';
      case 'INHALE': return 'Burundan Al (6 sn) • Kuyruk Sokumundan Tepeye Çek';
      case 'HOLD_TOP': return 'Tut (2 sn) • Tepe Çakrada Işığı Topla';
      case 'EXHALE': return 'Burundan Ver (6 sn) • Boğaz ve Kalpten Göbek Altına İndir';
      case 'HOLD_BOTTOM': return 'Mühürle (2 sn) • Göbek 3 Parmak Altında Dinlendir';
      default: return '';
    }
  };

  const cubicPt = (
    t: number,
    p0: { x: number; y: number },
    p1: { x: number; y: number },
    p2: { x: number; y: number },
    p3: { x: number; y: number }
  ) => {
    const u = 1 - t;
    return {
      x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
      y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
    };
  };

  const DANTIAN_PT = { x: 140, y: 204 };
  const ROOT_PT = { x: 158, y: 242 };
  const CROWN_PT = { x: 154, y: 40 };

  let orbPt = DANTIAN_PT;
  if (phase === 'INHALE') {
    if (progress < 0.14) {
      const subT = progress / 0.14;
      orbPt = cubicPt(subT, DANTIAN_PT, { x: 142, y: 224 }, { x: 148, y: 238 }, ROOT_PT);
    } else {
      const subT = (progress - 0.14) / 0.86;
      orbPt = cubicPt(subT, ROOT_PT, { x: 194, y: 222 }, { x: 194, y: 72 }, CROWN_PT);
    }
  } else if (phase === 'HOLD_TOP') {
    orbPt = CROWN_PT;
  } else if (phase === 'EXHALE') {
    orbPt = cubicPt(progress, CROWN_PT, { x: 114, y: 62 }, { x: 114, y: 168 }, DANTIAN_PT);
  } else {
    orbPt = DANTIAN_PT;
  }

  const orbColor =
    phase === 'INHALE'
      ? '#FB7185'
      : phase === 'HOLD_TOP'
      ? '#C084FC'
      : phase === 'EXHALE'
      ? '#38BDF8'
      : '#FBBF24';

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
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={28} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Mikrokozmik Yörünge</Text>
        <TouchableOpacity 
          onPress={() => setSoundEnabled(!soundEnabled)} 
          style={styles.soundBtn}
        >
          <Ionicons 
            name={soundEnabled ? "volume-medium-outline" : "volume-mute-outline"} 
            size={24} 
            color="#FFF" 
          />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        <View style={styles.textContainer}>
          <Text style={styles.subtitle}>
            Taoist içsel simyanın temel pratiği: Yaşam enerjisini (Chi) omurga kanalından tepeye yükseltip ön cepheden göbek altına indirerek sinir sistemini şifalandırın.
          </Text>
        </View>

        {/* Tıklanınca Açılır Başlangıç Rehberi */}
        <View style={styles.accordionWrap}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => setGuideOpen((o) => !o)}
            style={styles.accordionHeader}
          >
            <View style={styles.accordionIconBox}>
              <Ionicons name="book-outline" size={18} color="#93C5FD" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.accordionTitle}>
                Mikrokozmik Yörünge Uygulama Protokolü ({guideOpen ? 'Kapat' : 'Tıkla & Oku'})
              </Text>
              <Text style={styles.accordionSub}>
                Dil köprüsü sırrı, Du Mai / Ren Mai kanalları ve 6-2-6-2 döngüsü
              </Text>
            </View>
            <Ionicons name={guideOpen ? 'chevron-up' : 'chevron-down'} size={20} color="#93C5FD" />
          </TouchableOpacity>

          {guideOpen && (
            <View style={styles.accordionBody}>
              <Text style={styles.accordionText}>
                <Text style={{ color: '#93C5FD', fontWeight: '800' }}>1. Nedir? </Text>
                Taoist Nei Dan öğretisinde omurgadan yükselen Yang (Du Mai) kanalı ile göğüsten inen Yin (Ren Mai) kanalını nefesle birleştirerek enerjiyi tüm bedende dengeli döndürme çalışmasıdır.{'\n\n'}
                <Text style={{ color: '#C4B5FD', fontWeight: '800' }}>2. Dil Köprüsü (Çok Önemli): </Text>
                Dik oturun ve çalışma boyunca dilinizin ucunu üst ön dişlerinizin arkasındaki damağa hafifçe değdirin. Bu temas iki ana enerji kanalını birleştiren elektrik anahtarıdır.{'\n\n'}
                <Text style={{ color: '#FCA5A5', fontWeight: '800' }}>3. Adım Adım Döngü (Sadece Burun Nefesi):{'\n'}</Text>
                • <Text style={{ color: '#FFF', fontWeight: '700' }}>6 sn Al:</Text> Işığı kuyruk sokumundan omurgayla başın tepesine çıkarın.{'\n'}
                • <Text style={{ color: '#FFF', fontWeight: '700' }}>2 sn Tut:</Text> Tepe çakrada ışığı toplayın.{'\n'}
                • <Text style={{ color: '#FFF', fontWeight: '700' }}>6 sn Ver:</Text> Alın, boğaz ve kalpten göbek 3 parmak altına (Alt Dantian) indirin.{'\n'}
                • <Text style={{ color: '#FFF', fontWeight: '700' }}>2 sn Mühür:</Text> Göbek altında depolayın.{'\n\n'}
                <Text style={{ color: '#FDE047', fontWeight: '800' }}>Kapanış Kuralı: </Text>
                Bitirirken ışığı asla başta bırakmayın; son nefes verişle mutlaka göbek altına indirip ellerinizi karnınıza koyarak dinlenin.
              </Text>
            </View>
          )}
        </View>

        {/* Warning Alert */}
        <BlurView intensity={20} tint="dark" style={styles.warningCard}>
          <Ionicons name="shield-half-outline" size={24} color={COLORS.primary} style={{ marginRight: 12, marginTop: 2 }} />
          <View style={{ flex: 1 }}>
            <Text style={styles.warningTitle}>Canlı Hatırlatma:</Text>
            <Text style={styles.warningText}>
              Dilinizin ucu üst damakta bağlı kalsın. Sadece burundan alıp verin; bitişte ışığı mutlaka göbek 3 parmak altına indirerek mühürleyin.
            </Text>
          </View>
        </BlurView>

        {/* Animation & Timer Container */}
        <BlurView intensity={30} tint="dark" style={styles.visualizerCard}>
          <View style={styles.topStatsRow}>
            <View style={styles.cycleBadge}>
              <Text style={styles.cycleText}>Tur: {cycles}</Text>
            </View>
            <View style={styles.cycleBadge}>
              <Text style={[styles.cycleText, { color: '#C4B5FD' }]}>6-2-6-2 Ritim</Text>
            </View>
          </View>

          {/* Breathing Instruction */}
          <View style={styles.instructionWrapper}>
            <Text style={[
              styles.instructionText,
              phase === 'INHALE' && { color: '#EF4444' },
              phase === 'EXHALE' && { color: '#3B82F6' },
              phase === 'HOLD_TOP' && { color: '#A855F7' },
              phase === 'HOLD_BOTTOM' && { color: '#A855F7' }
            ]}>
              {getInstruction()}
            </Text>
            
            {isActive && (
              <View style={styles.timerWrapper}>
                <Text style={[
                  styles.timerText,
                  phase === 'INHALE' && { color: '#EF4444' },
                  phase === 'EXHALE' && { color: '#3B82F6' },
                  phase === 'HOLD_TOP' && { color: '#A855F7' },
                  phase === 'HOLD_BOTTOM' && { color: '#A855F7' }
                ]}>
                  {timeLeft}
                </Text>
                
                {/* Progress bar */}
                <View style={styles.progressBarBg}>
                  <View style={[
                    styles.progressBarFill,
                    { width: `${progress * 100}%` },
                    phase === 'INHALE' && { backgroundColor: '#EF4444' },
                    phase === 'EXHALE' && { backgroundColor: '#3B82F6' },
                    phase === 'HOLD_TOP' && { backgroundColor: '#A855F7' },
                    phase === 'HOLD_BOTTOM' && { backgroundColor: '#A855F7' }
                  ]} />
                </View>
              </View>
            )}
          </View>

          {/* Side-Profile Meditator & Du Mai / Ren Mai Meridian Circuit SVG */}
          <View style={styles.svgWrapper}>
            <Svg width="310" height="285" viewBox="0 0 320 285" style={styles.svg}>
              {/* Side-Profile Seated Meditator Silhouette (Facing Left) */}
              <Path
                d="M 154 38 C 139 38 130 45 128 55 L 119 67 L 125 72 L 123 79 L 129 86 C 134 90 138 95 138 102 C 126 114 120 128 121 146 C 122 166 120 184 123 202 C 104 212 84 224 84 238 C 84 249 112 252 156 250 C 179 250 189 241 187 224 C 185 204 181 185 184 162 C 188 136 185 110 171 92 C 178 82 182 68 179 54 C 175 43 166 38 154 38 Z"
                fill="rgba(255,255,255,0.035)"
                stroke="rgba(255,255,255,0.22)"
                strokeWidth="1.6"
              />
              <Path
                d="M 156 114 C 156 146 145 176 112 216"
                fill="none"
                stroke="rgba(255,255,255,0.14)"
                strokeWidth="2"
                strokeLinecap="round"
              />

              {/* Lower Dantian to Huiyin Bridge */}
              <Path
                d="M 140 204 C 142 224, 148 238, 158 242"
                fill="none"
                stroke={phase === 'INHALE' ? 'rgba(251,113,133,0.75)' : 'rgba(251,191,36,0.35)'}
                strokeWidth="2.4"
                strokeDasharray="3,4"
              />

              {/* YANG ASCENDING CHANNEL: Du Mai (Spine • Inhale ↑) */}
              <Path
                d="M 158 242 C 194 222, 194 72, 154 40"
                fill="none"
                stroke={phase === 'INHALE' ? '#FB7185' : 'rgba(251,113,133,0.34)'}
                strokeWidth={phase === 'INHALE' ? '4.2' : '2.6'}
                strokeDasharray={phase === 'INHALE' ? undefined : '5,5'}
              />

              {/* YIN DESCENDING CHANNEL: Ren Mai (Front • Exhale ↓) */}
              <Path
                d="M 154 40 C 114 62, 114 168, 140 204"
                fill="none"
                stroke={phase === 'EXHALE' ? '#38BDF8' : 'rgba(56,189,248,0.34)'}
                strokeWidth={phase === 'EXHALE' ? '4.2' : '2.6'}
                strokeDasharray={phase === 'EXHALE' ? undefined : '5,5'}
              />

              {/* Magpie Bridge (Dil Köprüsü) */}
              <Path
                d="M 124 78 Q 134 74 139 83"
                fill="none"
                stroke="#FDE047"
                strokeWidth="2.2"
                strokeLinecap="round"
              />

              {/* Channel Direction Labels */}
              <SvgText
                x="200"
                y="130"
                fill={phase === 'INHALE' ? '#FDA4AF' : 'rgba(253,164,175,0.68)'}
                fontSize="9"
                fontWeight="800"
              >
                ↑ OMURGA (Yang)
              </SvgText>
              <SvgText
                x="200"
                y="142"
                fill={phase === 'INHALE' ? '#FFF' : 'rgba(255,255,255,0.48)'}
                fontSize="8"
                fontWeight="700"
              >
                Nefes Al
              </SvgText>

              <SvgText
                x="110"
                y="130"
                textAnchor="end"
                fill={phase === 'EXHALE' ? '#7DD3FC' : 'rgba(125,211,252,0.68)'}
                fontSize="9"
                fontWeight="800"
              >
                ÖN HAT (Yin) ↓
              </SvgText>
              <SvgText
                x="110"
                y="142"
                textAnchor="end"
                fill={phase === 'EXHALE' ? '#FFF' : 'rgba(255,255,255,0.48)'}
                fontSize="8"
                fontWeight="700"
              >
                Nefes Ver
              </SvgText>

              {/* Acupoint & Chakra Stations */}
              <Circle cx="154" cy="40" r="6" fill="#C084FC" stroke="#FFF" strokeWidth="1.2" />
              <SvgText x="154" y="25" textAnchor="middle" fill="#E9D5FF" fontSize="9.5" fontWeight="800">
                Tepe (Baihui • Tut)
              </SvgText>

              <Circle cx="130" cy="79" r="3.8" fill="#FDE047" />
              <SvgText x="112" y="81" textAnchor="end" fill="#FEF08A" fontSize="8.5" fontWeight="700">
                Dil Köprüsü
              </SvgText>

              <Circle cx="122" cy="141" r="4.8" fill="#34D399" />

              <Circle cx="140" cy="204" r="7" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1.5" />
              <SvgText x="118" y="203" textAnchor="end" fill="#FDE68A" fontSize="8.8" fontWeight="800">
                Alt Dantian
              </SvgText>
              <SvgText x="118" y="214" textAnchor="end" fill="rgba(253,230,138,0.75)" fontSize="7.8" fontWeight="700">
                (Göbek Altı)
              </SvgText>

              <Circle cx="158" cy="242" r="5.5" fill="#EF4444" />
              <SvgText x="172" y="262" fill="#FCA5A5" fontSize="8.5" fontWeight="700">
                Kök (Huiyin)
              </SvgText>

              <Circle cx="183" cy="180" r="4.8" fill="#FB7185" />
              <SvgText x="196" y="183" fill="rgba(253,164,175,0.8)" fontSize="8.5" fontWeight="700">
                Bel (Mingmen)
              </SvgText>

              <Circle cx="178" cy="74" r="4.2" fill="#F472B6" />
              <SvgText x="191" y="77" fill="rgba(244,114,182,0.8)" fontSize="8.5" fontWeight="700">
                Ense
              </SvgText>

              {/* Glowing Chi Energy Orb */}
              <Circle cx={orbPt.x} cy={orbPt.y} r="17" fill={orbColor} opacity={0.26} />
              <Circle cx={orbPt.x} cy={orbPt.y} r="10.5" fill={orbColor} stroke="#FFFFFF" strokeWidth="1.6" />
              <Circle cx={orbPt.x} cy={orbPt.y} r="4" fill="#FFFFFF" />
            </Svg>
          </View>

          {/* Controls */}
          <View style={styles.controlsRow}>
            <TouchableOpacity 
              onPress={() => setIsActive(!isActive)}
              style={styles.playBtn}
            >
              <Ionicons name={isActive ? "pause" : "play"} size={32} color="#FFF" />
            </TouchableOpacity>
            
            <TouchableOpacity 
              onPress={() => { setIsActive(false); setPhase('IDLE'); setProgress(0); setTimeLeft(0); }}
              style={styles.resetBtn}
            >
              <Ionicons name="refresh" size={24} color="#FFF" />
            </TouchableOpacity>
          </View>
        </BlurView>

        <View style={{height: 100}} />
      </ScrollView>
    </SacredBackground>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212, 175, 55, 0.2)',
  },
  backBtn: { padding: 5, backgroundColor: 'rgba(212, 175, 55, 0.1)', borderRadius: 12 },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: COLORS.primary },
  soundBtn: { padding: 8, backgroundColor: 'rgba(255, 255, 255, 0.05)', borderRadius: 12 },
  scrollContent: { padding: 20 },
  textContainer: {
    marginBottom: 20,
  },
  subtitle: {
    fontSize: 14,
    color: '#9CA3AF',
    lineHeight: 22,
    textAlign: 'center',
  },
  warningCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.2)',
    flexDirection: 'row',
    marginBottom: 25,
    overflow: 'hidden',
  },
  warningTitle: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  warningText: {
    color: '#E0E0E0',
    fontSize: 13,
    lineHeight: 20,
  },
  visualizerCard: {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.15)',
    paddingVertical: 30,
    paddingHorizontal: 20,
    alignItems: 'center',
    overflow: 'hidden',
    minHeight: 520,
  },
  accordionWrap: {
    backgroundColor: 'rgba(12,18,32,0.9)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(96,165,250,0.38)',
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
    backgroundColor: 'rgba(96,165,250,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  accordionTitle: { color: '#FFF', fontSize: 13, fontWeight: '800' },
  accordionSub: { color: 'rgba(191,219,254,0.7)', fontSize: 11, marginTop: 2 },
  accordionBody: {
    padding: 13,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  accordionText: { color: 'rgba(255,255,255,0.85)', fontSize: 12, lineHeight: 18 },
  topStatsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    width: '100%',
    gap: 8,
    marginBottom: 8,
  },
  cycleBadge: {
    backgroundColor: 'rgba(212, 175, 55, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.35)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
  },
  cycleText: {
    color: COLORS.primary,
    fontWeight: 'bold',
    fontSize: 12,
  },
  instructionWrapper: {
    alignItems: 'center',
    marginTop: 6,
    minHeight: 100,
    justifyContent: 'center',
    width: '100%',
  },
  instructionText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFF',
    textAlign: 'center',
    marginBottom: 10,
  },
  timerWrapper: {
    alignItems: 'center',
    width: '100%',
  },
  timerText: {
    fontSize: 36,
    fontWeight: '900',
    marginBottom: 8,
  },
  progressBarBg: {
    width: 150,
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    width: 0,
  },
  svgWrapper: {
    marginVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
    width: 300,
    height: 300,
  },
  svg: {
    overflow: 'visible',
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
    marginTop: 'auto',
  },
  playBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  resetBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
