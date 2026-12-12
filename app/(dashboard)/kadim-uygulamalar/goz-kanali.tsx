import SacredBackground from '@/components/SacredBackground';
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import Svg, { Circle, Ellipse, Line, Path, Polygon, Text as SvgText } from 'react-native-svg';
import { WebView } from 'react-native-webview';
import { COLORS } from '@/src/theme';

type OpticPhase = 'IDLE' | 'OPTIC_IN' | 'CRYSTAL_MERGE' | 'HEALING_RADIANCE';
type OpticMode = 'golden_flower' | 'laogong_palming';

const TONE_HTML = `<!DOCTYPE html><html><head><script>
let ctx=null;
function cue(f,d){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;if(!ctx)ctx=new C();if(ctx.state==='suspended')ctx.resume();const o=ctx.createOscillator();const g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(f,ctx.currentTime);g.gain.setValueAtTime(0.13,ctx.currentTime);g.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+d);o.connect(g);g.connect(ctx.destination);o.start();o.stop(ctx.currentTime+d);}catch(e){}}
</script></head><body></body></html>`;

export default function MobileOpticChannelBreathScreen() {
  const router = useRouter();
  const webviewRef = useRef<WebView>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const [mode, setMode] = useState<OpticMode>('golden_flower');
  const [isActive, setIsActive] = useState(false);
  const [phase, setPhase] = useState<OpticPhase>('IDLE');
  const [progress, setProgress] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [cycles, setCycles] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const activeRef = useRef(isActive);
  const modeRef = useRef(mode);
  const soundRef = useRef(soundEnabled);

  useEffect(() => {
    activeRef.current = isActive;
    modeRef.current = mode;
    soundRef.current = soundEnabled;
  }, [isActive, mode, soundEnabled]);

  const playCue = (freq: number, dur = 0.45) => {
    if (!soundRef.current) return;
    webviewRef.current?.injectJavaScript(`cue(${freq},${dur});true;`);
  };

  useEffect(() => {
    if (!isActive) {
      setPhase('IDLE');
      setProgress(0);
      setTimeLeft(0);
      return;
    }

    const IN_MS = 5000;
    const OUT_MS = 7000;

    let currentPhase: OpticPhase = 'OPTIC_IN';
    let start = Date.now();
    let dur = IN_MS;
    let rafId = 0;

    setPhase('OPTIC_IN');
    playCue(639);

    const tick = () => {
      if (!activeRef.current) return;
      const now = Date.now();
      const elapsed = now - start;
      const p = Math.min(1, elapsed / dur);

      if (elapsed >= dur) {
        start = now;
        if (currentPhase === 'OPTIC_IN') {
          currentPhase = 'CRYSTAL_MERGE';
          dur = modeRef.current === 'golden_flower' ? 4000 : 3000;
          setPhase('CRYSTAL_MERGE');
          playCue(852, 0.55);
        } else if (currentPhase === 'CRYSTAL_MERGE') {
          currentPhase = 'HEALING_RADIANCE';
          dur = OUT_MS;
          setPhase('HEALING_RADIANCE');
          playCue(528, 0.6);
        } else {
          currentPhase = 'OPTIC_IN';
          dur = IN_MS;
          setPhase('OPTIC_IN');
          setCycles((c) => c + 1);
          playCue(639);
        }
        setProgress(0);
      } else {
        setProgress(p);
        setTimeLeft(Math.max(1, Math.ceil((dur - elapsed) / 1000)));
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isActive]);

  const instruction = (() => {
    if (phase === 'IDLE') {
      return mode === 'golden_flower'
        ? 'Altın Çiçek • Göz Kanalı & Kristal Saray Döngüsünü Başlatın'
        : 'Laogong Avuç İçi Isısı & Optik Sinir Şifa Döngüsünü Başlatın';
    }
    if (phase === 'OPTIC_IN') {
      return mode === 'golden_flower'
        ? '1. Nefes Al (5 sn) • Göz Pınarları & Optik Kanaldan Işığı Çek'
        : '1. Nefes Al (5 sn) • Sıcak Avuç (Laogong) Pranasını Göze Çek';
    }
    if (phase === 'CRYSTAL_MERGE') {
      return mode === 'golden_flower'
        ? '2. Kristal Sarayda Birleştir (4 sn) • Kiyazma, Hipofiz & Epifiz'
        : '2. Optik Sinirde Demle (3 sn) • Retina & Göz Arkası Gevşiyor';
    }
    return mode === 'golden_flower'
      ? '3. Nefes Ver (7 sn) • Altın Işık Gözlere Yayılıyor & Karnına Topraklan'
      : '3. Nefes Ver (7 sn) • Göz Yorgunluğu ve Hararet Burundan Çözülüyor';
  })();

  const getPhotonPos = (side: 'left' | 'right') => {
    const startX = side === 'left' ? 102 : 198;
    const startY = 72;
    const chiasmX = 150;
    const chiasmY = 134;
    const pinealX = 150;
    const pinealY = 180;

    if (phase === 'OPTIC_IN') {
      if (progress < 0.62) {
        const t = progress / 0.62;
        return {
          x: startX + (chiasmX - startX) * t,
          y: startY + (chiasmY - startY) * t,
        };
      }
      const t = (progress - 0.62) / 0.38;
      return {
        x: chiasmX + (pinealX - chiasmX) * t,
        y: chiasmY + (pinealY - chiasmY) * t,
      };
    }

    if (phase === 'CRYSTAL_MERGE') {
      return { x: pinealX, y: pinealY };
    }

    if (phase === 'HEALING_RADIANCE') {
      const t = progress;
      return {
        x: pinealX + (startX - pinealX) * t,
        y: pinealY + (startY - pinealY) * t,
      };
    }

    return { x: startX, y: startY };
  };

  const leftOrb = getPhotonPos('left');
  const rightOrb = getPhotonPos('right');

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
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Göz Kanalı Nefesi</Text>
        <TouchableOpacity onPress={() => setSoundEnabled((s) => !s)} style={styles.iconBtn}>
          <Ionicons name={soundEnabled ? 'volume-high' : 'volume-mute'} size={22} color="#FDE68A" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.accordionWrap}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => setGuideOpen((o) => !o)}
            style={styles.accordionHeader}
          >
            <View style={styles.accordionIconBox}>
              <Ionicons name="book-outline" size={18} color="#FDE68A" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.accordionTitle}>
                Göz Kanalı Nefesi (Altın Çiçek) Protokolü ({guideOpen ? 'Kapat' : 'Tıkla & Oku'})
              </Text>
              <Text style={styles.accordionSub}>
                Altın Çiçeğin Sırrı, Laogong avuç ısıtması, Kristal Saray çekişi ve topraklama
              </Text>
            </View>
            <Ionicons name={guideOpen ? 'chevron-up' : 'chevron-down'} size={20} color="#FDE68A" />
          </TouchableOpacity>

          {guideOpen && (
            <View style={styles.accordionBody}>
              <Text style={styles.accordionText}>
                <Text style={{ color: '#FDE68A', fontWeight: '800' }}>1. Kadim Köken (Altın Çiçeğin Sırrı): </Text>
                Taoist iç simya klasiği Tai Yi Jin Hua Zong Zhi ve Tantrik Netra Pranayama&apos;ya göre ruhsal enerjinin (Shen) dışarı en çok sızdığı pencere gözlerdir. Göz pınarlarından ve optik sinirlerden ışığı geriye döndürüp (Huiguang) Optik Kiyazma arkasındaki Kristal Saray&apos;da (Hipofiz &amp; Epifiz) toplamak Üst Dantian&apos;ı şarj eder.{'\n\n'}
                <Text style={{ color: '#67E8F9', fontWeight: '800' }}>2. Hazırlık &amp; Adım Adım Uygulama:{'\n'}</Text>
                • <Text style={{ color: '#FFF', fontWeight: '700' }}>Laogong Avuç Isıtma:</Text> İki avucunuzu 15 sn birbirine sürtüp ısıtın; kapalı gözlerinizin üzerine göz küresine hiç bastırmadan kapatıp göz kaslarını gevşetin.{'\n'}
                • <Text style={{ color: '#FFF', fontWeight: '700' }}>5 sn Optik Çekiş:</Text> Dil üst damakta, burnunuzdan sakin nefes alırken iki göz pınarından ve optik sinir borularından altın-mavi ışığı beynin merkezine çektiğinizi hissedin.{'\n'}
                • <Text style={{ color: '#FFF', fontWeight: '700' }}>3–4 sn Kristal Saray:</Text> İki ışık akımının beynin tam ortasında (Hipofiz &amp; Epifiz) tek bir altın güneş gibi birleşmesini zahmetsizce izleyin (gözleri şaşı yapıp kasmayın).{'\n'}
                • <Text style={{ color: '#FFF', fontWeight: '700' }}>7 sn Şifa &amp; Topraklama:</Text> Burundan verirken ışığın optik sinirleri onardığını, fazlasının ön kanaldan göbek altına (Alt Dantian) indiğini hissedin.{'\n\n'}
                <Text style={{ color: '#FCA5A5', fontWeight: '800' }}>Güvenlik Uyarısı: </Text>
                Göz kürelerine fiziksel baskı yapmayın. Akut glokom (yüksek göz tansiyonu), retina dekolmanı, yakın dönem göz ameliyatı veya şiddetli migren atağında baş içi basınçlı tutuş yapmayın.
              </Text>
            </View>
          )}
        </View>

        <BlurView intensity={25} tint="dark" style={styles.guideBox}>
          <Ionicons name="eye-outline" size={20} color="#FBBF24" style={{ marginTop: 2 }} />
          <Text style={styles.guideText}>
            <Text style={{ color: '#FDE68A', fontWeight: '800' }}>Usta Püf Noktası: </Text>
            7–12 tur bitiminde ellerinizi göbek deliğinizin altına koyup yutkunun ve baş merkezindeki ışığı Alt Dantian&apos;a indirerek mühürleyin.
          </Text>
        </BlurView>

        <View style={styles.pillRow}>
          <TouchableOpacity
            disabled={isActive}
            onPress={() => setMode('golden_flower')}
            style={[styles.pill, mode === 'golden_flower' && styles.pillActiveAmber]}
          >
            <Text style={[styles.pillText, mode === 'golden_flower' && styles.pillTextDark]}>
              ✦ Altın Çiçek (5-4-7)
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            disabled={isActive}
            onPress={() => setMode('laogong_palming')}
            style={[styles.pill, mode === 'laogong_palming' && styles.pillActiveCyan]}
          >
            <Text style={[styles.pillText, mode === 'laogong_palming' && styles.pillTextDark]}>
              🤲 Laogong Şifa (5-3-7)
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.labCard}>
          <View style={styles.topStatsRow}>
            <Text style={styles.statPill}>Huiguang: {cycles} / 9</Text>
            <Text style={[styles.statPill, { color: '#67E8F9' }]}>639 • 852 • 528 Hz</Text>
          </View>

          <Text style={styles.phaseTitle}>{instruction}</Text>
          {isActive && (
            <View style={{ alignItems: 'center', marginTop: 8 }}>
              <Text style={styles.counterText}>{timeLeft} sn</Text>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${progress * 100}%` }]} />
              </View>
            </View>
          )}

          <View style={{ marginVertical: 10, alignItems: 'center' }}>
            <Svg width={275} height={270} viewBox="0 0 300 295">
              <Ellipse
                cx="150"
                cy="162"
                rx="102"
                ry="112"
                fill="rgba(255,255,255,0.025)"
                stroke="rgba(251,191,36,0.3)"
                strokeWidth="1.6"
              />
              <Ellipse
                cx="150"
                cy="164"
                rx="90"
                ry="99"
                fill="none"
                stroke="rgba(56,189,248,0.14)"
                strokeWidth="1"
                strokeDasharray="4,4"
              />

              {mode === 'laogong_palming' && (
                <>
                  <Path
                    d="M 70 46 Q 102 28 132 46"
                    fill="none"
                    stroke="#22D3EE"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    opacity={phase === 'OPTIC_IN' ? 0.95 : 0.45}
                  />
                  <Path
                    d="M 168 46 Q 198 28 230 46"
                    fill="none"
                    stroke="#22D3EE"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    opacity={phase === 'OPTIC_IN' ? 0.95 : 0.45}
                  />
                  <SvgText
                    x="150"
                    y="24"
                    textAnchor="middle"
                    fill="#67E8F9"
                    fontSize="9"
                    fontWeight="700"
                  >
                    LAOGONG AVUÇ İSISI KUBBESİ
                  </SvgText>
                </>
              )}

              <Circle
                cx="150"
                cy="56"
                r={phase === 'HEALING_RADIANCE' ? 9 : 6}
                fill={phase === 'HEALING_RADIANCE' ? 'rgba(250,204,21,0.35)' : 'rgba(167,139,250,0.22)'}
                stroke="#FDE68A"
                strokeWidth="1.3"
              />
              <SvgText x="150" y="43" textAnchor="middle" fill="#FDE68A" fontSize="8.5" fontWeight="700">
                Ajna (İki Kaş Arası)
              </SvgText>

              <Ellipse
                cx="102"
                cy="70"
                rx="22"
                ry="13"
                fill="rgba(14,116,144,0.24)"
                stroke={phase === 'HEALING_RADIANCE' ? '#FDE047' : '#38BDF8'}
                strokeWidth="1.8"
              />
              <Circle cx="102" cy="70" r="6" fill="#38BDF8" opacity={0.75} />
              <Circle cx="123" cy="72" r="3.2" fill="#FDE047" />

              <Ellipse
                cx="198"
                cy="70"
                rx="22"
                ry="13"
                fill="rgba(14,116,144,0.24)"
                stroke={phase === 'HEALING_RADIANCE' ? '#FDE047' : '#38BDF8'}
                strokeWidth="1.8"
              />
              <Circle cx="198" cy="70" r="6" fill="#38BDF8" opacity={0.75} />
              <Circle cx="177" cy="72" r="3.2" fill="#FDE047" />

              <SvgText x="68" y="73" textAnchor="end" fill="#BAE6FD" fontSize="9" fontWeight="700">
                Sol Göz
              </SvgText>
              <SvgText x="232" y="73" textAnchor="start" fill="#BAE6FD" fontSize="9" fontWeight="700">
                Sağ Göz
              </SvgText>

              <Line
                x1="102"
                y1="82"
                x2="150"
                y2="134"
                stroke={phase !== 'IDLE' ? '#38BDF8' : 'rgba(255,255,255,0.22)'}
                strokeWidth="4.5"
                strokeLinecap="round"
                opacity={phase === 'OPTIC_IN' || phase === 'HEALING_RADIANCE' ? 0.9 : 0.4}
              />
              <Line
                x1="198"
                y1="82"
                x2="150"
                y2="134"
                stroke={phase !== 'IDLE' ? '#38BDF8' : 'rgba(255,255,255,0.22)'}
                strokeWidth="4.5"
                strokeLinecap="round"
                opacity={phase === 'OPTIC_IN' || phase === 'HEALING_RADIANCE' ? 0.9 : 0.4}
              />
              <Line
                x1="150"
                y1="134"
                x2="136"
                y2="176"
                stroke="rgba(251,191,36,0.5)"
                strokeWidth="2.5"
                strokeDasharray="3,3"
              />
              <Line
                x1="150"
                y1="134"
                x2="164"
                y2="176"
                stroke="rgba(251,191,36,0.5)"
                strokeWidth="2.5"
                strokeDasharray="3,3"
              />
              <Line
                x1="150"
                y1="134"
                x2="150"
                y2="180"
                stroke="#FBBF24"
                strokeWidth="4"
                opacity={phase === 'CRYSTAL_MERGE' || phase === 'OPTIC_IN' ? 0.95 : 0.45}
              />

              <Circle
                cx="150"
                cy="134"
                r="7.5"
                fill={phase === 'OPTIC_IN' && progress > 0.5 ? '#38BDF8' : '#1E293B'}
                stroke="#7DD3FC"
                strokeWidth="1.8"
              />
              <SvgText x="163" y="137" fill="#BAE6FD" fontSize="8.8" fontWeight="700">
                Optik Kiyazma
              </SvgText>

              <Circle
                cx="150"
                cy="176"
                r={
                  phase === 'CRYSTAL_MERGE'
                    ? 36 + progress * 10
                    : phase === 'HEALING_RADIANCE'
                    ? 42 - progress * 10
                    : 32
                }
                fill="rgba(251,191,36,0.12)"
                stroke="#FBBF24"
                strokeWidth="1.5"
                strokeDasharray="4,4"
              />

              <Circle
                cx="150"
                cy="156"
                r="6"
                fill={phase === 'CRYSTAL_MERGE' ? '#FDE047' : '#A78BFA'}
                stroke="#FFFFFF"
                strokeWidth="1.2"
              />
              <SvgText x="137" y="159" textAnchor="end" fill="#DDD6FE" fontSize="8.5" fontWeight="700">
                Hipofiz
              </SvgText>

              <Polygon
                points="150,168 161,180 150,192 139,180"
                fill={
                  phase === 'CRYSTAL_MERGE' || phase === 'HEALING_RADIANCE'
                    ? '#FEF08A'
                    : '#F59E0B'
                }
                stroke="#FFFFFF"
                strokeWidth="1.6"
              />
              <SvgText
                x="150"
                y="224"
                textAnchor="middle"
                fill="#FDE68A"
                fontSize="10"
                fontWeight="800"
              >
                KRİSTAL SARAY (Epifiz • Niwan)
              </SvgText>
              <SvgText
                x="150"
                y="239"
                textAnchor="middle"
                fill="rgba(255,255,255,0.6)"
                fontSize="8.5"
              >
                Bitişte ışığı yutkunarak Alt Dantian&apos;a indirin ↓
              </SvgText>

              {phase !== 'IDLE' && (
                <>
                  <Circle
                    cx={leftOrb.x}
                    cy={leftOrb.y}
                    r={phase === 'CRYSTAL_MERGE' ? 11 : 6.5}
                    fill="#FEF08A"
                    stroke="#38BDF8"
                    strokeWidth="2"
                  />
                  <Circle
                    cx={rightOrb.x}
                    cy={rightOrb.y}
                    r={phase === 'CRYSTAL_MERGE' ? 11 : 6.5}
                    fill="#FEF08A"
                    stroke="#38BDF8"
                    strokeWidth="2"
                  />
                </>
              )}
            </Svg>
          </View>

          <View style={styles.controlsRow}>
            <TouchableOpacity style={styles.playBtn} onPress={() => setIsActive((a) => !a)} activeOpacity={0.85}>
              <Ionicons name={isActive ? 'pause' : 'play'} size={30} color="#000" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.resetBtn}
              onPress={() => {
                setIsActive(false);
                setCycles(0);
              }}
            >
              <Ionicons name="refresh" size={22} color="#FFF" />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SacredBackground>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 56,
    paddingHorizontal: 18,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(251,191,36,0.25)',
  },
  iconBtn: { padding: 8, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.06)' },
  headerTitle: { fontSize: 18.5, fontWeight: '800', color: '#FDE68A' },
  scroll: { padding: 18, paddingBottom: 60 },
  accordionWrap: {
    backgroundColor: 'rgba(18,14,10,0.92)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(251,191,36,0.4)',
    marginBottom: 14,
    overflow: 'hidden',
  },
  accordionHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 13 },
  accordionIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(251,191,36,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  accordionTitle: { color: '#FFF', fontSize: 13, fontWeight: '800' },
  accordionSub: { color: 'rgba(254,243,199,0.72)', fontSize: 11, marginTop: 2 },
  accordionBody: { padding: 13, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)' },
  accordionText: { color: 'rgba(255,255,255,0.85)', fontSize: 12, lineHeight: 18 },
  guideBox: {
    flexDirection: 'row',
    gap: 10,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(251,191,36,0.32)',
    marginBottom: 16,
    overflow: 'hidden',
  },
  guideText: { flex: 1, color: '#FEF3C7', fontSize: 12, lineHeight: 18 },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginBottom: 16 },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  pillActiveAmber: { backgroundColor: '#FBBF24', borderColor: '#FDE68A' },
  pillActiveCyan: { backgroundColor: '#22D3EE', borderColor: '#A5F3FC' },
  pillText: { color: '#D1D5DB', fontSize: 11.5, fontWeight: '700' },
  pillTextDark: { color: '#000', fontWeight: '900' },
  labCard: {
    backgroundColor: 'rgba(10,10,16,0.88)',
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(251,191,36,0.32)',
    padding: 20,
    alignItems: 'center',
  },
  topStatsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 12,
  },
  statPill: {
    color: '#FDE68A',
    fontSize: 11,
    fontWeight: '800',
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  phaseTitle: { color: '#FFF', fontSize: 14.5, fontWeight: '800', textAlign: 'center' },
  counterText: { color: '#FDE68A', fontSize: 32, fontWeight: '900', marginBottom: 6 },
  track: {
    width: 200,
    height: 7,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.12)',
    overflow: 'hidden',
  },
  fill: { height: '100%', backgroundColor: '#FBBF24' },
  controlsRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 6 },
  playBtn: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: '#FBBF24',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
