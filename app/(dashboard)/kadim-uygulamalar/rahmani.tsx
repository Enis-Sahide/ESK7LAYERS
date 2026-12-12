import SacredBackground from '@/components/SacredBackground';
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import Svg, { Circle, Path, Text as SvgText } from 'react-native-svg';
import { WebView } from 'react-native-webview';
import { COLORS } from '@/src/theme';

interface CymaticMode {
  id: string;
  dhikr: string;
  title: string;
  hz: number;
  petals: number;
  harmonic: number;
  color: string;
  desc: string;
}

const CYMATIC_MODES: CymaticMode[] = [
  {
    id: 'hu',
    dhikr: 'HÛ',
    title: 'Öz Merkez & Mutlak Birlik',
    hz: 432,
    petals: 6,
    harmonic: 3,
    color: '#D4AF37',
    desc: 'Göğüs kafesinden tepe çakraya yükselen uzun "Hû" fonetik rezonansı ile sinir sistemini doğa sabitine hizalayın.',
  },
  {
    id: 'hayy',
    dhikr: 'YÂ HAYY',
    title: '3. Katman (Solar Pleksus) • Hücresel Canlılık',
    hz: 528,
    petals: 8,
    harmonic: 4,
    color: '#FACC15',
    desc: 'Solar Pleksus merkezini ve hücre içi su moleküllerini sekizgen altın-sarı yaşam geometrisinde titreştirerek öz yaşam enerjisini tazeleyin.',
  },
  {
    id: 'nur',
    dhikr: 'YÂ NÛR',
    title: '4. Katman (Kalp Çakrası) • Gönül Aydınlanması',
    hz: 639,
    petals: 9,
    harmonic: 5,
    color: '#34D399',
    desc: 'Kalp çakrasından tüm auraya yayılan dokuz yapraklı zümrüt yeşili şifa ve ışık mandalası rezonansı.',
  },
  {
    id: 'hakk',
    dhikr: 'YÂ HAKK',
    title: '5. Katman (Boğaz Çakrası) • Saf Hakikat & İrade',
    hz: 741,
    petals: 12,
    harmonic: 6,
    color: '#38BDF8',
    desc: 'Boğaz çakrasındaki ifade tıkanıklıklarını ve yanılsama perdelerini arındıran on iki köşeli gök mavisi ses geometrisi.',
  },
  {
    id: 'kuddus',
    dhikr: 'YÂ KUDDÛS',
    title: '6. Katman (Üçüncü Göz) • Saf Frekans & Arınma',
    hz: 852,
    petals: 16,
    harmonic: 8,
    color: '#A78BFA',
    desc: 'Üçüncü göz merkezini açan ve ağır duygusal tortuları hücresel hafızadan temizleyen on altı yapraklı indigo-mor rezonans.',
  },
];

const AUDIO_HTML = `<!DOCTYPE html><html><head><script>
let ctx=null,osc=null,gain=null;
function startFreq(hz){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;stopFreq();ctx=new C();osc=ctx.createOscillator();gain=ctx.createGain();osc.type='sine';osc.frequency.value=hz;gain.gain.value=0.1;osc.connect(gain);gain.connect(ctx.destination);osc.start();}catch(e){}}
function setGain(v){try{if(gain&&ctx)gain.gain.setTargetAtTime(v,ctx.currentTime,0.15);}catch(e){}}
function stopFreq(){try{if(osc)osc.stop();if(ctx)ctx.close();}catch(e){}ctx=null;osc=null;gain=null;}
</script></head><body></body></html>`;

