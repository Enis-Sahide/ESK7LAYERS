import SacredBackground from '@/components/SacredBackground';
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import Svg, { Circle, Path, Line, Ellipse } from 'react-native-svg';
import { WebView } from 'react-native-webview';
import { COLORS } from '@/src/theme';

type OrganPhase = 'IDLE' | 'INHALE' | 'SOUND_OUT' | 'SMILE_SEAL';

interface HealingOrgan {
  id: string;
  organ: string;
  taoName: string;
  phonetic: string;
  element: string;
  hz: number;
  color: string;
  toxinEmotion: string;
  virtueEmotion: string;
  postureTip: string;
}

const HEALING_ORGANS: HealingOrgan[] = [
  {
    id: 'lung',
    organ: 'Akciğerler',
    taoName: 'SI (Metal)',
    phonetic: 'Ssssssss...',
    element: 'Metal • Beyaz Kristal Işık',
    hz: 220,
    color: '#E2E8F0',
    toxinEmotion: 'Hüzün & Keder',
    virtueEmotion: 'Cesaret & Ferahlık',
    postureTip: 'Dişlerinizi hafif birleştirin; avuçları göğüs önünden açarak uzun fısıltılı "Ssssss..." sesiyle keder dumanını boşaltın.',
  },
  {
    id: 'kidney',
    organ: 'Böbrekler',
    taoName: 'CHUI (Su)',
    phonetic: 'Çuuuuuuu...',
    element: 'Su • Safir Mavi Işık',
    hz: 319.9,
    color: '#38BDF8',
    toxinEmotion: 'Korku & Güvensizlik',
    virtueEmotion: 'Sükûnet & Bilgelik',
    postureTip: 'Ellerinizi bel arkasında böbreklerin üzerine koyun; dudakları mum üfler gibi yuvarlayıp "Çuuuuu..." fısıltısı verin.',
  },
  {
    id: 'liver',
    organ: 'Karaciğer',
    taoName: 'XU (Ağaç)',
    phonetic: 'Şşşşşşşş...',
    element: 'Ağaç • Zümrüt Yeşili Işık',
    hz: 317.8,
    color: '#34D399',
    toxinEmotion: 'Öfke & Tahammülsüzlük',
    virtueEmotion: 'Şefkat & Nezaket',
    postureTip: 'Ellerinizi sağ kaburga altına koyun, gözleri canlı açarak "Şşşşşş..." fısıltısıyla karaciğer hararetini bırakın.',
  },
  {
    id: 'heart',
    organ: 'Kalp',
    taoName: 'KE (Ateş)',
    phonetic: 'Haaaaaaa...',
    element: 'Ateş • Yakut Kırmızı Işık',
    hz: 639,
    color: '#FB7185',
    toxinEmotion: 'Sabırsızlık & Acelecilik',
    virtueEmotion: 'Sevgi & Neşe',
    postureTip: 'Ellerinizi kalp üzerine yerleştirin; ağzı hafif aralayarak yumuşak fısıltılı "Haaaaa..." sesiyle fazla ateşi tahliye edin.',
  },
  {
    id: 'spleen',
    organ: 'Mide & Dalak',
    taoName: 'HU (Toprak)',
    phonetic: 'Huuuuuuu...',
    element: 'Toprak • Altın Sarısı Işık',
    hz: 117.3,
    color: '#FACC15',
    toxinEmotion: 'Endişe & Kuruntu',
    virtueEmotion: 'Güven & Topraklanma',
    postureTip: 'Parmak uçlarınızı sol kaburga ve mide üstüne koyun; gırtlaktan derin fısıltılı "Huuuuu..." sesi çıkarın.',
  },
  {
    id: 'triple',
    organ: 'Üçlü Isıtıcı',
    taoName: 'XI (Termal Denge)',
    phonetic: 'Hiiiiiii...',
    element: 'Eter • Eflatun-İndigo Işık',
    hz: 315.8,
    color: '#A78BFA',
    toxinEmotion: 'Uykusuzluk & Yorgunluk',
    virtueEmotion: 'Tam Beden Uyumu',
    postureTip: 'Ellerinizi baş hizasından göbek altına indirirken "Hiiiii..." fısıltısıyla tüm sinir sistemini dengeleyin.',
  },
];

