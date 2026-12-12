import SacredBackground from '@/components/SacredBackground';
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import Svg, { Circle, Line, Polygon, Ellipse, Path } from 'react-native-svg';
import { WebView } from 'react-native-webview';
import { COLORS } from '@/src/theme';

const MERKABA_STEPS = [
  { range: [1, 6], title: '1–6. Nefes: Kutup Temizliği & Prana Tüpü', desc: 'Tepeden ve tabandan giren beyaz ışık tüpünü omurga ekseninde aktive edin.' },
  { range: [7, 13], title: '7–13. Nefes: Altın Prana Küresi', desc: 'Göbek ve kalp merkezinde yoğunlaşan prana küresini genişletin.' },
  { range: [14, 14], title: '14. Nefes: Kalp Çakrası Yükselişi', desc: 'Enerji küresinin merkezini 4. Katman (Kalp Çakrası) noktasına taşıyın.' },
  { range: [15, 17], title: '15–17. Nefes: 34/21 Fibonacci 3D Dönüş', desc: 'Eril Güneş piramidi dikey eksende sola (34), Dişil Dünya piramidi sağa (21) dönerek ışık diskini açar.' },
  { range: [18, 18], title: '18. Nefes: Yüksek Boyut Mührü', desc: '3D Merkaba ışık aracınız sabit hızda dönüyor; dingin gözlemde kalın.' },
];

const TONE_HTML = `<!DOCTYPE html><html><head><script>
let ctx=null;
function cue(f){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;if(!ctx)ctx=new C();if(ctx.state==='suspended')ctx.resume();const o=ctx.createOscillator();const g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(f,ctx.currentTime);g.gain.setValueAtTime(0.13,ctx.currentTime);g.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+0.45);o.connect(g);g.connect(ctx.destination);o.start();o.stop(ctx.currentTime+0.45);}catch(e){}}
</script></head><body></body></html>`;

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface ProjPt {
  x: number;
  y: number;
  z: number;
}

const CAM_TILT = (17 * Math.PI) / 180;
const COS_TILT = Math.cos(CAM_TILT);
const SIN_TILT = Math.sin(CAM_TILT);

function project3D(v: Vec3, cx = 140, cy = 140): ProjPt {
  const yRot = v.y * COS_TILT - v.z * SIN_TILT;
  const zRot = v.y * SIN_TILT + v.z * COS_TILT;
  const persp = 540 / (540 - zRot);
  return {
    x: cx + v.x * persp,
    y: cy - yRot * persp,
    z: zRot,
  };
}

function computeTetraVertices(radius: number, yawRad: number, upward: boolean): ProjPt[] {
  const apexY = upward ? radius : -radius;
  const baseY = upward ? -radius / 3 : radius / 3;
  const baseR = radius * ((2 * Math.sqrt(2)) / 3);
  const phaseOffset = upward ? Math.PI / 6 : Math.PI / 6 + Math.PI / 3;

  const apex = project3D({ x: 0, y: apexY, z: 0 });
  const base = [0, 1, 2].map((k) => {
    const theta = yawRad + phaseOffset + (k * 2 * Math.PI) / 3;
    return project3D({
      x: baseR * Math.cos(theta),
      y: baseY,
      z: baseR * Math.sin(theta),
    });
  });

  return [apex, ...base];
}

const TETRA_EDGES: Array<[number, number]> = [
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 2],
  [2, 3],
  [3, 1],
];

const TETRA_FACES: Array<[number, number, number]> = [
  [0, 1, 2],
  [0, 2, 3],
  [0, 3, 1],
  [1, 2, 3],
];

