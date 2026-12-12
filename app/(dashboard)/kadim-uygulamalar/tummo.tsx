import SacredBackground from '@/components/SacredBackground';
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import Svg, { Path, Circle, Line, Defs, LinearGradient as SvgGradient, Stop } from 'react-native-svg';
import { WebView } from 'react-native-webview';
import { COLORS } from '@/src/theme';

type TummoPhase = 'IDLE' | 'BELLOWS_IN' | 'BELLOWS_OUT' | 'VASE_HOLD' | 'RADIATE_OUT';

const TONE_HTML = `<!DOCTYPE html><html><head><script>
let ctx=null;
function cue(f,d){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;if(!ctx)ctx=new C();if(ctx.state==='suspended')ctx.resume();const o=ctx.createOscillator();const g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(f,ctx.currentTime);g.gain.setValueAtTime(0.16,ctx.currentTime);g.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+d);o.connect(g);g.connect(ctx.destination);o.start();o.stop(ctx.currentTime+d);}catch(e){}}
</script></head><body></body></html>`;

export default function MobileTummoScreen() {
  const router = useRouter();
  const webviewRef = useRef<WebView>(null);
  const [isActive, setIsActive] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [phase, setPhase] = useState<TummoPhase>('IDLE');
  const [bellowsCount, setBellowsCount] = useState(0);
  const [holdSeconds, setHoldSeconds] = useState<15 | 30 | 45>(30);
  const [progress, setProgress] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [rounds, setRounds] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const activeRef = useRef(isActive);
  const holdRef = useRef(holdSeconds);
  const soundRef = useRef(soundEnabled);

  useEffect(() => {
    activeRef.current = isActive;
    holdRef.current = holdSeconds;
    soundRef.current = soundEnabled;
  }, [isActive, holdSeconds, soundEnabled]);

  const playCue = (freq: number, dur = 0.25) => {
    if (!soundRef.current) return;
    webviewRef.current?.injectJavaScript(`cue(${freq},${dur});true;`);
  };

  useEffect(() => {
    if (!isActive) {
      setPhase('IDLE');
      setBellowsCount(0);
      setProgress(0);
      setTimeLeft(0);
      return;
    }

    const TOTAL_BELLOWS = 15;
    const BELLOWS_IN_MS = 1400;
    const BELLOWS_OUT_MS = 1100;
    const RADIATE_MS = 8000;

    let rafId = 0;
    let currentPhase: TummoPhase = 'BELLOWS_IN';
    let currentBellow = 1;
    let phaseStart = Date.now();
    let phaseDuration = BELLOWS_IN_MS;

    setPhase('BELLOWS_IN');
    setBellowsCount(1);
    playCue(256, 0.2);

    const tick = () => {
      if (!activeRef.current) return;
      const now = Date.now();
      const elapsed = now - phaseStart;
      const p = Math.min(1, elapsed / phaseDuration);

      if (elapsed >= phaseDuration) {
        phaseStart = now;
        if (currentPhase === 'BELLOWS_IN') {
          currentPhase = 'BELLOWS_OUT';
          phaseDuration = BELLOWS_OUT_MS;
          setPhase('BELLOWS_OUT');
        } else if (currentPhase === 'BELLOWS_OUT') {
          if (currentBellow < TOTAL_BELLOWS) {
            currentBellow += 1;
            setBellowsCount(currentBellow);
            currentPhase = 'BELLOWS_IN';
            phaseDuration = BELLOWS_IN_MS;
            setPhase('BELLOWS_IN');
            playCue(256 + currentBellow * 6, 0.14);
          } else {
            currentPhase = 'VASE_HOLD';
            phaseDuration = holdRef.current * 1000;
            setPhase('VASE_HOLD');
            playCue(432, 0.45);
          }
        } else if (currentPhase === 'VASE_HOLD') {
          currentPhase = 'RADIATE_OUT';
          phaseDuration = RADIATE_MS;
          setPhase('RADIATE_OUT');
          playCue(528, 0.5);
        } else {
          setRounds((r) => r + 1);
          currentBellow = 1;
          setBellowsCount(1);
          currentPhase = 'BELLOWS_IN';
          phaseDuration = BELLOWS_IN_MS;
          setPhase('BELLOWS_IN');
          playCue(256, 0.25);
        }
        setProgress(0);
      } else {
        setProgress(p);
        setTimeLeft(Math.max(1, Math.ceil((phaseDuration - elapsed) / 1000)));
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isActive]);

  const instruction = (() => {
    switch (phase) {
      case 'IDLE':
        return 'Hazır olduğunuzda İçsel Ateşi başlatın';
      case 'BELLOWS_IN':
        return `Körük Nefesi Al (${bellowsCount}/15) • Dantian’ı Doldurun`;
      case 'BELLOWS_OUT':
        return `Körük Nefesi Ver (${bellowsCount}/15) • Ateşi Harlayın`;
      case 'VASE_HOLD':
        return 'Vazo Tutuşu • Pelvik Kilit + Alev Yükseliyor';
      case 'RADIATE_OUT':
        return 'Nefes Ver & Yay • Altın Işığı Hücrelere Dağıtın';
    }
  })();

  const fireHeight =
    phase === 'VASE_HOLD'
      ? 60 + progress * 155
      : phase === 'RADIATE_OUT'
      ? 215 - progress * 120
      : phase === 'BELLOWS_IN'
      ? 45 + (bellowsCount / 15) * 55 + progress * 14
      : phase === 'BELLOWS_OUT'
      ? 45 + (bellowsCount / 15) * 55
      : 36;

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
        <Text style={styles.headerTitle}>Tummo (İçsel Ateş)</Text>
        <TouchableOpacity onPress={() => setSoundEnabled((s) => !s)} style={styles.iconBtn}>
          <Ionicons name={soundEnabled ? 'volume-high' : 'volume-mute'} size={22} color="#FDBA74" />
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
              <Ionicons name="book-outline" size={18} color="#FDBA74" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.accordionTitle}>
                Tummo (Vazo Nefesi) Uygulama Protokolü ({guideOpen ? 'Kapat' : 'Tıkla & Oku'})
              </Text>
              <Text style={styles.accordionSub}>
                15 körük nefesi, Vazo Kilidi (Kumbhaka) ve hayati güvenlik uyarıları
              </Text>
            </View>
            <Ionicons name={guideOpen ? 'chevron-up' : 'chevron-down'} size={20} color="#FDBA74" />
          </TouchableOpacity>

          {guideOpen && (
            <View style={styles.accordionBody}>
              <Text style={styles.accordionText}>
                <Text style={{ color: '#FDBA74', fontWeight: '800' }}>1. Tummo Nedir? </Text>
                Tibet Vajrayana (Naropa&apos;nın 6 Yogası) geleneğindeki İçsel Ateş tekniğidir. Göbek deliğinin 4 parmak altındaki ısı merkezini uyandırarak bağışıklığı ve iradeyi güçlendirir.{'\n\n'}
                <Text style={{ color: '#FDE047', fontWeight: '800' }}>2. Adım Adım Uygulama:{'\n'}</Text>
                • <Text style={{ color: '#FFF', fontWeight: '700' }}>15 Körük Nefesi:</Text> Dik oturun. Burundan karnı şişirerek güçlü nefes alın, karnı çekerek burundan canlı verin.{'\n'}
                • <Text style={{ color: '#FFF', fontWeight: '700' }}>Vazo Tutuşu (15/30/45 sn):</Text> 15. nefesi içeride tutun; hafifçe yutkunup diyaframı aşağı bastırın (üst kilit) ve pelvik tabanı yukarı çekin (alt kilit). İki basıncın göbek altında bir vazo gibi birleşip sıcak alevi omurgadan tepeye yükselttiğini imgeleyin.{'\n'}
                • <Text style={{ color: '#FFF', fontWeight: '700' }}>Yayılım (8 sn):</Text> Kilidi çözüp burundan sakin nefes verirken altın sıcak ışığı tüm hücrelere yayın.{'\n\n'}
                <Text style={{ color: '#FCA5A5', fontWeight: '800' }}>Hayati Güvenlik Uyarısı: </Text>
                Yeni başlayanlar 15 sn seçmelidir. Hamileler, yüksek tansiyon, kalp veya epilepsi rahatsızlığı olanlar nefes tutma kilidini uygulamamalıdır. Asla su içinde, ayakta veya araç kullanırken yapmayın!
              </Text>
            </View>
          )}
        </View>

        <BlurView intensity={25} tint="dark" style={styles.guideBox}>
          <Ionicons name="flame" size={20} color="#FB923C" style={{ marginTop: 2 }} />
          <Text style={styles.guideText}>
            <Text style={{ color: '#FDBA74', fontWeight: '800' }}>Uygulama Rehberi: </Text>
            15 derin diyafram körük nefesinin ardından son nefesi içeride tutun, hafifçe yutkunun ve pelvik tabanı kilitleyin. Alt Dantian korunun merkez kanal boyunca yükseldiğini imgeleyin.
          </Text>
        </BlurView>

        <View style={styles.pillRow}>
          {([15, 30, 45] as const).map((sec) => (
            <TouchableOpacity
              key={sec}
              disabled={isActive}
              onPress={() => setHoldSeconds(sec)}
              style={[styles.pill, holdSeconds === sec && styles.pillActive]}
            >
              <Text style={[styles.pillText, holdSeconds === sec && styles.pillTextActive]}>
                Tutuş: {sec} sn
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.labCard}>
          {rounds > 0 && (
            <View style={styles.roundBadge}>
              <Text style={styles.roundBadgeText}>{rounds} Tam Tur</Text>
            </View>
          )}

          <Text style={styles.phaseTitle}>{instruction}</Text>
          {isActive && (
            <View style={{ alignItems: 'center', marginTop: 8 }}>
              <Text style={styles.counterText}>
                {phase === 'BELLOWS_IN' || phase === 'BELLOWS_OUT' ? `${bellowsCount}/15` : `${timeLeft} sn`}
              </Text>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${progress * 100}%` }]} />
              </View>
            </View>
          )}

          <View style={{ marginVertical: 14, alignItems: 'center' }}>
            <Svg width={250} height={275} viewBox="0 0 260 290">
              <Defs>
                <SvgGradient id="tummoFlame" x1="0" y1="1" x2="0" y2="0">
                  <Stop offset="0%" stopColor="#EF4444" />
                  <Stop offset="55%" stopColor="#F97316" />
                  <Stop offset="100%" stopColor="#FEF08A" />
                </SvgGradient>
              </Defs>

              <Path
                d="M130 28 C146 28 156 40 156 56 C156 70 146 80 130 80 C114 80 104 70 104 56 C104 40 114 28 130 28 Z M88 106 C102 90 158 90 172 106 L195 190 C205 215 224 232 224 248 C224 262 200 268 130 268 C60 268 36 262 36 248 C36 232 55 215 65 190 Z"
                fill="rgba(255,255,255,0.03)"
                stroke="rgba(251,146,60,0.35)"
                strokeWidth="2"
              />
              <Line x1="130" y1="45" x2="130" y2="245" stroke="rgba(255,255,255,0.18)" strokeWidth="6" strokeLinecap="round" />
              <Line
                x1="130"
                y1="242"
                x2="130"
                y2={Math.max(44, 242 - fireHeight)}
                stroke="url(#tummoFlame)"
                strokeWidth={phase === 'VASE_HOLD' ? '12' : '8'}
                strokeLinecap="round"
              />
              <Circle cx="130" cy="222" r={phase === 'VASE_HOLD' ? 27 : 21} fill="url(#tummoFlame)" opacity={0.9} />
              <Circle
                cx="130"
                cy="222"
                r={phase === 'RADIATE_OUT' ? 54 : 33}
                fill="none"
                stroke="#FDBA74"
                strokeWidth="1.5"
                strokeDasharray="4,4"
              />
              <Circle
                cx="130"
                cy="44"
                r={phase === 'VASE_HOLD' && progress > 0.8 ? 12 : 7}
                fill={phase === 'VASE_HOLD' && progress > 0.8 ? '#FEF08A' : '#FB923C'}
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
                setRounds(0);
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
    borderBottomColor: 'rgba(251,146,60,0.25)',
  },
  iconBtn: { padding: 8, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.06)' },
  headerTitle: { fontSize: 19, fontWeight: '800', color: '#FDBA74' },
  scroll: { padding: 18, paddingBottom: 60 },
  accordionWrap: {
    backgroundColor: 'rgba(20,12,8,0.92)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(251,146,60,0.4)',
    marginBottom: 14,
    overflow: 'hidden',
  },
  accordionHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 13 },
  accordionIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(249,115,22,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  accordionTitle: { color: '#FFF', fontSize: 13, fontWeight: '800' },
  accordionSub: { color: 'rgba(254,215,170,0.72)', fontSize: 11, marginTop: 2 },
  accordionBody: { padding: 13, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)' },
  accordionText: { color: 'rgba(255,255,255,0.85)', fontSize: 12, lineHeight: 18 },
  guideBox: {
    flexDirection: 'row',
    gap: 10,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(251,146,60,0.3)',
    marginBottom: 16,
    overflow: 'hidden',
  },
  guideText: { flex: 1, color: '#FED7AA', fontSize: 12, lineHeight: 18 },
  pillRow: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: 16 },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  pillActive: { backgroundColor: '#F97316', borderColor: '#FDBA74' },
  pillText: { color: '#D1D5DB', fontSize: 11.5, fontWeight: '700' },
  pillTextActive: { color: '#000', fontWeight: '900' },
  labCard: {
    backgroundColor: 'rgba(10,10,14,0.84)',
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(249,115,22,0.32)',
    padding: 20,
    alignItems: 'center',
  },
  roundBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(249,115,22,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(249,115,22,0.45)',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginBottom: 10,
  },
  roundBadgeText: { color: '#FDBA74', fontSize: 11, fontWeight: '800' },
  phaseTitle: { color: '#FFF', fontSize: 16, fontWeight: '800', textAlign: 'center' },
  counterText: { color: '#FEF08A', fontSize: 32, fontWeight: '900', marginBottom: 6 },
  track: { width: 200, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.12)', overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: '#F97316' },
  controlsRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 8 },
  playBtn: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#F97316',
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
