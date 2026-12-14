import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import SacredBackground from '@/components/SacredBackground';
import { useProgress } from '@/src/context/ProgressContext';
import { useContent } from '@/src/core/content/useContent';
import { COLORS } from '@/src/theme';
import LessonAudioPlayer, { buildLessonSpeechText, buildLessonsPlaylist } from '@/components/LessonAudioPlayer';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface TierIntro {
  title: string;
  description: string;
}

interface DisciplineLessonScreenProps {
  discipline: string;
  accessPrefix: string;
  pageTitle: string;
  pageSubtitle: string;
  iconName: keyof typeof Ionicons.glyphMap;
  accentColor?: string;
  loadingLabel: string;
  visualAtlas?: React.ReactNode;
  intros: {
    cirak: TierIntro;
    kalfa: TierIntro;
    ustat: TierIntro;
  };
}

const renderFormattedText = (text: string) => {
  if (!text) return null;
  let cleanText = text
    .replace(/>\s*\[!WARNING\]/gi, '⚠️ **DİKKAT:**')
    .replace(/>\s*\[!TIP\]/gi, '💡 **İPUCU:**')
    .replace(/>\s*\[!NOTE\]/gi, '📝 **NOT:**')
    .replace(/>\s*\[!IMPORTANT\]/gi, '⭐ **ÖNEMLİ:**')
    .replace(/(^|\n)>\s?/g, '$1');

  const parts = cleanText.split(/(\*\*.*?\*\*|\*.*?\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <Text key={idx} style={{ fontWeight: 'bold', color: COLORS.primary }}>
          {part.slice(2, -2)}
        </Text>
      );
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return (
        <Text key={idx} style={{ fontStyle: 'italic', color: '#D1D5DB' }}>
          {part.slice(1, -1)}
        </Text>
      );
    }
    return <Text key={idx}>{part}</Text>;
  });
};

