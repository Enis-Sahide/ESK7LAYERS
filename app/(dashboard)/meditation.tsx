import SacredBackground from '@/components/SacredBackground';
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Animated,
  TextInput,
} from 'react-native';
import { useRouter, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, SIZES } from '@/src/theme';
import { WebView } from 'react-native-webview';
import Slider from '@react-native-community/slider';
import { useContent } from '@/src/core/content/useContent';

interface FreqItem {
  id: string;
  hz: number;
  name: string;
  desc: string;
  intent: string;
  color: string;
}

interface MeditationApiData {
  cosmic?: FreqItem[];
  chakra?: FreqItem[];
  organ?: FreqItem[];
  planetary?: FreqItem[];
}

type OctaveShift = -1 | 0 | 1;
type ToneMode = 'bowl' | 'pure';

function formatHz(val: number): string {
  if (Number.isInteger(val)) return String(val);
  return Number(val.toFixed(2)).toString();
}

function getHardwareAndVibrationGuidance(baseHz: number, octaveShift: OctaveShift) {
  if (baseHz <= 35) {
    const rightEar = formatHz(432 + baseHz);
    return {
      badge: '🎧 Stereo Kulaklık Zorunlu (Binaural)',
      badgeBg: 'rgba(16,185,129,0.16)',
      badgeBorder: 'rgba(52,211,153,0.45)',
      badgeColor: '#A7F3D0',
      shortNote: `Telefon hoparlörü ${formatHz(baseHz)} Hz tekil ses üretemez. Sağ-sol kulaklıkla dinleyin (Sol: 432 Hz • Sağ: ${rightEar} Hz → Beyinde gerçek ${formatHz(baseHz)} Hz fark dalgası).`,
      vibrationNote:
        'Derin Beyin Dalgası Alanı: Yalnızca oturarak veya uzanarak dinleyin; araç kullanırken dinlemeyin.',
    };
  }

  const effectiveHz = baseHz * Math.pow(2, octaveShift);

  if (effectiveHz < 195) {
    return {
      badge: '🎧 Kulaklık / Hoparlör veya +1 Oktav Önerilir',
      badgeBg: 'rgba(245,158,11,0.16)',
      badgeBorder: 'rgba(251,191,36,0.45)',
      badgeColor: '#FDE68A',
      shortNote: `${formatHz(effectiveHz)} Hz derin bas bandındadır; telefonun küçük hoparlörü zayıf iletebilir. Tam kalite için kulaklık takın veya üst panelden "+1 Oktav (×2)" seçin.`,
      vibrationNote:
        'Topraklama & Fiziksel Beden Bandı: Kaygı, stres, ağrı ve köklenme ihtiyacı olan her seviye için güvenlidir.',
    };
  }

  if (effectiveHz > 680) {
    return {
      badge: '🔊 Hoparlöre Uygun • Kısık Ses (%30) Önerilir',
      badgeBg: 'rgba(139,92,246,0.18)',
      badgeBorder: 'rgba(196,181,253,0.45)',
      badgeColor: '#DDD6FE',
      shortNote:
        'Telefon hoparlöründen %100 gerçek kalitede üretilir. Tiz frekans olduğu için kulağı yormamak adına orta-kısık seste (%25–40) dinleyin.',
      vibrationNote:
        'Üst Çakra & Epifiz Bandı Uyarısı: Uzun süreli yüksek ses baş basıncı yapabilir; bitişte 2 dk 432 Hz veya 174 Hz ile topraklanın.',
    };
  }

  return {
    badge: '🔊 Telefon Hoparlöründe %100 Gerçek Kalite',
    badgeBg: 'rgba(6,182,212,0.16)',
    badgeBorder: 'rgba(103,232,249,0.45)',
    badgeColor: '#A5F3FC',
    shortNote:
      'Telefonun dahili hoparlörü veya kulaklıkla kayıpsız, tam temel frekansında dinlenebilir (ses seviyesini %40–60 aralığında tutun).',
    vibrationNote:
      'Kalp, Duygu & Organ Denge Bandı: Hücresel su uyumu ve duygusal regülasyon için tüm seviyelerde güvenle uygulanabilir.',
  };
}

const DEFAULT_432_INFO: FreqItem = {
  id: 'cos_432',
  hz: 432,
  name: 'Doğal Evren Akordu (Pisagor)',
  desc: 'Güneş, Dünya presesyon döngüsü ve Schumann baz oktavıyla uyumlu doğal akort. Yapay 440 Hz gerginliğini çözerek kalp-beyin koheransı kurar.',
  intent: 'Zihnim, kalbim ve tüm hücrelerim evrenin doğal altın oranıyla ve ilahi matematiğiyle tam uyum içinde titreşiyor.',
  color: '#D4AF37',
};

