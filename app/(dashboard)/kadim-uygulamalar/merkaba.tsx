import SacredBackground from '@/components/SacredBackground';
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Svg, {
  Circle,
  Line,
  Polygon,
  Ellipse,
  Path,
  G,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import { WebView } from 'react-native-webview';
import { COLORS } from '@/src/theme';

type MerkabaPolarity = 'female' | 'male';

const STORAGE_KEY = '@7layers_merkaba_polarity';

const MERKABA_STEPS = [
  {
    range: [1, 6],
    title: '1–6. Nefes: Kutup Temizliği & Sabit Cinsiyet Hizası',
    desc: 'Seçtiğiniz Dişil/Eril yıldız tetrahedron yönelimini sabit tutarak omurga eksenindeki beyaz ışık tüpünü şarj edin.',
  },
  {
    range: [7, 13],
    title: '7–13. Nefes: Altın Prana Küresi',
    desc: 'Tetrahedronlar cinsiyet yöneliminizde sabit kalırken göbek ve kalp merkezindeki prana küresini genişletin.',
  },
  {
    range: [14, 14],
    title: '14. Nefes: Kalp Çakrası Yükselişi',
    desc: 'Enerji küresinin merkezini 4. Katman (Kalp Çakrası) noktasına taşıyın.',
  },
  {
    range: [15, 15],
    title: '15. Nefes: Eşit Hızda (1:1) İlk Ateşleme',
    desc: 'İç içe geçmiş Güneş ve Dünya piramitleri dikey eksende eşit hızda zıt yönlü dönerek uyanır.',
  },
  {
    range: [16, 17],
    title: '16–17. Nefes: 34/21 Fibonacci 3D Dönüş',
    desc: 'Eril Güneş piramidi dikey eksende sola (34), Dişil Dünya piramidi sağa (21) dönerek ışık diskini açar.',
  },
  {
    range: [18, 18],
    title: '18. Nefes: Yüksek Boyut Mührü',
    desc: '3D Merkaba ışık aracınız 34/21 Fibonacci hızında sabitlendi; dingin gözlemde kalın.',
  },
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

// 3/4 Perspektif Kamera Açısı (22° yatay + 18° dikey eğim ile ön sivri köşe ve arka düz kenar farkı net görünür)
const CAM_AZIMUTH = (22 * Math.PI) / 180;
const COS_AZ = Math.cos(CAM_AZIMUTH);
const SIN_AZ = Math.sin(CAM_AZIMUTH);

const CAM_TILT = (18 * Math.PI) / 180;
const COS_TILT = Math.cos(CAM_TILT);
const SIN_TILT = Math.sin(CAM_TILT);

const SVG_CX = 136;
const SVG_CY = 140;

function project3D(v: Vec3, cx = SVG_CX, cy = SVG_CY): ProjPt {
  const x1 = v.x * COS_AZ + v.z * SIN_AZ;
  const z1 = -v.x * SIN_AZ + v.z * COS_AZ;
  const yRot = v.y * COS_TILT - z1 * SIN_TILT;
  const zRot = v.y * SIN_TILT + z1 * COS_TILT;
  const persp = 520 / (520 - zRot);
  return {
    x: cx + x1 * persp,
    y: cy - yRot * persp,
    z: zRot,
  };
}

/**
 * Drunvalo Melchizedek kanonik Dişil / Eril Merkaba Yönelimi:
 * - Erkek (male): Yukarı bakan Güneş (Eril) piramidinin 1 sivri köşesi ÖNDE (+Z, +π/2), düz kenarı arkada.
 *                 Aşağı bakan Dünya (Dişil) piramidinin düz kenarı ÖNDE, 1 sivri köşesi arkada (-Z, -π/2).
 * - Kadın (female): Aşağı bakan Dünya (Dişil) piramidinin 1 sivri köşesi ÖNDE (+Z, +π/2), düz kenarı arkada.
 *                   Yukarı bakan Güneş (Eril) piramidinin düz kenarı ÖNDE, 1 sivri köşesi arkada (-Z, -π/2).
 */
function computeTetraVertices(
  radius: number,
  yawRad: number,
  upward: boolean,
  polarity: MerkabaPolarity
): ProjPt[] {
  const apexY = upward ? radius : -radius;
  const baseY = upward ? -radius / 3 : radius / 3;
  const baseR = radius * ((2 * Math.sqrt(2)) / 3);

  const pointsForward =
    (polarity === 'male' && upward) || (polarity === 'female' && !upward);
  const phaseOffset = pointsForward ? Math.PI / 2 : -Math.PI / 2;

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
  const [polarity, setPolarity] = useState<MerkabaPolarity>('female');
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
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => {
        if (saved === 'female' || saved === 'male') {
          setPolarity(saved);
        }
      })
      .catch(() => {});
  }, []);

  const handleSelectPolarity = (next: MerkabaPolarity) => {
    setPolarity(next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {});
    if (breathNum < 15) {
      setYawSun(0);
      setYawEarth(0);
    }
  };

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

      // 1-14. nefeslerde seçilen Dişil/Eril hizada sabit kalır; 15. nefeste dönüş ateşlenir
      if (breathRef.current === 15) {
        setYawSun((a) => (a + 0.024) % (Math.PI * 2));
        setYawEarth((a) => (a - 0.024 + Math.PI * 2) % (Math.PI * 2));
      } else if (breathRef.current >= 16) {
        setYawSun((a) => (a + 0.0442) % (Math.PI * 2));
        setYawEarth((a) => (a - 0.0273 + Math.PI * 2) % (Math.PI * 2));
      } else {
        setYawSun(0);
        setYawEarth(0);
      }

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

  const isSpinning = breathNum >= 15;
  const breathWave = isActive ? (isInhale ? progress : 1 - progress) : 0.35;
  const tetraRadius = isSpinning ? 96 : 94 + breathWave * 4;

  const discRadius = breathNum >= 16 ? 124 : breathNum === 15 ? 102 : breathNum >= 7 ? 78 : 50;
  const discRy = Math.round(discRadius * SIN_TILT);

  const sunPts = computeTetraVertices(tetraRadius, yawSun, true, polarity);
  const earthPts = computeTetraVertices(tetraRadius, yawEarth, false, polarity);
  const topTube = project3D({ x: 0, y: 118, z: 0 });
  const botTube = project3D({ x: 0, y: -118, z: 0 });

  const frontTip = polarity === 'female' ? earthPts[1] : sunPts[1];
  const frontTipColor = polarity === 'female' ? '#22D3EE' : '#FBBF24';
  const frontTipLabel = polarity === 'female' ? 'ÖN UÇ (DÜNYA)' : 'ÖN UÇ (GÜNEŞ)';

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
        {/* Dişil / Eril Merkaba Kutup Seçici */}
        <View style={styles.polarityCard}>
          <View style={styles.polarityRow}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => handleSelectPolarity('female')}
              style={[
                styles.polarityBtn,
                polarity === 'female' && styles.polarityBtnFemaleActive,
              ]}
            >
              <Text
                style={[
                  styles.polarityBtnText,
                  polarity === 'female' && { color: '#A5F3FC' },
                ]}
              >
                ♀ Kadın (Dişil)
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => handleSelectPolarity('male')}
              style={[
                styles.polarityBtn,
                polarity === 'male' && styles.polarityBtnMaleActive,
              ]}
            >
              <Text
                style={[
                  styles.polarityBtnText,
                  polarity === 'male' && { color: '#FDE68A' },
                ]}
              >
                ♂ Erkek (Eril)
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.polarityNote}>
            {polarity === 'female' ? (
              <>
                <Text style={{ color: '#67E8F9', fontWeight: '800' }}>♀ Dişil Hiza: </Text>
                Turkuaz Dünya piramidinin sivri köşesi göğüs önünde (ÖN UÇ), Altın Güneş piramidinin düz kenarı öndedir.
              </>
            ) : (
              <>
                <Text style={{ color: '#FDE047', fontWeight: '800' }}>♂ Eril Hiza: </Text>
                Altın Güneş piramidinin sivri köşesi göğüs önünde (ÖN UÇ), Turkuaz Dünya piramidinin düz kenarı öndedir.
              </>
            )}
          </Text>
        </View>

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
            <Text
              style={[
                styles.statPill,
                { color: polarity === 'female' ? '#67E8F9' : '#FDE047' },
              ]}
            >
              {polarity === 'female' ? '♀ Dişil' : '♂ Eril'} •{' '}
              {breathNum >= 16
                ? '34/21 Fibonacci'
                : breathNum === 15
                ? '1:1 Ateşleme'
                : 'Sabit Hiza'}
            </Text>
          </View>

          <Text style={styles.phaseTitle}>
            {!isActive
              ? `18 Nefeslik ${polarity === 'female' ? 'Dişil' : 'Eril'} Merkaba Sekansını Başlatın`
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
            <Svg width={290} height={255} viewBox="0 0 302 280">
              <Circle
                cx={SVG_CX}
                cy={SVG_CY}
                r="104"
                fill="none"
                stroke="rgba(255,255,255,0.09)"
                strokeWidth="1"
                strokeDasharray="3,5"
              />

              <Ellipse
                cx={SVG_CX}
                cy={SVG_CY}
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
                    opacity={0.4}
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
                    opacity={0.4}
                  />
                );
              })}

              {/* Central Vertical Prana Tube & Gender-Aware Meditating Silhouette */}
              <Line
                x1={topTube.x}
                y1={topTube.y}
                x2={botTube.x}
                y2={botTube.y}
                stroke="#A5F3FC"
                strokeWidth="2.8"
                opacity={0.78}
              />
              {polarity === 'female' ? (
                <G>
                  <Circle
                    cx={SVG_CX}
                    cy="107"
                    r="6.8"
                    fill="rgba(103,232,249,0.18)"
                    stroke="rgba(103,232,249,0.55)"
                    strokeWidth="1"
                  />
                  <Path
                    d={`M${SVG_CX - 8} 107 C${SVG_CX - 10} 115 ${SVG_CX - 11} 122 ${SVG_CX - 8} 126 M${SVG_CX + 8} 107 C${SVG_CX + 10} 115 ${SVG_CX + 11} 122 ${SVG_CX + 8} 126`}
                    fill="none"
                    stroke="rgba(103,232,249,0.45)"
                    strokeWidth="1"
                  />
                  <Path
                    d={`M${SVG_CX - 13} 128 C${SVG_CX - 9} 119 ${SVG_CX + 9} 119 ${SVG_CX + 13} 128 L${SVG_CX + 24} 164 C${SVG_CX + 28} 171 ${SVG_CX + 15} 176 ${SVG_CX} 176 C${SVG_CX - 15} 176 ${SVG_CX - 28} 171 ${SVG_CX - 24} 164 Z`}
                    fill="rgba(34,211,238,0.10)"
                    stroke="rgba(103,232,249,0.4)"
                    strokeWidth="1"
                  />
                </G>
              ) : (
                <G>
                  <Circle
                    cx={SVG_CX}
                    cy="107"
                    r="7.2"
                    fill="rgba(253,230,138,0.18)"
                    stroke="rgba(251,191,36,0.55)"
                    strokeWidth="1"
                  />
                  <Path
                    d={`M${SVG_CX - 18} 126 C${SVG_CX - 13} 117 ${SVG_CX + 13} 117 ${SVG_CX + 18} 126 L${SVG_CX + 27} 164 C${SVG_CX + 31} 172 ${SVG_CX + 16} 176 ${SVG_CX} 176 C${SVG_CX - 16} 176 ${SVG_CX - 31} 172 ${SVG_CX - 27} 164 Z`}
                    fill="rgba(251,191,36,0.10)"
                    stroke="rgba(251,191,36,0.4)"
                    strokeWidth="1"
                  />
                </G>
              )}

              {/* Breathing Golden Prana Heart Sphere */}
              <Circle
                cx={SVG_CX}
                cy={breathNum >= 14 ? 133 : 146}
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
                    strokeWidth="2.6"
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
                    strokeWidth="2.6"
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
                  r={idx === 0 ? 4.4 : pt.z >= 0 ? 3.6 : 2.2}
                  fill="#FDE68A"
                  opacity={pt.z >= 0 || idx === 0 ? 1 : 0.45}
                />
              ))}
              {earthPts.map((pt, idx) => (
                <Circle
                  key={`ev-${idx}`}
                  cx={pt.x}
                  cy={pt.y}
                  r={idx === 0 ? 4.4 : pt.z >= 0 ? 3.6 : 2.2}
                  fill="#67E8F9"
                  opacity={pt.z >= 0 || idx === 0 ? 1 : 0.45}
                />
              ))}

              {/* Ön Sivri Köşe İşaretçisi (1-14. nefeslerde sabit cinsiyet yönelimini net gösterir) */}
              {!isSpinning && (
                <G>
                  <Circle
                    cx={frontTip.x}
                    cy={frontTip.y}
                    r="8"
                    fill="none"
                    stroke={frontTipColor}
                    strokeWidth="1.6"
                  />
                  <Line
                    x1={frontTip.x + 8}
                    y1={frontTip.y}
                    x2={frontTip.x + 20}
                    y2={frontTip.y}
                    stroke={frontTipColor}
                    strokeWidth="1.4"
                  />
                  <Rect
                    x={frontTip.x + 21}
                    y={frontTip.y - 9}
                    width="76"
                    height="18"
                    rx="6"
                    fill="rgba(8,12,20,0.92)"
                    stroke={frontTipColor}
                    strokeWidth="1"
                  />
                  <SvgText
                    x={frontTip.x + 59}
                    y={frontTip.y + 3}
                    textAnchor="middle"
                    fill={frontTipColor}
                    fontSize="7.5"
                    fontWeight="800"
                  >
                    {frontTipLabel}
                  </SvgText>
                </G>
              )}
            </Svg>
          </View>

          <View style={styles.pillRow}>
            {[1, 7, 14, 15, 16, 18].map((b) => (
              <TouchableOpacity
                key={b}
                onPress={() => {
                  setBreathNum(b);
                  if (b < 15) {
                    setYawSun(0);
                    setYawEarth(0);
                  }
                }}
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
  polarityCard: {
    backgroundColor: 'rgba(10,12,18,0.85)',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    padding: 12,
    marginBottom: 12,
  },
  polarityRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 8,
  },
  polarityBtn: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  polarityBtnFemaleActive: {
    backgroundColor: 'rgba(34,211,238,0.18)',
    borderColor: '#22D3EE',
  },
  polarityBtnMaleActive: {
    backgroundColor: 'rgba(251,191,36,0.18)',
    borderColor: '#FBBF24',
  },
  polarityBtnText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 13,
    fontWeight: '800',
  },
  polarityNote: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 11.5,
    lineHeight: 16.5,
    textAlign: 'center',
  },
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
