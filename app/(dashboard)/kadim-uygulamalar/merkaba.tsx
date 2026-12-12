import SacredBackground from '@/components/SacredBackground';
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import Svg, { Circle, Line, Polygon, Ellipse, G } from 'react-native-svg';
import { WebView } from 'react-native-webview';
import { COLORS } from '@/src/theme';

const MERKABA_STEPS = [
  { range: [1, 6], title: '1–6. Nefes: Kutup Temizliği & Prana Tüpü', desc: 'Tepeden ve tabandan giren beyaz ışık tüpünü omurga ekseninde aktive edin.' },
  { range: [7, 13], title: '7–13. Nefes: Altın Prana Küresi', desc: 'Göbek ve kalp merkezinde yoğunlaşan prana küresini genişletin.' },
  { range: [14, 14], title: '14. Nefes: Kalp Çakrası Yükselişi', desc: 'Enerji küresinin merkezini 4. Katman (Kalp Çakrası) noktasına taşıyın.' },
  { range: [15, 17], title: '15–17. Nefes: 34/21 Fibonacci Zıt Dönüş', desc: 'Eril Güneş tetrahedronu sola (34), Dişil Dünya tetrahedronu sağa (21) dönerek ışık diskini açar.' },
  { range: [18, 18], title: '18. Nefes: Yüksek Boyut Mührü', desc: 'Merkaba ışık aracınız sabit hızda dönüyor; dingin gözlemde kalın.' },
];

const TONE_HTML = `<!DOCTYPE html><html><head><script>
let ctx=null;
function cue(f){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;if(!ctx)ctx=new C();if(ctx.state==='suspended')ctx.resume();const o=ctx.createOscillator();const g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(f,ctx.currentTime);g.gain.setValueAtTime(0.13,ctx.currentTime);g.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+0.45);o.connect(g);g.connect(ctx.destination);o.start();o.stop(ctx.currentTime+0.45);}catch(e){}}
</script></head><body></body></html>`;