const WEBVIEW_HTML = `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <script>
    let audioCtx = null;
    let activeOscs = [];
    let activeGains = [];
    let masterGain = null;

    function stopAudio() {
      if (masterGain && audioCtx) {
        try {
          masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
          masterGain.gain.setValueAtTime(masterGain.gain.value, audioCtx.currentTime);
          masterGain.gain.linearRampToValueAtTime(0.0001, audioCtx.currentTime + 0.06);
        } catch (e) {}
      }
      const oscsToStop = activeOscs.slice();
      const gainsToClean = activeGains.slice();
      activeOscs = [];
      activeGains = [];
      masterGain = null;
      setTimeout(function() {
        oscsToStop.forEach(function(o) {
          try { o.stop(); } catch (e) {}
          try { o.disconnect(); } catch (e) {}
        });
        gainsToClean.forEach(function(g) {
          try { g.disconnect(); } catch (e) {}
        });
      }, 65);
    }

    function startAudio(baseHz, oct, mode) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      if (!audioCtx) audioCtx = new AudioContextClass();
      if (audioCtx.state === 'suspended') audioCtx.resume();

      // Immediate cleanup of previous nodes
      activeOscs.forEach(function(o) {
        try { o.stop(); o.disconnect(); } catch (e) {}
      });
      activeGains.forEach(function(g) {
        try { g.disconnect(); } catch (e) {}
      });
      activeOscs = [];
      activeGains = [];

      const master = audioCtx.createGain();
      master.gain.setValueAtTime(0.0001, audioCtx.currentTime);
      master.connect(audioCtx.destination);
      masterGain = master;
      activeGains.push(master);

      if (baseHz <= 35) {
        // Stereo Binaural: Left 432 Hz, Right (432 + baseHz) Hz
        const merger = audioCtx.createChannelMerger(2);
        const leftOsc = audioCtx.createOscillator();
        const rightOsc = audioCtx.createOscillator();
        const leftGain = audioCtx.createGain();
        const rightGain = audioCtx.createGain();

        leftOsc.type = 'sine';
        rightOsc.type = 'sine';
        leftOsc.frequency.setValueAtTime(432, audioCtx.currentTime);
        rightOsc.frequency.setValueAtTime(432 + baseHz, audioCtx.currentTime);
        leftGain.gain.setValueAtTime(0.45, audioCtx.currentTime);
        rightGain.gain.setValueAtTime(0.45, audioCtx.currentTime);

        leftOsc.connect(leftGain);
        rightOsc.connect(rightGain);
        leftGain.connect(merger, 0, 0);
        rightGain.connect(merger, 0, 1);
        merger.connect(master);

        leftOsc.start();
        rightOsc.start();
        activeOscs.push(leftOsc, rightOsc);
        activeGains.push(leftGain, rightGain);

        master.gain.linearRampToValueAtTime(0.44, audioCtx.currentTime + 0.14);
      } else {
        const effHz = Math.min(4000, Math.max(20, baseHz * Math.pow(2, oct || 0)));
        const peakGain = effHz > 680 ? 0.30 : 0.45;

        const mainOsc = audioCtx.createOscillator();
        const mainGain = audioCtx.createGain();
        mainOsc.type = 'sine';
        mainOsc.frequency.setValueAtTime(effHz, audioCtx.currentTime);
        mainGain.gain.setValueAtTime(1.0, audioCtx.currentTime);
        mainOsc.connect(mainGain);
        mainGain.connect(master);
        mainOsc.start();
        activeOscs.push(mainOsc);
        activeGains.push(mainGain);

        if (mode === 'bowl') {
          if (effHz < 195) {
            const upperOsc = audioCtx.createOscillator();
            const upperGain = audioCtx.createGain();
            upperOsc.type = 'sine';
            upperOsc.frequency.setValueAtTime(effHz * 2, audioCtx.currentTime);
            upperGain.gain.setValueAtTime(0.24, audioCtx.currentTime);
            upperOsc.connect(upperGain);
            upperGain.connect(master);
            upperOsc.start();
            activeOscs.push(upperOsc);
            activeGains.push(upperGain);
          } else if (effHz > 680) {
            const subOsc = audioCtx.createOscillator();
            const subGain = audioCtx.createGain();
            subOsc.type = 'sine';
            subOsc.frequency.setValueAtTime(effHz * 0.5, audioCtx.currentTime);
            subGain.gain.setValueAtTime(0.22, audioCtx.currentTime);
            subOsc.connect(subGain);
            subGain.connect(master);
            subOsc.start();
            activeOscs.push(subOsc);
            activeGains.push(subGain);
          }

          const lfo = audioCtx.createOscillator();
          const lfoGain = audioCtx.createGain();
          lfo.type = 'sine';
          lfo.frequency.setValueAtTime(0.35, audioCtx.currentTime);
          lfoGain.gain.setValueAtTime(0.06, audioCtx.currentTime);
          lfo.connect(lfoGain);
          lfoGain.connect(master.gain);
          lfo.start();
          activeOscs.push(lfo);
          activeGains.push(lfoGain);
        }

        master.gain.linearRampToValueAtTime(peakGain, audioCtx.currentTime + 0.14);
      }
    }

    function handleMsg(event) {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'PLAY') {
          startAudio(data.freq, data.oct, data.mode);
        } else if (data.type === 'STOP') {
          stopAudio();
        }
      } catch (e) {}
    }

    document.addEventListener('message', handleMsg);
    window.addEventListener('message', handleMsg);
  </script>
</head>
<body style="background:transparent;"></body>
</html>
`;

