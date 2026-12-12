import SacredBackground from '@/components/SacredBackground';
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import Svg, { Circle, Line, Rect } from 'react-native-svg';
import { WebView } from 'react-native-webview';
import { COLORS } from '@/src/theme';

type MarrowPhase = 'IDLE' | 'ABSORB' | 'COMPRESS' | 'RELEASE';
type TargetZone = 'spine' | 'femur' | 'cranial';

const ZONES: Record<TargetZone, { label: string; hz: number; note: string }> = {
  spine: {
    label: 'Omurga İliği',
    hz: 285,
    note: 'Kuyruk sokumundan boyun omurlarına kadar tüm omurga iliğine beyaz-altın yaşam ışığı çekin.',
  },
  femur: {
    label: 'Uzun Kemikler (Bacak & Kol)',
    hz: 396,
    note: 'Ayak tabanları ve avuç içlerinden bacak (femur) ve kol (humerus) kemiklerinin iliğine yoğun prana emilimi yapın.',
  },
  cranial: {
    label: 'Kafatası & Epifiz',
    hz: 528,
    note: 'Nefesi kafatası kemikleri üzerinden epifiz çevresindeki kristal odaya yönlendirin.',
  },
};

const TONE_HTML = `<!DOCTYPE html><html><head><script>
let ctx=null;
function cue(f){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;if(!ctx)ctx=new C();if(ctx.state==='suspended')ctx.resume();const o=ctx.createOscillator();const g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(f,ctx.currentTime);g.gain.setValueAtTime(0.14,ctx.currentTime);g.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+0.4);o.connect(g);g.connect(ctx.destination);o.start();o.stop(ctx.currentTime+0.4);}catch(e){}}
</script></head><body></body></html>`;