export default function MobileMerkabaScreen() {
  const router = useRouter();
  const webviewRef = useRef<WebView>(null);
  const [isActive, setIsActive] = useState(false);
  const [breathNum, setBreathNum] = useState(1);
  const [isInhale, setIsInhale] = useState(true);
  const [progress, setProgress] = useState(0);
  const [angleSun, setAngleSun] = useState(0);
  const [angleEarth, setAngleEarth] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const activeRef = useRef(isActive);
  const breathRef = useRef(breathNum);
  const soundRef = useRef(soundEnabled);

  useEffect(() => {
    activeRef.current = isActive;
    breathRef.current = breathNum;
    soundRef.current = soundEnabled;
  }, [isActive, breathNum, soundEnabled]);

  const playChime = (freq: number) => {
    if (!soundRef.current) return;
    webviewRef.current?.injectJavaScript(`cue(${freq});true;`);
  };

  useEffect(() => {
    if (!isActive) return;

    const HALF_MS = 7000;
    let startTime = Date.now();
    let inhaleState = true;
    let rafId = 0;

    setIsInhale(true);
    playChime(432);

    const tick = () => {
      if (!activeRef.current) return;
      const now = Date.now();
      const elapsed = now - startTime;
      setProgress(Math.min(1, elapsed / HALF_MS));

      const speedMult = breathRef.current >= 15 ? 3.2 : breathRef.current >= 7 ? 1.4 : 0.6;
      setAngleSun((a) => (a + 0.34 * speedMult) % 360);
      setAngleEarth((a) => (a - 0.21 * speedMult + 360) % 360);

      if (elapsed >= HALF_MS) {
        startTime = now;
        if (inhaleState) {
          inhaleState = false;
          setIsInhale(false);
          playChime(396);
        } else {
          inhaleState = true;
          setIsInhale(true);
          setBreathNum((b) => {
            const next = b >= 18 ? 18 : b + 1;
            playChime(next >= 15 ? 528 : 432);
            return next;
          });
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isActive]);

  const currentMeta =
    MERKABA_STEPS.find((s) => breathNum >= s.range[0] && breathNum <= s.range[1]) || MERKABA_STEPS[0];
  const discRadius = breathNum >= 15 ? 114 : breathNum >= 7 ? 78 : 46;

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
        <Text style={styles.headerTitle}>Merkaba Uyanışı</Text>
        <TouchableOpacity onPress={() => setSoundEnabled((s) => !s)} style={styles.iconBtn}>
          <Ionicons name={soundEnabled ? 'volume-high' : 'volume-mute'} size={22} color="#67E8F9" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <BlurView intensity={25} tint="dark" style={styles.guideBox}>
          <Ionicons name="cube-outline" size={20} color="#22D3EE" style={{ marginTop: 2 }} />
          <Text style={styles.guideText}>
            <Text style={{ color: '#67E8F9', fontWeight: '800' }}>{currentMeta.title}: </Text>
            {currentMeta.desc}
          </Text>
        </BlurView>

        <View style={styles.labCard}>
          <View style={styles.topStatsRow}>
            <Text style={styles.statPill}>Nefes: {breathNum} / 18</Text>
            <Text style={[styles.statPill, { color: '#FDE047' }]}>
              {breathNum >= 15 ? '34/21 Fibonacci Aktif' : 'Prana Tüpü Şarjı'}
            </Text>
          </View>

          <Text style={styles.phaseTitle}>
            {!isActive
              ? '18 Nefeslik Merkaba Sekansını Başlatın'
              : isInhale
              ? 'Nefes Al (7 sn) • Prana Tüpten Kalbe Akıyor'
              : 'Nefes Ver (7 sn) • Yıldız Tetrahedron Işıkla Doluyor'}
          </Text>
          {isActive && (
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${progress * 100}%` }]} />
            </View>
          )}

          <View style={{ marginVertical: 14, alignItems: 'center' }}>
            <Svg width={255} height={255} viewBox="0 0 280 280">
              <Ellipse
                cx="140"
                cy="140"
                rx={discRadius}
                ry={Math.round(discRadius * 0.28)}
                fill="rgba(253,224,71,0.09)"
                stroke="#FDE047"
                strokeWidth={breathNum >= 15 ? '2.2' : '1'}
                strokeDasharray={breathNum >= 15 ? undefined : '4,4'}
              />
              <Line x1="140" y1="18" x2="140" y2="262" stroke="#67E8F9" strokeWidth="2.5" opacity={0.7} />

              <G rotation={angleSun} origin="140, 140">
                <Polygon
                  points="140,38 228,192 52,192"
                  fill="rgba(251,191,36,0.1)"
                  stroke="#FBBF24"
                  strokeWidth="2.5"
                />
                <Line x1="140" y1="38" x2="140" y2="192" stroke="rgba(251,191,36,0.45)" strokeWidth="1.2" />
              </G>

              <G rotation={angleEarth} origin="140, 140">
                <Polygon
                  points="140,242 228,88 52,88"
                  fill="rgba(34,211,238,0.1)"
                  stroke="#22D3EE"
                  strokeWidth="2.5"
                />
                <Line x1="140" y1="242" x2="140" y2="88" stroke="rgba(34,211,238,0.45)" strokeWidth="1.2" />
              </G>

              <Circle
                cx="140"
                cy="140"
                r={isInhale ? 14 + progress * 8 : 22 - progress * 8}
                fill="#FEF08A"
                opacity={0.92}
              />
            </Svg>
          </View>

          <View style={styles.pillRow}>
            {[1, 7, 14, 15, 18].map((b) => (
              <TouchableOpacity
                key={b}
                onPress={() => setBreathNum(b)}
                style={[styles.pill, breathNum === b && styles.pillActive]}
              >
                <Text style={[styles.pillText, breathNum === b && styles.pillTextActive]}>{b}. Nefes</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.controlsRow}>
            <TouchableOpacity style={styles.playBtn} onPress={() => setIsActive((a) => !a)} activeOpacity={0.85}>
              <Ionicons name={isActive ? 'pause' : 'play'} size={30} color="#000" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.resetBtn}
              onPress={() => {
                setIsActive(false);
                setBreathNum(1);
                setProgress(0);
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
    borderBottomColor: 'rgba(34,211,238,0.25)',
  },
  iconBtn: { padding: 8, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.06)' },
  headerTitle: { fontSize: 19, fontWeight: '800', color: '#67E8F9' },
  scroll: { padding: 18, paddingBottom: 60 },
  guideBox: {
    flexDirection: 'row',
    gap: 10,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(34,211,238,0.3)',
    marginBottom: 16,
    overflow: 'hidden',
  },
  guideText: { flex: 1, color: '#CFFAFE', fontSize: 12, lineHeight: 18 },
  labCard: {
    backgroundColor: 'rgba(10,12,18,0.86)',
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(34,211,238,0.3)',
    padding: 20,
    alignItems: 'center',
  },
  topStatsRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', marginBottom: 12 },
  statPill: {
    color: '#67E8F9',
    fontSize: 11,
    fontWeight: '800',
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  phaseTitle: { color: '#FFF', fontSize: 15.5, fontWeight: '800', textAlign: 'center', marginBottom: 10 },
  track: { width: 200, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.12)', overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: '#22D3EE' },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, marginBottom: 12 },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  pillActive: { backgroundColor: '#22D3EE', borderColor: '#67E8F9' },
  pillText: { color: '#D1D5DB', fontSize: 11, fontWeight: '700' },
  pillTextActive: { color: '#000', fontWeight: '900' },
  controlsRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 4 },
  playBtn: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#22D3EE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