const AUDIO_HTML = `<!DOCTYPE html><html><head><script>
let ctx=null,osc=null,gain=null;
function startFreq(hz){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;stopFreq();ctx=new C();osc=ctx.createOscillator();gain=ctx.createGain();osc.type='sine';osc.frequency.value=hz;gain.gain.value=0.07;osc.connect(gain);gain.connect(ctx.destination);osc.start();}catch(e){}}
function setGain(v){try{if(gain&&ctx)gain.gain.setTargetAtTime(v,ctx.currentTime,0.15);}catch(e){}}
function stopFreq(){try{if(osc)osc.stop();if(ctx)ctx.close();}catch(e){}ctx=null;osc=null;gain=null;}
</script></head><body></body></html>`;

export default function MobileSixHealingSoundsScreen() {
  const router = useRouter();
  const webviewRef = useRef<WebView>(null);
  const [selected, setSelected] = useState<HealingOrgan>(HEALING_ORGANS[0]);
  const [guideOpen, setGuideOpen] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [phase, setPhase] = useState<OrganPhase>('IDLE');
  const [progress, setProgress] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [cycles, setCycles] = useState(0);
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
      setPhase('IDLE');
      setProgress(0);
      setTimeLeft(0);
      return;
    }

    const INHALE_MS = 5000;
    const SOUND_MS = 8000;
    const SMILE_MS = 4000;

    let currentPhase: OrganPhase = 'INHALE';
    let start = Date.now();
    let dur = INHALE_MS;
    let rafId = 0;

    setPhase('INHALE');

    const tick = () => {
      if (!activeRef.current) return;
      const now = Date.now();
      const elapsed = now - start;
      const p = Math.min(1, elapsed / dur);

      if (elapsed >= dur) {
        start = now;
        if (currentPhase === 'INHALE') {
          currentPhase = 'SOUND_OUT';
          dur = SOUND_MS;
          setPhase('SOUND_OUT');
          webviewRef.current?.injectJavaScript('setGain(0.14);true;');
        } else if (currentPhase === 'SOUND_OUT') {
          currentPhase = 'SMILE_SEAL';
          dur = SMILE_MS;
          setPhase('SMILE_SEAL');
          webviewRef.current?.injectJavaScript('setGain(0.08);true;');
        } else {
          currentPhase = 'INHALE';
          dur = INHALE_MS;
          setPhase('INHALE');
          setCycles((c) => c + 1);
          webviewRef.current?.injectJavaScript('setGain(0.05);true;');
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
  }, [isActive, selected.id]);

  const phaseTitle = (() => {
    switch (phase) {
      case 'IDLE':
        return `${selected.organ} Arınmasını Başlatın (${selected.hz} Hz)`;
      case 'INHALE':
        return `1. Burundan Al (5 sn) • ${selected.organ} Işıkla Doluyor`;
      case 'SOUND_OUT':
        return `2. Fısıltıyla Ver (8 sn): "${selected.phonetic}" • ${selected.toxinEmotion} Atılıyor`;
      case 'SMILE_SEAL':
        return `3. İçsel Gülümseme (4 sn) • ${selected.virtueEmotion} Parlıyor`;
    }
  })();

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
        <Text style={styles.headerTitle}>6 Şifalı Organ Sesi</Text>
        <TouchableOpacity onPress={() => setSoundEnabled((s) => !s)} style={styles.iconBtn}>
          <Ionicons name={soundEnabled ? 'volume-high' : 'volume-mute'} size={22} color="#5EEAD4" />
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
              <Ionicons name="book-outline" size={18} color="#5EEAD4" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.accordionTitle}>
                6 Şifalı Organ Sesi Uygulama Protokolü ({guideOpen ? 'Kapat' : 'Tıkla & Oku'})
              </Text>
              <Text style={styles.accordionSub}>
                Taoist Liu Zi Jue fısıltı sırrı, 5 Element sırası ve İçsel Gülümseme
              </Text>
            </View>
            <Ionicons name={guideOpen ? 'chevron-up' : 'chevron-down'} size={20} color="#5EEAD4" />
          </TouchableOpacity>

          {guideOpen && (
            <View style={styles.accordionBody}>
              <Text style={styles.accordionText}>
                <Text style={{ color: '#5EEAD4', fontWeight: '800' }}>1. Nedir? </Text>
                Taoist tıbbi Qigong (Liu Zi Jue) öğretisinde organlarda biriken duygusal toksinleri (akciğerde keder, böbrekte korku, karaciğerde öfke, kalpte sabırsızlık, midede endişe) 6 özel fonetik nefesle boşaltan temel arınma pratiğidir.{'\n\n'}
                <Text style={{ color: '#FDE68A', fontWeight: '800' }}>2. Fısıltı Kuralı: </Text>
                Şifalı sesleri yüksek sesle bağırarak değil; yalnızca sizin duyacağınız uzun bir hava fısıltısı (sub-vokal titreşim) şeklinde çıkarın.{'\n\n'}
                <Text style={{ color: '#5EEAD4', fontWeight: '800' }}>3. 5-8-4 Döngüsü:{'\n'}</Text>
                • <Text style={{ color: '#FFF', fontWeight: '700' }}>5 sn Burundan Al:</Text> Organa kendi element rengindeki parlak ışığı çekin.{'\n'}
                • <Text style={{ color: '#FFF', fontWeight: '700' }}>8 sn Fısıltıyla Ver:</Text> İlgili sesle bulanık duygu dumanının dışarı atıldığını hayal edin.{'\n'}
                • <Text style={{ color: '#FFF', fontWeight: '700' }}>4 sn İçsel Gülümseme:</Text> Organınıza içtenlikle gülümseyip huzurla parladığını hissedin.
              </Text>
            </View>
          )}
        </View>

        <View style={styles.pillRow}>
          {HEALING_ORGANS.map((o) => (
            <TouchableOpacity
              key={o.id}
              onPress={() => {
                setSelected(o);
                setCycles(0);
              }}
              style={[styles.pill, selected.id === o.id && styles.pillActive]}
            >
              <Text style={[styles.pillText, selected.id === o.id && styles.pillTextActive]}>
                {o.organ}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <BlurView intensity={25} tint="dark" style={styles.guideBox}>
          <Ionicons name="leaf-outline" size={20} color="#2DD4BF" style={{ marginTop: 2 }} />
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={{ color: selected.color, fontWeight: '800', fontSize: 12.5 }}>
              {selected.organ} • {selected.taoName} ({selected.hz} Hz)
            </Text>
            <Text style={styles.guideText}>
              Arınan: <Text style={{ color: '#FDA4AF', fontWeight: '700' }}>{selected.toxinEmotion}</Text> → Uyanan:{' '}
              <Text style={{ color: '#6EE7B7', fontWeight: '700' }}>{selected.virtueEmotion}</Text>
            </Text>
            <Text style={[styles.guideText, { opacity: 0.85 }]}>{selected.postureTip}</Text>
          </View>
        </BlurView>

        <View style={styles.labCard}>
          <View style={styles.topStatsRow}>
            <Text style={styles.statPill}>Tekrar: {cycles} / 6</Text>
            <Text style={[styles.statPill, { color: selected.color }]}>{selected.element}</Text>
          </View>

          <Text style={styles.phaseTitle}>{phaseTitle}</Text>
          {isActive && (
            <View style={{ alignItems: 'center', marginTop: 8 }}>
              <Text style={[styles.counterText, { color: selected.color }]}>
                {phase === 'SOUND_OUT' ? `${selected.phonetic} (${timeLeft}s)` : `${timeLeft} sn`}
              </Text>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${progress * 100}%`, backgroundColor: selected.color }]} />
              </View>
            </View>
          )}

          <View style={{ marginVertical: 12, alignItems: 'center' }}>
            <Svg width={245} height={260} viewBox="0 0 260 275">
              <Circle cx="130" cy="36" r="19" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
              <Path
                d="M90 74 C104 62 156 62 170 74 L188 188 C192 214 176 246 130 246 C84 246 68 214 72 188 Z"
                fill="rgba(255,255,255,0.03)"
                stroke="rgba(255,255,255,0.2)"
                strokeWidth="1.6"
              />
              <Line
                x1="130"
                y1="58"
                x2="130"
                y2="236"
                stroke={selected.id === 'triple' ? '#A78BFA' : 'rgba(255,255,255,0.12)'}
                strokeWidth={selected.id === 'triple' ? '8' : '2'}
                strokeDasharray={selected.id === 'triple' ? undefined : '4,4'}
              />
              <Ellipse
                cx="106"
                cy="108"
                rx="19"
                ry="27"
                fill={selected.id === 'lung' ? 'rgba(226,232,240,0.42)' : 'rgba(255,255,255,0.06)'}
                stroke={selected.id === 'lung' ? '#FFFFFF' : 'rgba(255,255,255,0.2)'}
                strokeWidth={selected.id === 'lung' ? '2.4' : '1.1'}
              />
              <Ellipse
                cx="154"
                cy="108"
                rx="19"
                ry="27"
                fill={selected.id === 'lung' ? 'rgba(226,232,240,0.42)' : 'rgba(255,255,255,0.06)'}
                stroke={selected.id === 'lung' ? '#FFFFFF' : 'rgba(255,255,255,0.2)'}
                strokeWidth={selected.id === 'lung' ? '2.4' : '1.1'}
              />
              <Circle
                cx="134"
                cy="114"
                r={selected.id === 'heart' && phase !== 'IDLE' ? 16 : 13}
                fill={selected.id === 'heart' ? 'rgba(251,113,133,0.55)' : 'rgba(251,113,133,0.12)'}
                stroke={selected.id === 'heart' ? '#FDA4AF' : 'rgba(251,113,133,0.3)'}
                strokeWidth={selected.id === 'heart' ? '2.5' : '1.1'}
              />
              <Ellipse
                cx="105"
                cy="154"
                rx="22"
                ry="13"
                fill={selected.id === 'liver' ? 'rgba(52,211,153,0.5)' : 'rgba(52,211,153,0.1)'}
                stroke={selected.id === 'liver' ? '#6EE7B7' : 'rgba(52,211,153,0.28)'}
                strokeWidth={selected.id === 'liver' ? '2.5' : '1.1'}
              />
              <Ellipse
                cx="153"
                cy="156"
                rx="20"
                ry="13"
                fill={selected.id === 'spleen' ? 'rgba(250,204,21,0.5)' : 'rgba(250,204,21,0.1)'}
                stroke={selected.id === 'spleen' ? '#FEF08A' : 'rgba(250,204,21,0.28)'}
                strokeWidth={selected.id === 'spleen' ? '2.5' : '1.1'}
              />
              <Ellipse
                cx="108"
                cy="192"
                rx="11"
                ry="16"
                fill={selected.id === 'kidney' ? 'rgba(56,189,248,0.55)' : 'rgba(56,189,248,0.1)'}
                stroke={selected.id === 'kidney' ? '#7DD3FC' : 'rgba(56,189,248,0.28)'}
                strokeWidth={selected.id === 'kidney' ? '2.4' : '1.1'}
              />
              <Ellipse
                cx="152"
                cy="192"
                rx="11"
                ry="16"
                fill={selected.id === 'kidney' ? 'rgba(56,189,248,0.55)' : 'rgba(56,189,248,0.1)'}
                stroke={selected.id === 'kidney' ? '#7DD3FC' : 'rgba(56,189,248,0.28)'}
                strokeWidth={selected.id === 'kidney' ? '2.4' : '1.1'}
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
    borderBottomColor: 'rgba(45,212,191,0.25)',
  },
  iconBtn: { padding: 8, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.06)' },
  headerTitle: { fontSize: 18.5, fontWeight: '800', color: '#5EEAD4' },
  scroll: { padding: 18, paddingBottom: 60 },
  accordionWrap: {
    backgroundColor: 'rgba(8,18,18,0.92)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(45,212,191,0.4)',
    marginBottom: 14,
    overflow: 'hidden',
  },
  accordionHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 13 },
  accordionIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(45,212,191,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  accordionTitle: { color: '#FFF', fontSize: 13, fontWeight: '800' },
  accordionSub: { color: 'rgba(153,246,228,0.72)', fontSize: 11, marginTop: 2 },
  accordionBody: { padding: 13, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)' },
  accordionText: { color: 'rgba(255,255,255,0.85)', fontSize: 12, lineHeight: 18 },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, marginBottom: 14 },
  pill: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  pillActive: { backgroundColor: '#14B8A6', borderColor: '#5EEAD4' },
  pillText: { color: '#D1D5DB', fontSize: 11, fontWeight: '700' },
  pillTextActive: { color: '#000', fontWeight: '900' },
  guideBox: {
    flexDirection: 'row',
    gap: 10,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(45,212,191,0.32)',
    marginBottom: 16,
    overflow: 'hidden',
  },
  guideText: { color: '#CCFBF1', fontSize: 11.8, lineHeight: 17 },
  labCard: {
    backgroundColor: 'rgba(10,12,16,0.86)',
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(45,212,191,0.32)',
    padding: 20,
    alignItems: 'center',
  },
  topStatsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'space-between', width: '100%', marginBottom: 12 },
  statPill: {
    color: '#5EEAD4',
    fontSize: 11,
    fontWeight: '800',
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  phaseTitle: { color: '#FFF', fontSize: 15, fontWeight: '800', textAlign: 'center' },
  counterText: { fontSize: 24, fontWeight: '900', marginBottom: 6 },
  track: { width: 200, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.12)', overflow: 'hidden' },
  fill: { height: '100%' },
  controlsRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 6 },
  playBtn: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: '#2DD4BF',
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