export default function MobileBoneMarrowScreen() {
  const router = useRouter();
  const webviewRef = useRef<WebView>(null);
  const [zone, setZone] = useState<TargetZone>('spine');
  const [guideOpen, setGuideOpen] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [phase, setPhase] = useState<MarrowPhase>('IDLE');
  const [progress, setProgress] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [cycles, setCycles] = useState(0);
  const [densityScore, setDensityScore] = useState(12);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const activeRef = useRef(isActive);
  const soundRef = useRef(soundEnabled);

  useEffect(() => {
    activeRef.current = isActive;
    soundRef.current = soundEnabled;
  }, [isActive, soundEnabled]);

  const playPulse = (freq: number) => {
    if (!soundRef.current) return;
    webviewRef.current?.injectJavaScript(`cue(${freq});true;`);
  };

  useEffect(() => {
    if (!isActive) {
      setPhase('IDLE');
      setProgress(0);
      setTimeLeft(0);
      return;
    }

    const STEP_MS = 6000;
    let currentPhase: MarrowPhase = 'ABSORB';
    let startTime = Date.now();
    let rafId = 0;

    setPhase('ABSORB');
    playPulse(ZONES[zone].hz);

    const tick = () => {
      if (!activeRef.current) return;
      const now = Date.now();
      const elapsed = now - startTime;
      const p = Math.min(1, elapsed / STEP_MS);

      if (elapsed >= STEP_MS) {
        startTime = now;
        if (currentPhase === 'ABSORB') {
          currentPhase = 'COMPRESS';
          setPhase('COMPRESS');
          playPulse(ZONES[zone].hz * 1.25);
        } else if (currentPhase === 'COMPRESS') {
          currentPhase = 'RELEASE';
          setPhase('RELEASE');
          playPulse(ZONES[zone].hz * 0.9);
        } else {
          currentPhase = 'ABSORB';
          setPhase('ABSORB');
          setCycles((c) => c + 1);
          setDensityScore((d) => Math.min(100, d + 11));
          playPulse(ZONES[zone].hz);
        }
        setProgress(0);
      } else {
        setProgress(p);
        setTimeLeft(Math.max(1, Math.ceil((STEP_MS - elapsed) / 1000)));
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isActive, zone]);

  const phaseText = (() => {
    switch (phase) {
      case 'IDLE':
        return 'Bölge seçin ve Kemik İliği Yıkamasını başlatın';
      case 'ABSORB':
        return '1. Gözeneklerden Çekiş (6 sn) • Kemiğe Işık Emilimi';
      case 'COMPRESS':
        return '2. Chi Sıkıştırma (6 sn) • Kasları Kemiğe Sarıp Titreştirin';
      case 'RELEASE':
        return '3. Hücresel Arınma (6 sn) • Gevşeyin ve Bırakın';
    }
  })();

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
        <Text style={styles.headerTitle}>Kemik İliği Nefesi</Text>
        <TouchableOpacity onPress={() => setSoundEnabled((s) => !s)} style={styles.iconBtn}>
          <Ionicons name={soundEnabled ? 'volume-high' : 'volume-mute'} size={22} color="#FDA4AF" />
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
              <Ionicons name="book-outline" size={18} color="#FDA4AF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.accordionTitle}>
                Hiç Bilmeyenler İçin Kemik İliği Nefesi ({guideOpen ? 'Kapat' : 'Tıkla & Oku'})
              </Text>
              <Text style={styles.accordionSub}>
                Xi Sui Jing kökeni, gözenek emilimi ve 6-6-6 Chi presleme adımları
              </Text>
            </View>
            <Ionicons name={guideOpen ? 'chevron-up' : 'chevron-down'} size={20} color="#FDA4AF" />
          </TouchableOpacity>

          {guideOpen && (
            <View style={styles.accordionBody}>
              <Text style={styles.accordionText}>
                <Text style={{ color: '#FDA4AF', fontWeight: '800' }}>1. Nedir? </Text>
                Bodhidharma ve Taoist Xi Sui Jing öğretisine dayanan bu teknik, yaşam enerjisini (Chi) deri gözeneklerinden kemik iliğine çekip sıkıştırarak kök hücre ve kan üretim merkezlerini canlandırır.{'\n\n'}
                <Text style={{ color: '#FDE68A', fontWeight: '800' }}>2. 6-6-6 Döngüsü Nasıl Yapılır?{'\n'}</Text>
                • <Text style={{ color: '#FFF', fontWeight: '700' }}>1. Emilim (6 sn Burundan Al):</Text> Avuç içi, ayak tabanı ve deri gözeneklerinden beyaz-altın ışığın seçtiğiniz kemik zarında toplandığını hayal edin.{'\n'}
                • <Text style={{ color: '#FFF', fontWeight: '700' }}>2. Sıkıştırma (6 sn Nefesi Tut):</Text> Pelvik tabanı hafif çekin ve seçili bölgedeki kasları %40-50 orta güçle kemiğe doğru izometrik sıkarak ışığı kemik iliğine presleyin (kafatası seçiliyse yalnızca dil damağa temas eder).{'\n'}
                • <Text style={{ color: '#FFF', fontWeight: '700' }}>3. Yayılım (6 sn Yumuşak Ver):</Text> Tüm kasları tamamen gevşetip nefes verirken kemik içindeki sıcak yenilenmeyi hissedin.{'\n\n'}
                <Text style={{ color: '#FDE047', fontWeight: '800' }}>Uyarı: </Text>
                Baş ve şakaklara kan basıncı bindirmeyin; yüksek tansiyon varsa nefes tutarken aşırı ıkınmadan yalnızca zihinsel odakla uygulayın.
              </Text>
            </View>
          )}
        </View>

        <BlurView intensity={25} tint="dark" style={styles.guideBox}>
          <Ionicons name="water" size={20} color="#FB7185" style={{ marginTop: 2 }} />
          <Text style={styles.guideText}>
            <Text style={{ color: '#FDA4AF', fontWeight: '800' }}>{ZONES[zone].hz} Hz Odak: </Text>
            {ZONES[zone].note}
          </Text>
        </BlurView>

        <View style={styles.pillRow}>
          {(Object.keys(ZONES) as TargetZone[]).map((z) => (
            <TouchableOpacity
              key={z}
              onPress={() => setZone(z)}
              style={[styles.pill, zone === z && styles.pillActive]}
            >
              <Text style={[styles.pillText, zone === z && styles.pillTextActive]}>{ZONES[z].label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.labCard}>
          <View style={styles.topStatsRow}>
            <Text style={styles.statPill}>{cycles} Döngü</Text>
            <Text style={[styles.statPill, { color: '#FDE68A' }]}>İlik Yoğunluğu: %{densityScore}</Text>
          </View>

          <Text style={styles.phaseTitle}>{phaseText}</Text>
          {isActive && (
            <View style={{ alignItems: 'center', marginTop: 8 }}>
              <Text style={styles.counterText}>{timeLeft} sn</Text>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${progress * 100}%` }]} />
              </View>
            </View>
          )}

          <View style={{ marginVertical: 14, alignItems: 'center' }}>
            <Svg width={250} height={258} viewBox="0 0 260 270">
              {Array.from({ length: 12 }).map((_, idx) => {
                const ang = (idx * 30 * Math.PI) / 180;
                const rOuter = phase === 'ABSORB' ? 120 - progress * 36 : 114;
                return (
                  <Line
                    key={idx}
                    x1={130 + Math.cos(ang) * rOuter}
                    y1={135 + Math.sin(ang) * rOuter}
                    x2={130 + Math.cos(ang) * 56}
                    y2={135 + Math.sin(ang) * 56}
                    stroke={phase === 'COMPRESS' ? '#FDE68A' : '#FDA4AF'}
                    strokeWidth={phase === 'COMPRESS' ? '2.4' : '1.3'}
                    strokeDasharray="4,4"
                    opacity={isActive ? 0.75 : 0.25}
                  />
                );
              })}

              {/* Cranial Halo & Pineal Core */}
              <Circle
                cx="130"
                cy="44"
                r="21"
                fill={zone === 'cranial' ? 'rgba(253,230,138,0.32)' : 'rgba(255,255,255,0.06)'}
                stroke={zone === 'cranial' ? '#FDE68A' : 'rgba(255,255,255,0.28)'}
                strokeWidth="2.5"
              />
              <Circle
                cx="130"
                cy="42"
                r={zone === 'cranial' ? 6 : 3.5}
                fill={zone === 'cranial' ? '#FEF08A' : 'rgba(253,164,175,0.5)'}
              />

              {/* Shoulder Girdle */}
              <Line
                x1="96"
                y1="80"
                x2="164"
                y2="80"
                stroke={zone === 'femur' ? 'rgba(254,240,138,0.75)' : 'rgba(255,255,255,0.28)'}
                strokeWidth="4.5"
                strokeLinecap="round"
              />

              {/* Left & Right Arm Bones (Humerus + Forearm) */}
              <Line
                x1="96"
                y1="80"
                x2="70"
                y2="124"
                stroke={zone === 'femur' || phase === 'COMPRESS' ? '#FEF08A' : 'rgba(255,255,255,0.35)'}
                strokeWidth="7.5"
                strokeLinecap="round"
              />
              <Line
                x1="70"
                y1="124"
                x2="54"
                y2="168"
                stroke={zone === 'femur' || phase === 'COMPRESS' ? '#FEF08A' : 'rgba(255,255,255,0.35)'}
                strokeWidth="6.5"
                strokeLinecap="round"
              />
              <Line
                x1="164"
                y1="80"
                x2="190"
                y2="124"
                stroke={zone === 'femur' || phase === 'COMPRESS' ? '#FEF08A' : 'rgba(255,255,255,0.35)'}
                strokeWidth="7.5"
                strokeLinecap="round"
              />
              <Line
                x1="190"
                y1="124"
                x2="206"
                y2="168"
                stroke={zone === 'femur' || phase === 'COMPRESS' ? '#FEF08A' : 'rgba(255,255,255,0.35)'}
                strokeWidth="6.5"
                strokeLinecap="round"
              />
              {(zone === 'femur' || phase === 'COMPRESS') && (
                <>
                  <Line x1="96" y1="80" x2="70" y2="124" stroke="#FB7185" strokeWidth="2.2" strokeLinecap="round" />
                  <Line x1="70" y1="124" x2="54" y2="168" stroke="#FB7185" strokeWidth="2" strokeLinecap="round" />
                  <Line x1="164" y1="80" x2="190" y2="124" stroke="#FB7185" strokeWidth="2.2" strokeLinecap="round" />
                  <Line x1="190" y1="124" x2="206" y2="168" stroke="#FB7185" strokeWidth="2" strokeLinecap="round" />
                </>
              )}
              <Circle cx="96" cy="80" r="3.8" fill="#FDA4AF" />
              <Circle cx="164" cy="80" r="3.8" fill="#FDA4AF" />
              <Circle cx="70" cy="124" r="3.6" fill="#FDA4AF" />
              <Circle cx="190" cy="124" r="3.6" fill="#FDA4AF" />
              <Circle
                cx="52"
                cy="173"
                r="5.2"
                fill={zone === 'femur' ? '#FEF08A' : 'rgba(253,164,175,0.45)'}
                stroke="#FB7185"
                strokeWidth="1.5"
              />
              <Circle
                cx="208"
                cy="173"
                r="5.2"
                fill={zone === 'femur' ? '#FEF08A' : 'rgba(253,164,175,0.45)'}
                stroke="#FB7185"
                strokeWidth="1.5"
              />

              {/* Spine Vertebrae */}
              {Array.from({ length: 7 }).map((_, v) => (
                <Rect
                  key={v}
                  x="119"
                  y={76 + v * 15.5}
                  width="22"
                  height="10.5"
                  rx="5"
                  fill={zone === 'spine' || phase === 'COMPRESS' ? '#FEF08A' : 'rgba(253,164,175,0.4)'}
                  opacity={zone === 'spine' || phase === 'COMPRESS' ? 0.45 + (densityScore / 100) * 0.55 : 0.45}
                  stroke="#FDA4AF"
                  strokeWidth="1.2"
                />
              ))}

              {/* Pelvic Hip Girdle */}
              <Line
                x1="108"
                y1="188"
                x2="152"
                y2="188"
                stroke={zone === 'femur' ? 'rgba(254,240,138,0.75)' : 'rgba(255,255,255,0.28)'}
                strokeWidth="5"
                strokeLinecap="round"
              />

              {/* Left & Right Leg Bones (Femur + Tibia) */}
              <Line
                x1="108"
                y1="188"
                x2="94"
                y2="224"
                stroke={zone === 'femur' || phase === 'COMPRESS' ? '#FEF08A' : 'rgba(255,255,255,0.35)'}
                strokeWidth="8.5"
                strokeLinecap="round"
              />
              <Line
                x1="94"
                y1="224"
                x2="86"
                y2="254"
                stroke={zone === 'femur' || phase === 'COMPRESS' ? '#FEF08A' : 'rgba(255,255,255,0.35)'}
                strokeWidth="7.2"
                strokeLinecap="round"
              />
              <Line
                x1="152"
                y1="188"
                x2="166"
                y2="224"
                stroke={zone === 'femur' || phase === 'COMPRESS' ? '#FEF08A' : 'rgba(255,255,255,0.35)'}
                strokeWidth="8.5"
                strokeLinecap="round"
              />
              <Line
                x1="166"
                y1="224"
                x2="174"
                y2="254"
                stroke={zone === 'femur' || phase === 'COMPRESS' ? '#FEF08A' : 'rgba(255,255,255,0.35)'}
                strokeWidth="7.2"
                strokeLinecap="round"
              />
              {(zone === 'femur' || phase === 'COMPRESS') && (
                <>
                  <Line x1="108" y1="188" x2="94" y2="224" stroke="#FB7185" strokeWidth="2.4" strokeLinecap="round" />
                  <Line x1="94" y1="224" x2="86" y2="254" stroke="#FB7185" strokeWidth="2" strokeLinecap="round" />
                  <Line x1="152" y1="188" x2="166" y2="224" stroke="#FB7185" strokeWidth="2.4" strokeLinecap="round" />
                  <Line x1="166" y1="224" x2="174" y2="254" stroke="#FB7185" strokeWidth="2" strokeLinecap="round" />
                </>
              )}
              <Circle cx="108" cy="188" r="4" fill="#FDA4AF" />
              <Circle cx="152" cy="188" r="4" fill="#FDA4AF" />
              <Circle cx="94" cy="224" r="3.8" fill="#FDA4AF" />
              <Circle cx="166" cy="224" r="3.8" fill="#FDA4AF" />
              <Circle
                cx="85"
                cy="258"
                r="5.2"
                fill={zone === 'femur' ? '#FEF08A' : 'rgba(253,164,175,0.45)'}
                stroke="#FB7185"
                strokeWidth="1.5"
              />
              <Circle
                cx="175"
                cy="258"
                r="5.2"
                fill={zone === 'femur' ? '#FEF08A' : 'rgba(253,164,175,0.45)'}
                stroke="#FB7185"
                strokeWidth="1.5"
              />
            </Svg>
          </View>

          <View style={styles.controlsRow}>
            <TouchableOpacity style={styles.playBtn} onPress={() => setIsActive((a) => !a)} activeOpacity={0.85}>
              <Ionicons name={isActive ? 'pause' : 'play'} size={30} color="#FFF" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.resetBtn}
              onPress={() => {
                setIsActive(false);
                setCycles(0);
                setDensityScore(12);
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
    borderBottomColor: 'rgba(244,63,94,0.25)',
  },
  iconBtn: { padding: 8, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.06)' },
  headerTitle: { fontSize: 19, fontWeight: '800', color: '#FDA4AF' },
  scroll: { padding: 18, paddingBottom: 60 },
  accordionWrap: {
    backgroundColor: 'rgba(18,10,14,0.9)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(251,113,133,0.38)',
    marginBottom: 14,
    overflow: 'hidden',
  },
  accordionHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 13 },
  accordionIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(244,63,94,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  accordionTitle: { color: '#FFF', fontSize: 13, fontWeight: '800' },
  accordionSub: { color: 'rgba(254,205,211,0.7)', fontSize: 11, marginTop: 2 },
  accordionBody: { padding: 13, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)' },
  accordionText: { color: 'rgba(255,255,255,0.85)', fontSize: 12, lineHeight: 18 },
  guideBox: {
    flexDirection: 'row',
    gap: 10,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(244,63,94,0.3)',
    marginBottom: 16,
    overflow: 'hidden',
  },
  guideText: { flex: 1, color: '#FFE4E6', fontSize: 12, lineHeight: 18 },
  pillRow: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  pillActive: { backgroundColor: '#F43F5E', borderColor: '#FDA4AF' },
  pillText: { color: '#D1D5DB', fontSize: 11, fontWeight: '700' },
  pillTextActive: { color: '#FFF', fontWeight: '900' },
  labCard: {
    backgroundColor: 'rgba(10,10,14,0.84)',
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(244,63,94,0.32)',
    padding: 20,
    alignItems: 'center',
  },
  topStatsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'space-between', width: '100%', marginBottom: 12 },
  statPill: {
    color: '#FDA4AF',
    fontSize: 11,
    fontWeight: '800',
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  phaseTitle: { color: '#FFF', fontSize: 15.5, fontWeight: '800', textAlign: 'center' },
  counterText: { color: '#FDA4AF', fontSize: 32, fontWeight: '900', marginBottom: 6 },
  track: { width: 200, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.12)', overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: '#F43F5E' },
  controlsRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 8 },
  playBtn: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#E11D48',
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
