import SacredBackground from '@/components/SacredBackground';
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, ActivityIndicator, Alert, Keyboard } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
// @ts-ignore
import tzlookup from 'tz-lookup';
import { getMe, updateProfile, changePassword, logout as apiLogout, deleteAccount } from '@/src/core/api/client';
import { COLORS, SIZES } from '@/src/theme';
import { useProgress } from '@/src/context/ProgressContext';

const ROLE_LABELS: Record<string, { label: string; badgeStyle: any; textStyle: any }> = {
  free: {
    label: 'ÜCRETSİZ ÜYELİK',
    badgeStyle: { backgroundColor: 'rgba(255,255,255,0.05)', borderColor: 'rgba(255,255,255,0.1)' },
    textStyle: { color: '#A0A0B0' }
  },
  apprentice: {
    label: 'Çıraklık (Seviye 1)',
    badgeStyle: { backgroundColor: 'rgba(217,119,6,0.1)', borderColor: 'rgba(217,119,6,0.5)' },
    textStyle: { color: '#F59E0B' }
  },
  journeyman: {
    label: 'Kalfalık (Seviye 2)',
    badgeStyle: { backgroundColor: 'rgba(59,130,246,0.1)', borderColor: 'rgba(59,130,246,0.5)' },
    textStyle: { color: '#3B82F6' }
  },
  master: {
    label: 'Ustalık (Seviye 3)',
    badgeStyle: { backgroundColor: 'rgba(212,175,55,0.1)', borderColor: 'rgba(212,175,55,0.5)' },
    textStyle: { color: COLORS.primary }
  },
  admin: {
    label: 'Yönetici (Admin)',
    badgeStyle: { backgroundColor: 'rgba(239,68,68,0.1)', borderColor: 'rgba(239,68,68,0.5)' },
    textStyle: { color: '#EF4444' }
  }
};

