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

interface MerkabaStepMeta {
  range: [number, number];
  title: string;
  breathMode: string;
  mudra: string;
  desc: string;
}

const MERKABA_STEPS: MerkabaStepMeta[] = [
  {
    range: [1, 2],
    title: '1–2. Nefes: Zihinsel & Elektriksel Devre Temizliği',
    breathMode: 'Burundan 7 sn Al • Burundan 7 sn Ver',
    mudra: 'Başparmak + İşaret Parmağı uçları birleşik',
    desc: 'Seçtiğiniz Dişil/Eril piramit hizasını sabit tutun. Nefes alırken beyaz ışıkla dolun, verirken piramitlerin içindeki durağan elektriğin temizlendiğini hayal edin.',
  },
  {
    range: [3, 4],
    title: '3–4. Nefes: Duygusal & Manyetik Devre Temizliği',
    breathMode: 'Burundan 7 sn Al • Burundan 7 sn Ver',
    mudra: 'Başparmak + Orta Parmak uçları birleşik',
    desc: 'Parmak mudranızı orta parmağa geçirin. Piramitler sabit dururken nefesinizle duygusal alanınızdaki ağırlıkların çözülüp parladığını imgeleyin.',
  },
  {
    range: [5, 6],
    title: '5–6. Nefes: Fiziksel Kutup Dengelemesi',
    breathMode: 'Burundan 7 sn Al • Burundan 7 sn Ver',
    mudra: 'Başparmak + Yüzük Parmağı uçları birleşik',
    desc: 'Parmak mudranızı yüzük parmağına geçirin. İlk 6 nefeslik arınma tamamlanırken tüm geometrik hatların berrak kristale dönüştüğünü hissedin.',
  },
  {
    range: [7, 13],
    title: '7–13. Nefes: Prana Tüpü & Altın Leonardo Küresi',
    breathMode: 'Burundan 7 sn Al • Burundan 7 sn Ver (Küresel Işık Nefesi)',
    mudra: 'Başparmak + İşaret + Orta Parmak (3 parmak birleşik)',
    desc: 'Tepeden ve tabandan aynı anda giren beyaz ışık sütununun omurgadaki tüpten akıp göbekte buluştuğunu, her nefes verişte tüm bedeninizi saran dev bir altın küreye büyüdüğünü imgeleyin.',
  },
  {
    range: [14, 14],
    title: '14. Nefes: Kalp Çakrasına Yükseliş (Koşulsuz Sevgi)',
    breathMode: 'Burundan 7 sn Al • Burundan 7 sn Ver',
    mudra: 'Başparmak + İşaret + Orta Parmak birleşik',
    desc: 'Nefes alırken göbek merkezindeki altın ışık küresini göğüs ortasına (4. Katman • Kalp Çakrası) yükseltin ve kalbinizde derin bir sevgi/şefkat uyandırın.',
  },
  {
    range: [15, 15],
    title: '15. Nefes: Eşit Hızda (1:1) İlk Ateşleme Komutu',
    breathMode: 'Burundan 7 sn Al • DUDAKLARI BÜZEREK BASINÇLI ÜFLE (7 sn)',
    mudra: '3 parmak birleşik • Niyet: "Eşit hızda zıt yönlere dön"',
    desc: 'Nefes verirken dudaklarınızda küçük bir delik bırakıp basınçlı üfleyerek piramitlerin 1:1 eşit hızda zıt dönüşünü başlatın.',
  },
  {
    range: [16, 16],
    title: '16. Nefes: 34/21 Fibonacci Hızı & 16,7m Işık Diski',
    breathMode: 'Burundan 7 sn Al • DUDAKLARI BÜZEREK GÜÇLÜCE ÜFLE (7 sn)',
    mudra: '3 parmak birleşik • Niyet: "34 / 21 Fibonacci hızında dön"',
    desc: 'Dudaklarınızı büzüp güçlüce üflerken dönüş 34/21 oranına hızlanır ve kuyruk sokumu hizasından dışarıya yaklaşık 16,7 metre çapında altın ışık diski açılır!',
  },
  {
    range: [17, 17],
    title: '17. Nefes: 9/10 Işık Hızında Sabitleme',
    breathMode: 'Burundan 7 sn Al • DUDAKLARI BÜZEREK BASINÇLI ÜFLE (7 sn)',
    mudra: '3 parmak birleşik • Niyet: "Işık hızının 9/10\'unda sabitlen"',
    desc: 'Üçüncü kez dudaklarınızı büzüp üfleyerek 34/21 dönüşünü ışık hızının 9/10\'unda pürüzsüz ve sarsılmaz şekilde sabitleyin.',
  },
  {
    range: [18, 18],
    title: '18. Nefes: Yüksek Boyut Mührü & Dingin Gözlem',
    breathMode: 'Yumuşak ve Doğal Burun Nefesi',
    mudra: 'Eller serbestçe kucakta veya kalp önünde dinlenir',
    desc: '3D Merkaba ışık aracınız aktif ve sabit hızda dönüyor. Gözleriniz kapalı halde birkaç dakika bu yüksek frekanslı huzur alanında sessizce dinlenin.',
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
  const [guideOpen, setGuideOpen] = useState(false);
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

      if (breathRef.current === 15) {
        setYawSun((a) => (a + 0.024) % (Math.PI * 2));
        setYawEarth((a) => (a - 0.024 + Math.PI * 2) % (Math.PI * 2));
      } else if (breathRef.current === 16) {
        setYawSun((a) => (a + 0.041) % (Math.PI * 2));
        setYawEarth((a) => (a - 0.0253 + Math.PI * 2) % (Math.PI * 2));
      } else if (breathRef.current >= 17) {
        setYawSun((a) => (a + 0.051) % (Math.PI * 2));
        setYawEarth((a) => (a - 0.0315 + Math.PI * 2) % (Math.PI * 2));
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
  const isBlowBreath = breathNum >= 15 && breathNum <= 17;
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
        {/* TIKLANINCA AÇILIR BAŞLANGIÇ REHBERİ */}
        <View style={styles.accordionWrap}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => setGuideOpen((o) => !o)}
            style={styles.accordionHeader}
          >
            <View style={styles.accordionIconBox}>
              <Ionicons name="book-outline" size={18} color="#FDE047" />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.accordionTitleRow}>
                <Text style={styles.accordionTitle}>
                  Merkaba Uygulama Protokolü &amp; Rehber
                </Text>
                <View style={styles.accordionBadge}>
                  <Text style={styles.accordionBadgeText}>
                    {guideOpen ? 'Kapat' : 'Tıkla & Oku'}
                  </Text>
                </View>
              </View>
              <Text style={styles.accordionSub}>
                Oturuş, parmak mudraları, Dişil/Eril yön ve 18 nefesin tam uygulanışı
              </Text>
            </View>
            <Ionicons
              name={guideOpen ? 'chevron-up' : 'chevron-down'}
              size={20}
              color="#FDE047"
            />
          </TouchableOpacity>

          {guideOpen && (
            <View style={styles.accordionBody}>
              {/* 1. Merkaba Nedir */}
              <View style={styles.guideSection}>
                <Text style={styles.guideSecTitle}>✨ 1. Merkaba Nedir ve Ne İşe Yarar?</Text>
                <Text style={styles.guideSecText}>
                  Kadim öğretide <Text style={styles.boldWhite}>Mer</Text> (zıt dönen ışık alanı),{' '}
                  <Text style={styles.boldWhite}>Ka</Text> (ruh/bilinç) ve{' '}
                  <Text style={styles.boldWhite}>Ba</Text> (fiziksel beden) demektir. Bedeninizin etrafında doğuştan var olan iki adet 3 boyutlu üçgen piramidi (Yıldız Tetrahedron) kalp sevgisi ve 18 özel nefesle uyandırarak aura koruması, zihinsel berraklık ve enerji dengesi kurar.
                </Text>
              </View>

              {/* 2. Hazırlık & Oturuş */}
              <View style={styles.guideSection}>
                <Text style={[styles.guideSecTitle, { color: '#FDE047' }]}>
                  💛 2. Başlamadan Önce Oturuş ve En Önemli Şart
                </Text>
                <Text style={styles.guideSecText}>
                  • <Text style={styles.boldWhite}>Dik Omurga:</Text> Sandalyede (ayaklar yere düz basarak) veya bağdaş kurarak omurganız dik oturun.{'\n'}
                  • <Text style={styles.boldWhite}>Dil & Gözler:</Text> Dilinizin ucunu üst damağa hafifçe değdirin. Yönelimi inceledikten sonra gözlerinizi kapatıp ses sinyallerini (432 Hz al, 396 Hz ver, 528 Hz ateşle) takip edebilirsiniz.{'\n'}
                  • <Text style={{ color: '#FDA4AF', fontWeight: '800' }}>Kalp Frekansı (Şart):</Text> Başlamadan önce kalbinizde içten bir sevgi, şükür ve şefkat hissi uyandırın; sevgi frekansı olmadan mekanik nefes çalışmaz.
                </Text>
              </View>

              {/* 3. Dişil / Eril Farkı */}
              <View style={styles.guideSection}>
                <Text style={styles.guideSecTitle}>
                  🔷 3. Kadın (♀ Dişil) ve Erkek (♂ Eril) Neden Farklıdır?
                </Text>
                <Text style={styles.guideSecText}>
                  • <Text style={{ color: '#67E8F9', fontWeight: '800' }}>♀ Kadınlarda:</Text> Ucu toprağa bakan Turkuaz Dünya piramidinin 1 sivri köşesi göğüs önünde, düz kenarı sırttadır. Altın Güneş piramidinin düz kenarı önde, sivri ucu sırttadır.{'\n'}
                  • <Text style={{ color: '#FDE047', fontWeight: '800' }}>♂ Erkeklerde:</Text> Ucu gökyüzüne bakan Altın Güneş piramidinin 1 sivri köşesi göğüs önünde, düz kenarı sırttadır. Turkuaz Dünya piramidinin düz kenarı önde, sivri ucu sırttadır.
                </Text>
              </View>

              {/* 4. Parmak Mudraları */}
              <View style={styles.guideSection}>
                <Text style={[styles.guideSecTitle, { color: '#FDE047' }]}>
                  ✋ 4. Parmak Mudraları (Avuçlar Dizde Yukarı Açık)
                </Text>
                <Text style={styles.guideSecText}>
                  • <Text style={styles.boldCyan}>1. ve 2. Nefes:</Text> Başparmak + İşaret parmağı uç uca{'\n'}
                  • <Text style={styles.boldCyan}>3. ve 4. Nefes:</Text> Başparmak + Orta parmak uç uca{'\n'}
                  • <Text style={styles.boldCyan}>5. ve 6. Nefes:</Text> Başparmak + Yüzük parmağı uç uca{'\n'}
                  • <Text style={{ color: '#FDE047', fontWeight: '800' }}>7. – 17. Nefesler:</Text> Başparmak + İşaret + Orta parmak (3 parmak birleşik){'\n'}
                  • <Text style={{ color: '#6EE7B7', fontWeight: '800' }}>18. Nefes:</Text> Eller serbestçe kucakta dinlenir
                </Text>
              </View>

              {/* 5. 18 Nefes Tam Akış */}
              <View style={styles.guideSection}>
                <Text style={styles.guideSecTitle}>🌬️ 5. 18 Nefes Adım Adım Nasıl Yapılır?</Text>
                <Text style={styles.guideSecText}>
                  • <Text style={styles.boldCyan}>1–6. Nefes (Temizlik):</Text> Burundan 7 sn derin al, burundan 7 sn ver. Piramitler dönmez; içlerindeki yorgun enerjinin temizlenip parladığını hayal edin.{'\n\n'}
                  • <Text style={styles.boldCyan}>7–13. Nefes (Prana Tüpü & Altın Küre):</Text> Tepeden ve kuyruk sokumundan giren beyaz ışık sütununun omurga tüpünden akıp göbekte buluştuğunu, her nefes verişte tüm bedeninizi içine alan dev bir altın ışık küresine büyüdüğünü imgeleyin.{'\n\n'}
                  • <Text style={{ color: '#FDE047', fontWeight: '800' }}>14. Nefes (Kalbe Yükseliş):</Text> Nefes alırken göbekteki altın ışık küresini göğüs ortasına (Kalp Çakrasına) taşıyın ve sevgiyle doldurun.{'\n\n'}
                  • <Text style={{ color: '#FBBF24', fontWeight: '800' }}>15. Nefes (1:1 Eşit Hız – Büzülü Dudakla Üfle):</Text> Burundan alırken &quot;Eşit hızda zıt yönlere dön&quot; niyetini koyun. Nefes verirken dudaklarınızda küçük bir delik bırakıp basınçlı üfleyerek (7 sn) dönüşü başlatın.{'\n\n'}
                  • <Text style={{ color: '#FBBF24', fontWeight: '800' }}>16. Nefes (34/21 Hız & 16,7m Disk – Büzülü Dudakla Üfle):</Text> &quot;34&apos;e 21 Fibonacci hızında dön&quot; niyetini koyup güçlüce üflerken kuyruk sokumu hizasından dışarıya yaklaşık 16,7 metre çapında altın ışık diskinin açıldığını imgeleyin.{'\n\n'}
                  • <Text style={{ color: '#FBBF24', fontWeight: '800' }}>17. Nefes (9/10 Işık Hızı – Büzülü Dudakla Üfle):</Text> &quot;Işık hızının 9/10&apos;unda sabitlen&quot; niyetiyle üçüncü kez dudaklarınızı büzüp üfleyerek alanı sabitleyin.{'\n\n'}
                  • <Text style={{ color: '#6EE7B7', fontWeight: '800' }}>18. Nefes (Mühür & Dinlenme):</Text> Yumuşak burun nefesine dönün. Hemen kalkmayın; 2–5 dakika gözleriniz kapalı halde ışık alanınızın huzurunda dinlenin.
                </Text>
              </View>

              {/* 6. Güvenlik */}
              <View style={styles.warningBox}>
                <Ionicons name="warning-outline" size={18} color="#FDE047" style={{ marginTop: 1 }} />
                <Text style={styles.warningText}>
                  <Text style={{ fontWeight: '800', color: '#FEF08A' }}>Önemli Not: </Text>
                  Baş dönmesi hissederseniz zorlamayın, gözlerinizi açıp doğal nefesinize dönün. İlk günlerde 3 boyutlu şekli tam canlandıramasanız bile niyetiniz, parmak mudranız ve kalp sevginiz yeterlidir. Araç kullanırken veya tok karnına uygulamayın.
                </Text>
              </View>
            </View>
          )}
        </View>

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

        {/* Canlı Aşama, Nefes Tekniği ve Mudra Kutusu */}
        <BlurView intensity={25} tint="dark" style={styles.guideBox}>
          <Ionicons name="cube-outline" size={20} color="#22D3EE" style={{ marginTop: 2 }} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.liveStepTitle}>{currentMeta.title}</Text>
            <View
              style={[
                styles.breathBadge,
                isBlowBreath && styles.breathBadgeBlow,
              ]}
            >
              <Text
                style={[
                  styles.breathBadgeText,
                  isBlowBreath && { color: '#FEF08A' },
                ]}
              >
                {currentMeta.breathMode}
              </Text>
            </View>
            <Text style={styles.guideText}>{currentMeta.desc}</Text>
            <Text style={styles.mudraLine}>✋ {currentMeta.mudra}</Text>
          </View>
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
              {breathNum >= 17
                ? '9/10 Işık Hızı'
                : breathNum === 16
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
              ? 'Burundan Nefes Al (7 sn) • Işık Tüpten Merkeze Akıyor'
              : isBlowBreath
              ? 'Dudakları Büzerek Üfle (7 sn) • Dönüş Ateşleniyor!'
              : 'Burundan Nefes Ver (7 sn) • Yıldız Tetrahedron Işıkla Doluyor'}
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

              <Circle
                cx={SVG_CX}
                cy={breathNum >= 14 ? 133 : 146}
                r={isInhale ? 11 + progress * 7 : 18 - progress * 7}
                fill="#FEF08A"
                opacity={0.92}
              />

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
            {[1, 3, 5, 7, 14, 15, 16, 17, 18].map((b) => (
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
  accordionWrap: {
    backgroundColor: 'rgba(12,16,24,0.9)',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(251,191,36,0.38)',
    marginBottom: 12,
    overflow: 'hidden',
  },
  accordionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 13,
  },
  accordionIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(251,191,36,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(251,191,36,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  accordionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  accordionTitle: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
  accordionBadge: {
    backgroundColor: 'rgba(251,191,36,0.2)',
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: 'rgba(251,191,36,0.35)',
  },
  accordionBadgeText: {
    color: '#FEF08A',
    fontSize: 9.5,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  accordionSub: {
    color: 'rgba(207,250,254,0.68)',
    fontSize: 11,
    marginTop: 2,
  },
  accordionBody: {
    paddingHorizontal: 13,
    paddingBottom: 14,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
    gap: 10,
  },
  guideSection: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
    padding: 11,
  },
  guideSecTitle: {
    color: '#67E8F9',
    fontSize: 12.5,
    fontWeight: '800',
    marginBottom: 5,
  },
  guideSecText: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 11.8,
    lineHeight: 17.5,
  },
  boldWhite: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  boldCyan: {
    color: '#67E8F9',
    fontWeight: '800',
  },
  warningBox: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: 'rgba(251,191,36,0.11)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(251,191,36,0.32)',
    padding: 10,
  },
  warningText: {
    flex: 1,
    color: 'rgba(254,240,138,0.9)',
    fontSize: 11.3,
    lineHeight: 16.5,
  },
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
  liveStepTitle: {
    color: '#67E8F9',
    fontSize: 12.5,
    fontWeight: '800',
  },
  breathBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(34,211,238,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(34,211,238,0.4)',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
  },
  breathBadgeBlow: {
    backgroundColor: 'rgba(245,158,11,0.24)',
    borderColor: '#FBBF24',
  },
  breathBadgeText: {
    color: '#A5F3FC',
    fontSize: 10.5,
    fontWeight: '800',
  },
  guideText: { color: '#CFFAFE', fontSize: 11.8, lineHeight: 17 },
  mudraLine: { color: '#FDE047', fontSize: 11.3, fontWeight: '700', marginTop: 1 },
  labCard: {
    backgroundColor: 'rgba(10,12,18,0.86)',
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(34,211,238,0.3)',
    padding: 18,
    alignItems: 'center',
  },
  topStatsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'space-between', width: '100%', marginBottom: 12 },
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