export default function MobileMerkabaScreen() {
  const router = useRouter();
  const webviewRef = useRef<WebView>(null);
  const [isActive, setIsActive] = useState(false);
  const [breathNum, setBreathNum] = useState(1);
  const [isInhale, setIsInhale] = useState(true);
  const [progress, setProgress] = useState(0);
  const [yawSun, setYawSun] = useState(0);
  const [yawEarth, setYawEarth] = useState(0);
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

      // Gerçek 3D dikey Prana Tüpü ekseni etrafında 34/21 Fibonacci zıt dönüşü
      const speedMult = breathRef.current >= 15 ? 2.6 : breathRef.current >= 7 ? 1.1 : 0.45;
      setYawSun((a) => (a + 0.017 * speedMult) % (Math.PI * 2));
      setYawEarth((a) => (a - 0.0105 * speedMult + Math.PI * 2) % (Math.PI * 2));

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
  const discRadius = breathNum >= 15 ? 124 : breathNum >= 7 ? 82 : 50;
  const discRy = Math.round(discRadius * SIN_TILT);

  const sunPts = computeTetraVertices(96, yawSun, true);
  const earthPts = computeTetraVertices(96, yawEarth, false);
  const topTube = project3D({ x: 0, y: 118, z: 0 });
  const botTube = project3D({ x: 0, y: -118, z: 0 });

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
        <Text style={styles.headerTitle}>Merkaba Uyanışı (3D)</Text>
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
              ? '18 Nefeslik 3D Merkaba Sekansını Başlatın'
              : isInhale
              ? 'Nefes Al (7 sn) • Prana Tüpten Kalbe Akıyor'
              : 'Nefes Ver (7 sn) • 3D Yıldız Tetrahedron Işıkla Doluyor'}
          </Text>
          {isActive && (
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${progress * 100}%` }]} />
            </View>
          )}

          <View style={{ marginVertical: 10, alignItems: 'center' }}>
            <Svg width={250} height={250} viewBox="0 0 280 280">
              <Circle
                cx="140"
                cy="140"
                r="104"
                fill="none"
                stroke="rgba(255,255,255,0.09)"
                strokeWidth="1"
                strokeDasharray="3,5"
              />

              <Ellipse
                cx="140"
                cy="140"
                rx={discRadius}
                ry={discRy}
                fill="rgba(253,224,71,0.07)"
                stroke="#FDE047"
                strokeWidth={breathNum >= 15 ? '2' : '1.1'}
                strokeDasharray={breathNum >= 15 ? undefined : '4,4'}
              />

              {TETRA_FACES.map(([a, b, c], idx) => (
                <Polygon
                  key={`sf-${idx}`}
                  points={`${sunPts[a].x.toFixed(1)},${sunPts[a].y.toFixed(1)} ${sunPts[b].x.toFixed(1)},${sunPts[b].y.toFixed(1)} ${sunPts[c].x.toFixed(1)},${sunPts[c].y.toFixed(1)}`}
                  fill="rgba(251,191,36,0.06)"
                />
              ))}
              {TETRA_FACES.map(([a, b, c], idx) => (
                <Polygon
                  key={`ef-${idx}`}
                  points={`${earthPts[a].x.toFixed(1)},${earthPts[a].y.toFixed(1)} ${earthPts[b].x.toFixed(1)},${earthPts[b].y.toFixed(1)} ${earthPts[c].x.toFixed(1)},${earthPts[c].y.toFixed(1)}`}
                  fill="rgba(34,211,238,0.06)"
                />
              ))}

              {/* Back 3D Edges */}
              {TETRA_EDGES.map(([i, j], idx) => {
                const p1 = sunPts[i];
                const p2 = sunPts[j];
                if ((p1.z + p2.z) / 2 >= 0) return null;
                return (
                  <Line
                    key={`sb-${idx}`}
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke="#FBBF24"
                    strokeWidth="1.3"
                    strokeDasharray="3,3"
                    opacity={0.42}
                  />
                );
              })}
              {TETRA_EDGES.map(([i, j], idx) => {
                const p1 = earthPts[i];
                const p2 = earthPts[j];
                if ((p1.z + p2.z) / 2 >= 0) return null;
                return (
                  <Line
                    key={`eb-${idx}`}
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke="#22D3EE"
                    strokeWidth="1.3"
                    strokeDasharray="3,3"
                    opacity={0.42}
                  />
                );
              })}

              {/* Central Vertical Prana Tube & Meditating Silhouette */}
              <Line
                x1={topTube.x}
                y1={topTube.y}
                x2={botTube.x}
                y2={botTube.y}
                stroke="#A5F3FC"
                strokeWidth="2.8"
                opacity={0.75}
              />
              <Circle cx="140" cy="108" r="7" fill="rgba(255,255,255,0.16)" stroke="rgba(255,255,255,0.4)" strokeWidth="1" />
              <Path
                d="M124 128 C129 118 151 118 156 128 L166 164 C170 172 156 176 140 176 C124 176 110 172 114 164 Z"
                fill="rgba(255,255,255,0.08)"
                stroke="rgba(255,255,255,0.28)"
                strokeWidth="1"
              />

              {/* Breathing Golden Prana Heart Sphere */}
              <Circle
                cx="140"
                cy={breathNum >= 14 ? 134 : 146}
                r={isInhale ? 11 + progress * 7 : 18 - progress * 7}
                fill="#FEF08A"
                opacity={0.92}
              />

              {/* Front 3D Edges */}
              {TETRA_EDGES.map(([i, j], idx) => {
                const p1 = sunPts[i];
                const p2 = sunPts[j];
                if ((p1.z + p2.z) / 2 < 0) return null;
                return (
                  <Line
                    key={`sfe-${idx}`}
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke="#FBBF24"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                );
              })}
              {TETRA_EDGES.map(([i, j], idx) => {
                const p1 = earthPts[i];
                const p2 = earthPts[j];
                if ((p1.z + p2.z) / 2 < 0) return null;
                return (
                  <Line
                    key={`efe-${idx}`}
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke="#22D3EE"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                );
              })}

              {/* 8 Sacred Vertex Nodes */}
              {sunPts.map((pt, idx) => (
                <Circle
                  key={`sv-${idx}`}
                  cx={pt.x}
                  cy={pt.y}
                  r={idx === 0 ? 4.2 : pt.z >= 0 ? 3.4 : 2.2}
                  fill="#FDE68A"
                  opacity={pt.z >= 0 || idx === 0 ? 1 : 0.5}
                />
              ))}
              {earthPts.map((pt, idx) => (
                <Circle
                  key={`ev-${idx}`}
                  cx={pt.x}
                  cy={pt.y}
                  r={idx === 0 ? 4.2 : pt.z >= 0 ? 3.4 : 2.2}
                  fill="#67E8F9"
                  opacity={pt.z >= 0 || idx === 0 ? 1 : 0.5}
                />
              ))}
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
                setYawSun(0);
                setYawEarth(0);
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
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(34,211,238,0.25)',
  },
  iconBtn: { padding: 8, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.06)' },
  headerTitle: { fontSize: 18.5, fontWeight: '800', color: '#67E8F9' },
  scroll: { padding: 16, paddingBottom: 48 },
  guideBox: {
    flexDirection: 'row',
    gap: 10,
    padding: 13,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(34,211,238,0.3)',
    marginBottom: 14,
    overflow: 'hidden',
  },
  guideText: { flex: 1, color: '#CFFAFE', fontSize: 12, lineHeight: 17.5 },
  labCard: {
    backgroundColor: 'rgba(10,12,18,0.86)',
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(34,211,238,0.3)',
    padding: 18,
    alignItems: 'center',
  },
  topStatsRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', marginBottom: 10 },
  statPill: {
    color: '#67E8F9',
    fontSize: 11,
    fontWeight: '800',
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  phaseTitle: { color: '#FFF', fontSize: 15, fontWeight: '800', textAlign: 'center', marginBottom: 8 },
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
  controlsRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 2 },
  playBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#22D3EE',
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