export default function ProfileScreen() {
  const router = useRouter();
  const { role, refresh: refreshProgress } = useProgress();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');

  // Analizler İçin İsteğe Bağlı Doğum Bilgileri
  const [analysisGivenName, setAnalysisGivenName] = useState('');
  const [analysisSurname, setAnalysisSurname] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [birthTime, setBirthTime] = useState('');
  const [birthCity, setBirthCity] = useState<any>(null);
  const [birthCityQuery, setBirthCityQuery] = useState('');
  const [birthCitySuggestions, setBirthCitySuggestions] = useState<any[]>([]);
  const [showBirthCityDropdown, setShowBirthCityDropdown] = useState(false);

  const [currentCity, setCurrentCity] = useState<any>(null);
  const [currentCityQuery, setCurrentCityQuery] = useState('');
  const [currentCitySuggestions, setCurrentCitySuggestions] = useState<any[]>([]);
  const [showCurrentCityDropdown, setShowCurrentCityDropdown] = useState(false);

  // Password change states
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdLoading, setPwdLoading] = useState(false);
  const [showPwdSection, setShowPwdSection] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, []);

  const searchCityList = async (q: string): Promise<any[]> => {
    const trimmed = q.trim();
    if (trimmed.length < 2) return [];
    try {
      const res = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(trimmed)}&count=6&language=tr&format=json`
      );
      const data = await res.json();
      if (!Array.isArray(data?.results)) return [];
      return data.results.map((item: any) => {
        const lat = Number(item.latitude);
        const lon = Number(item.longitude);
        let tz = item.timezone || 'Europe/Istanbul';
        try {
          tz = tzlookup(lat, lon) || tz;
        } catch { }
        return {
          name: item.name,
          country: item.country || '',
          admin1: item.admin1 || '',
          lat,
          lon,
          tz,
          latitude: lat,
          longitude: lon,
          timezone: tz,
        };
      });
    } catch {
      return [];
    }
  };

  useEffect(() => {
    if (!showBirthCityDropdown || birthCityQuery.trim().length < 2) {
      setBirthCitySuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      setBirthCitySuggestions(await searchCityList(birthCityQuery));
    }, 350);
    return () => clearTimeout(timer);
  }, [birthCityQuery, showBirthCityDropdown]);

  useEffect(() => {
    if (!showCurrentCityDropdown || currentCityQuery.trim().length < 2) {
      setCurrentCitySuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      setCurrentCitySuggestions(await searchCityList(currentCityQuery));
    }, 350);
    return () => clearTimeout(timer);
  }, [currentCityQuery, showCurrentCityDropdown]);

  const formatDateInput = (text: string) => {
    const cleaned = text.replace(/\D/g, '').slice(0, 8);
    let out = cleaned.slice(0, 4);
    if (cleaned.length > 4) out += '-' + cleaned.slice(4, 6);
    if (cleaned.length > 6) out += '-' + cleaned.slice(6, 8);
    setBirthDate(out);
  };

  const formatTimeInput = (text: string) => {
    const cleaned = text.replace(/\D/g, '').slice(0, 4);
    let out = cleaned.slice(0, 2);
    if (cleaned.length > 2) out += ':' + cleaned.slice(2, 4);
    setBirthTime(out);
  };

  const fetchProfile = async () => {
    try {
      const me: any = await getMe();
      setFullName(me?.user?.fullName || '');
      setEmail(me?.user?.email || '');
      const bp = me?.birthProfile || me?.user;
      if (bp?.analysisGivenName || bp?.analysisSurname) {
        setAnalysisGivenName(bp.analysisGivenName || '');
        setAnalysisSurname(bp.analysisSurname || '');
      } else if (bp?.analysisFullName) {
        const parts = String(bp.analysisFullName).trim().split(/\s+/).filter(Boolean);
        if (parts.length <= 1) {
          setAnalysisGivenName(parts[0] || '');
          setAnalysisSurname('');
        } else {
          setAnalysisGivenName(parts.slice(0, -1).join(' '));
          setAnalysisSurname(parts[parts.length - 1]);
        }
      }
      if (bp?.birthDate) setBirthDate(bp.birthDate);
      if (bp?.birthTime) setBirthTime(bp.birthTime);
      if (bp?.birthCity) {
        setBirthCity(bp.birthCity);
        setBirthCityQuery(
          `${bp.birthCity.name}${bp.birthCity.country ? `, ${bp.birthCity.country}` : ''}`
        );
      }
      if (bp?.currentCity) {
        setCurrentCity(bp.currentCity);
        setCurrentCityQuery(
          `${bp.currentCity.name}${bp.currentCity.country ? `, ${bp.currentCity.country}` : ''}`
        );
      }
    } catch (error: any) {
      Alert.alert('Hata', 'Profil bilgileri alınamadı.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!fullName.trim()) {
      Alert.alert('Uyarı', 'Lütfen adınızı giriniz.');
      return;
    }
    if (birthDate.trim()) {
      const m = birthDate.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
      const yr = m ? Number(m[1]) : NaN;
      const maxYear = new Date().getFullYear();
      if (!m || !Number.isFinite(yr) || yr < 1900 || yr > maxYear) {
        Alert.alert('Geçersiz Doğum Tarihi', `Lütfen YYYY-AA-GG formatında geçerli bir yıl girin (1900 – ${maxYear}).`);
        return;
      }
    }
    if (birthTime.trim() && !/^\d{2}:\d{2}$/.test(birthTime.trim())) {
      Alert.alert('Geçersiz Saat', 'Lütfen doğum saatini SS:DD formatında girin (örn. 14:30).');
      return;
    }

    setSaving(true);
    try {
      const combinedAnalysisName = [analysisGivenName.trim(), analysisSurname.trim()]
        .filter(Boolean)
        .join(' ');
      await updateProfile({
        fullName: fullName.trim(),
        analysisGivenName: analysisGivenName.trim() || null,
        analysisSurname: analysisSurname.trim() || null,
        analysisFullName: combinedAnalysisName || null,
        birthDate: birthDate.trim() || null,
        birthTime: birthTime.trim() || null,
        birthCity: birthCity || null,
        currentCity: currentCity || null,
      });
      await refreshProgress();
      Alert.alert('Başarılı', 'Profiliniz ve doğum bilgileriniz başarıyla güncellendi.');
    } catch (error: any) {
      Alert.alert('Hata', error.message || 'Güncelleme başarısız.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdatePassword = async () => {
    if (password !== confirmPassword) {
      Alert.alert('Hata', 'Şifreler uyuşmuyor.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Hata', 'Şifre en az 6 karakter olmalıdır.');
      return;
    }

    setPwdLoading(true);
    try {
      await changePassword(password.trim());
      Alert.alert('Başarılı', 'Şifreniz başarıyla güncellendi!');
      setPassword('');
      setConfirmPassword('');
      setShowPwdSection(false);
    } catch (error: any) {
      Alert.alert('Hata', error.message || 'Şifre güncellenirken bir hata oluştu.');
    } finally {
      setPwdLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await apiLogout();
      router.replace('/(auth)/login');
    } catch (err: any) {
      console.error('Çıkış hatası:', err);
    }
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Hesabımı Kalıcı Olarak Sil',
      'Hesabınızı ve tüm kişisel ilerleme/analiz verilerinizi kalıcı olarak silmek istediğinize emin misiniz? Bu işlem geri alınamaz.',
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Evet, Hesabımı Sil',
          style: 'destructive',
          onPress: async () => {
            setDeletingAccount(true);
            try {
              await deleteAccount();
              Alert.alert('Hesap Silindi', 'Hesabınız ve tüm verileriniz kalıcı olarak silinmiştir.');
              router.replace('/(auth)/login');
            } catch (err: any) {
              Alert.alert('Hata', err?.message || 'Hesap silinirken bir hata oluştu.');
            } finally {
              setDeletingAccount(false);
            }
          }
        }
      ]
    );
  };

  const roleMeta = ROLE_LABELS[role] || ROLE_LABELS.free;

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <SacredBackground>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* Back Button */}
        <TouchableOpacity 
          onPress={() => router.canGoBack() ? router.back() : router.replace('/(dashboard)')} 
          style={styles.backBtn}
        >
          <Ionicons name="arrow-back" size={16} color={COLORS.textMuted} />
        </TouchableOpacity>

        {/* Header Profile Icon & Title */}
        <View style={styles.avatarHeader}>
          <View style={styles.avatarContainer}>
            <Ionicons name="person-outline" size={32} color={COLORS.primary} />
          </View>
          <Text style={styles.headerTitle}>Profil Ayarları</Text>
          <Text style={styles.headerSubtitle}>Kişisel bilgilerinizi güncelleyin</Text>
        </View>

        {/* Form Fields */}
        <View style={styles.formContainer}>
          {/* Ad Soyad */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>AD SOYAD</Text>
            <View style={styles.inputWrapper}>
              <Ionicons name="person-outline" size={16} color={COLORS.textMuted} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                value={fullName}
                onChangeText={setFullName}
                placeholder="Adınız Soyadınız"
                placeholderTextColor={COLORS.textMuted}
              />
            </View>
          </View>

          {/* E-Posta */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>E-POSTA</Text>
            <View style={[styles.inputWrapper, styles.disabledInputWrapper]}>
              <Ionicons name="mail-outline" size={16} color="rgba(160, 160, 176, 0.5)" style={styles.inputIcon} />
              <TextInput
                style={[styles.input, styles.disabledInput]}
                value={email}
                editable={false}
              />
            </View>
            <Text style={styles.hintText}>E-posta adresiniz güvenlik sebebiyle değiştirilemez.</Text>
          </View>

          {/* Analizler İçin İsteğe Bağlı Doğum Bilgileri */}
          <View style={{ backgroundColor: 'rgba(0,0,0,0.35)', borderWidth: 1, borderColor: 'rgba(212,175,55,0.28)', borderRadius: 16, padding: 14, marginBottom: 16 }}>
            <Text style={{ fontSize: 11, fontWeight: '900', color: COLORS.primary, letterSpacing: 0.6 }}>
              ✨ ANALİZLER İÇİN DOĞUM BİLGİLERİM (İSTEĞE BAĞLI)
            </Text>
            <Text style={{ fontSize: 11, color: COLORS.textMuted, marginTop: 4, marginBottom: 12, lineHeight: 16 }}>
              Bir kez kaydettiğinizde tüm analiz ekranlarında otomatik doldurulur.
            </Text>

            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 8 }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>ÖZ ADINIZ (VARSA 2. AD)</Text>
                <View style={styles.inputWrapper}>
                  <Ionicons name="person-outline" size={16} color={COLORS.textMuted} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    value={analysisGivenName}
                    onChangeText={setAnalysisGivenName}
                    placeholder="Örn: Enis Şahide"
                    placeholderTextColor={COLORS.textMuted}
                  />
                </View>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>SOYADINIZ</Text>
                <View style={styles.inputWrapper}>
                  <TextInput
                    style={[styles.input, { paddingLeft: 10 }]}
                    value={analysisSurname}
                    onChangeText={setAnalysisSurname}
                    placeholder="Örn: Kesik"
                    placeholderTextColor={COLORS.textMuted}
                  />
                </View>
              </View>
            </View>
            <Text style={{ fontSize: 10, color: COLORS.textMuted, marginBottom: 12, lineHeight: 14 }}>
              Çift isminiz varsa her iki adınızı da sol kutuya, soyadınızı sağ kutuya yazın.
            </Text>

            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>DOĞUM TARİHİ</Text>
                <View style={styles.inputWrapper}>
                  <TextInput
                    style={[styles.input, { paddingLeft: 10 }]}
                    value={birthDate}
                    onChangeText={formatDateInput}
                    placeholder="1990-05-15"
                    placeholderTextColor={COLORS.textMuted}
                    keyboardType="numeric"
                    maxLength={10}
                  />
                </View>
              </View>
              <View style={{ width: 110 }}>
                <Text style={styles.label}>DOĞUM SAATİ</Text>
                <View style={styles.inputWrapper}>
                  <TextInput
                    style={[styles.input, { paddingLeft: 10 }]}
                    value={birthTime}
                    onChangeText={formatTimeInput}
                    placeholder="14:30"
                    placeholderTextColor={COLORS.textMuted}
                    keyboardType="numeric"
                    maxLength={5}
                  />
                </View>
              </View>
            </View>

            <View style={{ marginBottom: 12 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={styles.label}>DOĞUM YERİ / ŞEHRİ</Text>
                {birthCity && (
                  <TouchableOpacity onPress={() => { setBirthCity(null); setBirthCityQuery(''); }}>
                    <Text style={{ fontSize: 10.5, color: '#FCA5A5', fontWeight: '700' }}>Temizle</Text>
                  </TouchableOpacity>
                )}
              </View>
              <View style={styles.inputWrapper}>
                <Ionicons name="location-outline" size={16} color={COLORS.textMuted} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  value={birthCityQuery}
                  onChangeText={(t) => { setBirthCityQuery(t); setShowBirthCityDropdown(true); }}
                  onFocus={() => setShowBirthCityDropdown(true)}
                  placeholder="Şehir ara (örn. Antalya)..."
                  placeholderTextColor={COLORS.textMuted}
                />
              </View>
              {showBirthCityDropdown && birthCitySuggestions.length > 0 && (
                <View style={{ backgroundColor: '#121520', borderWidth: 1, borderColor: 'rgba(212,175,55,0.35)', borderRadius: 10, marginTop: 4, overflow: 'hidden' }}>
                  {birthCitySuggestions.map((item, idx) => (
                    <TouchableOpacity
                      key={`bc-${idx}`}
                      onPress={() => {
                        setBirthCity(item);
                        setBirthCityQuery(`${item.name}${item.country ? `, ${item.country}` : ''}`);
                        setShowBirthCityDropdown(false);
                        Keyboard.dismiss();
                      }}
                      style={{ paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)' }}
                    >
                      <Text style={{ fontSize: 12.5, color: '#FFF', fontWeight: '700' }}>
                        {item.name}{item.admin1 ? `, ${item.admin1}` : ''}{item.country ? ` (${item.country})` : ''}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>

            <View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={styles.label}>BULUNDUĞUNUZ ŞEHİR (OPSİYONEL)</Text>
                {currentCity && (
                  <TouchableOpacity onPress={() => { setCurrentCity(null); setCurrentCityQuery(''); }}>
                    <Text style={{ fontSize: 10.5, color: '#FCA5A5', fontWeight: '700' }}>Temizle</Text>
                  </TouchableOpacity>
                )}
              </View>
              <View style={styles.inputWrapper}>
                <Ionicons name="compass-outline" size={16} color={COLORS.textMuted} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  value={currentCityQuery}
                  onChangeText={(t) => { setCurrentCityQuery(t); setShowCurrentCityDropdown(true); }}
                  onFocus={() => setShowCurrentCityDropdown(true)}
                  placeholder="Gezegen saatleri için (boşsa doğum şehri)"
                  placeholderTextColor={COLORS.textMuted}
                />
              </View>
              {showCurrentCityDropdown && currentCitySuggestions.length > 0 && (
                <View style={{ backgroundColor: '#121520', borderWidth: 1, borderColor: 'rgba(212,175,55,0.35)', borderRadius: 10, marginTop: 4, overflow: 'hidden' }}>
                  {currentCitySuggestions.map((item, idx) => (
                    <TouchableOpacity
                      key={`cc-${idx}`}
                      onPress={() => {
                        setCurrentCity(item);
                        setCurrentCityQuery(`${item.name}${item.country ? `, ${item.country}` : ''}`);
                        setShowCurrentCityDropdown(false);
                        Keyboard.dismiss();
                      }}
                      style={{ paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)' }}
                    >
                      <Text style={{ fontSize: 12.5, color: '#FFF', fontWeight: '700' }}>
                        {item.name}{item.admin1 ? `, ${item.admin1}` : ''}{item.country ? ` (${item.country})` : ''}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          </View>

          {/* VIP Seviyeniz Card */}
          <View style={styles.vipCard}>
            <View style={styles.vipLeft}>
              <Ionicons name="ribbon-outline" size={20} color={COLORS.primary} style={{ marginRight: 12 }} />
              <View>
                <Text style={styles.vipTitle}>VIP Seviyeniz</Text>
                <Text style={styles.vipSubtitle}>Kazanılan İnisiyasyon Seviyesi</Text>
              </View>
            </View>
            <View style={[styles.vipBadge, roleMeta.badgeStyle]}>
              <Text style={[styles.vipBadgeText, roleMeta.textStyle]}>{roleMeta.label}</Text>
            </View>
          </View>

          {/* Save Button */}
          <TouchableOpacity 
            style={styles.saveBtn} 
            onPress={handleSave} 
            disabled={saving}
            activeOpacity={0.8}
          >
            {saving ? (
              <ActivityIndicator color="#000" />
            ) : (
              <Text style={styles.saveBtnText}>Değişiklikleri Kaydet</Text>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.divider} />

        {/* Change Password Section */}
        <View style={styles.passwordSection}>
          <TouchableOpacity 
            style={styles.pwdToggleHeader} 
            onPress={() => setShowPwdSection(!showPwdSection)}
            activeOpacity={0.7}
          >
            <Text style={styles.pwdToggleText}>ŞİFRE DEĞİŞTİR</Text>
            <Text style={styles.pwdToggleArrow}>{showPwdSection ? '▲' : '▼'}</Text>
          </TouchableOpacity>

          {showPwdSection && (
            <View style={styles.pwdForm}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>YENİ ŞİFRE</Text>
                <View style={styles.inputWrapper}>
                  <Ionicons name="lock-closed-outline" size={16} color={COLORS.textMuted} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Yeni Şifreniz"
                    placeholderTextColor={COLORS.textMuted}
                    secureTextEntry
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>ŞİFRE TEKRAR</Text>
                <View style={styles.inputWrapper}>
                  <Ionicons name="lock-closed-outline" size={16} color={COLORS.textMuted} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    placeholder="Yeni Şifreniz (Tekrar)"
                    placeholderTextColor={COLORS.textMuted}
                    secureTextEntry
                  />
                </View>
              </View>

              <TouchableOpacity 
                style={styles.pwdUpdateBtn} 
                onPress={handleUpdatePassword} 
                disabled={pwdLoading}
                activeOpacity={0.8}
              >
                {pwdLoading ? (
                  <ActivityIndicator color={COLORS.primary} />
                ) : (
                  <Text style={styles.pwdUpdateBtnText}>Şifreyi Güncelle</Text>
                )}
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View style={styles.divider} />

        {/* Logout Button */}
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.8}>
          <Ionicons name="log-out-outline" size={16} color="#FF453A" style={{ marginRight: 8 }} />
          <Text style={styles.logoutBtnText}>Çıkış Yap</Text>
        </TouchableOpacity>

        {/* Delete Account Button (Apple App Store Guideline 5.1.1v Mandatory) */}
        <TouchableOpacity
          style={[styles.logoutBtn, { marginTop: 14, borderColor: 'rgba(239,68,68,0.45)', backgroundColor: 'rgba(239,68,68,0.08)' }]}
          onPress={handleDeleteAccount}
          disabled={deletingAccount}
          activeOpacity={0.8}
        >
          {deletingAccount ? (
            <ActivityIndicator color="#FF453A" />
          ) : (
            <>
              <Ionicons name="trash-outline" size={16} color="#FF453A" style={{ marginRight: 8 }} />
              <Text style={styles.logoutBtnText}>Hesabımı Kalıcı Olarak Sil</Text>
            </>
          )}
        </TouchableOpacity>

        <View style={{ height: 60 }} />
      </ScrollView>
    </SacredBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  scrollContent: { padding: 24, paddingTop: 60 },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  avatarHeader: {
    alignItems: 'center',
    marginBottom: 32,
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#0A0A0A',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 4,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 6,
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#A0A0B0',
  },
  formContainer: {
    gap: 20,
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#A0A0B0',
    letterSpacing: 1,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0A0A0A',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 52,
  },
  disabledInputWrapper: {
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
    height: '100%',
  },
  disabledInput: {
    color: 'rgba(255, 255, 255, 0.5)',
  },
  hintText: {
    fontSize: 10,
    color: 'rgba(160, 160, 176, 0.65)',
    fontStyle: 'italic',
    paddingLeft: 4,
  },
  vipCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 16,
    padding: 16,
    marginTop: 10,
  },
  vipLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  vipTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#A0A0B0',
    marginBottom: 2,
  },
  vipSubtitle: {
    fontSize: 10,
    color: 'rgba(160, 160, 176, 0.7)',
  },
  vipBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
  },
  vipBadgeText: {
    fontSize: 9,
    fontWeight: 'bold',
  },
  saveBtn: {
    backgroundColor: COLORS.primary,
    height: 52,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  saveBtnText: {
    color: '#000000',
    fontSize: 14,
    fontWeight: 'bold',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginVertical: 24,
  },
  passwordSection: {
    gap: 16,
  },
  pwdToggleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pwdToggleText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: COLORS.primary,
    letterSpacing: 1,
  },
  pwdToggleArrow: {
    fontSize: 10,
    color: COLORS.primary,
  },
  pwdForm: {
    gap: 16,
    marginTop: 8,
  },
  pwdUpdateBtn: {
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.5)',
    backgroundColor: 'rgba(212, 175, 55, 0.05)',
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  pwdUpdateBtnText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: 'bold',
  },
  logoutBtn: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: 'rgba(255, 69, 58, 0.3)',
    backgroundColor: 'rgba(255, 69, 58, 0.05)',
    height: 52,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoutBtnText: {
    color: '#FF453A',
    fontSize: 14,
    fontWeight: 'bold',
  },
});
