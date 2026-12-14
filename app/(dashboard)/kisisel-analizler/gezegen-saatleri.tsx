import SacredBackground from '@/components/SacredBackground';
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity, TextInput, Keyboard, LayoutAnimation, UIManager, Platform, Switch, Modal, NativeModules, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
// @ts-ignore
import tzlookup from 'tz-lookup';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getPlanetaryHours, getPlanetInfo, PlanetaryHour, getDayRulerSymbol, PLANET_DAY_GUIDELINES, PLANET_HOUR_GUIDELINES, getHourDayHarmony } from '@/src/features/astrology/engine/PlanetaryHours';
import { COLORS, SIZES } from '@/src/theme';
import { refreshAllAlarms, getAlarmRules, addAlarmRule, removeAlarmRule, updateAlarmRule, AlarmRule } from '@/src/utils/AlarmManager';

const REPEAT_OPTIONS = [
  { label: 'Tek sefer', value: 'once' },
  { label: 'Her zaman', value: 'always' },
  { label: 'Hafta içi', value: 'weekday' },
  { label: 'Hafta sonu', value: 'weekend' },
  { label: 'Pazartesileri', value: 'monday' },
  { label: 'Salıları', value: 'tuesday' },
  { label: 'Çarşambaları', value: 'wednesday' },
  { label: 'Perşembeleri', value: 'thursday' },
  { label: 'Cumaları', value: 'friday' },
  { label: 'Cumartesileri', value: 'saturday' },
  { label: 'Pazarları', value: 'sunday' },
];

const DAY_OPTIONS = [
  { label: 'Her gün', value: 'always' },
  { label: 'Hafta içi', value: 'weekday' },
  { label: 'Hafta sonu', value: 'weekend' },
  { label: 'Pazartesi', value: 'monday' },
  { label: 'Salı', value: 'tuesday' },
  { label: 'Çarşamba', value: 'wednesday' },
  { label: 'Perşembe', value: 'thursday' },
  { label: 'Cuma', value: 'friday' },
  { label: 'Cumartesi', value: 'saturday' },
  { label: 'Pazar', value: 'sunday' },
];

const FREQ_OPTIONS = [
  { label: 'Tek sefer', value: 'once' },
  { label: 'Her hafta', value: 'repeat' },
];

const DAYS_OF_WEEK_ENG = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

const getUIDayFromRule = (rule: AlarmRule): string => {
  if (rule.repeatType === 'once') {
    if (rule.targetDate) {
      const date = new Date(rule.targetDate);
      return DAYS_OF_WEEK_ENG[date.getDay()];
    }
    return 'always';
  }
  return rule.repeatType;
};

const getUIFrequencyFromRepeatType = (repeatType: string): string => {
  return repeatType === 'once' ? 'once' : 'repeat';
};

const resolveRuleParams = (
  planet: string,
  offsetMinutes: number,
  uiDay: string,
  uiFreq: string,
  selectedDate: Date,
  lat: number,
  lon: number
) => {
  if (uiFreq === 'once') {
    let targetDayObj = new Date(selectedDate);
    
    if (uiDay !== 'always' && uiDay !== 'weekday' && uiDay !== 'weekend') {
      const targetDayIndex = DAYS_OF_WEEK_ENG.indexOf(uiDay);
      const currentDayIndex = targetDayObj.getDay();
      let daysDiff = targetDayIndex - currentDayIndex;
      if (daysDiff < 0) daysDiff += 7;
      targetDayObj.setDate(targetDayObj.getDate() + daysDiff);
    }
    
    return {
      repeatType: 'once' as const,
      targetDate: targetDayObj.toISOString().split('T')[0],
    };
  } else {
    return {
      repeatType: uiDay as any,
      targetDate: undefined,
    };
  }
};


const PLANET_OPTIONS = [
  { label: 'Satürn ♄', value: 'Saturn' },
  { label: 'Jüpiter ♃', value: 'Jupiter' },
  { label: 'Mars ♂', value: 'Mars' },
  { label: 'Güneş ☉', value: 'Sun' },
  { label: 'Venüs ♀', value: 'Venus' },
  { label: 'Merkür ☿', value: 'Mercury' },
  { label: 'Ay ☽', value: 'Moon' },
];

const MINS_OPTIONS = [
  { label: '45 dk önce', value: -45 },
  { label: '30 dk önce', value: -30 },
  { label: '20 dk önce', value: -20 },
  { label: '15 dk önce', value: -15 },
  { label: '10 dk önce', value: -10 },
  { label: '5 dk önce', value: -5 },
  { label: 'Tam vaktinde', value: 0 },
  { label: '5 dk sonra', value: 5 },
  { label: '10 dk sonra', value: 10 },
  { label: '15 dk sonra', value: 15 },
  { label: '20 dk sonra', value: 20 },
  { label: '30 dk sonra', value: 30 },
  { label: '45 dk sonra', value: 45 },
];

