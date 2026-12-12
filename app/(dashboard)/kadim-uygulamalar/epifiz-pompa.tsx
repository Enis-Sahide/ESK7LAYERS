import SacredBackground from '@/components/SacredBackground';
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import Svg, { Circle, Line, Polygon, Text as SvgText } from 'react-native-svg';
import { WebView } from 'react-native-webview';
import { COLORS } from '@/src/theme';

type PinealPhase = 'IDLE' | 'SACRAL_IN' | 'TRIPLE_LOCK' | 'CROWN_RELEASE';

const TONE_HTML = `<!DOCTYPE html><html><head><script>
let ctx=null;
function cue(f,d){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;if(!ctx)ctx=new C();if(ctx.state==='suspended')ctx.resume();const o=ctx.createOscillator();const g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(f,ctx.currentTime);g.gain.setValueAtTime(0.14,ctx.currentTime);g.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+d);o.connect(g);g.connect(ctx.destination);o.start();o.stop(ctx.currentTime+d);}catch(e){}}
</script></head><body></body></html>`;

export default function MobilePinealPumpScreen() {
  const router = useRouter();
  const webviewRef = useRef<WebView>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [phase, setPhase] = useState<PinealPhase>('IDLE');
  const [lockSeconds, setLockSeconds] = useState<10 | 15 | 20>(10);
  const [progress, setProgress] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [cycles, setCycles] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const activeRef = useRef(isActive);
  const lockSecRef = useRef(lockSeconds);
  const soundRef = useRef(soundEnabled);

  useEffect(() => {
    activeRef.current = isActive;
    lockSecRef.current = lockSeconds;
    soundRef.current = soundEnabled;
  }, [isActive, lockSeconds, soundEnabled]);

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

    let currentPhase: PinealPhase = 'SACRAL_IN';
    let start = Date.now();
    let dur = IN_MS;
    let rafId = 0;

    setPhase('SACRAL_IN');
    playCue(432);

    const tick = () => {
      if (!activeRef.current) return;
      const now = Date.now();
      const elapsed = now - start;
      const p = Math.min(1, elapsed / dur);

      if (elapsed >= dur) {
        start = now;
        if (currentPhase === 'SACRAL_IN') {
          currentPhase = 'TRIPLE_LOCK';
          dur = lockSecRef.current * 1000;
          setPhase('TRIPLE_LOCK');
          playCue(852, 0.55);
        } else if (currentPhase === 'TRIPLE_LOCK') {
          currentPhase = 'CROWN_RELEASE';
          dur = OUT_MS;
          setPhase('CROWN_RELEASE');
          playCue(963, 0.6);
        } else {
          currentPhase = 'SACRAL_IN';
          dur = IN_MS;
          setPhase('SACRAL_IN');
          setCycles((c) => c + 1);
          playCue(432);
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
    switch (phase) {
      case 'IDLE':
        return 'Üçlü Kilit (Maha Bandha) Epifiz Aktivasyonunu Başlatın';
      case 'SACRAL_IN':
        return '1. Derin Nefes Al (5 sn) • Omurga Sıvısını Hazırla';
      case 'TRIPLE_LOCK':
        return '2. Üçlü Kilit (Kök + Karın + Boğaz) • Epifize Yükselt';
      case 'CROWN_RELEASE':
        return '3. Kilitleri Çöz & Burundan Ver (7 sn) • Işık Yayılıyor';
    }
  })();

  const fluidY =
    phase === 'SACRAL_IN'
      ? 230 - progress * 55
      : phase === 'TRIPLE_LOCK'
      ? 175 - progress * 125
      : phase === 'CROWN_RELEASE'
      ? 50
      : 230;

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
        <Text style={styles.headerTitle}>Epifiz Kristal Pompa</Text>
        <TouchableOpacity onPress={() => setSoundEnabled((s) => !s)} style={styles.iconBtn}>
          <Ionicons name={soundEnabled ? 'volume-high' : 'volume-mute'} size={22} color="#C4B5FD" />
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
              <Ionicons name="book-outline" size={18} color="#C4B5FD" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.accordionTitle}>
                Epifiz Kristal Pompa Uygulama Protokolü ({guideOpen ? 'Kapat' : 'Tıkla & Oku'})
              </Text>
              <Text style={styles.accordionSub}>
                Piezoelektrik kristaller, 3 Bandha kilidi sırası ve hayati güvenlik kuralı
              </Text>
            </View>
            <Ionicons name={guideOpen ? 'chevron-up' : 'chevron-down'} size={20} color="#C4B5FD" />
          </TouchableOpacity>

          {guideOpen && (
            <View style={styles.accordionBody}>
              <Text style={styles.accordionText}>
                <Text style={{ color: '#C4B5FD', fontWeight: '800' }}>1. Mekanizma: </Text>
                Beynin merkezindeki Epifiz bezi piezoelektrik kalsit kristaller içerir. Kriya/Kundalini Yoga&apos;daki Üçlü Kilit (Maha Bandha) omurga sıvısı basıncıyla bu kristalleri uyarır.{'\n\n'}
                <Text style={{ color: '#FDE68A', fontWeight: '800' }}>2. Adım Adım Üçlü Kilit:{'\n'}</Text>
                • <Text style={{ color: '#FFF', fontWeight: '700' }}>5 sn Burundan Al:</Text> Dik oturun, alt karna derin nefes alın.{'\n'}
                • <Text style={{ color: '#FFF', fontWeight: '700' }}>10/15/20 sn Tut & 3 Kilit:</Text> Aşağıdan yukarıya: 1) Pelvik tabanı çekin (Kök), 2) Alt göbeği hafif içeri toplayın (Karın), 3) Çeneyi hafif göğse eğip enseyi düzleştirin (Boğaz). Gözler kapalıyken başın ortasındaki mor-altın kristale odaklanın.{'\n'}
                • <Text style={{ color: '#FFF', fontWeight: '700' }}>7 sn Çöz & Ver:</Text> Önce çeneyi kaldırıp kilitleri gevşetin, ardından burundan sakin verin.{'\n\n'}
                <Text style={{ color: '#FCA5A5', fontWeight: '800' }}>Hayati Güvenlik Uyarısı: </Text>
                Yüzünüze kan basıncı bindirerek ıkınmayın. Yüksek tansiyon, kalp hastalığı, göz tansiyonu (glokom), epilepsi veya hamilelik durumunda kesinlikle uygulanmamalıdır!
              </Text>
            </View>
          )}
        </View>

        <BlurView intensity={25} tint="dark" style={styles.guideBox}>
          <Ionicons name="flash-outline" size={20} color="#A78BFA" style={{ marginTop: 2 }} />
          <Text style={styles.guideText}>
            <Text style={{ color: '#C4B5FD', fontWeight: '800' }}>Altın Kural: </Text>
            Nefes vermeden hemen önce mutlaka önce çenenizi kaldırıp kilitleri gevşetin, ardından burnunuzdan yumuşakça verin.
          </Text>
        </BlurView>

        <View style={styles.pillRow}>
          {([10, 15, 20] as const).map((sec) => (
            <TouchableOpacity
              key={sec}
              disabled={isActive}
              onPress={() => setLockSeconds(sec)}
              style={[styles.pill, lockSeconds === sec && styles.pillActive]}
            >
              <Text style={[styles.pillText, lockSeconds === sec && styles.pillTextActive]}>
                Kilit: {sec} sn
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.labCard}>
          <View style={styles.topStatsRow}>
            <Text style={styles.statPill}>Tur: {cycles} / 7</Text>
            <Text style={[styles.statPill, { color: '#FDE68A' }]}>852 &amp; 963 Hz Rezonans</Text>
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

          <View style={{ marginVertical: 12, alignItems: 'center' }}>
            <Svg width={255} height={265} viewBox="0 0 270 280">
              <Circle
                cx="135"
                cy="50"
                r={phase === 'CROWN_RELEASE' ? 45 : phase === 'TRIPLE_LOCK' ? 28 + progress * 15 : 22}
                fill="rgba(167,139,250,0.12)"
                stroke="#C4B5FD"
                strokeWidth="1.4"
                strokeDasharray="3,4"
              />
              <Circle
                cx="135"
                cy="52"
                r="26"
                fill="rgba(255,255,255,0.04)"
                stroke="rgba(196,181,253,0.45)"
                strokeWidth="1.8"
              />
              <Line
                x1="135"
                y1="78"
                x2="135"
                y2="235"
                stroke="rgba(255,255,255,0.18)"
                strokeWidth="7"
                strokeLinecap="round"
              />
              <Line
                x1="135"
                y1="235"
                x2="135"
                y2={fluidY}
                stroke="#C084FC"
                strokeWidth="7"
                strokeLinecap="round"
              />

              <Circle
                cx="135"
                cy="232"
                r="9"
                fill={phase === 'TRIPLE_LOCK' ? '#F43F5E' : 'rgba(244,63,94,0.3)'}
                stroke="#FDA4AF"
                strokeWidth="1.5"
              />
              <SvgText x="152" y="236" fill="#FDA4AF" fontSize="9.5" fontWeight="700">
                1. Kök (Mula)
              </SvgText>

              <Circle
                cx="135"
                cy="172"
                r="9"
                fill={phase === 'TRIPLE_LOCK' ? '#F59E0B' : 'rgba(245,158,11,0.3)'}
                stroke="#FDE68A"
                strokeWidth="1.5"
              />
              <SvgText x="152" y="176" fill="#FDE68A" fontSize="9.5" fontWeight="700">
                2. Karın (Uddiyana)
              </SvgText>

              <Circle
                cx="135"
                cy="104"
                r="9"
                fill={phase === 'TRIPLE_LOCK' ? '#38BDF8' : 'rgba(56,189,248,0.3)'}
                stroke="#BAE6FD"
                strokeWidth="1.5"
              />
              <SvgText x="152" y="108" fill="#BAE6FD" fontSize="9.5" fontWeight="700">
                3. Boğaz (Jalandhara)
              </SvgText>

              <Polygon
                points="135,38 145,50 135,62 125,50"
                fill={
                  phase === 'CROWN_RELEASE' || (phase === 'TRIPLE_LOCK' && progress > 0.7)
                    ? '#FEF08A'
                    : '#A78BFA'
                }
                stroke="#FFFFFF"
                strokeWidth="1.5"
              />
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
    borderBottomColor: 'rgba(167,139,250,0.25)',
  },
  iconBtn: { padding: 8, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.06)' },
  headerTitle: { fontSize: 18.5, fontWeight: '800', color: '#C4B5FD' },
  scroll: { padding: 18, paddingBottom: 60 },
  accordionWrap: {
    backgroundColor: 'rgba(14,10,24,0.92)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(167,139,250,0.4)',
    marginBottom: 14,
    overflow: 'hidden',
  },
  accordionHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 13 },
  accordionIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(139,92,246,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  accordionTitle: { color: '#FFF', fontSize: 13, fontWeight: '800' },
  accordionSub: { color: 'rgba(221,214,254,0.72)', fontSize: 11, marginTop: 2 },
  accordionBody: { padding: 13, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)' },
  accordionText: { color: 'rgba(255,255,255,0.85)', fontSize: 12, lineHeight: 18 },
  guideBox: {
    flexDirection: 'row',
    gap: 10,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(167,139,250,0.32)',
    marginBottom: 16,
    overflow: 'hidden',
  },
  guideText: { flex: 1, color: '#EDE9FE', fontSize: 12, lineHeight: 18 },
  pillRow: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: 16 },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  pillActive: { backgroundColor: '#8B5CF6', borderColor: '#C4B5FD' },
  pillText: { color: '#D1D5DB', fontSize: 11.5, fontWeight: '700' },
  pillTextActive: { color: '#FFF', fontWeight: '900' },
  labCard: {
    backgroundColor: 'rgba(10,10,16,0.86)',
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(167,139,250,0.32)',
    padding: 20,
    alignItems: 'center',
  },
  topStatsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'space-between', width: '100%', marginBottom: 12 },
  statPill: {
    color: '#C4B5FD',
    fontSize: 11,
    fontWeight: '800',
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  phaseTitle: { color: '#FFF', fontSize: 15, fontWeight: '800', textAlign: 'center' },
  counterText: { color: '#DDD6FE', fontSize: 32, fontWeight: '900', marginBottom: 6 },
  track: { width: 200, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.12)', overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: '#A78BFA' },
  controlsRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 6 },
  playBtn: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: '#A78BFA',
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