export default function MobileCymaticDhikrScreen() {
  const router = useRouter();
  const webviewRef = useRef<WebView>(null);
  const [selected, setSelected] = useState<CymaticMode>(CYMATIC_MODES[0]);
  const [guideOpen, setGuideOpen] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [breathPhase, setBreathPhase] = useState<'INHALE' | 'HOLD' | 'CHANT'>('INHALE');
  const [phaseProgress, setPhaseProgress] = useState(0);
  const [wavePhase, setWavePhase] = useState(0);
  const [count, setCount] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const activeRef = useRef(isActive);

  useEffect(() => {
    activeRef.current = isActive;
  }, [isActive]);

  useEffect(() => {
    if (isActive && soundEnabled) {
      webviewRef.current?.injectJavaScript(`startFreq(${selected.hz});true;`);
    } else {
      webviewRef.current?.injectJavaScript('stopFreq();true;');
    }
    return () => {
      webviewRef.current?.injectJavaScript('stopFreq();true;');
    };
  }, [isActive, soundEnabled, selected.hz]);

  useEffect(() => {
    if (!isActive) {
      setPhaseProgress(0);
      return;
    }

    const IN_MS = 4000;
    const HOLD_MS = 4000;
    const CHANT_MS = 8000;

    let current: 'INHALE' | 'HOLD' | 'CHANT' = 'INHALE';
    let start = Date.now();
    let dur = IN_MS;
    let rafId = 0;

    setBreathPhase('INHALE');

    const tick = () => {
      if (!activeRef.current) return;
      const now = Date.now();
      const elapsed = now - start;
      setPhaseProgress(Math.min(1, elapsed / dur));
      setWavePhase((w) => w + (current === 'CHANT' ? 0.08 : 0.03));

      if (elapsed >= dur) {
        start = now;
        if (current === 'INHALE') {
          current = 'HOLD';
          dur = HOLD_MS;
          setBreathPhase('HOLD');
          webviewRef.current?.injectJavaScript('setGain(0.08);true;');
        } else if (current === 'HOLD') {
          current = 'CHANT';
          dur = CHANT_MS;
          setBreathPhase('CHANT');
          webviewRef.current?.injectJavaScript('setGain(0.16);true;');
        } else {
          current = 'INHALE';
          dur = IN_MS;
          setBreathPhase('INHALE');
          setCount((c) => c + 1);
          webviewRef.current?.injectJavaScript('setGain(0.05);true;');
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isActive]);

  const buildCymaticPath = (baseR: number, amp: number, phaseOffset = 0): string => {
    const pts: string[] = [];
    const steps = 140;
    for (let i = 0; i <= steps; i++) {
      const theta = (i / steps) * Math.PI * 2;
      const r =
        baseR +
        amp * Math.cos(selected.petals * theta + wavePhase + phaseOffset) +
        amp * 0.45 * Math.sin(selected.harmonic * theta - wavePhase);
      const x = 140 + r * Math.cos(theta);
      const y = 140 + r * Math.sin(theta);
      pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return `${pts.join(' ')} Z`;
  };

  const ampBoost = isActive && breathPhase === 'CHANT' ? 18 : isActive ? 10 : 6;

  return (
    <SacredBackground>
      <WebView
        ref={webviewRef}
        source={{ html: AUDIO_HTML }}
        style={{ width: 0, height: 0, opacity: 0 }}
        originWhitelist={['*']}
        javaScriptEnabled
        mediaPlaybackRequiresUserAction={false}
      />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Kimatik Zikir</Text>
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
                Hiç Bilmeyenler İçin Kimatik Zikir Rehberi ({guideOpen ? 'Kapat' : 'Tıkla & Oku'})
              </Text>
              <Text style={styles.accordionSub}>
                Kimatik su geometrisi, 4-4-8 Habs-i Dem kalp nefesi ve esma rezonansı
              </Text>
            </View>
            <Ionicons name={guideOpen ? 'chevron-up' : 'chevron-down'} size={20} color="#FDE68A" />
          </TouchableOpacity>

          {guideOpen && (
            <View style={styles.accordionBody}>
              <Text style={styles.accordionText}>
                <Text style={{ color: '#D4AF37', fontWeight: '800' }}>1. Kimatik Zikir Nedir? </Text>
                Kimatik (Cymatics) bilimi, saf ses frekanslarının suyu kusursuz geometrik mandalalara dönüştürdüğünü gösterir. Bedenimizin %70&apos;i sudur; Sufi nefesle esmaları göğüs kafesinde titreştirerek okumak hücresel sıvıyı uyumlu geometriye hizalar.{'\n\n'}
                <Text style={{ color: '#D4AF37', fontWeight: '800' }}>2. 4-4-8 Sufi Kalp Nefesi (Habs-i Dem):{'\n'}</Text>
                • <Text style={{ color: '#FDE68A', fontWeight: '700' }}>4 sn Burundan Al:</Text> Dik oturun, ışığın kalp merkezine (Letaif-i Kalb) dolduğunu hayal edin.{'\n'}
                • <Text style={{ color: '#FDE68A', fontWeight: '700' }}>4 sn Kalpte Tut:</Text> Boğazı sıkmadan nefesi kalpte tutup esmanın anlamına odaklanın.{'\n'}
                • <Text style={{ color: '#FDE68A', fontWeight: '700' }}>8 sn Titreştirerek Ver:</Text> Seçtiğiniz esmayı (Hûûû / Yâ Hayyy / Yâ Nûûr...) tok bir ses veya fısıltılı göğüs rezonansıyla 8 sn uzatarak okuyun.{'\n\n'}
                <Text style={{ color: '#FDE68A', fontWeight: '800' }}>3. Hangi İhtiyaç İçin Hangi Çakra Frekansı Seçilmeli?{'\n'}</Text>
                • <Text style={{ color: '#FDE68A', fontWeight: '700' }}>HÛ (432 Hz • Evrensel Öz):</Text> Zihni susturma, merkezlenme ve tevhid dinginliği.{'\n'}
                • <Text style={{ color: '#FDE047', fontWeight: '700' }}>YÂ HAYY (528 Hz • 3. Çakra Solar Pleksus):</Text> Yorgunluk giderme ve hücresel yaşam enerjisi.{'\n'}
                • <Text style={{ color: '#34D399', fontWeight: '700' }}>YÂ NÛR (639 Hz • 4. Çakra Kalp):</Text> Kalp ferahlığı, sevgi uyumu ve gönül aydınlanması.{'\n'}
                • <Text style={{ color: '#38BDF8', fontWeight: '700' }}>YÂ HAKK (741 Hz • 5. Çakra Boğaz):</Text> Kararsızlık ve yanılsamaları dağıtma, saf hakikat.{'\n'}
                • <Text style={{ color: '#A78BFA', fontWeight: '700' }}>YÂ KUDDÛS (852 Hz • 6. Çakra Üçüncü Göz):</Text> Ağır duygusal yüklerden arınma ve sezgi açıklığı.
              </Text>
            </View>
          )}
        </View>

        <View style={styles.pillRow}>
          {CYMATIC_MODES.map((m) => (
            <TouchableOpacity
              key={m.id}
              onPress={() => setSelected(m)}
              style={[styles.pill, selected.id === m.id && styles.pillActive]}
            >
              <Text style={[styles.pillText, selected.id === m.id && styles.pillTextActive]}>
                {m.dhikr} • {m.hz} Hz
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <BlurView intensity={25} tint="dark" style={styles.guideBox}>
          <Ionicons name="finger-print" size={20} color="#D4AF37" style={{ marginTop: 2 }} />
          <Text style={styles.guideText}>
            <Text style={{ color: '#FDE68A', fontWeight: '800' }}>{selected.dhikr} ({selected.title}): </Text>
            {selected.desc}
          </Text>
        </BlurView>

        <View style={styles.labCard}>
          <View style={styles.topStatsRow}>
            <Text style={styles.statPill}>Devir: {count} / 33</Text>
            <Text style={styles.statPill}>{selected.petals} Yapraklı Chladni</Text>
          </View>

          <Text style={styles.phaseTitle}>
            {!isActive
              ? `${selected.dhikr} (${selected.hz} Hz) Rezonansını Başlatın`
              : breathPhase === 'INHALE'
              ? '1. Derin Nefes Al (4 sn) • Işığı Kalbe Çekin'
              : breathPhase === 'HOLD'
              ? '2. Kalp Merkezinde Tut (4 sn) • Niyeti Sabitleyin'
              : `3. Sesli Titreştirerek Ver (8 sn) • "${selected.dhikr}..."`}
          </Text>
          {isActive && (
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${phaseProgress * 100}%`, backgroundColor: selected.color }]} />
            </View>
          )}

          <View style={{ marginVertical: 14, alignItems: 'center' }}>
            <Svg width={255} height={255} viewBox="0 0 280 280">
              <Circle cx="140" cy="140" r="118" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
              <Path
                d={buildCymaticPath(92, ampBoost, 0)}
                fill={`${selected.color}18`}
                stroke={selected.color}
                strokeWidth="2.2"
              />
              <Path
                d={buildCymaticPath(62, ampBoost * 0.7, Math.PI / 4)}
                fill="none"
                stroke={selected.color}
                strokeWidth="1.5"
                opacity={0.75}
              />
              <Path
                d={buildCymaticPath(34, ampBoost * 0.45, Math.PI / 2)}
                fill={`${selected.color}28`}
                stroke="#FFFFFF"
                strokeWidth="1.2"
              />
              <SvgText x="140" y="145" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontWeight="900">
                {selected.dhikr}
              </SvgText>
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
                setCount(0);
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
    borderBottomColor: 'rgba(212,175,55,0.25)',
  },
  iconBtn: { padding: 8, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.06)' },
  headerTitle: { fontSize: 19, fontWeight: '800', color: '#FDE68A' },
  scroll: { padding: 18, paddingBottom: 60 },
  accordionWrap: {
    backgroundColor: 'rgba(18,15,8,0.92)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.42)',
    marginBottom: 14,
    overflow: 'hidden',
  },
  accordionHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 13 },
  accordionIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(212,175,55,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  accordionTitle: { color: '#FFF', fontSize: 13, fontWeight: '800' },
  accordionSub: { color: 'rgba(253,230,138,0.72)', fontSize: 11, marginTop: 2 },
  accordionBody: { padding: 13, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)' },
  accordionText: { color: 'rgba(255,255,255,0.85)', fontSize: 12, lineHeight: 18 },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, marginBottom: 14 },
  pill: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  pillActive: { backgroundColor: '#D4AF37', borderColor: '#FDE68A' },
  pillText: { color: '#E5E7EB', fontSize: 11, fontWeight: '700' },
  pillTextActive: { color: '#000', fontWeight: '900' },
  guideBox: {
    flexDirection: 'row',
    gap: 10,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.32)',
    marginBottom: 16,
    overflow: 'hidden',
  },
  guideText: { flex: 1, color: '#FEF3C7', fontSize: 12, lineHeight: 18 },
  labCard: {
    backgroundColor: 'rgba(10,10,14,0.86)',
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.32)',
    padding: 20,
    alignItems: 'center',
  },
  topStatsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'space-between', width: '100%', marginBottom: 12 },
  statPill: {
    color: '#FDE68A',
    fontSize: 11,
    fontWeight: '800',
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  phaseTitle: { color: '#FFF', fontSize: 15.5, fontWeight: '800', textAlign: 'center', marginBottom: 10 },
  track: { width: 200, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.12)', overflow: 'hidden' },
  fill: { height: '100%' },
  controlsRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 4 },
  playBtn: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#D4AF37',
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