export default function GezegenSaatleriScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [hoursData, setHoursData] = useState<{ dayHours: PlanetaryHour[], nightHours: PlanetaryHour[], allHours?: PlanetaryHour[], sunrise: Date, sunset: Date } | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [expandedHour, setExpandedHour] = useState<string | null>(null);
  
  // Rules and Settings State
  const [alarmRules, setAlarmRules] = useState<AlarmRule[]>([]);
  const [quietHours, setQuietHours] = useState<boolean>(true);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [activeAlarms, setActiveAlarms] = useState<string[]>([]);
  const [currentCoords, setCurrentCoords] = useState<{lat: number, lon: number} | null>(null);

  // Reusable custom picker state
  const [customPickerVisible, setCustomPickerVisible] = useState(false);
  const [customPickerTitle, setCustomPickerTitle] = useState('');
  const [customPickerOptions, setCustomPickerOptions] = useState<{ label: string, value: any }[]>([]);
  const [customPickerSelectedValue, setCustomPickerSelectedValue] = useState<any>(null);
  const [customPickerCallback, setCustomPickerCallback] = useState<(value: any) => void>(() => {});

  // Add Alarm State
  const [showAddAlarmModal, setShowAddAlarmModal] = useState(false);
  const [newAlarmPlanet, setNewAlarmPlanet] = useState('Jupiter');
  const [newAlarmOffset, setNewAlarmOffset] = useState(0);
  const [newAlarmDay, setNewAlarmDay] = useState('always');
  const [newAlarmFreq, setNewAlarmFreq] = useState('once');

  // Planet specific alarms modal state
  const [planetAlarmsModalVisible, setPlanetAlarmsModalVisible] = useState(false);
  const [selectedPlanetForAlarms, setSelectedPlanetForAlarms] = useState('Jupiter');

  if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  }

  const [cityInput, setCityInput] = useState('');
  const [currentLocationName, setCurrentLocationName] = useState<string | null>(null);
  const [timezone, setTimezone] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [appointmentTime, setAppointmentTime] = useState<string>('');
  const [futureModalVisible, setFutureModalVisible] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [draftDate, setDraftDate] = useState<Date>(new Date());
  const [draftHasTime, setDraftHasTime] = useState<boolean>(false);
  const [draftHour, setDraftHour] = useState<number>(14);
  const [draftMinute, setDraftMinute] = useState<number>(0);
  const [showWidget, setShowWidget] = useState(false);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const isSameCalendarDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  const buildZonedDate = (year: number, monthIndex: number, day: number, hour: number, minute: number, tz?: string | null): Date => {
    if (!tz) return new Date(year, monthIndex, day, hour, minute, 0, 0);
    try {
      const utcGuess = new Date(Date.UTC(year, monthIndex, day, hour, minute, 0, 0));
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).formatToParts(utcGuess);
      const getPart = (type: string) => parseInt(parts.find((p) => p.type === type)?.value || '0', 10);
      const h = getPart('hour') === 24 ? 0 : getPart('hour');
      const asUtc = Date.UTC(getPart('year'), getPart('month') - 1, getPart('day'), h, getPart('minute'), 0, 0);
      const diffMs = asUtc - utcGuess.getTime();
      return new Date(utcGuess.getTime() - diffMs);
    } catch {
      return new Date(year, monthIndex, day, hour, minute, 0, 0);
    }
  };

  const getQueryMoment = (baseDate: Date, timeStr: string, tz?: string | null): Date => {
    if (timeStr && /^\d{2}:\d{2}$/.test(timeStr)) {
      const [hh, mm] = timeStr.split(':').map(Number);
      return buildZonedDate(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate(), hh, mm, tz);
    }
    const now = new Date();
    if (isSameCalendarDay(baseDate, now)) {
      return now;
    }
    return buildZonedDate(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate(), 12, 0, tz);
  };

  const getNext7Days = () => {
    const days = [];
    const today = new Date();
    
    let baseDate = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12, 0, 0, 0);
    if (currentCoords) {
      try {
        const todayHours = getPlanetaryHours(today, currentCoords.lat, currentCoords.lon);
        const sr = new Date(todayHours.sunrise);
        baseDate = new Date(sr.getFullYear(), sr.getMonth(), sr.getDate(), 12, 0, 0, 0);
      } catch (e) {}
    }
    
    for (let i = 0; i < 7; i++) {
      const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + i, 12, 0, 0, 0);
      days.push(d);
    }
    return days;
  };

  const datesList = getNext7Days();
  const isIn7DayStrip = datesList.some((d) => isSameCalendarDay(d, selectedDate));
  const isTodaySelected = datesList.length > 0 ? isSameCalendarDay(datesList[0], selectedDate) : isSameCalendarDay(selectedDate, new Date());

  const shiftSelectedDay = (deltaDays: number) => {
    setSelectedDate((prev) => new Date(prev.getFullYear(), prev.getMonth(), prev.getDate() + deltaDays, 12, 0, 0, 0));
  };

  const handleResetToToday = () => {
    const base = datesList.length > 0 ? datesList[0] : new Date();
    setSelectedDate(new Date(base));
    setAppointmentTime('');
  };

  const openFutureModal = () => {
    setDraftDate(new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate(), 12, 0, 0, 0));
    setCalendarMonth(new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1));
    if (appointmentTime && /^\d{2}:\d{2}$/.test(appointmentTime)) {
      const [hh, mm] = appointmentTime.split(':').map(Number);
      setDraftHasTime(true);
      setDraftHour(hh);
      setDraftMinute(mm);
    } else {
      setDraftHasTime(false);
    }
    setFutureModalVisible(true);
  };

  const applyFutureQuery = () => {
    setSelectedDate(new Date(draftDate.getFullYear(), draftDate.getMonth(), draftDate.getDate(), 12, 0, 0, 0));
    if (draftHasTime) {
      setAppointmentTime(`${String(draftHour).padStart(2, '0')}:${String(draftMinute).padStart(2, '0')}`);
    } else {
      setAppointmentTime('');
    }
    setFutureModalVisible(false);
  };

  const getCalendarDaysGrid = (monthRef: Date): (Date | null)[] => {
    const year = monthRef.getFullYear();
    const month = monthRef.getMonth();
    const firstDayOfMonth = new Date(year, month, 1);
    // Monday = 0 ... Sunday = 6
    const startOffset = (firstDayOfMonth.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: (Date | null)[] = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push(new Date(year, month, day, 12, 0, 0, 0));
    }
    return cells;
  };

  const loadRules = async () => {
    try {
      const rules = await getAlarmRules();
      setAlarmRules(rules);
    } catch (e) {}
  };

  // 1. Initial Load of Location and Settings on Mount
  useEffect(() => {
    const initLocation = async () => {
      try {
        const savedWidget = await AsyncStorage.getItem('@show_planetary_widget');
        setShowWidget(savedWidget !== 'false');
        const sQuiet = await AsyncStorage.getItem('@quiet_hours');
        if (sQuiet) setQuietHours(sQuiet === 'true');
        const sAlarms = await AsyncStorage.getItem('@active_alarms');
        if (sAlarms) setActiveAlarms(JSON.parse(sAlarms));

        await loadRules();

        const savedLocation = await AsyncStorage.getItem('last_planet_hours_location');
        if (savedLocation) {
          const { lat, lon, name, tz } = JSON.parse(savedLocation);
          
          // Determine the correct initial planetary day based on the saved location's sunrise
          const today = new Date();
          const todayHours = getPlanetaryHours(today, lat, lon);
          const initialDate = new Date(todayHours.sunrise);

          setCityInput(name);
          setCurrentLocationName(name);
          setTimezone(tz);
          setCurrentCoords({lat, lon});
          setSelectedDate(initialDate);
          setLoading(true);
        }
      } catch (e) {}
    };
    initLocation();

    const timer = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  // 2. Load Hours When Selected Date, Appointment Time, or Coordinates Change
  useEffect(() => {
    if (!currentCoords || !timezone) return;
    const queryMoment = getQueryMoment(selectedDate, appointmentTime, timezone);
    loadHoursFromCoords(currentCoords.lat, currentCoords.lon, currentLocationName || cityInput, timezone, queryMoment);
    
    // Top up alarms
    refreshAllAlarms(currentCoords.lat, currentCoords.lon, timezone).then(actives => {
      setActiveAlarms(actives);
    });
  }, [selectedDate, appointmentTime, currentCoords]);

  useEffect(() => {
    if (!cityInput.trim() || cityInput.trim().length < 3) {
      setSuggestions([]);
      return;
    }

    const fetchSuggestions = async () => {
      try {
        const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(cityInput)}`, {
          headers: {
            'User-Agent': '7LayersApp/1.0 (Contact: admin@7layers.com)',
            'Accept-Language': 'tr-TR'
          }
        });
        if (response.ok) {
          const data = await response.json();
          if (data && Array.isArray(data)) {
            setSuggestions(data.map((item: any) => ({
              displayName: item.display_name,
              lat: parseFloat(item.lat),
              lon: parseFloat(item.lon),
              shortName: item.name || item.display_name.split(',')[0]
            })));
          }
        }
      } catch (err) {
        // Fail silently for background suggestions
      }
    };

    const delayDebounceFn = setTimeout(() => {
      fetchSuggestions();
    }, 600);

    return () => clearTimeout(delayDebounceFn);
  }, [cityInput]);

  const loadHoursFromCoords = (lat: number, lon: number, locationName: string, tz: string, date: Date) => {
    try {
      const data = getPlanetaryHours(date, lat, lon);
      setHoursData({
        dayHours: data.hours.filter(h => h.isDay),
        nightHours: data.hours.filter(h => !h.isDay),
        allHours: data.hours,
        sunrise: data.sunrise,
        sunset: data.sunset
      });
      setCurrentLocationName(locationName);
      setTimezone(tz);
      setErrorMsg(null);
    } catch (err: any) {
      setErrorMsg('Hesaplama sırasında bir hata oluştu: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectSuggestion = (suggestion: any) => {
    const tz = tzlookup(suggestion.lat, suggestion.lon);
    const name = suggestion.shortName.toUpperCase();
    
    const today = new Date();
    let initialDate = new Date(today);
    try {
      const todayHours = getPlanetaryHours(today, suggestion.lat, suggestion.lon);
      initialDate = new Date(todayHours.sunrise);
    } catch (e) {}

    setCityInput(suggestion.shortName);
    setCurrentLocationName(name);
    setTimezone(tz);
    setCurrentCoords({ lat: suggestion.lat, lon: suggestion.lon });
    setSelectedDate(initialDate);
    setLoading(true);
    
    AsyncStorage.setItem('last_planet_hours_location', JSON.stringify({
      lat: suggestion.lat,
      lon: suggestion.lon,
      name: name,
      tz: tz
    })).catch(() => {});
    if (Platform.OS === 'android' && NativeModules.CosmicWidgetModule?.saveLocation) {
      NativeModules.CosmicWidgetModule.saveLocation(suggestion.lat, suggestion.lon, name).catch(() => {});
    }
    
    setSuggestions([]);
    setShowSuggestions(false);
    Keyboard.dismiss();
  };

  const searchCity = async () => {
    if (!cityInput.trim()) return;
    Keyboard.dismiss();
    setLoading(true);
    setErrorMsg(null);
    try {
      let latitude: number | undefined;
      let longitude: number | undefined;

      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(cityInput)}`, {
          headers: {
            'User-Agent': '7LayersApp/1.0 (Contact: admin@7layers.com)',
            'Accept-Language': 'tr-TR'
          }
        });
        
        if (!response.ok) {
          throw new Error('Ağ hatası: Konum servisine ulaşılamadı.');
        }

        const data = await response.json();
        if (data && data.length > 0) {
          latitude = parseFloat(data[0].lat);
          longitude = parseFloat(data[0].lon);
        }

      if (latitude !== undefined && longitude !== undefined) {
        const tz = tzlookup(latitude, longitude);
        const name = cityInput.trim().toUpperCase();
        
        const today = new Date();
        let initialDate = new Date(today);
        try {
          const todayHours = getPlanetaryHours(today, latitude, longitude);
          initialDate = new Date(todayHours.sunrise);
        } catch (e) {}

        setCurrentLocationName(name);
        setTimezone(tz);
        setCurrentCoords({ lat: latitude, lon: longitude });
        setSelectedDate(initialDate);
        
        AsyncStorage.setItem('last_planet_hours_location', JSON.stringify({
          lat: latitude,
          lon: longitude,
          name: name,
          tz: tz
        })).catch(() => {});
        if (Platform.OS === 'android' && NativeModules.CosmicWidgetModule?.saveLocation) {
          NativeModules.CosmicWidgetModule.saveLocation(latitude, longitude, name).catch(() => {});
        }
      } else {
        setErrorMsg('Şehir bulunamadı. Lütfen geçerli bir şehir adı girin (örn: Istanbul).');
        setLoading(false);
      }
    } catch (err: any) {
      setErrorMsg('Arama sırasında hata oluştu: ' + err.message);
      setLoading(false);
    }
  };

  const formatTime = (date: Date, tz?: string | null) => {
    try {
      return date.toLocaleTimeString('tr-TR', { 
        hour: '2-digit', 
        minute: '2-digit',
        timeZone: tz || undefined
      });
    } catch {
      return date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
    }
  };

  const isCurrentHour = (start: Date, end: Date) => {
    return currentTime >= start && currentTime < end;
  };

  const toggleExpand = (id: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedHour(expandedHour === id ? null : id);
  };

  const openCustomPicker = (
    title: string,
    options: { label: string, value: any }[],
    currentVal: any,
    callback: (val: any) => void
  ) => {
    setCustomPickerTitle(title);
    setCustomPickerOptions(options);
    setCustomPickerSelectedValue(currentVal);
    setCustomPickerCallback(() => callback);
    setCustomPickerVisible(true);
  };

  const handleCreateRule = async () => {
    try {
      if (!currentCoords) return;
      const resolved = resolveRuleParams(
        newAlarmPlanet,
        newAlarmOffset,
        newAlarmDay,
        newAlarmFreq,
        selectedDate,
        currentCoords.lat,
        currentCoords.lon
      );

      await addAlarmRule({
        planet: newAlarmPlanet,
        offsetMinutes: newAlarmOffset,
        repeatType: resolved.repeatType,
        actionType: 'notify',
        targetDate: resolved.targetDate,
      });
      await loadRules();
      if (currentCoords) {
        const actives = await refreshAllAlarms(currentCoords.lat, currentCoords.lon, timezone || '');
        setActiveAlarms(actives);
      }
      setShowAddAlarmModal(false);
    } catch (err) {}
  };

  const handleDeleteRule = async (id: string) => {
    try {
      await removeAlarmRule(id);
      await loadRules();
      if (currentCoords) {
        const actives = await refreshAllAlarms(currentCoords.lat, currentCoords.lon, timezone || '');
        setActiveAlarms(actives);
      }
    } catch (err) {}
  };

  const handleUpdateRule = async (id: string, updates: Partial<AlarmRule>) => {
    try {
      await updateAlarmRule(id, updates);
      await loadRules();
      if (currentCoords) {
        const actives = await refreshAllAlarms(currentCoords.lat, currentCoords.lon, timezone || '');
        setActiveAlarms(actives);
      }
    } catch (err) {}
  };

  const handleUpdateRuleDay = async (rule: AlarmRule, newDay: string) => {
    if (!currentCoords) return;
    const resolved = resolveRuleParams(
      rule.planet,
      rule.offsetMinutes,
      newDay,
      getUIFrequencyFromRepeatType(rule.repeatType),
      selectedDate,
      currentCoords.lat,
      currentCoords.lon
    );
    await handleUpdateRule(rule.id, resolved);
  };

  const handleUpdateRuleFreq = async (rule: AlarmRule, newFreq: string) => {
    if (!currentCoords) return;
    const resolved = resolveRuleParams(
      rule.planet,
      rule.offsetMinutes,
      getUIDayFromRule(rule),
      newFreq,
      selectedDate,
      currentCoords.lat,
      currentCoords.lon
    );
    await handleUpdateRule(rule.id, resolved);
  };

  const handleUpdateRuleOffset = async (rule: AlarmRule, newOffset: number) => {
    if (!currentCoords) return;
    const resolved = resolveRuleParams(
      rule.planet,
      newOffset,
      getUIDayFromRule(rule),
      getUIFrequencyFromRepeatType(rule.repeatType),
      selectedDate,
      currentCoords.lat,
      currentCoords.lon
    );
    await handleUpdateRule(rule.id, { offsetMinutes: newOffset, ...resolved });
  };

  const handleQuietHoursChange = async (val: boolean) => {
    setQuietHours(val);
    await AsyncStorage.setItem('@quiet_hours', val ? 'true' : 'false');
    if (currentCoords) {
      const actives = await refreshAllAlarms(currentCoords.lat, currentCoords.lon, timezone || '');
      setActiveAlarms(actives);
    }
  };

  const appointmentMoment =
    appointmentTime && /^\d{2}:\d{2}$/.test(appointmentTime)
      ? getQueryMoment(selectedDate, appointmentTime, timezone)
      : null;

  const isAppointmentHour = (start: Date, end: Date) => {
    if (!appointmentMoment) return false;
    return appointmentMoment >= start && appointmentMoment < end;
  };

  const matchedAppointmentHour =
    appointmentMoment && hoursData?.allHours
      ? hoursData.allHours.find((h) => appointmentMoment >= h.startTime && appointmentMoment < h.endTime) || null
      : null;

  const astrologicalDayRef = hoursData?.sunrise ? new Date(hoursData.sunrise) : selectedDate;
  const planetKeys = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
  const currentPlanetKey = hoursData?.dayHours?.[0]?.planet || planetKeys[astrologicalDayRef.getDay()];
  const dayGuideline = PLANET_DAY_GUIDELINES[currentPlanetKey];
  const [dayGuideExpanded, setDayGuideExpanded] = useState(false);

  const matchedAppointmentInfo = matchedAppointmentHour ? getPlanetInfo(matchedAppointmentHour.planet) : null;
  const matchedAppointmentHourGuide = matchedAppointmentHour
    ? PLANET_HOUR_GUIDELINES[matchedAppointmentHour.planet]
    : null;
  const matchedAppointmentHarmony = matchedAppointmentHour
    ? getHourDayHarmony(currentPlanetKey, matchedAppointmentHour.planet, matchedAppointmentHour.isDay)
    : null;

  const renderHourList = (hours: PlanetaryHour[], title: string, isDayMode: boolean) => (
    <View style={styles.sectionContainer}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15, paddingRight: 4 }}>
        <Text style={[styles.sectionTitle, { marginBottom: 0 }]}>{title}</Text>
        <Text style={{ color: COLORS.textMuted, fontSize: 11 }}>Detay için saate dokunun</Text>
      </View>
      {hours.map((hour, idx) => {
        const info = getPlanetInfo(hour.planet);
        const hourGuide = PLANET_HOUR_GUIDELINES[hour.planet];
        const harmony = getHourDayHarmony(currentPlanetKey, hour.planet, isDayMode);
        const isActive = isCurrentHour(hour.startTime, hour.endTime);
        const isMatched = isAppointmentHour(hour.startTime, hour.endTime);
        const id = `${isDayMode ? 'day' : 'night'}-${idx}`;
        const isExpanded = expandedHour === id;

        // Check if there are active rules for this planet
        const planetRules = alarmRules.filter(r => r.planet === hour.planet && r.repeatType !== 'never');
        const hasRule = planetRules.length > 0;

        return (
          <View 
            key={idx} 
            style={[
              styles.hourCard, 
              { borderLeftColor: info.color },
              isActive && styles.activeHourCard,
              isMatched && styles.matchedHourCard,
            ]}
          >
            <View style={{flexDirection: 'row', alignItems: 'center'}}>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => toggleExpand(id)}
                style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}
              >
                <View style={[styles.symbolContainer, { backgroundColor: info.color + '20', borderColor: info.color }]}>
                  <Text style={[styles.planetSymbol, { color: info.color }]}>{info.symbol}</Text>
                </View>
                <View style={styles.hourDetails}>
                  <Text style={styles.hourTime}>
                    {formatTime(hour.startTime, timezone)} - {formatTime(hour.endTime, timezone)}
                  </Text>
                  <Text style={[styles.planetName, { color: info.color }]}>
                    {hour.index}. Saat: {info.name} {hourGuide ? `(${hourGuide.classicalName})` : ''}
                  </Text>
                  <Text style={[styles.harmonyInlineBadge, { color: harmony.color }]} numberOfLines={1}>
                    {harmony.badge}
                  </Text>
                </View>
              </TouchableOpacity>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                {isMatched && (
                  <View style={styles.matchedBadge}>
                    <Text style={styles.matchedBadgeText}>RANDEVU ({appointmentTime})</Text>
                  </View>
                )}
                {isActive && !isMatched && (
                  <View style={styles.activeBadge}>
                    <Text style={styles.activeBadgeText}>ŞU AN</Text>
                  </View>
                )}
                <TouchableOpacity 
                  onPress={() => { 
                    setSelectedPlanetForAlarms(hour.planet);
                    setPlanetAlarmsModalVisible(true); 
                  }}
                  style={{ padding: 6 }}
                >
                  <Ionicons 
                    name={hasRule ? "notifications" : "notifications-outline"} 
                    size={22} 
                    color={hasRule ? COLORS.primary : COLORS.textMuted} 
                  />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => toggleExpand(id)} style={{ padding: 4 }}>
                  <Ionicons
                    name={isExpanded ? 'chevron-up' : 'chevron-down'}
                    size={18}
                    color={isExpanded ? COLORS.primary : COLORS.textMuted}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {isExpanded && hourGuide && (
              <View style={styles.expandedContent}>
                <Text style={styles.expandedTitle}>{hourGuide.title}</Text>
                <View style={styles.sectBadgeBox}>
                  <Text style={styles.sectBadgeText}>{harmony.sectBadge}</Text>
                </View>

                <View style={[styles.hourDetailBlock, isDayMode ? styles.hourDetailDayBlock : styles.hourDetailNightBlock]}>
                  <Text style={[styles.hourDetailHeading, { color: isDayMode ? '#FBBF24' : '#A5B4FC' }]}>
                    {isDayMode ? `☀ GÜNDÜZ HÜKMÜ (${hourGuide.name.toUpperCase()})` : `☾ GECE HÜKMÜ (${hourGuide.name.toUpperCase()})`}
                  </Text>
                  <Text style={styles.hourDetailBody}>
                    {isDayMode ? hourGuide.dayMeaning : hourGuide.nightMeaning}
                  </Text>
                </View>

                <View style={styles.hourDetailHarmonyBlock}>
                  <Text style={[styles.hourDetailHeading, { color: harmony.color }]}>
                    GÜN × SAAT İMTİZACI
                  </Text>
                  <Text style={styles.hourDetailBody}>{harmony.summary}</Text>
                </View>

                <View style={styles.appointmentGuideDo}>
                  <Text style={styles.appointmentGuideDoTitle}>✓ BU SAATTE DESTEKLENEN İŞLER</Text>
                  <Text style={styles.appointmentGuideText}>{hourGuide.bestFor}</Text>
                </View>

                <View style={[styles.appointmentGuideAvoid, { marginTop: 8 }]}>
                  <Text style={styles.appointmentGuideAvoidTitle}>✗ BU SAATTE KAÇINILMASI GEREKENLER</Text>
                  <Text style={styles.appointmentGuideText}>{hourGuide.avoid}</Text>
                </View>
              </View>
            )}
          </View>
        );
      })}
    </View>
  );

  return (
    <SacredBackground>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={28} color={COLORS.primary} />
        </TouchableOpacity>
        <View style={{alignItems: 'center'}}>
          <Text style={styles.headerTitle}>Gezegen Saatleri</Text>
        </View>
        <View style={{ width: 28 }} />
      </View>

      <View style={styles.searchContainer}>
        <View style={{ flex: 1, position: 'relative', zIndex: 100 }}>
          <TextInput
            style={[styles.searchInput, { marginRight: 0 }]}
            placeholder="Şehir Ara (örn: İstanbul)"
            placeholderTextColor={COLORS.textMuted}
            value={cityInput}
            onChangeText={(text) => {
              setCityInput(text);
              setShowSuggestions(true);
            }}
            onFocus={() => setShowSuggestions(true)}
            onSubmitEditing={searchCity}
          />
          {showSuggestions && suggestions.length > 0 && (
            <View style={styles.suggestionsContainer}>
              <ScrollView keyboardShouldPersistTaps="always" style={{ maxHeight: 200 }}>
                {suggestions.map((item, index) => (
                  <TouchableOpacity
                    key={index}
                    style={styles.suggestionItem}
                    onPress={() => handleSelectSuggestion(item)}
                  >
                    <Text style={styles.suggestionText}>{item.displayName}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </View>
        <TouchableOpacity style={[styles.searchBtn, { marginLeft: 10 }]} onPress={searchCity}>
          <Ionicons name="search" size={20} color="#000" />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Gökyüzü haritası ve konumunuz analiz ediliyor...</Text>
        </View>
      ) : errorMsg ? (
        <View style={styles.centerContainer}>
          <Ionicons name="warning" size={48} color={COLORS.error} />
          <Text style={styles.errorText}>{errorMsg}</Text>
        </View>
      ) : hoursData ? (
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dateSelector}>
            {datesList.map((d, index) => {
              const isSelected = isSameCalendarDay(d, selectedDate);
              const isToday = index === 0;
              const dateStr = d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
              const dayStr = d.toLocaleDateString('tr-TR', { weekday: 'short' });
              const rulerSymbol = getDayRulerSymbol(d);
              return (
                <TouchableOpacity
                  key={index}
                  style={[styles.dateTab, isSelected && styles.dateTabActive]}
                  onPress={() => setSelectedDate(d)}
                >
                  <Text style={[styles.dateTabText, isSelected && styles.dateTabTextActive]}>{isToday ? 'Bugün' : dateStr}</Text>
                  <Text style={[styles.dateTabSubText, isSelected && styles.dateTabTextActive]}>
                    {dayStr} {rulerSymbol}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <View style={styles.futureQueryBar}>
            <TouchableOpacity style={styles.futureQueryBtn} onPress={openFutureModal}>
              <Ionicons name="calendar-outline" size={16} color={COLORS.primary} />
              <Text style={styles.futureQueryBtnText}>
                {!isIn7DayStrip || appointmentTime ? 'Tarih / Randevu Saatini Değiştir' : 'İleri Tarih & Randevu Sorgula'}
              </Text>
            </TouchableOpacity>
            {(!isTodaySelected || Boolean(appointmentTime)) && (
              <TouchableOpacity style={styles.resetTodayBtn} onPress={handleResetToToday}>
                <Ionicons name="refresh" size={14} color="#fff" />
                <Text style={styles.resetTodayBtnText}>Bugün</Text>
              </TouchableOpacity>
            )}
          </View>

          {!isIn7DayStrip && (
            <View style={styles.customDateNavCard}>
              <TouchableOpacity onPress={() => shiftSelectedDay(-1)} style={styles.customDateNavArrow}>
                <Ionicons name="chevron-back" size={20} color={COLORS.primary} />
              </TouchableOpacity>
              <View style={{ alignItems: 'center', flex: 1 }}>
                <Text style={styles.customDateNavLabel}>SEÇİLİ İLERİ / ÖZEL TARİH</Text>
                <Text style={styles.customDateNavValue}>
                  {selectedDate.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' })}
                </Text>
              </View>
              <TouchableOpacity onPress={() => shiftSelectedDay(1)} style={styles.customDateNavArrow}>
                <Ionicons name="chevron-forward" size={20} color={COLORS.primary} />
              </TouchableOpacity>
            </View>
          )}

          {matchedAppointmentHour && matchedAppointmentInfo && matchedAppointmentHourGuide && matchedAppointmentHarmony && (
            <View style={[styles.appointmentResultCard, { borderColor: matchedAppointmentInfo.color }]}>
              <View style={styles.appointmentResultHeader}>
                <View style={[styles.symbolContainer, { backgroundColor: matchedAppointmentInfo.color + '20', borderColor: matchedAppointmentInfo.color, marginRight: 12 }]}>
                  <Text style={[styles.planetSymbol, { color: matchedAppointmentInfo.color }]}>{matchedAppointmentInfo.symbol}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.appointmentResultLabel}>SEÇİLEN RANDEVU GEZEGEN SAATİ</Text>
                  <Text style={styles.appointmentResultTitle}>
                    {selectedDate.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })} • {appointmentTime} →{' '}
                    <Text style={{ color: matchedAppointmentInfo.color }}>
                      {matchedAppointmentHourGuide.name} ({matchedAppointmentHourGuide.classicalName}) Saati
                    </Text>
                  </Text>
                  <Text style={styles.appointmentResultRange}>
                    {matchedAppointmentHour.isDay ? 'Gündüz' : 'Gece'} {matchedAppointmentHour.index}. Saat ({formatTime(matchedAppointmentHour.startTime, timezone)} - {formatTime(matchedAppointmentHour.endTime, timezone)})
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setAppointmentTime('')} style={{ padding: 4 }}>
                  <Ionicons name="close-circle-outline" size={22} color={COLORS.textMuted} />
                </TouchableOpacity>
              </View>

              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                <View style={[styles.sectBadgeBox, { borderColor: matchedAppointmentHarmony.color + '60', backgroundColor: matchedAppointmentHarmony.color + '18', marginBottom: 0 }]}>
                  <Text style={[styles.sectBadgeText, { color: matchedAppointmentHarmony.color }]}>
                    {matchedAppointmentHarmony.badge}
                  </Text>
                </View>
                <View style={[styles.sectBadgeBox, { marginBottom: 0 }]}>
                  <Text style={styles.sectBadgeText}>{matchedAppointmentHarmony.sectBadge}</Text>
                </View>
              </View>

              <View style={{ marginTop: 10, gap: 8 }}>
                <View style={[styles.hourDetailBlock, matchedAppointmentHour.isDay ? styles.hourDetailDayBlock : styles.hourDetailNightBlock]}>
                  <Text style={[styles.hourDetailHeading, { color: matchedAppointmentHour.isDay ? '#FBBF24' : '#A5B4FC' }]}>
                    {matchedAppointmentHour.isDay ? '☀ BU SAATİN GÜNDÜZ HÜKMÜ' : '☾ BU SAATİN GECE HÜKMÜ'}
                  </Text>
                  <Text style={styles.hourDetailBody}>
                    {matchedAppointmentHour.isDay ? matchedAppointmentHourGuide.dayMeaning : matchedAppointmentHourGuide.nightMeaning}
                  </Text>
                </View>

                <View style={styles.hourDetailHarmonyBlock}>
                  <Text style={[styles.hourDetailHeading, { color: matchedAppointmentHarmony.color }]}>GÜN × SAAT İMTİZACI</Text>
                  <Text style={styles.hourDetailBody}>{matchedAppointmentHarmony.summary}</Text>
                </View>

                <View style={styles.appointmentGuideDo}>
                  <Text style={styles.appointmentGuideDoTitle}>✓ BU SAATTE DESTEKLENENLER</Text>
                  <Text style={styles.appointmentGuideText}>{matchedAppointmentHourGuide.bestFor}</Text>
                </View>
                <View style={styles.appointmentGuideAvoid}>
                  <Text style={styles.appointmentGuideAvoidTitle}>✗ BU SAATTE KAÇINILMASI GEREKENLER</Text>
                  <Text style={styles.appointmentGuideText}>{matchedAppointmentHourGuide.avoid}</Text>
                </View>
              </View>
            </View>
          )}

          {dayGuideline && (
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => {
                LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                setDayGuideExpanded((prev) => !prev);
              }}
              style={[styles.dayRulerCard, { borderColor: dayGuideline.color + '55' }]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={[styles.symbolContainer, { backgroundColor: dayGuideline.color + '20', borderColor: dayGuideline.color, marginRight: 12 }]}>
                  <Text style={[styles.planetSymbol, { color: dayGuideline.color }]}>{dayGuideline.symbol}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.dayRulerTitle}>
                    {dayGuideline.name} ({dayGuideline.classicalName}) Günü Enerjisi
                  </Text>
                  <Text style={[styles.dayRulerSubtitle, { color: dayGuideline.color }]}>{dayGuideline.title}</Text>
                  <Text style={styles.dayRulerMeta}>{dayGuideline.dayName} • {dayGuideline.temperament}</Text>
                </View>
                <Ionicons
                  name={dayGuideExpanded ? 'chevron-up' : 'chevron-down'}
                  size={20}
                  color={COLORS.primary}
                />
              </View>

              {dayGuideExpanded && (
                <View style={{ marginTop: 12, gap: 8 }}>
                  <Text style={styles.hourDetailBody}>{dayGuideline.overview}</Text>
                  <View style={styles.appointmentGuideDo}>
                    <Text style={styles.appointmentGuideDoTitle}>✓ GÜNÜN GENELİNDE DESTEKLENENLER</Text>
                    <Text style={styles.appointmentGuideText}>{dayGuideline.do}</Text>
                  </View>
                  <View style={styles.appointmentGuideAvoid}>
                    <Text style={styles.appointmentGuideAvoidTitle}>✗ GÜNÜN GENELİNDE KAÇINILACAKLAR</Text>
                    <Text style={styles.appointmentGuideText}>{dayGuideline.avoid}</Text>
                  </View>
                </View>
              )}
            </TouchableOpacity>
          )}

          <View style={styles.infoBox}>
            <Ionicons name="information-circle-outline" size={20} color={COLORS.primary} style={{ marginRight: 8 }} />
            <Text style={styles.infoText}>
              <Text style={{fontWeight: 'bold', color: COLORS.primary}}>{currentLocationName}</Text> için <Text style={{fontWeight: 'bold'}}>{selectedDate.toLocaleDateString('tr-TR', {day: 'numeric', month: 'long', weekday: 'long'})}</Text> Gündüz saati Güneş'in doğuşuyla ({formatTime(hoursData.sunrise, timezone)}), gece saati ise Güneş'in batışıyla ({formatTime(hoursData.sunset, timezone)}) başlar.
            </Text>
          </View>

          <View style={styles.widgetToggleContainer}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={styles.widgetToggleTitle}>Uygulama Ana Sayfasında Göster</Text>
              <Text style={styles.widgetToggleDesc}>O anki gezegen saatinin kadim gündüz/gece hükmünü uygulama ana sayfasında canlı widget kartı olarak gösterir.</Text>
            </View>
            <Switch
              value={showWidget}
              onValueChange={async (val) => {
                setShowWidget(val);
                await AsyncStorage.setItem('@show_planetary_widget', val ? 'true' : 'false');
              }}
              trackColor={{ false: 'rgba(255,255,255,0.1)', true: COLORS.primary }}
              thumbColor={showWidget ? '#fff' : '#ccc'}
            />
          </View>

          {Platform.OS === 'android' && (
            <TouchableOpacity
              style={styles.widgetToggleContainer}
              onPress={async () => {
                try {
                  if (NativeModules.CosmicWidgetModule?.pinWidgetToHomeScreen) {
                    const ok = await NativeModules.CosmicWidgetModule.pinWidgetToHomeScreen('planetary');
                    if (!ok) {
                      Alert.alert(
                        'Manuel Ekleme',
                        'Telefonunuzun ana ekranında boş bir yere basılı tutup "Widget\'lar -> 7LAYERS -> Kadim Gezegen Saati Rehberi" aracını sürükleyip bırakabilirsiniz.'
                      );
                    }
                  } else {
                    Alert.alert(
                      'Bilgi',
                      'Telefonunuzun ana ekranında boş bir yere basılı tutup "Widget\'lar -> 7LAYERS -> Kadim Gezegen Saati Rehberi" aracını ekleyebilirsiniz.'
                    );
                  }
                } catch {
                  Alert.alert(
                    'Manuel Ekleme',
                    'Ana ekranda boş bir yere basılı tutup "Widget\'lar -> 7LAYERS" menüsünden Gezegen Saati widget\'ını ekleyebilirsiniz.'
                  );
                }
              }}
            >
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={styles.widgetToggleTitle}>Telefon Ana Ekranına Widget Ekle</Text>
                <Text style={styles.widgetToggleDesc}>Her saat değişiminde gündüz/gece hükmünü, eşref durumunu ve yapılacakları telefon ekranınızda gösterir.</Text>
              </View>
              <Ionicons name="add-circle-outline" size={26} color={COLORS.primary} />
            </TouchableOpacity>
          )}

          <TouchableOpacity style={styles.widgetToggleContainer} onPress={() => setShowSettingsModal(true)}>
            <View style={{ flex: 1 }}>
              <Text style={styles.widgetToggleTitle}>Bildirim Ayarları</Text>
              <Text style={styles.widgetToggleDesc}>Kurulu bildirimleri buradan yönetin.</Text>
            </View>
            <Ionicons name="settings-outline" size={24} color={COLORS.primary} />
          </TouchableOpacity>

          {renderHourList(hoursData.dayHours, 'Gündüz Saatleri', true)}
          {renderHourList(hoursData.nightHours, 'Gece Saatleri', false)}
          
          <View style={{height: 50}} />
        </ScrollView>
      ) : null}

      {/* Settings Modal (Bildirim Ayarları) */}
      <Modal visible={showSettingsModal} transparent animationType="slide" onRequestClose={() => setShowSettingsModal(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowSettingsModal(false)}>
          <View style={[styles.modalContent, { height: '80%' }]} onStartShouldSetResponder={() => true}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>Bildirim Ayarları</Text>
              <TouchableOpacity onPress={() => setShowSettingsModal(false)}>
                <Ionicons name="close" size={24} color="#fff" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1, marginTop: 10 }}>
              {/* Gece Rahatsız Etme */}
              <View style={styles.quietHoursContainer}>
                <View style={{ flex: 1, paddingRight: 15 }}>
                  <Text style={styles.sectionSubTitle}>Gece Rahatsız Etme</Text>
                  <Text style={styles.sectionDesc}>Açıksa, 00:00 ile 07:00 arasındaki saatlere bildirim kurulmaz.</Text>
                </View>
                <Switch
                  value={quietHours}
                  onValueChange={handleQuietHoursChange}
                  trackColor={{ false: 'rgba(255,255,255,0.1)', true: COLORS.primary }}
                  thumbColor={quietHours ? '#fff' : '#ccc'}
                />
              </View>

              {/* Rules List Title */}
              <View style={styles.rulesListHeader}>
                <Text style={styles.rulesListTitle}>Aktif Bildirimler</Text>
                <TouchableOpacity 
                  style={styles.rulesAddMiniBtn} 
                  onPress={() => {
                    const currentDayName = DAYS_OF_WEEK_ENG[selectedDate.getDay()];
                    setNewAlarmPlanet('Jupiter');
                    setNewAlarmOffset(0);
                    setNewAlarmDay(currentDayName);
                    setNewAlarmFreq('once');
                    setShowAddAlarmModal(true);
                  }}
                >
                  <Ionicons name="add" size={16} color="#000" />
                  <Text style={styles.rulesAddMiniBtnText}>Ekle</Text>
                </TouchableOpacity>
              </View>

              {/* Rules List */}
              {alarmRules.length === 0 ? (
                <View style={styles.emptyStateContainer}>
                  <Ionicons name="notifications-off-outline" size={48} color={COLORS.textMuted} />
                  <Text style={styles.emptyStateText}>Henüz bir bildirim eklemediniz.</Text>
                  <Text style={styles.emptyStateSubtext}>Belirli bir gezegen saati geldiğinde haberdar olmak için yeni bir bildirim ekleyin.</Text>
                </View>
              ) : (
                alarmRules.map((rule) => {
                  const info = getPlanetInfo(rule.planet);
                  const repeatLabel = REPEAT_OPTIONS.find(o => o.value === rule.repeatType)?.label || rule.repeatType;
                  
                  let offsetLabel = 'Tam vaktinde';
                  if (rule.offsetMinutes < 0) offsetLabel = `${Math.abs(rule.offsetMinutes)} dk önce`;
                  if (rule.offsetMinutes > 0) offsetLabel = `${rule.offsetMinutes} dk sonra`;

                  return (
                    <View key={rule.id} style={[styles.ruleCard, { borderLeftColor: info.color }]}>
                      <View style={styles.ruleCardHeader}>
                        <View style={styles.ruleCardTitleGroup}>
                          <View style={[styles.rulePlanetSymbolBg, { backgroundColor: info.color + '20' }]}>
                            <Text style={[styles.rulePlanetSymbol, { color: info.color }]}>{info.symbol}</Text>
                          </View>
                          <Text style={styles.ruleCardTitle}>{info.name} Saati</Text>
                        </View>
                        <TouchableOpacity style={styles.ruleDeleteBtn} onPress={() => handleDeleteRule(rule.id)}>
                          <Ionicons name="trash-outline" size={20} color={COLORS.error} />
                        </TouchableOpacity>
                      </View>

                      <View style={styles.ruleDetailsContainer}>
                        {/* Offset Edit */}
                        <TouchableOpacity 
                          style={styles.ruleDetailItem} 
                          onPress={() => openCustomPicker('Bildirim Zamanı', MINS_OPTIONS, rule.offsetMinutes, (val) => handleUpdateRuleOffset(rule, val))}
                        >
                          <Ionicons name="time-outline" size={14} color={COLORS.primary} />
                          <Text style={styles.ruleDetailText}>{offsetLabel}</Text>
                          <Ionicons name="chevron-down" size={12} color={COLORS.textMuted} />
                        </TouchableOpacity>

                        {/* Day Edit */}
                        <TouchableOpacity 
                          style={styles.ruleDetailItem} 
                          onPress={() => openCustomPicker('Gün Seçin', DAY_OPTIONS, getUIDayFromRule(rule), (val) => handleUpdateRuleDay(rule, val))}
                        >
                          <Ionicons name="calendar-outline" size={14} color={COLORS.primary} />
                          <Text style={styles.ruleDetailText}>
                            {DAY_OPTIONS.find(o => o.value === getUIDayFromRule(rule))?.label || getUIDayFromRule(rule)}
                          </Text>
                          <Ionicons name="chevron-down" size={12} color={COLORS.textMuted} />
                        </TouchableOpacity>

                        {/* Frequency Edit */}
                        <TouchableOpacity 
                          style={styles.ruleDetailItem} 
                          onPress={() => openCustomPicker('Sıklık Seçin', FREQ_OPTIONS, getUIFrequencyFromRepeatType(rule.repeatType), (val) => handleUpdateRuleFreq(rule, val))}
                        >
                          <Ionicons name="repeat-outline" size={14} color={COLORS.primary} />
                          <Text style={styles.ruleDetailText}>
                            {FREQ_OPTIONS.find(o => o.value === getUIFrequencyFromRepeatType(rule.repeatType))?.label}
                          </Text>
                          <Ionicons name="chevron-down" size={12} color={COLORS.textMuted} />
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })
              )}
              <View style={{ height: 30 }} />
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Add Alarm Modal */}
      <Modal visible={showAddAlarmModal} transparent animationType="fade" onRequestClose={() => setShowAddAlarmModal(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowAddAlarmModal(false)}>
          <View style={styles.modalContent} onStartShouldSetResponder={() => true}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>Yeni Bildirim</Text>
              <TouchableOpacity onPress={() => setShowAddAlarmModal(false)}>
                <Ionicons name="close" size={24} color="#fff" />
              </TouchableOpacity>
            </View>

            {/* Planet Field */}
            <View style={styles.modalFormGroup}>
              <Text style={styles.modalFormLabel}>Gezegen Saati</Text>
              <TouchableOpacity 
                style={styles.modalDropdown} 
                onPress={() => openCustomPicker('Gezegen Seçin', PLANET_OPTIONS, newAlarmPlanet, setNewAlarmPlanet)}
              >
                <Text style={styles.modalDropdownText}>
                  {PLANET_OPTIONS.find(o => o.value === newAlarmPlanet)?.label || 'Seçin'}
                </Text>
                <Ionicons name="chevron-down" size={16} color={COLORS.primary} />
              </TouchableOpacity>
            </View>

            {/* Offset Field */}
            <View style={styles.modalFormGroup}>
              <Text style={styles.modalFormLabel}>Bildirim Zamanı</Text>
              <TouchableOpacity 
                style={styles.modalDropdown} 
                onPress={() => openCustomPicker('Bildirim Zamanı', MINS_OPTIONS, newAlarmOffset, setNewAlarmOffset)}
              >
                <Text style={styles.modalDropdownText}>
                  {MINS_OPTIONS.find(o => o.value === newAlarmOffset)?.label || 'Seçin'}
                </Text>
                <Ionicons name="chevron-down" size={16} color={COLORS.primary} />
              </TouchableOpacity>
            </View>

            {/* Day Field */}
            <View style={styles.modalFormGroup}>
              <Text style={styles.modalFormLabel}>Gün</Text>
              <TouchableOpacity 
                style={styles.modalDropdown} 
                onPress={() => openCustomPicker('Gün Seçin', DAY_OPTIONS, newAlarmDay, setNewAlarmDay)}
              >
                <Text style={styles.modalDropdownText}>
                  {DAY_OPTIONS.find(o => o.value === newAlarmDay)?.label || 'Seçin'}
                </Text>
                <Ionicons name="chevron-down" size={16} color={COLORS.primary} />
              </TouchableOpacity>
            </View>

            {/* Frequency Field */}
            <View style={styles.modalFormGroup}>
              <Text style={styles.modalFormLabel}>Sıklık</Text>
              <TouchableOpacity 
                style={styles.modalDropdown} 
                onPress={() => openCustomPicker('Sıklık Seçin', FREQ_OPTIONS, newAlarmFreq, setNewAlarmFreq)}
              >
                <Text style={styles.modalDropdownText}>
                  {FREQ_OPTIONS.find(o => o.value === newAlarmFreq)?.label || 'Seçin'}
                </Text>
                <Ionicons name="chevron-down" size={16} color={COLORS.primary} />
              </TouchableOpacity>
            </View>


            {/* Save Button */}
            <TouchableOpacity style={styles.modalSaveBtn} onPress={handleCreateRule}>
              <Text style={styles.modalSaveBtnText}>Kaydet ve Kur</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Planet Alarms Modal (Gezegen Özelinde Bildirimler) */}
      <Modal visible={planetAlarmsModalVisible} transparent animationType="slide" onRequestClose={() => setPlanetAlarmsModalVisible(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setPlanetAlarmsModalVisible(false)}>
          <View style={styles.modalContent} onStartShouldSetResponder={() => true}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>
                {getPlanetInfo(selectedPlanetForAlarms).name} Saati Bildirimleri
              </Text>
              <TouchableOpacity onPress={() => setPlanetAlarmsModalVisible(false)}>
                <Ionicons name="close" size={24} color="#fff" />
              </TouchableOpacity>
            </View>

            <View style={{ marginTop: 15, marginBottom: 20 }}>
              {alarmRules.filter(r => r.planet === selectedPlanetForAlarms).length === 0 ? (
                <View style={{ alignItems: 'center', paddingVertical: 20 }}>
                  <Ionicons name="notifications-outline" size={48} color={COLORS.textMuted} style={{ marginBottom: 10 }} />
                  <Text style={{ color: '#fff', textAlign: 'center', marginBottom: 15 }}>
                    Bu gezegen için aktif bir bildirim bulunmamaktadır.
                  </Text>
                  <TouchableOpacity 
                    style={[styles.modalSaveBtn, { width: '100%' }]} 
                    onPress={() => {
                      const currentDayName = DAYS_OF_WEEK_ENG[selectedDate.getDay()];
                      setNewAlarmPlanet(selectedPlanetForAlarms);
                      setNewAlarmOffset(0);
                      setNewAlarmDay(currentDayName);
                      setNewAlarmFreq('once');
                      setPlanetAlarmsModalVisible(false);
                      setShowAddAlarmModal(true);
                    }}
                  >
                    <Text style={styles.modalSaveBtnText}>+ Bildirim Ekle</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View>
                  {alarmRules.filter(r => r.planet === selectedPlanetForAlarms).map(rule => {
                    const repeatLabel = REPEAT_OPTIONS.find(o => o.value === rule.repeatType)?.label || rule.repeatType;
                    
                    let offsetLabel = 'Tam vaktinde';
                    if (rule.offsetMinutes < 0) offsetLabel = `${Math.abs(rule.offsetMinutes)} dk önce`;
                    if (rule.offsetMinutes > 0) offsetLabel = `${rule.offsetMinutes} dk sonra`;

                    return (
                      <View key={rule.id} style={styles.compactRuleRow}>
                        <View style={{ flex: 1 }}>
                          <Text style={{ color: '#fff', fontWeight: 'bold' }}>{offsetLabel}</Text>
                          <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>{repeatLabel}</Text>
                        </View>
                        <TouchableOpacity style={styles.ruleDeleteBtn} onPress={() => handleDeleteRule(rule.id)}>
                          <Ionicons name="trash-outline" size={18} color={COLORS.error} />
                        </TouchableOpacity>
                      </View>
                    );
                  })}
                  
                  <TouchableOpacity 
                    style={[styles.modalSaveBtn, { width: '100%', marginTop: 15, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(212, 175, 55, 0.4)' }]} 
                    onPress={() => {
                      const currentDayName = DAYS_OF_WEEK_ENG[selectedDate.getDay()];
                      setNewAlarmPlanet(selectedPlanetForAlarms);
                      setNewAlarmOffset(0);
                      setNewAlarmDay(currentDayName);
                      setNewAlarmFreq('once');
                      setPlanetAlarmsModalVisible(false);
                      setShowAddAlarmModal(true);
                    }}
                  >
                    <Text style={[styles.modalSaveBtnText, { color: COLORS.primary }]}>+ Yeni Bildirim Ekle</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setPlanetAlarmsModalVisible(false)}>
              <Text style={styles.modalCancelText}>Kapat</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Reusable Custom Picker Modal */}
      <Modal visible={customPickerVisible} transparent animationType="fade" onRequestClose={() => setCustomPickerVisible(false)}>
        <TouchableOpacity style={styles.pickerOverlay} activeOpacity={1} onPress={() => setCustomPickerVisible(false)}>
          <View style={styles.pickerContent} onStartShouldSetResponder={() => true}>
            <Text style={styles.pickerTitle}>{customPickerTitle}</Text>
            <ScrollView style={{ maxHeight: 300 }}>
              {customPickerOptions.map((item, index) => {
                const isSelected = item.value === customPickerSelectedValue;
                return (
                  <TouchableOpacity
                    key={index}
                    style={[styles.pickerOption, isSelected && styles.pickerOptionSelected]}
                    onPress={() => {
                      customPickerCallback(item.value);
                      setCustomPickerVisible(false);
                    }}
                  >
                    <Text style={[styles.pickerOptionText, isSelected && styles.pickerOptionTextSelected]}>
                      {item.label}
                    </Text>
                    {isSelected && <Ionicons name="checkmark" size={20} color={COLORS.primary} />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            <TouchableOpacity style={styles.pickerCloseBtn} onPress={() => setCustomPickerVisible(false)}>
              <Text style={styles.pickerCloseBtnText}>İptal</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* İleri Tarih & Randevu Saati Sorgula Modal */}
      <Modal visible={futureModalVisible} transparent animationType="slide" onRequestClose={() => setFutureModalVisible(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setFutureModalVisible(false)}>
          <View style={[styles.modalContent, { maxHeight: '88%' }]} onStartShouldSetResponder={() => true}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>İleri Tarih & Randevu Sorgula</Text>
              <TouchableOpacity onPress={() => setFutureModalVisible(false)}>
                <Ionicons name="close" size={24} color="#fff" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Month Navigation */}
              <View style={styles.calHeaderRow}>
                <TouchableOpacity
                  style={styles.calNavBtn}
                  onPress={() => setCalendarMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1))}
                >
                  <Ionicons name="chevron-back" size={20} color={COLORS.primary} />
                </TouchableOpacity>
                <Text style={styles.calMonthTitle}>
                  {calendarMonth.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })}
                </Text>
                <TouchableOpacity
                  style={styles.calNavBtn}
                  onPress={() => setCalendarMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1))}
                >
                  <Ionicons name="chevron-forward" size={20} color={COLORS.primary} />
                </TouchableOpacity>
              </View>

              {/* Weekday Headers */}
              <View style={styles.calWeekRow}>
                {['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map((wd) => (
                  <Text key={wd} style={styles.calWeekdayText}>{wd}</Text>
                ))}
              </View>

              {/* Calendar Days Grid */}
              <View style={styles.calGrid}>
                {getCalendarDaysGrid(calendarMonth).map((cell, idx) => {
                  if (!cell) {
                    return <View key={`empty-${idx}`} style={styles.calCell} />;
                  }
                  const isPicked = isSameCalendarDay(cell, draftDate);
                  const isNowToday = isSameCalendarDay(cell, new Date());
                  return (
                    <TouchableOpacity
                      key={cell.toISOString()}
                      style={[
                        styles.calCell,
                        isNowToday && styles.calCellToday,
                        isPicked && styles.calCellSelected,
                      ]}
                      onPress={() => setDraftDate(cell)}
                    >
                      <Text
                        style={[
                          styles.calCellText,
                          isNowToday && { color: COLORS.primary, fontWeight: 'bold' },
                          isPicked && styles.calCellTextSelected,
                        ]}
                      >
                        {cell.getDate()}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Optional Appointment Time Section */}
              <View style={styles.appointmentToggleBox}>
                <View style={{ flex: 1, paddingRight: 10 }}>
                  <Text style={styles.sectionSubTitle}>Randevu Saati Eşleştir (Opsiyonel)</Text>
                  <Text style={styles.sectionDesc}>
                    Belirli bir saat seçerseniz tam o dakikaya denk gelen gezegen saati vurgulanır.
                  </Text>
                </View>
                <Switch
                  value={draftHasTime}
                  onValueChange={setDraftHasTime}
                  trackColor={{ false: 'rgba(255,255,255,0.1)', true: COLORS.primary }}
                  thumbColor={draftHasTime ? '#fff' : '#ccc'}
                />
              </View>

              {draftHasTime && (
                <View style={styles.timeStepperContainer}>
                  <View style={styles.timeStepperCol}>
                    <Text style={styles.timeStepperLabel}>SAAT</Text>
                    <View style={styles.timeStepperControls}>
                      <TouchableOpacity
                        style={styles.timeStepBtn}
                        onPress={() => setDraftHour((h) => (h + 23) % 24)}
                      >
                        <Ionicons name="remove" size={18} color={COLORS.primary} />
                      </TouchableOpacity>
                      <Text style={styles.timeStepValue}>{String(draftHour).padStart(2, '0')}</Text>
                      <TouchableOpacity
                        style={styles.timeStepBtn}
                        onPress={() => setDraftHour((h) => (h + 1) % 24)}
                      >
                        <Ionicons name="add" size={18} color={COLORS.primary} />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <Text style={styles.timeColon}>:</Text>

                  <View style={styles.timeStepperCol}>
                    <Text style={styles.timeStepperLabel}>DAKİKA</Text>
                    <View style={styles.timeStepperControls}>
                      <TouchableOpacity
                        style={styles.timeStepBtn}
                        onPress={() => setDraftMinute((m) => (m + 55) % 60)}
                      >
                        <Ionicons name="remove" size={18} color={COLORS.primary} />
                      </TouchableOpacity>
                      <Text style={styles.timeStepValue}>{String(draftMinute).padStart(2, '0')}</Text>
                      <TouchableOpacity
                        style={styles.timeStepBtn}
                        onPress={() => setDraftMinute((m) => (m + 5) % 60)}
                      >
                        <Ionicons name="add" size={18} color={COLORS.primary} />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              )}

              <TouchableOpacity style={styles.modalSaveBtn} onPress={applyFutureQuery}>
                <Text style={styles.modalSaveBtnText}>
                  {draftDate.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
                  {draftHasTime ? ` • ${String(draftHour).padStart(2, '0')}:${String(draftMinute).padStart(2, '0')}` : ''} Saatlerini Göster
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </SacredBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 15,
  },
  backBtn: { padding: 5 },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: COLORS.primary },
  
  searchContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212, 175, 55, 0.2)',
    alignItems: 'center',
    zIndex: 100,
  },
  searchInput: {
    flex: 1,
    height: 40,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 8,
    paddingHorizontal: 15,
    color: COLORS.text,
    marginRight: 10,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.3)',
  },
  searchBtn: {
    backgroundColor: COLORS.primary,
    width: 40,
    height: 40,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },

  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    color: COLORS.primary,
    marginTop: 15,
    fontSize: 16,
    textAlign: 'center',
  },
  errorText: {
    color: COLORS.error,
    marginTop: 15,
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
  },
  scrollContent: {
    padding: 20,
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: 'rgba(212, 175, 55, 0.1)',
    padding: 15,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.3)',
    marginBottom: 20,
    alignItems: 'center',
  },
  infoText: {
    flex: 1,
    color: COLORS.text,
    fontSize: 13,
    lineHeight: 18,
  },
  sectionContainer: {
    marginBottom: 25,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.primaryDark,
    marginBottom: 15,
    marginLeft: 5,
  },
  hourCard: {
    flexDirection: 'column',
    backgroundColor: 'rgba(10, 10, 10, 0.7)',
    borderRadius: 12,
    padding: 15,
    marginBottom: 10,
    borderLeftWidth: 4,
    borderWidth: 1,
    borderColor: 'transparent',
    borderRightColor: 'rgba(212, 175, 55, 0.1)',
    borderTopColor: 'rgba(212, 175, 55, 0.1)',
    borderBottomColor: 'rgba(212, 175, 55, 0.1)',
  },
  activeHourCard: {
    backgroundColor: 'rgba(212, 175, 55, 0.15)',
    borderColor: 'rgba(212, 175, 55, 0.5)',
    borderLeftWidth: 6,
  },
  symbolContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  planetSymbol: {
    fontSize: 22,
    fontWeight: 'bold',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  hourDetails: {
    flex: 1,
  },
  hourTime: {
    fontSize: 14,
    color: COLORS.text,
    marginBottom: 4,
    fontWeight: '500',
  },
  planetName: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  activeBadge: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  activeBadgeText: {
    color: '#000',
    fontSize: 10,
    fontWeight: 'bold',
  },
  expandedContent: {
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: 'rgba(212, 175, 55, 0.2)',
  },
  descriptionText: {
    color: COLORS.text,
    fontSize: 13,
    lineHeight: 20,
    fontStyle: 'italic',
  },
  dateSelector: {
    flexDirection: 'row',
    marginBottom: 20,
    paddingBottom: 5,
  },
  dateTab: {
    paddingVertical: 10,
    paddingHorizontal: 15,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: SIZES.radius,
    marginRight: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  dateTabActive: {
    backgroundColor: 'rgba(212, 175, 55, 0.2)',
    borderColor: COLORS.primary,
  },
  dateTabText: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: 'bold',
  },
  dateTabSubText: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  dateTabTextActive: {
    color: COLORS.primary,
  },
  widgetToggleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(10, 10, 10, 0.7)',
    padding: 15,
    borderRadius: SIZES.radius,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.2)',
  },
  widgetToggleTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: 2,
  },
  widgetToggleDesc: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#1a1f33',
    padding: 25,
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.3)',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: 5,
  },
  modalSubtitle: {
    fontSize: 14,
    color: COLORS.text,
    marginBottom: 20,
  },
  modalOptionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: SIZES.radius,
    marginBottom: 10,
  },
  modalOptionText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
  modalCancelBtn: {
    marginTop: 15,
    padding: 15,
    borderRadius: SIZES.radius,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  modalCancelText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  timeOptionBtn: {
    flex: 1,
    padding: 10,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: SIZES.radius,
  },
  suggestionsContainer: {
    position: 'absolute',
    top: 45,
    left: 0,
    right: 0,
    backgroundColor: '#1A1D30',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.4)',
    zIndex: 1000,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 5,
  },
  suggestionItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  suggestionText: {
    color: '#fff',
    fontSize: 14,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  quietHoursContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
    padding: 15,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  sectionSubTitle: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15,
  },
  sectionDesc: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginTop: 4,
  },
  rulesListHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
    marginTop: 5,
  },
  rulesListTitle: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: 'bold',
  },
  rulesAddMiniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  rulesAddMiniBtnText: {
    color: '#000',
    fontSize: 12,
    fontWeight: 'bold',
  },
  emptyStateContainer: {
    alignItems: 'center',
    paddingVertical: 30,
    paddingHorizontal: 20,
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    borderStyle: 'dashed',
  },
  emptyStateText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 10,
    textAlign: 'center',
  },
  emptyStateSubtext: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginTop: 4,
    textAlign: 'center',
  },
  ruleCard: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  ruleCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  ruleCardTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rulePlanetSymbolBg: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rulePlanetSymbol: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  ruleCardTitle: {
    color: '#fff',
    fontSize: 15,
    fontWeight: 'bold',
  },
  ruleDeleteBtn: {
    padding: 4,
  },
  ruleDetailsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  ruleDetailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
    gap: 4,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.2)',
  },
  ruleDetailText: {
    color: '#fff',
    fontSize: 11,
  },
  modalFormGroup: {
    marginBottom: 15,
  },
  modalFormLabel: {
    color: COLORS.textMuted,
    fontSize: 13,
    marginBottom: 6,
  },
  modalDropdown: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.3)',
  },
  modalDropdownText: {
    color: '#fff',
    fontSize: 14,
  },
  modalSaveBtn: {
    backgroundColor: COLORS.primary,
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 15,
  },
  modalSaveBtnText: {
    color: '#000',
    fontSize: 15,
    fontWeight: 'bold',
  },
  compactRuleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  pickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  pickerContent: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: '#1a1f33',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.4)',
  },
  pickerTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: 15,
    textAlign: 'center',
  },
  pickerOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderRadius: 8,
    marginBottom: 4,
  },
  pickerOptionSelected: {
    backgroundColor: 'rgba(212, 175, 55, 0.1)',
  },
  pickerOptionText: {
    color: '#fff',
    fontSize: 14,
  },
  pickerOptionTextSelected: {
    color: COLORS.primary,
    fontWeight: 'bold',
  },
  pickerCloseBtn: {
    marginTop: 15,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  pickerCloseBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  matchedHourCard: {
    backgroundColor: 'rgba(245, 158, 11, 0.18)',
    borderColor: '#F59E0B',
    borderLeftWidth: 6,
  },
  matchedBadge: {
    backgroundColor: '#F59E0B',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  matchedBadgeText: {
    color: '#000',
    fontSize: 10,
    fontWeight: 'bold',
  },
  futureQueryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  futureQueryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: SIZES.radius,
    backgroundColor: 'rgba(212, 175, 55, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.4)',
  },
  futureQueryBtnText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: 'bold',
  },
  resetTodayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: SIZES.radius,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  resetTodayBtnText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  customDateNavCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(212, 175, 55, 0.12)',
    borderRadius: SIZES.radius,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.35)',
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 16,
  },
  customDateNavArrow: {
    padding: 6,
  },
  customDateNavLabel: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 0.8,
  },
  customDateNavValue: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 2,
  },
  appointmentResultCard: {
    backgroundColor: 'rgba(15, 18, 30, 0.9)',
    borderRadius: 14,
    borderWidth: 1.5,
    padding: 15,
    marginBottom: 20,
  },
  appointmentResultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  appointmentResultLabel: {
    color: '#F59E0B',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 0.8,
  },
  appointmentResultTitle: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 2,
  },
  appointmentResultRange: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  appointmentGuideDo: {
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.25)',
    padding: 10,
  },
  appointmentGuideDoTitle: {
    color: '#34D399',
    fontSize: 10,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  appointmentGuideAvoid: {
    backgroundColor: 'rgba(244, 63, 94, 0.08)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.25)',
    padding: 10,
  },
  appointmentGuideAvoidTitle: {
    color: '#FB7185',
    fontSize: 10,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  appointmentGuideText: {
    color: COLORS.text,
    fontSize: 12,
    lineHeight: 17,
  },
  calHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  calNavBtn: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  calMonthTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    textTransform: 'capitalize',
  },
  calWeekRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  calWeekdayText: {
    width: '14.28%',
    textAlign: 'center',
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: 'bold',
  },
  calGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  calCell: {
    width: '14.28%',
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  calCellToday: {
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.5)',
  },
  calCellSelected: {
    backgroundColor: COLORS.primary,
  },
  calCellText: {
    color: '#fff',
    fontSize: 14,
  },
  calCellTextSelected: {
    color: '#000',
    fontWeight: 'bold',
  },
  appointmentToggleBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    marginBottom: 12,
  },
  timeStepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: 'rgba(255,255,255,0.03)',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.25)',
    marginBottom: 8,
  },
  timeStepperCol: {
    alignItems: 'center',
  },
  timeStepperLabel: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  timeStepperControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  timeStepBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: 'rgba(212, 175, 55, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.35)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  timeStepValue: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    minWidth: 34,
    textAlign: 'center',
  },
  timeColon: {
    color: COLORS.primary,
    fontSize: 22,
    fontWeight: 'bold',
    marginTop: 14,
  },
  harmonyInlineBadge: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 3,
  },
  expandedTitle: {
    color: '#fff',
    fontSize: 13,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  sectBadgeBox: {
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.3)',
    marginBottom: 10,
  },
  sectBadgeText: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '600',
  },
  hourDetailBlock: {
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 8,
  },
  hourDetailDayBlock: {
    backgroundColor: 'rgba(245, 158, 11, 0.08)',
    borderColor: 'rgba(245, 158, 11, 0.25)',
  },
  hourDetailNightBlock: {
    backgroundColor: 'rgba(99, 102, 241, 0.09)',
    borderColor: 'rgba(129, 140, 248, 0.28)',
  },
  hourDetailHarmonyBlock: {
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderColor: 'rgba(255, 255, 255, 0.12)',
    marginBottom: 8,
  },
  hourDetailHeading: {
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  hourDetailBody: {
    color: COLORS.text,
    fontSize: 12,
    lineHeight: 18,
  },
  dayRulerCard: {
    backgroundColor: 'rgba(15, 18, 30, 0.85)',
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginBottom: 16,
  },
  dayRulerTitle: {
    color: '#fff',
    fontSize: 15,
    fontWeight: 'bold',
  },
  dayRulerSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  dayRulerMeta: {
    color: COLORS.textMuted,
    fontSize: 10,
    marginTop: 2,
  },
});