export default function MeditationScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ hz?: string; autoPlay?: string }>();
  const webviewRef = useRef<WebView>(null);
  const [webViewReady, setWebViewReady] = useState(false);
  const autoPlayedRef = useRef(false);

  const { data: medData } = useContent<MeditationApiData>('/api/content/meditation?v=2');
  const COSMIC_FREQUENCIES = medData?.cosmic ?? [DEFAULT_432_INFO];
  const CHAKRA_FREQUENCIES = medData?.chakra ?? [];
  const ORGAN_FREQUENCIES = medData?.organ ?? [];
  const PLANETARY_FREQUENCIES = medData?.planetary ?? [];

  const allPresets = useMemo(
    () => [
      ...COSMIC_FREQUENCIES,
      ...CHAKRA_FREQUENCIES,
      ...ORGAN_FREQUENCIES,
      ...PLANETARY_FREQUENCIES,
    ],
    [COSMIC_FREQUENCIES, CHAKRA_FREQUENCIES, ORGAN_FREQUENCIES, PLANETARY_FREQUENCIES]
  );

  const [guideOpen, setGuideOpen] = useState(false);
  const [freqDetailOpen, setFreqDetailOpen] = useState(false);
  const [activeFreq, setActiveFreq] = useState<FreqItem | 'CUSTOM' | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [customHz, setCustomHz] = useState<number>(432);
  const [octaveShift, setOctaveShift] = useState<OctaveShift>(0);
  const [toneMode, setToneMode] = useState<ToneMode>('bowl');
  const [customTimerStr, setCustomTimerStr] = useState<string>('');

  const [selectedDuration, setSelectedDuration] = useState<number | null>(null);
  const [timeRemaining, setTimeRemaining] = useState<number>(0);
  const [animBar] = useState(new Animated.Value(1));

  const [showCosmic, setShowCosmic] = useState(true);
  const [showChakras, setShowChakras] = useState(true);
  const [showOrgans, setShowOrgans] = useState(false);
  const [showPlanetary, setShowPlanetary] = useState(false);

  const sendToWebView = useCallback((message: Record<string, unknown>) => {
    webviewRef.current?.postMessage(JSON.stringify(message));
  }, []);

  const stopSound = useCallback(() => {
    sendToWebView({ type: 'STOP' });
    setIsPlaying(false);
  }, [sendToWebView]);

  const playSound = useCallback(
    (hz: number, oct: OctaveShift, mode: ToneMode) => {
      sendToWebView({ type: 'PLAY', freq: hz, oct, mode });
      setIsPlaying(true);
    },
    [sendToWebView]
  );

  useFocusEffect(
    useCallback(() => {
      autoPlayedRef.current = false;
      return () => {
        stopSound();
      };
    }, [stopSound])
  );

  useEffect(() => {
    if (!webViewReady || autoPlayedRef.current || allPresets.length === 0) return;
    const targetHz = params?.hz ? parseFloat(String(params.hz)) : NaN;
    if (!isNaN(targetHz) && targetHz > 0) {
      autoPlayedRef.current = true;
      setCustomHz(targetHz);
      const matched = allPresets.find((f) => Math.abs(Number(f.hz) - targetHz) < 0.05);
      setActiveFreq(matched ?? 'CUSTOM');
      if (params?.autoPlay === '1' || params?.autoPlay === 'true') {
        setTimeout(() => {
          playSound(targetHz, 0, toneMode);
        }, 180);
      }
    }
  }, [webViewReady, params?.hz, params?.autoPlay, allPresets, playSound, toneMode]);

  useEffect(() => {
    if (isPlaying) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(animBar, { toValue: 1.5, duration: 500, useNativeDriver: true }),
          Animated.timing(animBar, { toValue: 1, duration: 500, useNativeDriver: true }),
        ])
      ).start();
    } else {
      animBar.stopAnimation();
    }
  }, [isPlaying, animBar]);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    if (isPlaying && selectedDuration !== null && timeRemaining > 0) {
      interval = setInterval(() => {
        setTimeRemaining((prev) => {
          if (prev <= 1) {
            stopSound();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isPlaying, selectedDuration, timeRemaining, stopSound]);

  const matchedPreset = useMemo(() => {
    if (activeFreq && activeFreq !== 'CUSTOM') return activeFreq;
    return (
      allPresets.find((f) => Math.abs(f.hz - customHz) < 0.05) ??
      (Math.abs(customHz - 432) < 0.05 ? DEFAULT_432_INFO : null)
    );
  }, [activeFreq, allPresets, customHz]);

  const currentGuidance = useMemo(
    () => getHardwareAndVibrationGuidance(customHz, octaveShift),
    [customHz, octaveShift]
  );

  const effectiveDisplayHz =
    customHz <= 35
      ? `Sol 432 Hz • Sağ ${formatHz(432 + customHz)} Hz`
      : `${formatHz(customHz * Math.pow(2, octaveShift))} Hz`;

  const toggleMainPlay = () => {
    if (isPlaying) {
      stopSound();
    } else {
      if (!activeFreq) setActiveFreq(matchedPreset ?? 'CUSTOM');
      if (selectedDuration !== null && timeRemaining <= 0) {
        setTimeRemaining(Math.round(selectedDuration * 60));
      }
      playSound(customHz, octaveShift, toneMode);
    }
  };

  const onCustomHzChange = (val: number) => {
    const rounded = Math.round(val);
    setCustomHz(rounded);
    setActiveFreq('CUSTOM');
    if (isPlaying) {
      playSound(rounded, octaveShift, toneMode);
    }
  };

  const adjustCustomHz = (amount: number) => {
    const base = Math.round(customHz * 100) / 100;
    const newHz = Math.max(1, Math.min(2000, Math.round((base + amount) * 100) / 100));
    setCustomHz(newHz);
    setActiveFreq('CUSTOM');
    if (isPlaying) {
      playSound(newHz, octaveShift, toneMode);
    }
  };

  const handleOctaveChange = (nextOct: OctaveShift) => {
    setOctaveShift(nextOct);
    if (isPlaying) {
      playSound(customHz, nextOct, toneMode);
    }
  };

  const handleToneModeChange = (nextMode: ToneMode) => {
    setToneMode(nextMode);
    if (isPlaying) {
      playSound(customHz, octaveShift, nextMode);
    }
  };

  const togglePresetPlay = (freq: FreqItem, autoFifteenMin = false) => {
    const isSameActive = activeFreq !== 'CUSTOM' && activeFreq?.id === freq.id && isPlaying;
    if (isSameActive) {
      stopSound();
      return;
    }

    setActiveFreq(freq);
    setCustomHz(freq.hz);
    const nextOct: OctaveShift = freq.hz <= 35 ? 0 : octaveShift;
    if (freq.hz <= 35 && octaveShift !== 0) setOctaveShift(0);

    if (autoFifteenMin) {
      setSelectedDuration(15);
      setTimeRemaining(15 * 60);
      setCustomTimerStr('');
    } else if (selectedDuration !== null && timeRemaining <= 0) {
      setTimeRemaining(Math.round(selectedDuration * 60));
    }

    playSound(freq.hz, nextOct, toneMode);
  };

  const handleDurationChange = (val: number | null) => {
    setSelectedDuration(val);
    if (val === null) {
      setTimeRemaining(0);
    } else {
      setTimeRemaining(Math.round(val * 60));
    }
  };

  const applyCustomTimer = () => {
    const str = customTimerStr.replace(',', '.').trim();
    if (!str) return;

    let totalSecs = 0;
    if (str.includes('.')) {
      const parts = str.split('.');
      const m = parseInt(parts[0]) || 0;
      const s = parseInt(parts[1]) || 0;
      totalSecs = m * 60 + s;
    } else {
      const m = parseInt(str) || 0;
      totalSecs = m * 60;
    }

    if (totalSecs > 0) {
      setSelectedDuration(totalSecs / 60);
      setTimeRemaining(totalSecs);
    }
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const renderFrequencyCard = (freq: FreqItem, autoFifteenMin = false) => {
    const isActive = activeFreq !== 'CUSTOM' && activeFreq?.id === freq.id;
    const cardGuidance = getHardwareAndVibrationGuidance(
      freq.hz,
      freq.hz <= 35 ? 0 : octaveShift
    );

    return (
      <TouchableOpacity
        key={freq.id}
        style={[
          styles.freqCard,
          isActive && { borderColor: freq.color, backgroundColor: 'rgba(255,255,255,0.08)' },
        ]}
        onPress={() => togglePresetPlay(freq, autoFifteenMin)}
        activeOpacity={0.82}
      >
        <LinearGradient
          colors={isActive ? [freq.color + '35', 'transparent'] : ['transparent', 'transparent']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
        />

        <View
          style={[
            styles.hzCircle,
            {
              borderColor: freq.color,
              backgroundColor: isActive ? freq.color + '22' : 'transparent',
            },
          ]}
        >
          {isActive && isPlaying ? (
            <Ionicons name="pause" size={22} color={freq.color} />
          ) : (
            <Ionicons name="play" size={22} color={freq.color} style={{ marginLeft: 3 }} />
          )}
        </View>

        <View style={styles.freqInfo}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', marginBottom: 4 }}>
            <Text style={[styles.hzText, { color: freq.color }]}>{formatHz(freq.hz)} Hz</Text>
            <Text style={styles.freqName}> — {freq.name}</Text>
          </View>

          <View
            style={[
              styles.hwBadge,
              {
                backgroundColor: cardGuidance.badgeBg,
                borderColor: cardGuidance.badgeBorder,
              },
            ]}
          >
            <Text style={[styles.hwBadgeText, { color: cardGuidance.badgeColor }]}>
              {cardGuidance.badge}
            </Text>
          </View>

          <Text style={styles.freqDesc}>{freq.desc}</Text>

          {isActive && (
            <>
              <View style={[styles.intentContainer, { borderColor: freq.color + '45' }]}>
                <Text style={[styles.intentTitle, { color: freq.color }]}>Odak Niyeti:</Text>
                <Text style={styles.intentText}>&ldquo;{freq.intent}&rdquo;</Text>
              </View>

              <View style={styles.guidanceBox}>
                <Text style={styles.guidanceLine}>
                  <Text style={{ color: '#FDE68A', fontWeight: '800' }}>Dinleme Kalitesi: </Text>
                  {cardGuidance.shortNote}
                </Text>
                <Text style={[styles.guidanceLine, { marginTop: 4 }]}>
                  <Text style={{ color: '#A5F3FC', fontWeight: '800' }}>Titreşim Notu: </Text>
                  {cardGuidance.vibrationNote}
                </Text>
              </View>
            </>
          )}
        </View>

        {isActive && isPlaying && (
          <View style={styles.playingIndicator}>
            <Animated.View
              style={[
                styles.bar,
                { backgroundColor: freq.color, height: 14, transform: [{ scaleY: animBar }] },
              ]}
            />
            <Animated.View
              style={[
                styles.bar,
                { backgroundColor: freq.color, height: 24, transform: [{ scaleY: animBar }] },
              ]}
            />
            <Animated.View
              style={[
                styles.bar,
                { backgroundColor: freq.color, height: 10, transform: [{ scaleY: animBar }] },
              ]}
            />
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <SacredBackground>
      <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />

      <WebView
        ref={webviewRef}
        source={{ html: WEBVIEW_HTML }}
        style={{ width: 0, height: 0, opacity: 0 }}
        originWhitelist={['*']}
        mediaPlaybackRequiresUserAction={false}
        allowsInlineMediaPlayback={true}
        javaScriptEnabled={true}
        onLoadEnd={() => setWebViewReady(true)}
      />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="close" size={30} color={COLORS.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Frekans Odası</Text>
          <Text style={styles.headerSub}>Pisagor Oktavları • Solfeggio • Organ • Gezegen</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Tıklanınca Açılır Hoparlör / Kulaklık Kalitesi & Titreşim Seviyesi Rehberi */}
        <View style={styles.guideWrap}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => setGuideOpen((o) => !o)}
            style={styles.guideHeader}
          >
            <View style={styles.guideIconBox}>
              <Ionicons name="headset-outline" size={18} color="#FDE68A" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.guideTitle}>
                Hoparlör / Kulaklık Kalitesi &amp; Titreşim Rehberi ({guideOpen ? 'Kapat' : 'Oku'})
              </Text>
              <Text style={styles.guideSub}>
                Hangi frekans telefondan doğrudan dinlenir, hangisi kulaklık veya +1 Oktav ister?
              </Text>
            </View>
            <Ionicons name={guideOpen ? 'chevron-up' : 'chevron-down'} size={20} color="#FDE68A" />
          </TouchableOpacity>

          {guideOpen && (
            <View style={styles.guideBody}>
              <Text style={styles.guideBodyText}>
                <Text style={{ color: '#A5F3FC', fontWeight: '800' }}>• 195–1000 Hz (432 Hz, Çakralar &amp; Çoğu Organ): </Text>
                Telefonun kendi hoparlöründen bile %100 gerçek kalitede üretilir.{'\n\n'}
                <Text style={{ color: '#FDE68A', fontWeight: '800' }}>• 100–190 Hz (Derin Bas Organ &amp; Gezegen Oktavları): </Text>
                Telefon çipi kusursuz üretir ancak minik telefon hoparlörü bası zayıf iletir. Kulaklıkla dinleyin veya kulaklığınız yoksa üst panelden &ldquo;+1 Oktav (×2)&rdquo; tuşuna basın.{'\n\n'}
                <Text style={{ color: '#A7F3D0', fontWeight: '800' }}>• 1–35 Hz (7.83 Hz Schumann &amp; Beyin Dalgaları): </Text>
                İnsan kulağı 20 Hz altını tekil ses olarak duyamaz. Sistem otomatik Stereo Binaural Mod açar (Sol 432 Hz, Sağ 432 + hedef Hz); sağ-sol kulaklık zorunludur.{'\n\n'}
                <Text style={{ color: '#DDD6FE', fontWeight: '800' }}>• Titreşim Seviyesi &amp; Güvenlik Uyarısı: </Text>
                741–963 Hz yüksek üst çakra frekanslarını kısık seste (%30) dinleyin; baş basıncı hissederseniz bitişte 2 dk 432 Hz veya 174 Hz ile topraklanın. Epilepsi, kalp pili veya şiddetli kulak çınlamasında Binaural/tiz frekansları hekim onayı olmadan kullanmayın; araç sürerken dinlemeyin.
              </Text>
            </View>
          )}
        </View>

        {/* Frekans & Oktav Sentezleyici Paneli */}
        <View style={styles.generatorPanel}>
          <Text style={styles.generatorTitle}>Frekans &amp; Oktav Sentezleyici</Text>
          <View style={styles.hzDisplayContainer}>
            <Text style={styles.hzDisplayValue}>{formatHz(customHz)}</Text>
            <Text style={styles.hzDisplayUnit}>Hz</Text>
          </View>

          {/* Tıklanınca Açılır Kompakt Frekans Anlamı & Donanım Kalitesi Kutusu */}
          <View style={styles.compactDetailWrap}>
            <TouchableOpacity
              activeOpacity={0.82}
              onPress={() => setFreqDetailOpen((o) => !o)}
              style={styles.compactDetailHeader}
            >
              <View style={{ flex: 1, gap: 4 }}>
                {matchedPreset ? (
                  <Text
                    style={[styles.matchedTitle, { color: matchedPreset.color, textAlign: 'left' }]}
                    numberOfLines={1}
                  >
                    ✦ {matchedPreset.name}
                  </Text>
                ) : (
                  <Text style={[styles.matchedTitle, { color: '#E5E7EB', textAlign: 'left' }]}>
                    Serbest Frekans ({effectiveDisplayHz})
                  </Text>
                )}
                <View
                  style={[
                    styles.hwBadge,
                    {
                      marginBottom: 0,
                      backgroundColor: currentGuidance.badgeBg,
                      borderColor: currentGuidance.badgeBorder,
                    },
                  ]}
                >
                  <Text style={[styles.hwBadgeText, { color: currentGuidance.badgeColor }]}>
                    {currentGuidance.badge}
                  </Text>
                </View>
              </View>
              <Ionicons
                name={freqDetailOpen ? 'chevron-up' : 'chevron-down'}
                size={18}
                color="rgba(255,255,255,0.65)"
              />
            </TouchableOpacity>

            {freqDetailOpen && (
              <View style={styles.compactDetailBody}>
                {matchedPreset && (
                  <Text style={[styles.liveHwNote, { textAlign: 'left', marginTop: 0, marginBottom: 5 }]}>
                    <Text style={{ color: '#FFF', fontWeight: '800' }}>Anlamı: </Text>
                    {matchedPreset.desc}
                  </Text>
                )}
                {(octaveShift !== 0 || customHz <= 35) && (
                  <Text style={[styles.effectiveOutText, { textAlign: 'left', marginBottom: 5 }]}>
                    Aktif Ses Çıkışı: {effectiveDisplayHz}
                  </Text>
                )}
                <Text style={[styles.liveHwNote, { textAlign: 'left', marginTop: 0 }]}>
                  <Text style={{ color: '#FDE68A', fontWeight: '800' }}>Dinleme Kalitesi: </Text>
                  {currentGuidance.shortNote}
                </Text>
                <Text style={[styles.liveHwNote, { textAlign: 'left', marginTop: 4 }]}>
                  <Text style={{ color: '#A5F3FC', fontWeight: '800' }}>Titreşim Notu: </Text>
                  {currentGuidance.vibrationNote}
                </Text>
              </View>
            )}
          </View>

          {/* Oktav Seçici */}
          <View style={styles.modeRow}>
            {([
              { label: '-1 Oktav (÷2)', val: -1 as OctaveShift },
              { label: 'Doğal (1×)', val: 0 as OctaveShift },
              { label: '+1 Oktav (×2)', val: 1 as OctaveShift },
            ]).map((opt) => {
              const selected = octaveShift === opt.val && customHz > 35;
              return (
                <TouchableOpacity
                  key={opt.val}
                  disabled={customHz <= 35}
                  onPress={() => handleOctaveChange(opt.val)}
                  style={[
                    styles.modePill,
                    selected && styles.modePillActive,
                    customHz <= 35 && { opacity: 0.35 },
                  ]}
                >
                  <Text style={[styles.modePillText, selected && styles.modePillTextActive]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Tını Seçici */}
          <View style={[styles.modeRow, { marginBottom: 16 }]}>
            <TouchableOpacity
              disabled={customHz <= 35}
              onPress={() => handleToneModeChange('bowl')}
              style={[
                styles.modePill,
                toneMode === 'bowl' && customHz > 35 && styles.modePillAmber,
                customHz <= 35 && { opacity: 0.35 },
              ]}
            >
              <Text
                style={[
                  styles.modePillText,
                  toneMode === 'bowl' && customHz > 35 && styles.modePillTextActive,
                ]}
              >
                🍲 Kadim Çanak Tınısı
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              disabled={customHz <= 35}
              onPress={() => handleToneModeChange('pure')}
              style={[
                styles.modePill,
                toneMode === 'pure' && customHz > 35 && styles.modePillCyan,
                customHz <= 35 && { opacity: 0.35 },
              ]}
            >
              <Text
                style={[
                  styles.modePillText,
                  toneMode === 'pure' && customHz > 35 && styles.modePillTextActive,
                ]}
              >
                〰️ Saf Tekil Sinüs
              </Text>
            </TouchableOpacity>
          </View>

          {/* Slider ve + / - Tuşları */}
          <View style={styles.sliderRow}>
            <TouchableOpacity style={styles.adjustBtn} onPress={() => adjustCustomHz(-1)}>
              <Ionicons name="remove" size={24} color="#FFF" />
            </TouchableOpacity>

            <Slider
              style={styles.slider}
              minimumValue={1}
              maximumValue={1200}
              value={Math.min(1200, customHz)}
              onValueChange={onCustomHzChange}
              minimumTrackTintColor={COLORS.primary}
              maximumTrackTintColor="rgba(255,255,255,0.2)"
              thumbTintColor={COLORS.primary}
            />

            <TouchableOpacity style={styles.adjustBtn} onPress={() => adjustCustomHz(1)}>
              <Ionicons name="add" size={24} color="#FFF" />
            </TouchableOpacity>
          </View>

          {/* Play/Stop Butonu */}
          <TouchableOpacity
            style={[styles.playBtn, isPlaying && styles.playBtnActive]}
            onPress={toggleMainPlay}
          >
            <Ionicons
              name={isPlaying ? 'stop' : 'play'}
              size={34}
              color="#000"
              style={{ marginLeft: isPlaying ? 0 : 4 }}
            />
          </TouchableOpacity>
        </View>

        {/* Süre Seçimi */}
        <View style={styles.timerSelectionContainer}>
          <Text style={styles.timerTitle}>Dinleme Süresi:</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 10, paddingBottom: 5, alignItems: 'center' }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: 5 }}>
              <TextInput
                style={styles.customTimerInput}
                placeholder="Örn: 3.45"
                placeholderTextColor="rgba(255,255,255,0.3)"
                keyboardType="decimal-pad"
                value={customTimerStr}
                onChangeText={setCustomTimerStr}
              />
              <TouchableOpacity style={styles.customTimerBtn} onPress={applyCustomTimer}>
                <Text style={styles.customTimerBtnText}>Ayarla</Text>
              </TouchableOpacity>
            </View>

            {[
              { label: '∞', value: null },
              { label: '5 Dk', value: 5 },
              { label: '15 Dk', value: 15 },
              { label: '21 Dk', value: 21 },
            ].map((option, idx) => {
              const isSelected = selectedDuration === option.value && !customTimerStr;
              return (
                <TouchableOpacity
                  key={idx}
                  style={[styles.timerBtn, isSelected && styles.timerBtnSelected]}
                  onPress={() => {
                    setCustomTimerStr('');
                    handleDurationChange(option.value);
                  }}
                >
                  <Text
                    style={[
                      styles.timerBtnText,
                      isSelected && styles.timerBtnTextSelected,
                      option.label === '∞' && { fontSize: 18, marginTop: -2 },
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
          {timeRemaining > 0 && isPlaying && (
            <Text style={styles.timeRemainingText}>Kalan Süre: {formatTime(timeRemaining)}</Text>
          )}
        </View>

        {/* 1. Kadim & Evrensel Anahtar Frekanslar */}
        <TouchableOpacity
          style={[styles.sectionHeaderBtn, { borderColor: 'rgba(251,191,36,0.35)' }]}
          onPress={() => setShowCosmic(!showCosmic)}
        >
          <Text style={[styles.sectionHeaderText, { color: '#FDE68A' }]}>
            1. Kadim &amp; Evrensel Anahtar Frekanslar (432 Hz • OM • Schumann)
          </Text>
          <Ionicons name={showCosmic ? 'chevron-up' : 'chevron-down'} size={20} color="#FDE68A" />
        </TouchableOpacity>
        {showCosmic && COSMIC_FREQUENCIES.map((freq) => renderFrequencyCard(freq, false))}

        {/* 2. Çakra & 9'lu Solfeggio Frekansları */}
        <TouchableOpacity
          style={[styles.sectionHeaderBtn, { borderColor: 'rgba(192,132,252,0.35)' }]}
          onPress={() => setShowChakras(!showChakras)}
        >
          <Text style={[styles.sectionHeaderText, { color: '#E9D5FF' }]}>
            2. Çakra &amp; 9&apos;lu Solfeggio Frekansları (174 – 963 Hz)
          </Text>
          <Ionicons name={showChakras ? 'chevron-up' : 'chevron-down'} size={20} color="#E9D5FF" />
        </TouchableOpacity>
        {showChakras && CHAKRA_FREQUENCIES.map((freq) => renderFrequencyCard(freq, false))}

        {/* 3. Organ & Salgı Bezi Şifa Frekansları */}
        <TouchableOpacity
          style={[styles.sectionHeaderBtn, { borderColor: 'rgba(52,211,153,0.35)' }]}
          onPress={() => setShowOrgans(!showOrgans)}
        >
          <Text style={[styles.sectionHeaderText, { color: '#A7F3D0' }]}>
            3. Organ &amp; Salgı Bezi Şifa Frekansları ({ORGAN_FREQUENCIES.length} Biyorezonans)
          </Text>
          <Ionicons name={showOrgans ? 'chevron-up' : 'chevron-down'} size={20} color="#A7F3D0" />
        </TouchableOpacity>
        {showOrgans && (
          <>
            <Text style={styles.sectionNote}>
              * Barbara Hero (Lambdoma) sağlıklı organ ve endokrin bez ölçümlerine dayanır. Seçildiğinde önerilen 15 dk süre otomatik ayarlanır.
            </Text>
            {ORGAN_FREQUENCIES.map((freq) => renderFrequencyCard(freq, true))}
          </>
        )}

        {/* 4. Gezegen & Kozmik Oktav Frekansları */}
        <TouchableOpacity
          style={[styles.sectionHeaderBtn, { borderColor: 'rgba(56,189,248,0.35)' }]}
          onPress={() => setShowPlanetary(!showPlanetary)}
        >
          <Text style={[styles.sectionHeaderText, { color: '#BAE6FD' }]}>
            4. Gezegen &amp; Kozmik Oktav Frekansları (Kürelerin Müziği)
          </Text>
          <Ionicons
            name={showPlanetary ? 'chevron-up' : 'chevron-down'}
            size={20}
            color="#BAE6FD"
          />
        </TouchableOpacity>
        {showPlanetary && (
          <>
            <Text style={styles.sectionNote}>
              * Pisagor &ldquo;Musica Universalis&rdquo; ve Hans Cousto gezegen yörünge oktavlarıdır. Gezegen Saatleri ile eşzamanlı dinleyebilirsiniz.
            </Text>
            {PLANETARY_FREQUENCIES.map((freq) => renderFrequencyCard(freq, false))}
          </>
        )}
      </ScrollView>
    </SacredBackground>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 58,
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  backBtn: {
    marginRight: 14,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  headerSub: {
    fontSize: 11.5,
    color: 'rgba(255,255,255,0.6)',
    marginTop: 2,
  },
  scrollContent: {
    padding: SIZES.padding,
    paddingBottom: 55,
  },
  guideWrap: {
    backgroundColor: 'rgba(18,14,10,0.9)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(251,191,36,0.38)',
    marginBottom: 18,
    overflow: 'hidden',
  },
  guideHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 13,
  },
  guideIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(251,191,36,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideTitle: { color: '#FFF', fontSize: 12.5, fontWeight: '800' },
  guideSub: { color: 'rgba(254,243,199,0.7)', fontSize: 11, marginTop: 2 },
  guideBody: {
    padding: 13,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  guideBodyText: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 12,
    lineHeight: 18,
  },
  generatorPanel: {
    alignItems: 'center',
    paddingVertical: 22,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(0,0,0,0.65)',
    borderRadius: SIZES.radius,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.35)',
    marginBottom: 20,
  },
  generatorTitle: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.8,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  hzDisplayContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 8,
  },
  hzDisplayValue: {
    fontSize: 54,
    fontWeight: 'bold',
    color: '#FFF',
    fontVariant: ['tabular-nums'],
  },
  hzDisplayUnit: {
    fontSize: 22,
    color: COLORS.primary,
    fontWeight: 'bold',
    marginLeft: 5,
  },
  compactDetailWrap: {
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    marginBottom: 12,
    overflow: 'hidden',
  },
  compactDetailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  compactDetailBody: {
    paddingHorizontal: 11,
    paddingBottom: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  matchedBox: {
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    padding: 10,
    marginBottom: 10,
    alignItems: 'center',
  },
  matchedTitle: {
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
  },
  matchedDesc: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 11.5,
    textAlign: 'center',
    marginTop: 3,
    lineHeight: 16.5,
  },
  freeHzNote: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
    marginBottom: 10,
  },
  liveHwCard: {
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    padding: 10,
    marginBottom: 12,
  },
  effectiveOutText: {
    color: '#FDE68A',
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 4,
  },
  liveHwNote: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 5,
    lineHeight: 16,
  },
  modeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 8,
  },
  modePill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  modePillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  modePillAmber: {
    backgroundColor: '#FBBF24',
    borderColor: '#FDE68A',
  },
  modePillCyan: {
    backgroundColor: '#22D3EE',
    borderColor: '#A5F3FC',
  },
  modePillText: {
    color: '#E5E7EB',
    fontSize: 11,
    fontWeight: '700',
  },
  modePillTextActive: {
    color: '#000',
    fontWeight: '900',
  },
  sliderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginBottom: 22,
  },
  slider: {
    flex: 1,
    height: 40,
    marginHorizontal: 10,
  },
  adjustBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  playBtn: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 10,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
  },
  playBtnActive: {
    backgroundColor: COLORS.error || '#FF3B30',
    shadowColor: COLORS.error || '#FF3B30',
  },
  timerSelectionContainer: {
    marginBottom: 20,
    backgroundColor: 'rgba(0,0,0,0.45)',
    padding: 15,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  timerTitle: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  timerBtn: {
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  timerBtnSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  timerBtnText: {
    color: COLORS.text,
    fontSize: 13.5,
  },
  timerBtnTextSelected: {
    color: '#000',
    fontWeight: 'bold',
  },
  customTimerInput: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    backgroundColor: 'rgba(255,255,255,0.05)',
    color: '#FFF',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    width: 72,
    marginRight: 8,
    textAlign: 'center',
  },
  customTimerBtn: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
  },
  customTimerBtnText: {
    color: COLORS.primary,
    fontWeight: 'bold',
  },
  timeRemainingText: {
    marginTop: 12,
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: 'bold',
    textAlign: 'center',
    letterSpacing: 1,
  },
  sectionHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1,
    backgroundColor: 'rgba(255,255,255,0.04)',
    marginTop: 10,
    marginBottom: 12,
  },
  sectionHeaderText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginRight: 8,
  },
  sectionNote: {
    color: 'rgba(255,255,255,0.62)',
    textAlign: 'center',
    marginBottom: 12,
    paddingHorizontal: 12,
    fontSize: 12,
    fontStyle: 'italic',
    lineHeight: 17,
  },
  freqCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 14,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    marginBottom: 12,
    backgroundColor: 'rgba(0,0,0,0.45)',
    overflow: 'hidden',
  },
  hzCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 13,
    marginTop: 2,
  },
  freqInfo: {
    flex: 1,
  },
  hzText: {
    fontSize: 17,
    fontWeight: '800',
  },
  freqName: {
    fontSize: 13.5,
    color: COLORS.text,
    fontWeight: 'bold',
  },
  hwBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 6,
  },
  hwBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  freqDesc: {
    fontSize: 12,
    color: COLORS.textMuted,
    lineHeight: 17,
  },
  playingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 28,
    marginLeft: 8,
    gap: 3,
  },
  bar: {
    width: 3,
    borderRadius: 2,
  },
  intentContainer: {
    marginTop: 10,
    padding: 10,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 8,
    borderWidth: 1,
  },
  intentTitle: {
    fontSize: 10.5,
    fontWeight: 'bold',
    marginBottom: 3,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  intentText: {
    color: '#E5E7EB',
    fontSize: 12.5,
    fontStyle: 'italic',
    lineHeight: 17.5,
  },
  guidanceBox: {
    marginTop: 8,
    padding: 9,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  guidanceLine: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 11,
    lineHeight: 16,
  },
});