export default function DisciplineLessonScreen({
  discipline,
  accessPrefix,
  pageTitle,
  pageSubtitle,
  iconName,
  accentColor = COLORS.primary,
  loadingLabel,
  visualAtlas,
  intros,
}: DisciplineLessonScreenProps) {
  const router = useRouter();
  const { hasAccess, isAdmin } = useProgress();
  const [activeTab, setActiveTab] = useState<'cirak' | 'kalfa' | 'ustat'>('cirak');
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [expandedSub, setExpandedSub] = useState<string | null>(null);

  const { data: lessonsData, loading, error } = useContent<Record<string, any>>(
    `/api/content/lessons?discipline=${encodeURIComponent(discipline)}`
  );

  const allKeys = Object.keys(lessonsData ?? {}).sort();
  const cirakKeys = allKeys.filter((k) => k.startsWith('1_') || k.startsWith('ciraklik'));
  const kalfaKeys = allKeys.filter((k) => k.startsWith('2_') || k.startsWith('kalfalik'));
  const ustatKeys = allKeys.filter((k) => k.startsWith('3_') || k.includes('ustat') || k.includes('master'));

  const isKalfaUnlocked = hasAccess(`${accessPrefix}_2`) || isAdmin;
  const isUstatUnlocked = hasAccess(`${accessPrefix}_3`) || isAdmin;

  const handleTabPress = (tab: 'cirak' | 'kalfa' | 'ustat') => {
    if (tab === 'kalfa' && !isKalfaUnlocked) return;
    if (tab === 'ustat' && !isUstatUnlocked) return;
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setActiveTab(tab);
    setExpandedKey(null);
    setExpandedSub(null);
  };

  const activeKeys = activeTab === 'cirak' ? cirakKeys : activeTab === 'kalfa' ? kalfaKeys : ustatKeys;
  const activeIntro = intros[activeTab];

  return (
    <SacredBackground>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 8 }}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {pageTitle}
          </Text>
          <Text style={styles.headerSubtitle} numberOfLines={1}>
            {pageSubtitle}
          </Text>
        </View>
      </View>

      {/* 3 Derece Tab Bar */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          onPress={() => handleTabPress('cirak')}
          style={[styles.tabBtn, activeTab === 'cirak' && styles.tabBtnActive]}
        >
          <Text style={[styles.tabText, activeTab === 'cirak' && styles.tabTextActive]}>1. Derece</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => handleTabPress('kalfa')}
          style={[
            styles.tabBtn,
            activeTab === 'kalfa' && styles.tabBtnActive,
            !isKalfaUnlocked && { opacity: 0.55 },
          ]}
        >
          {!isKalfaUnlocked && <Ionicons name="lock-closed" size={12} color={COLORS.primary} style={{ marginRight: 4 }} />}
          <Text style={[styles.tabText, activeTab === 'kalfa' && styles.tabTextActive]}>2. Derece</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => handleTabPress('ustat')}
          style={[
            styles.tabBtn,
            activeTab === 'ustat' && styles.tabBtnActive,
            !isUstatUnlocked && { opacity: 0.55 },
          ]}
        >
          {!isUstatUnlocked && <Ionicons name="lock-closed" size={12} color={COLORS.primary} style={{ marginRight: 4 }} />}
          <Text style={[styles.tabText, activeTab === 'ustat' && styles.tabTextActive]}>3. Derece</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.mutedText}>{loadingLabel}</Text>
          </View>
        ) : error ? (
          <View style={styles.centerBox}>
            <Ionicons name="alert-circle-outline" size={38} color="#EF4444" />
            <Text style={[styles.mutedText, { color: '#FCA5A5' }]}>İçerik yüklenemedi: {error}</Text>
          </View>
        ) : (
          <>
            <View style={styles.introCard}>
              <Ionicons name={iconName} size={34} color={accentColor} style={{ marginBottom: 10 }} />
              <Text style={styles.introTitle}>{activeIntro.title}</Text>
              <Text style={styles.introDesc}>{activeIntro.description}</Text>
              {activeKeys.length > 0 && (
                <View style={{ width: '100%', marginTop: 14, marginBottom: -12 }}>
                  <LessonAudioPlayer
                    playlist={buildLessonsPlaylist(lessonsData, activeKeys)}
                    label={`${activeTab === 'cirak' ? '1.' : activeTab === 'kalfa' ? '2.' : '3.'} Derecenin Tamamını Sesli Dinle`}
                  />
                </View>
              )}
            </View>

            {visualAtlas ? <View style={{ marginBottom: 14 }}>{visualAtlas}</View> : null}

            {activeKeys.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>
                  Bu derecenin ders içerikleri hazırlanmaktadır; yakında eklenecektir.
                </Text>
              </View>
            ) : (
              activeKeys.map((key) => {
              const lesson = lessonsData?.[key];
              if (!lesson) return null;
              const isOpen = expandedKey === key;
              return (
                <View key={key} style={styles.lessonCard}>
                  <TouchableOpacity
                    style={styles.lessonHeader}
                    activeOpacity={0.8}
                    onPress={() => {
                      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                      setExpandedKey(isOpen ? null : key);
                    }}
                  >
                    <Text style={styles.lessonTitle}>{lesson.title}</Text>
                    <Ionicons
                      name={isOpen ? 'chevron-up' : 'chevron-down'}
                      size={20}
                      color={COLORS.primary}
                    />
                  </TouchableOpacity>

                  {isOpen && (
                    <View style={styles.lessonBody}>
                      <LessonAudioPlayer
                        text={buildLessonSpeechText(lesson)}
                        label="Bu Dersi Sesli Dinle"
                      />
                      {lesson.content ? (
                        <Text style={styles.bodyText}>{renderFormattedText(lesson.content)}</Text>
                      ) : null}

                      {Array.isArray(lesson.items) &&
                        lesson.items.map((item: { title: string; content: string }, idx: number) => {
                          const subId = `${key}-${idx}`;
                          const subOpen = expandedSub === subId || (expandedSub === null && idx === 0);
                          return (
                            <View key={subId} style={styles.subCard}>
                              <TouchableOpacity
                                style={styles.subHeader}
                                activeOpacity={0.8}
                                onPress={() => {
                                  LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                                  setExpandedSub(subOpen ? '__none__' : subId);
                                }}
                              >
                                <Text style={styles.subTitle}>{item.title}</Text>
                                <Ionicons
                                  name={subOpen ? 'chevron-up' : 'chevron-down'}
                                  size={16}
                                  color="#9CA3AF"
                                />
                              </TouchableOpacity>
                              {subOpen && (
                                <View style={styles.subBody}>
                                  <Text style={styles.bodyText}>{renderFormattedText(item.content)}</Text>
                                </View>
                              )}
                            </View>
                          );
                        })}
                    </View>
                  )}
                </View>
              );
              })
            )}
          </>
        )}
        <View style={{ height: 50 }} />
      </ScrollView>
    </SacredBackground>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 56,
    paddingHorizontal: 18,
    paddingBottom: 14,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.primary,
  },
  headerSubtitle: {
    fontSize: 11.5,
    color: '#9CA3AF',
    marginTop: 2,
  },
  tabBar: {
    flexDirection: 'row',
    marginHorizontal: 18,
    marginBottom: 14,
    backgroundColor: 'rgba(0,0,0,0.45)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    padding: 4,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
  },
  tabBtnActive: {
    backgroundColor: COLORS.primary,
  },
  tabText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#9CA3AF',
  },
  tabTextActive: {
    color: '#000',
    fontWeight: '900',
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingBottom: 30,
  },
  centerBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    gap: 12,
  },
  mutedText: {
    color: '#9CA3AF',
    fontSize: 13,
    textAlign: 'center',
  },
  introCard: {
    backgroundColor: 'rgba(12, 12, 18, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.25)',
    borderRadius: 18,
    padding: 18,
    alignItems: 'center',
    marginBottom: 16,
  },
  introTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFF',
    textAlign: 'center',
    marginBottom: 6,
  },
  introDesc: {
    fontSize: 12.5,
    color: '#A1A1AA',
    textAlign: 'center',
    lineHeight: 19,
  },
  emptyCard: {
    backgroundColor: 'rgba(12, 14, 22, 0.65)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 16,
    padding: 22,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13,
    color: '#A1A1AA',
    fontStyle: 'italic',
    textAlign: 'center',
    lineHeight: 20,
  },
  lessonCard: {
    backgroundColor: 'rgba(12, 14, 22, 0.82)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.24)',
    borderRadius: 16,
    marginBottom: 12,
    overflow: 'hidden',
  },
  lessonHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  lessonTitle: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '800',
    color: '#FFF',
    paddingRight: 10,
    lineHeight: 20,
  },
  lessonBody: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
  },
  bodyText: {
    fontSize: 13,
    color: '#D4D4D8',
    lineHeight: 21,
  },
  subCard: {
    marginTop: 10,
    backgroundColor: 'rgba(0,0,0,0.45)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 12,
    overflow: 'hidden',
  },
  subHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
  },
  subTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: '#FDE68A',
    paddingRight: 8,
  },
  subBody: {
    paddingHorizontal: 12,
    paddingBottom: 12,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
});
