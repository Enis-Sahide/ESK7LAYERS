import SacredBackground from '@/components/SacredBackground';
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import { COLORS } from '@/src/theme';

type SilvaStage = 'DESCENT' | 'BLUE_LASER' | 'WHITE_FRAME' | 'SEALED';

const THETA_HTML = `<!DOCTYPE html><html><head><script>
let ctx=null,osc=null,lfo=null;
function startTheta(){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;stopTheta();ctx=new C();osc=ctx.createOscillator();lfo=ctx.createOscillator();const lg=ctx.createGain();const m=ctx.createGain();osc.type='sine';osc.frequency.value=216;lfo.type='sine';lfo.frequency.value=6;lg.gain.value=0.06;m.gain.value=0.1;lfo.connect(lg);lg.connect(m.gain);osc.connect(m);m.connect(ctx.destination);osc.start();lfo.start();}catch(e){}}
function stopTheta(){try{if(osc)osc.stop();if(lfo)lfo.stop();if(ctx)ctx.close();}catch(e){}ctx=null;osc=null;lfo=null;}
</script></head><body></body></html>`;

export default function MobileSilvaThetaScreen() {
  const router = useRouter();
  const webviewRef = useRef<WebView>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const [stage, setStage] = useState<SilvaStage>('DESCENT');
  const [descentNum, setDescentNum] = useState(3);
  const [isDescending, setIsDescending] = useState(false);
  const [thetaToneActive, setThetaToneActive] = useState(false);

  const [shadowInput, setShadowInput] = useState('');
  const [isErasing, setIsErasing] = useState(false);
  const [eraseProgress, setEraseProgress] = useState(0);
  const [newRealityInput, setNewRealityInput] = useState('');

  useEffect(() => {
    return () => {
      webviewRef.current?.injectJavaScript('stopTheta();true;');
    };
  }, []);

  const toggleTheta = () => {
    if (thetaToneActive) {
      webviewRef.current?.injectJavaScript('stopTheta();true;');
      setThetaToneActive(false);
    } else {
      webviewRef.current?.injectJavaScript('startTheta();true;');
      setThetaToneActive(true);
    }
  };

  const startDescent = () => {
    setIsDescending(true);
    setDescentNum(3);
    let cur = 3;
    const iv = setInterval(() => {
      cur -= 1;
      if (cur >= 1) {
        setDescentNum(cur);
      } else {
        clearInterval(iv);
        setIsDescending(false);
        setStage('BLUE_LASER');
      }
    }, 2600);
  };

  const triggerErase = () => {
    if (!shadowInput.trim() || isErasing) return;
    setIsErasing(true);
    setEraseProgress(0);
    const start = Date.now();
    const dur = 2400;
    const step = () => {
      const p = Math.min(1, (Date.now() - start) / dur);
      setEraseProgress(p);
      if (p < 1) {
        requestAnimationFrame(step);
      } else {
        setIsErasing(false);
        setShadowInput('');
        setStage('WHITE_FRAME');
      }
    };
    requestAnimationFrame(step);
  };

  return (
    <SacredBackground>
      <WebView
        ref={webviewRef}
        source={{ html: THETA_HTML }}
        style={{ width: 0, height: 0, opacity: 0 }}
        originWhitelist={['*']}
        javaScriptEnabled
        mediaPlaybackRequiresUserAction={false}
      />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Silva Teta Ekranı</Text>
        <TouchableOpacity onPress={toggleTheta} style={styles.iconBtn}>
          <Ionicons name={thetaToneActive ? 'volume-high' : 'volume-mute'} size={22} color="#34D399" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.accordionWrap}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => setGuideOpen((o) => !o)}
            style={styles.accordionHeader}
          >
            <View style={styles.accordionIconBox}>
              <Ionicons name="book-outline" size={18} color="#6EE7B7" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.accordionTitle}>
                Hiç Bilmeyenler İçin Silva Teta Rehberi ({guideOpen ? 'Kapat' : 'Tıkla & Oku'})
              </Text>
              <Text style={styles.accordionSub}>
                20° göz açısı sırrı, 3 Parmak Çapası ve Koyu → Beyaz Çerçeve kodlaması
              </Text>
            </View>
            <Ionicons name={guideOpen ? 'chevron-up' : 'chevron-down'} size={20} color="#6EE7B7" />
          </TouchableOpacity>

          {guideOpen && (
            <View style={styles.accordionBody}>
              <Text style={styles.accordionText}>
                <Text style={{ color: '#6EE7B7', fontWeight: '800' }}>1. Nedir? </Text>
                José Silva protokolüyle beyni stresli Beta dalgasından bilinçaltı kodlamaya açık Alfa/Teta (4–12 Hz) frekansına indirip eski blokajı silme ve yeni gerçekliği mühürleme tekniğidir.{'\n\n'}
                <Text style={{ color: '#67E8F9', fontWeight: '800' }}>2. İki Fiziksel Anahtar:{'\n'}</Text>
                • <Text style={{ color: '#FFF', fontWeight: '700' }}>20° Yukarı Bakış:</Text> Gözler kapalıyken göz kürelerinizi hafifçe kaş ortasına (20° yukarı) yönlendirin.{'\n'}
                • <Text style={{ color: '#FFF', fontWeight: '700' }}>3 Parmak Çapası:</Text> Başparmak, işaret ve orta parmak uçlarınızı birleştirin.{'\n\n'}
                <Text style={{ color: '#A7F3D0', fontWeight: '800' }}>3. Adım Adım Akış:{'\n'}</Text>
                • <Text style={{ color: '#FFF', fontWeight: '700' }}>3-2-1 İniş:</Text> Her sayıda derin burun nefesiyle 3&apos;te bedeni, 2&apos;de duyguları, 1&apos;de zihni gevşetin.{'\n'}
                • <Text style={{ color: '#FFF', fontWeight: '700' }}>Koyu Çerçeve & Mavi Lazer:</Text> Silmek istediğiniz kalıbı yazıp mavi ışık lazeriyle çözündürün.{'\n'}
                • <Text style={{ color: '#FFF', fontWeight: '700' }}>Sol Beyaz Çerçeve:</Text> Zihin ekranında sola kaydırıp yeni sağlıklı gerçekliği şimdiki zamanda gerçekleşmiş gibi yazarak mühürleyin.
              </Text>
            </View>
          )}
        </View>

        <View style={styles.stepBar}>
          {[
            { k: 'DESCENT', t: '1. 3-2-1 İniş' },
            { k: 'BLUE_LASER', t: '2. Mavi Lazer' },
            { k: 'WHITE_FRAME', t: '3. Beyaz Mühür' },
          ].map((s, idx) => {
            const active = stage === s.k || (stage === 'SEALED' && idx === 2);
            return (
              <View key={s.k} style={[styles.stepPill, active && styles.stepPillActive]}>
                <Text style={[styles.stepText, active && styles.stepTextActive]}>{s.t}</Text>
              </View>
            );
          })}
        </View>

        <View style={styles.labCard}>
          {stage === 'DESCENT' && (
            <View style={{ alignItems: 'center' }}>
              <View style={styles.descentCircle}>
                <Text style={styles.descentNum}>{descentNum}</Text>
              </View>
              <Text style={styles.stageTitle}>
                {isDescending
                  ? descentNum === 3
                    ? '3 • Bedensel Gevşeme: Omuzları ve çeneyi bırakın...'
                    : descentNum === 2
                    ? '2 • Duygusal Dinginlik: Zihin dalgaları yavaşlıyor...'
                    : '1 • Teta Merkezdesiniz: Gözleri 20° yukarı odaklayın'
                  : '3-2-1 Alfa / Teta İnişi'}
              </Text>
              <Text style={styles.stageSub}>
                Başparmak, işaret ve orta parmak uçlarınızı birleştirin (3 Parmak Çapası). Sağ üstten 6 Hz Teta tonunu açabilir ve inişi başlatabilirsiniz.
              </Text>
              <TouchableOpacity
                disabled={isDescending}
                onPress={startDescent}
                style={[styles.primaryBtn, isDescending && { opacity: 0.5 }]}
              >
                <Text style={styles.primaryBtnText}>
                  {isDescending ? 'Teta Frekansına İniliyor...' : '3-2-1 İnişini Başlat'}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {stage === 'BLUE_LASER' && (
            <View style={{ width: '100%' }}>
              <Text style={styles.frameLabelCyan}>KOYU ÇERÇEVE • SİLİNECEK GÖLGE KALIP</Text>
              <View style={styles.darkFrame}>
                <TextInput
                  multiline
                  editable={!isErasing}
                  value={shadowInput}
                  onChangeText={setShadowInput}
                  placeholder="Dönüştürmek ve hücresel hafızadan silmek istediğiniz durumu yazın..."
                  placeholderTextColor="rgba(255,255,255,0.32)"
                  style={[styles.textArea, isErasing && { opacity: Math.max(0.05, 1 - eraseProgress) }]}
                />
                {isErasing && (
                  <View style={[styles.laserBeam, { left: `${eraseProgress * 98}%` }]} />
                )}
              </View>
              <TouchableOpacity
                disabled={!shadowInput.trim() || isErasing}
                onPress={triggerErase}
                style={[styles.laserBtn, (!shadowInput.trim() || isErasing) && { opacity: 0.45 }]}
              >
                <Ionicons name="flash" size={18} color="#000" />
                <Text style={styles.primaryBtnText}>
                  {isErasing ? 'Mavi Lazer Çözündürüyor...' : 'Mavi Zihinsel Lazerle Sil'}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {stage === 'WHITE_FRAME' && (
            <View style={{ width: '100%' }}>
              <Text style={styles.frameLabelWhite}>BEYAZ ÇERÇEVE • YENİ GERÇEKLİK MÜHRÜ</Text>
              <View style={styles.whiteFrame}>
                <TextInput
                  multiline
                  value={newRealityInput}
                  onChangeText={setNewRealityInput}
                  placeholder="Şimdi ve burada gerçekleşmiş haliyle yeni sağlıklı ve yüksek frekanslı gerçekliğinizi yazın..."
                  placeholderTextColor="rgba(255,255,255,0.35)"
                  style={styles.textArea}
                />
              </View>
              <TouchableOpacity
                disabled={!newRealityInput.trim()}
                onPress={() => setStage('SEALED')}
                style={[styles.primaryBtn, !newRealityInput.trim() && { opacity: 0.45 }]}
              >
                <Text style={styles.primaryBtnText}>3 Parmak Çapasıyla Mühürle</Text>
              </TouchableOpacity>
            </View>
          )}

          {stage === 'SEALED' && (
            <View style={{ alignItems: 'center' }}>
              <Ionicons name="checkmark-circle" size={58} color="#34D399" style={{ marginBottom: 10 }} />
              <Text style={styles.stageTitle}>Teta Programı Mühürlendi</Text>
              <View style={[styles.whiteFrame, { marginVertical: 14, width: '100%' }]}>
                <Text style={{ color: '#D1FAE5', fontSize: 14, fontStyle: 'italic', lineHeight: 21 }}>
                  &ldquo;{newRealityInput}&rdquo;
                </Text>
              </View>
              <Text style={styles.stageSub}>
                1’den 5’e kadar sayarak gözlerinizi tazelenmiş ve tam dengede açabilirsiniz.
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setNewRealityInput('');
                  setStage('DESCENT');
                }}
                style={styles.secondaryBtn}
              >
                <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 12.5 }}>Yeni Çalışma Başlat</Text>
              </TouchableOpacity>
            </View>
          )}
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
    borderBottomColor: 'rgba(52,211,153,0.25)',
  },
  iconBtn: { padding: 8, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.06)' },
  headerTitle: { fontSize: 19, fontWeight: '800', color: '#6EE7B7' },
  scroll: { padding: 18, paddingBottom: 60 },
  accordionWrap: {
    backgroundColor: 'rgba(8,18,15,0.92)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(52,211,153,0.38)',
    marginBottom: 14,
    overflow: 'hidden',
  },
  accordionHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 13 },
  accordionIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(16,185,129,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  accordionTitle: { color: '#FFF', fontSize: 13, fontWeight: '800' },
  accordionSub: { color: 'rgba(167,243,208,0.72)', fontSize: 11, marginTop: 2 },
  accordionBody: { padding: 13, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)' },
  accordionText: { color: 'rgba(255,255,255,0.85)', fontSize: 12, lineHeight: 18 },
  stepBar: { flexDirection: 'row', gap: 6, marginBottom: 16 },
  stepPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
  },
  stepPillActive: { backgroundColor: 'rgba(16,185,129,0.22)', borderColor: '#34D399' },
  stepText: { color: '#9CA3AF', fontSize: 10.5, fontWeight: '700' },
  stepTextActive: { color: '#A7F3D0', fontWeight: '900' },
  labCard: {
    backgroundColor: 'rgba(10,12,16,0.88)',
    borderRadius: 26,
    borderWidth: 1,
    borderColor: 'rgba(52,211,153,0.3)',
    padding: 22,
    minHeight: 370,
    justifyContent: 'center',
  },
  descentCircle: {
    width: 124,
    height: 124,
    borderRadius: 62,
    backgroundColor: 'rgba(16,185,129,0.12)',
    borderWidth: 2,
    borderColor: '#34D399',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  descentNum: { fontSize: 52, fontWeight: '900', color: '#6EE7B7' },
  stageTitle: { color: '#FFF', fontSize: 17, fontWeight: '800', textAlign: 'center', marginBottom: 8 },
  stageSub: { color: '#9CA3AF', fontSize: 12.5, lineHeight: 19, textAlign: 'center', marginBottom: 18 },
  primaryBtn: {
    backgroundColor: '#10B981',
    paddingVertical: 14,
    paddingHorizontal: 22,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  laserBtn: {
    backgroundColor: '#22D3EE',
    paddingVertical: 14,
    paddingHorizontal: 22,
    borderRadius: 16,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },
  primaryBtnText: { color: '#000', fontWeight: '900', fontSize: 13.5 },
  secondaryBtn: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingVertical: 11,
    paddingHorizontal: 20,
    borderRadius: 14,
  },
  frameLabelCyan: { color: '#67E8F9', fontSize: 10.5, fontWeight: '800', marginBottom: 8, textAlign: 'center' },
  frameLabelWhite: { color: '#FFF', fontSize: 10.5, fontWeight: '800', marginBottom: 8, textAlign: 'center' },
  darkFrame: {
    borderWidth: 2,
    borderColor: '#475569',
    backgroundColor: '#020617',
    borderRadius: 18,
    padding: 14,
    minHeight: 120,
    overflow: 'hidden',
    position: 'relative',
  },
  whiteFrame: {
    borderWidth: 2,
    borderColor: '#FFFFFF',
    backgroundColor: 'rgba(6,78,59,0.28)',
    borderRadius: 18,
    padding: 14,
    minHeight: 120,
  },
  textArea: { color: '#FFF', fontSize: 14, minHeight: 92, textAlignVertical: 'top' },
  laserBeam: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 6,
    backgroundColor: '#22D3EE',
  },
});
