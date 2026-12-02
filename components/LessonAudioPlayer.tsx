import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Audio, AVPlaybackStatus } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import { apiFetch } from '@/src/core/api/client';
import { getBackendUrl } from '@/src/core/config';
import { COLORS } from '@/src/theme';

export function buildLessonSpeechText(lesson: {
  title?: string;
  content?: string;
  items?: Array<{ title?: string; content?: string }>;
}): string {
  const parts: string[] = [];
  if (lesson?.title) parts.push(lesson.title);
  if (lesson?.content) parts.push(lesson.content);
  if (Array.isArray(lesson?.items)) {
    for (const item of lesson.items) {
      if (item?.title) parts.push(item.title);
      if (item?.content) parts.push(item.content);
    }
  }
  return parts.join('\n\n').trim();
}

// Aynı anda yalnızca tek bir ders sesi çalsın
let activeStopCallback: (() => void) | null = null;

const SPEEDS = [0.85, 1, 1.15, 1.25];

function formatClock(ms: number): string {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

interface LessonAudioPlayerProps {
  text: string;
  label?: string;
}

export default function LessonAudioPlayer({
  text,
  label = 'Dersi Sesli Dinle',
}: LessonAudioPlayerProps) {
  const soundRef = useRef<Audio.Sound | null>(null);
  const [voice, setVoice] = useState<'female' | 'male'>('female');
  const [speed, setSpeed] = useState<number>(1);
  const [status, setStatus] = useState<'idle' | 'loading' | 'playing' | 'paused'>('idle');
  const [positionMs, setPositionMs] = useState(0);
  const [durationMs, setDurationMs] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [cachedUrls, setCachedUrls] = useState<Partial<Record<'female' | 'male', string>>>({});

  const unloadSound = async () => {
    if (soundRef.current) {
      try {
        await soundRef.current.stopAsync();
        await soundRef.current.unloadAsync();
      } catch {
        // ignore
      }
      soundRef.current = null;
    }
    setPositionMs(0);
    setDurationMs(0);
    setStatus('idle');
  };

  useEffect(() => {
    return () => {
      void unloadSound();
    };
  }, []);

  const onPlaybackStatusUpdate = (st: AVPlaybackStatus) => {
    if (!st.isLoaded) return;
    setPositionMs(st.positionMillis || 0);
    setDurationMs(st.durationMillis || 0);
    if (st.didJustFinish) {
      setStatus('idle');
      setPositionMs(0);
    }
  };

  const playWithVoice = async (targetVoice: 'female' | 'male') => {
    if (!text.trim()) return;
    setErrorMsg(null);

    if (activeStopCallback) {
      activeStopCallback();
    }
    activeStopCallback = () => {
      void unloadSound();
    };

    await unloadSound();
    setStatus('loading');

    try {
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
      });

      let resolvedUrl = cachedUrls[targetVoice] || '';
      if (!resolvedUrl) {
        const res: any = await apiFetch('/api/content/tts', {
          method: 'POST',
          body: JSON.stringify({ text, voice: targetVoice }),
        });
        if (!res?.audioUrl) throw new Error('Ses dosyası hazırlanamadı.');
        const base = getBackendUrl().replace(/\/$/, '');
        resolvedUrl = res.audioUrl.startsWith('http') ? res.audioUrl : `${base}${res.audioUrl}`;
        setCachedUrls((prev) => ({ ...prev, [targetVoice]: resolvedUrl }));
      }

      const { sound } = await Audio.Sound.createAsync(
        { uri: resolvedUrl },
        { shouldPlay: true, rate: speed, shouldCorrectPitch: true },
        onPlaybackStatusUpdate
      );
      soundRef.current = sound;
      setStatus('playing');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Sesli anlatım şu an hazırlanamadı.');
      setStatus('idle');
    }
  };

  const handleTogglePlay = async () => {
    if (status === 'loading') return;

    if (status === 'playing' && soundRef.current) {
      await soundRef.current.pauseAsync();
      setStatus('paused');
      return;
    }

    if (status === 'paused' && soundRef.current) {
      await soundRef.current.playAsync();
      setStatus('playing');
      return;
    }

    await playWithVoice(voice);
  };

  const handleSwitchVoice = async (nextVoice: 'female' | 'male') => {
    if (nextVoice === voice) return;
    setVoice(nextVoice);
    if (status === 'playing' || status === 'paused') {
      await playWithVoice(nextVoice);
    }
  };

  const handleSeek = async (deltaMs: number) => {
    if (!soundRef.current || !durationMs) return;
    const next = Math.max(0, Math.min(durationMs, positionMs + deltaMs));
    await soundRef.current.setPositionAsync(next);
    setPositionMs(next);
  };

  const handleCycleSpeed = async () => {
    const idx = SPEEDS.indexOf(speed);
    const next = SPEEDS[(idx + 1) % SPEEDS.length];
    setSpeed(next);
    if (soundRef.current) {
      try {
        await soundRef.current.setRateAsync(next, true);
      } catch {
        // ignore
      }
    }
  };

  if (!text || text.trim().length < 4) return null;

  const isActive = status === 'playing' || status === 'paused';
  const progressPct = durationMs > 0 ? Math.min(100, (positionMs / durationMs) * 100) : 0;

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <View style={styles.leftControls}>
          <TouchableOpacity
            onPress={handleTogglePlay}
            disabled={status === 'loading'}
            activeOpacity={0.85}
            style={[styles.playBtn, status === 'loading' && { opacity: 0.7 }]}
          >
            {status === 'loading' ? (
              <>
                <ActivityIndicator size="small" color="#000" />
                <Text style={styles.playBtnText}>Hazırlanıyor...</Text>
              </>
            ) : status === 'playing' ? (
              <>
                <Ionicons name="pause" size={14} color="#000" />
                <Text style={styles.playBtnText}>Duraklat</Text>
              </>
            ) : status === 'paused' ? (
              <>
                <Ionicons name="play" size={14} color="#000" />
                <Text style={styles.playBtnText}>Devam Et</Text>
              </>
            ) : (
              <>
                <Ionicons name="headset-outline" size={14} color="#000" />
                <Text style={styles.playBtnText}>{label}</Text>
              </>
            )}
          </TouchableOpacity>

          {isActive && (
            <TouchableOpacity onPress={() => void unloadSound()} style={styles.stopBtn}>
              <Ionicons name="stop" size={12} color="#D1D5DB" />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.rightControls}>
          <View style={styles.voiceToggle}>
            <TouchableOpacity
              onPress={() => void handleSwitchVoice('female')}
              style={[styles.voiceChip, voice === 'female' && styles.voiceChipActive]}
            >
              <Text style={[styles.voiceChipText, voice === 'female' && styles.voiceChipTextActive]}>
                Kadın
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => void handleSwitchVoice('male')}
              style={[styles.voiceChip, voice === 'male' && styles.voiceChipActive]}
            >
              <Text style={[styles.voiceChipText, voice === 'male' && styles.voiceChipTextActive]}>
                Erkek
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity onPress={() => void handleCycleSpeed()} style={styles.speedBtn}>
            <Text style={styles.speedBtnText}>{speed}x</Text>
          </TouchableOpacity>
        </View>
      </View>

      {isActive && durationMs > 0 && (
        <View style={styles.progressRow}>
          <TouchableOpacity onPress={() => void handleSeek(-15000)} style={styles.seekBtn}>
            <Ionicons name="play-back-outline" size={13} color="#D4AF37" />
          </TouchableOpacity>
          <Text style={styles.timeText}>{formatClock(positionMs)}</Text>
          <View style={styles.barTrack}>
            <View style={[styles.barFill, { width: `${progressPct}%` }]} />
          </View>
          <Text style={styles.timeText}>{formatClock(durationMs)}</Text>
          <TouchableOpacity onPress={() => void handleSeek(15000)} style={styles.seekBtn}>
            <Ionicons name="play-forward-outline" size={13} color="#D4AF37" />
          </TouchableOpacity>
        </View>
      )}

      {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'rgba(0,0,0,0.45)',
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.32)',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 9,
    marginBottom: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  leftControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  playBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 9,
  },
  playBtnText: {
    color: '#000',
    fontSize: 11.5,
    fontWeight: '800',
  },
  stopBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rightControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  voiceToggle: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 8,
    padding: 2,
  },
  voiceChip: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  voiceChipActive: {
    backgroundColor: 'rgba(212,175,55,0.25)',
  },
  voiceChipText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#9CA3AF',
  },
  voiceChipTextActive: {
    color: '#FDE68A',
  },
  speedBtn: {
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  speedBtnText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FDE68A',
  },
  progressRow: {
    marginTop: 9,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  seekBtn: {
    padding: 3,
  },
  timeText: {
    fontSize: 9.5,
    color: '#9CA3AF',
    width: 30,
    textAlign: 'center',
  },
  barTrack: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.12)',
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
  },
  errorText: {
    marginTop: 6,
    fontSize: 10.5,
    color: '#FCA5A5',
  },
});
