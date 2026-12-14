import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Audio, AVPlaybackStatus } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import { apiFetch } from '@/src/core/api/client';
import { getBackendUrl } from '@/src/core/config';
import { COLORS } from '@/src/theme';

export interface AudioPlaylistItem {
  title: string;
  text: string;
}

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

export function buildLessonsPlaylist(
  lessonsData: Record<string, any> | null | undefined,
  keys: string[]
): AudioPlaylistItem[] {
  if (!lessonsData || !Array.isArray(keys)) return [];
  const items: AudioPlaylistItem[] = [];
  for (const key of keys) {
    const lesson = lessonsData[key];
    if (!lesson) continue;
    const text = buildLessonSpeechText(lesson);
    if (text.length >= 4) {
      items.push({
        title: lesson.title || key,
        text,
      });
    }
  }
  return items;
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
  text?: string;
  playlist?: AudioPlaylistItem[];
  label?: string;
}

export default function LessonAudioPlayer({
  text = '',
  playlist,
  label = 'Dersi Sesli Dinle',
}: LessonAudioPlayerProps) {
  const soundRef = useRef<Audio.Sound | null>(null);
  const urlCacheRef = useRef<Record<string, string>>({});

  const tracks = useMemo<AudioPlaylistItem[]>(() => {
    if (Array.isArray(playlist) && playlist.length > 0) {
      return playlist.filter((item) => item?.text && item.text.trim().length >= 4);
    }
    if (text && text.trim().length >= 4) {
      return [{ title: '', text }];
    }
    return [];
  }, [playlist, text]);

  const tracksKey = useMemo(
    () => tracks.map((t) => `${t.title}:${t.text.length}:${t.text.slice(0, 32)}`).join('|'),
    [tracks]
  );

  const [trackIndex, setTrackIndex] = useState(0);
  const [voice, setVoice] = useState<'female' | 'male'>('female');
  const [speed, setSpeed] = useState<number>(1);
  const [status, setStatus] = useState<'idle' | 'loading' | 'playing' | 'paused'>('idle');
  const [positionMs, setPositionMs] = useState(0);
  const [durationMs, setDurationMs] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const tracksRef = useRef(tracks);
  const trackIndexRef = useRef(trackIndex);
  const voiceRef = useRef(voice);
  const speedRef = useRef(speed);
  tracksRef.current = tracks;
  trackIndexRef.current = trackIndex;
  voiceRef.current = voice;
  speedRef.current = speed;

  const unloadSound = async (resetIndex = false) => {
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
    if (resetIndex) setTrackIndex(0);
    setStatus('idle');
  };

  // Derece sekmesi değiştiğinde oynatıcıyı sıfırla
  useEffect(() => {
    urlCacheRef.current = {};
    void unloadSound(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tracksKey]);

  useEffect(() => {
    return () => {
      void unloadSound();
    };
  }, []);

  const resolveTtsUrl = async (rawText: string, targetVoice: 'female' | 'male'): Promise<string> => {
    const res: any = await apiFetch('/api/content/tts', {
      method: 'POST',
      body: JSON.stringify({ text: rawText, voice: targetVoice }),
    });
    if (!res?.audioUrl) throw new Error('Ses dosyası hazırlanamadı.');
    const base = getBackendUrl().replace(/\/$/, '');
    return res.audioUrl.startsWith('http') ? res.audioUrl : `${base}${res.audioUrl}`;
  };

  const prefetchTrack = (idx: number, targetVoice: 'female' | 'male') => {
    const item = tracksRef.current[idx];
    if (!item?.text) return;
    const cacheKey = `${targetVoice}:${idx}`;
    if (urlCacheRef.current[cacheKey]) return;
    resolveTtsUrl(item.text, targetVoice)
      .then((resolved) => {
        urlCacheRef.current[cacheKey] = resolved;
      })
      .catch(() => {
        // Arka plan önbellekleme hatası sessizce yoksayılır
      });
  };

  const playTrack = async (idx: number, targetVoice: 'female' | 'male') => {
    const item = tracksRef.current[idx];
    if (!item?.text?.trim()) return;
    setErrorMsg(null);
    setTrackIndex(idx);

    if (activeStopCallback) {
      activeStopCallback();
    }
    await unloadSound(false);
    setTrackIndex(idx);

    const selfStop = () => {
      void unloadSound(true);
    };
    activeStopCallback = selfStop;

    setStatus('loading');

    try {
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
      });

      const cacheKey = `${targetVoice}:${idx}`;
      let resolvedUrl = urlCacheRef.current[cacheKey];
      if (!resolvedUrl) {
        resolvedUrl = await resolveTtsUrl(item.text, targetVoice);
        urlCacheRef.current[cacheKey] = resolvedUrl;
      }

      const onPlaybackStatusUpdate = (st: AVPlaybackStatus) => {
        if (!st.isLoaded) return;
        setPositionMs(st.positionMillis || 0);
        setDurationMs(st.durationMillis || 0);
        if (st.didJustFinish) {
          const nextIdx = trackIndexRef.current + 1;
          if (nextIdx < tracksRef.current.length) {
            setPositionMs(0);
            setDurationMs(0);
            void playTrack(nextIdx, voiceRef.current);
          } else {
            setStatus('idle');
            setPositionMs(0);
            setTrackIndex(0);
          }
        }
      };

      const { sound } = await Audio.Sound.createAsync(
        { uri: resolvedUrl },
        { shouldPlay: true, rate: speedRef.current, shouldCorrectPitch: true },
        onPlaybackStatusUpdate
      );
      soundRef.current = sound;
      setStatus('playing');

      // Sıradaki dersi arka planda hazırla
      if (idx + 1 < tracksRef.current.length) {
        prefetchTrack(idx + 1, targetVoice);
      }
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

    await playTrack(trackIndex, voice);
  };

  const handleSwitchVoice = async (nextVoice: 'female' | 'male') => {
    if (nextVoice === voice) return;
    setVoice(nextVoice);
    if (status === 'playing' || status === 'paused') {
      await playTrack(trackIndex, nextVoice);
    }
  };

  const handleStepTrack = async (delta: number) => {
    const nextIdx = trackIndex + delta;
    if (nextIdx < 0 || nextIdx >= tracks.length) return;
    if (status === 'playing' || status === 'paused' || status === 'loading') {
      await playTrack(nextIdx, voice);
    } else {
      setTrackIndex(nextIdx);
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

  if (tracks.length === 0) return null;

  const isMultiTrack = tracks.length > 1;
  const activeTrack = tracks[trackIndex] || tracks[0];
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
            <TouchableOpacity onPress={() => void unloadSound(true)} style={styles.stopBtn}>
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

      {isMultiTrack && (
        <View style={styles.chapterRow}>
          <Text style={styles.chapterText} numberOfLines={1}>
            Bölüm {trackIndex + 1}/{tracks.length}
            {activeTrack?.title ? ` • ${activeTrack.title}` : ''}
          </Text>
          <View style={styles.chapterBtns}>
            <TouchableOpacity
              onPress={() => void handleStepTrack(-1)}
              disabled={trackIndex === 0 || status === 'loading'}
              style={[styles.stepBtn, (trackIndex === 0 || status === 'loading') && { opacity: 0.35 }]}
            >
              <Ionicons name="play-skip-back" size={11} color="#FDE68A" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => void handleStepTrack(1)}
              disabled={trackIndex >= tracks.length - 1 || status === 'loading'}
              style={[
                styles.stepBtn,
                (trackIndex >= tracks.length - 1 || status === 'loading') && { opacity: 0.35 },
              ]}
            >
              <Ionicons name="play-skip-forward" size={11} color="#FDE68A" />
            </TouchableOpacity>
          </View>
        </View>
      )}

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
    width: '100%',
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
  chapterRow: {
    marginTop: 8,
    paddingTop: 7,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  chapterText: {
    flex: 1,
    fontSize: 10.5,
    fontWeight: '700',
    color: '#FDE68A',
  },
  chapterBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  stepBtn: {
    width: 24,
    height: 24,
    borderRadius: 7,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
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
