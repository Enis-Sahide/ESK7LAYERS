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

function formatHz(val: number): string {
  if (Number.isInteger(val)) return String(val);
  return Number(val.toFixed(2)).toString();
}

function getNaturalSourceAndDigitalGuidance(hz: number) {
  if (hz <= 35) {
    const rightEar = formatHz(432 + hz);
    return {
      badge: '⚠️ Hoparlörden Üretilemez • Kulaklık veya Topraklanma',
      badgeBg: 'rgba(16,185,129,0.16)',
      badgeBorder: 'rgba(52,211,153,0.45)',
      badgeColor: '#A7F3D0',
      digitalStatus: `Telefon hoparlörü 20 Hz altını tekil ses olarak üretemez. Dijitalde yalnızca sağ-sol kulaklıkla (Sol: 432 Hz • Sağ: ${rightEar} Hz) beyinde fark dalgası olarak simüle edilir.`,
      naturalSource:
        'Çıplak ayakla doğrudan toprağa, çimene, kayaya veya deniz suyuna 20–30 dk temas etmek (Topraklanma) ve doğada bulunmak.',
      vibrationNote:
        'Derin Alfa-Teta alanı • Araç kullanırken kulaklıkla dinlemeyin.',
    };
  }

  if (Math.abs(hz - 128) < 0.5) {
    return {
      badge: '🎧 Dijitalde Kulaklık • Asıl Kaynak Fiziksel Kemik İletimi',
      badgeBg: 'rgba(245,158,11,0.16)',
      badgeBorder: 'rgba(251,191,36,0.45)',
      badgeColor: '#FDE68A',
      digitalStatus:
        'Telefon hoparlörü iskelete mekanik kemik iletimi yapamaz; telefonda yalnızca kulaklıkla işitsel referans tonu olarak dinlenebilir.',
      naturalSource:
        'Göğüs kemiğine ve eklemlere değdirilen "128 Hz Metal Diyapazon Çatalı (Otto)", kendi sesinizle göğüsten derin "MMMM / HÛ" tonlaması ve kedi mırıltısı.',
      vibrationNote:
        'Fiziksel Beden, İskelet & Vagus Bandı • Her seviye için güvenlidir.',
    };
  }

  if (Math.abs(hz - 111) < 0.5) {
    return {
      badge: '🎧 Dijitalde Kulaklık • Asıl Kaynak Akustik Kubbe & Ses',
      badgeBg: 'rgba(245,158,11,0.16)',
      badgeBorder: 'rgba(251,191,36,0.45)',
      badgeColor: '#FDE68A',
      digitalStatus:
        'Telefonun küçük hoparlörü 111 Hz göğüs/kafatası rezonansını tam veremez; dijitalde kulaklıkla dinlenmesi önerilir.',
      naturalSource:
        'Doğal taş/kubbeli akustik mekanlarda kendi göğüs sesinizle pes perdeden "HÛ / AUM" tonlamak, deri bendir/şaman davulu ve akustik çello tınısı.',
      vibrationNote:
        'Sağ-Beyin & Derin Sezgi Bandı • Analitik zihni susturmak için idealdir.',
    };
  }

  if (Math.abs(hz - 136.1) < 0.3) {
    return {
      badge: '🎧 Dijitalde Kulaklık • Asıl Kaynak Canlı "OM" Tonlaması',
      badgeBg: 'rgba(245,158,11,0.16)',
      badgeBorder: 'rgba(251,191,36,0.45)',
      badgeColor: '#FDE68A',
      digitalStatus:
        '136.1 Hz alt-bas sınırındadır; telefon hoparlörü yerine kulaklıkla dinlendiğinde doğru işitsel akort referansı verir.',
      naturalSource:
        'Kendi nefesinizle göğüs kafesini titreterek sesli "Oooo-mmmm / HÛ" zikri yapmak, 136.1 Hz OM diyapazon çatalı, el dövmesi Tibet çanağı ve tanpura/sitar.',
      vibrationNote:
        'Kalp & Dünya Yılı Uyum Bandı • Her seviyede derin kalp sükûneti sağlar.',
    };
  }

  if (hz < 195) {
    return {
      badge: '🎧 Kulaklık Önerilir • Derin Bas & Vokal Kaynak Bandı',
      badgeBg: 'rgba(245,158,11,0.16)',
      badgeBorder: 'rgba(251,191,36,0.45)',
      badgeColor: '#FDE68A',
      digitalStatus: `${formatHz(hz)} Hz derin bas bandındadır; telefonun küçük hoparlörü zayıf kalır. Dijitalde kulaklık veya harici hoparlör kullanın.`,
      naturalSource:
        'Kendi ses tellerinizle karın ve göğsü titreterek derin vokal tonlama (Arı Nefesi "MMMM" / 6 Şifalı Organ Sesi), deri bendir davulu, el dövmesi çanak ve toprak teması.',
      vibrationNote:
        'Topraklama & Fiziksel Organ Bandı • Stres, kaygı ve gerginlikte her seviye için güvenlidir.',
    };
  }

  if (hz > 680) {
    return {
      badge: '🔊 Hoparlöre Uygun • Kısık Ses (%30) Referans Tonu',
      badgeBg: 'rgba(139,92,246,0.18)',
      badgeBorder: 'rgba(196,181,253,0.45)',
      badgeColor: '#DDD6FE',
      digitalStatus:
        'Telefon hoparlöründen saf matematiksel referans tonu olarak doğru üretilir. Tiz frekans olduğu için %25–35 kısık seste dinleyin.',
      naturalSource:
        'Saf kuvars kristal çanaklar, Tibet tingsha zilleri, kamış ney üst oktav armonikleri, sabah güneş ışığı ve sessiz tefekkür.',
      vibrationNote:
        '⚠️ Üst Çakra & Epifiz Bandı • Uzun süre yüksek seste dinlemek baş basıncı yapabilir; bitişte 2 dk 432 Hz veya toprak temasıyla dengeleyin.',
    };
  }

  return {
    badge: '🔊 Telefon Hoparlöründe Doğru Referans Tonu',
    badgeBg: 'rgba(6,182,212,0.16)',
    badgeBorder: 'rgba(103,232,249,0.45)',
    badgeColor: '#A5F3FC',
    digitalStatus:
      'Telefonun dahili hoparlöründen veya kulaklıktan saf matematiksel akort referansı olarak doğru üretilir (%40–50 orta ses yeterlidir).',
    naturalSource:
      '432 Hz akortlu akustik nefesli ve telli sazlar (kamış ney, ud, tambur, arp), gerçek el dövmesi Tibet çanağı, doğal akan kaynak suyu ve kendi nefesinizle eşlik etmek.',
    vibrationNote:
      'Kalp, Duygu & Organ Denge Bandı • Günlük uyumlanma için tüm seviyelere uygundur.',
  };
}

const FALLBACK_COSMIC: FreqItem[] = [
  { id: 'cos_432', hz: 432, name: 'Doğal Evren Akordu (Pisagor)', desc: 'Güneş, Dünya presesyon döngüsü ve Schumann baz oktavıyla uyumlu doğal akort. Yapay 440 Hz gerginliğini çözerek kalp-beyin koheransı kurar.', intent: 'Zihnim, kalbim ve tüm hücrelerim evrenin doğal altın oranıyla ve ilahi matematiğiyle tam uyum içinde titreşiyor.', color: '#D4AF37' },
  { id: 'cos_136', hz: 136.1, name: 'Kadim "OM" & Dünya Yılı Kalp Frekansı', desc: 'Dünya’nın Güneş etrafındaki 365.242 günlük yörüngesinin 32. oktavı. Hint tapınak çanları ve sitarların kutsal OM (Sadja) akordudur; kalp merkezini derin huzura indirir.', intent: 'Kalbim Dünya’nın ritmiyle ve sonsuz OM titreşimiyle birleşiyor; içimde sarsılmaz bir sükûnet var.', color: '#34D399' },
  { id: 'cos_128', hz: 128, name: 'Pisagor "Otto" Vagus & Nitrik Oksit', desc: 'Dünya nabzının (8 Hz × 16) temel şifa oktavı. Göğüs kemiği ve iskelet rezonansıyla damarlarda nitrik oksit salınımını ve parasempatik gevşemeyi tetikler.', intent: 'Sinir sistemim, damarlarım ve iskeletim derin bir hücresel gevşemeyle yenileniyor.', color: '#38BDF8' },
  { id: 'cos_111', hz: 111, name: 'Kadim Tapınak & Kutsal Trans (Arkeoakustik)', desc: 'Malta Hypogeum ve antik megalitik tapınak odalarının ortak akustik rezonansı. Analitik sol beyni yavaşlatıp sağ beyin sezgi ve derin meditasyon kapısını açar.', intent: 'Zihinsel gürültüyü geride bırakıyor, kadim bilgelik ve saf sezgi alanına adım atıyorum.', color: '#F59E0B' },
  { id: 'cos_783', hz: 7.83, name: 'Gaia Schumann Rezonansı (Binaural)', desc: 'Dünya’nın elektromanyetik kalp atışı (Alfa-Teta eşiği). Hoparlörden tekil ses çıkmaz; sol kulağa 432 Hz, sağ kulağa 439.83 Hz göndererek beyninizde gerçek 7.83 Hz üretir.', intent: 'Gaia’nın şifalı elektromanyetik kalp atışıyla topraklanıyor, hücresel dengeme geri dönüyorum.', color: '#10B981' },
];

const FALLBACK_CHAKRA: FreqItem[] = [
  { id: 'sol_174', hz: 174, name: 'Topraklama & Fiziksel Ağrı Yatıştırma', desc: '9’lu kadim Solfeggio dizisinin en alt kök basamağı. Bedensel kasılmaları gevşetir ve tüm organlara derin biyolojik güven sinyali verir.', intent: 'Bedenimdeki tüm fiziksel gerginlik eriyor; varlığımda tam bir güven ve rahatlık içindeyim.', color: '#DC2626' },
  { id: 'sol_285', hz: 285, name: 'Eterik Aura & Hücresel Hafıza Onarımı', desc: '9’lu Solfeggio dizisinin 2. basamağı. Enerji alanındaki (auradaki) kaçakları onarır ve dokuların sağlıklı şablonunu hatırlamasını destekler.', intent: 'Eterik kalkanım ve tüm dokularım orijinal kusursuz şablonuna göre onarılıyor ve güçleniyor.', color: '#EA580C' },
  { id: '1', hz: 396, name: '1. Kök Çakra • Korku ve Suçluluktan Arınma', desc: 'Kök çakrayı temizler, bilinçaltı savunma engellerini kaldırır ve yaşama güvenle köklenmeyi sağlar.', intent: 'Tüm eski korkularımı ve suçluluk duygularımı sevgiyle serbest bırakıyorum. Evrende tamamen güvendeyim.', color: '#FF3B30' },
  { id: '2', hz: 417, name: '2. Sakral Çakra • Değişimi Kolaylaştırma', desc: 'Sakral çakrayı arındırır, geçmişin duygusal travma izlerini ve durgun negatif enerjiyi çözer.', intent: 'Geçmişin yüklerinden özgürleşiyorum. Hayatımdaki yaratıcı değişimleri sevgiyle kabul ediyorum.', color: '#FF9500' },
  { id: '3', hz: 528, name: '3. Solar Pleksus • DNA Onarımı ve Mucize', desc: 'Solar pleksus merkezini dengeler, hücresel yaşam enerjisini ve içsel öz-değer frekansını yükseltir.', intent: 'Hücrelerim evrenin sevgi frekansıyla yenileniyor. Kendi içimdeki mucizevi şifa gücüne uyanıyorum.', color: '#FFCC00' },
  { id: '4', hz: 639, name: '4. Kalp Çakrası • İlişkiler ve Gönül Bağı', desc: 'Kalp çakrasını açar, kırgınlıkları şifalandırır ve tüm varoluşla şefkatli uyum kurar.', intent: 'Kendimi ve tüm varoluşu şefkatle kucaklıyorum. İlişkilerim saf sevgi, uyum ve denge içinde akıyor.', color: '#34C759' },
  { id: '5', hz: 741, name: '5. Boğaz Çakrası • Sezgi, İfade ve Arınma', desc: 'Boğaz çakrasını açar, zihinsel toksinleri ve yanılsamaları dağıtarak hakikati ifade etme gücü verir.', intent: 'Zihnimdeki tüm yanılsamalar çözülüyor. İçsel rehberliğimi net biçimde duyuyor ve ifade ediyorum.', color: '#32ADE6' },
  { id: '6', hz: 852, name: '6. Üçüncü Göz (Epifiz) • Kozmik İçgörü', desc: 'Üçüncü göz ve epifiz merkezini uyarır, durugörü/sezgi perdesini aralar ve üst benlikle bağ kurdurur.', intent: 'Yüksek bilincimle tam bir bütünlük içindeyim. Evrensel gerçeği kalbimin ve ruhumun gözüyle görebiliyorum.', color: '#6366F1' },
  { id: '7', hz: 963, name: '7. Taç Çakra • İlahi Bütünlük & Saf Bilinç', desc: 'Taç çakrasını açar, ikilik (dualite) algısını aşarak evrensel birlik bilinciyle bütünleştirir.', intent: 'İlahi kaynakla aramdaki tüm perdeler kalktı; sonsuz ışık ve birlik bilincindeyim.', color: '#AF52DE' },
];

const SEVEN_CHAKRA_SHORT_LABELS: Array<{ hz: number; shortLabel: string }> = [
  { hz: 396, shortLabel: '1. Kök' },
  { hz: 417, shortLabel: '2. Sakral' },
  { hz: 528, shortLabel: '3. Solar' },
  { hz: 639, shortLabel: '4. Kalp' },
  { hz: 741, shortLabel: '5. Boğaz' },
  { hz: 852, shortLabel: '6. 3. Göz' },
  { hz: 963, shortLabel: '7. Taç' },
];

function parseCustomTimerSeconds(raw: string): number {
  const str = raw.replace(',', '.').trim();
  if (!str) return 0;
  if (str.includes('.')) {
    const parts = str.split('.');
    const m = parseInt(parts[0], 10) || 0;
    const s = parseInt(parts[1], 10) || 0;
    return m * 60 + s;
  }
  return (parseInt(str, 10) || 0) * 60;
}

const FALLBACK_ORGAN: FreqItem[] = [
  { id: 'org_1', hz: 110.0, name: 'Mide Şifası', desc: 'Mide sağlığını destekler, endişe kaynaklı mide kasılmasını ve sindirimi rahatlatır.', intent: 'Hayatın deneyimlerini huzurla sindiriyor, midemi sevgiyle şifalandırıyorum.', color: '#FBBF24' },
  { id: 'org_2', hz: 117.3, name: 'Pankreas Şifası', desc: 'Pankreası dengeler, yaşamın tatlılığını özümsemeyi ve metabolik uyumu destekler.', intent: 'Pankreasım sağlıklı ve dengede; yaşamın neşesini ve tatlılığını güvenle kabul ediyorum.', color: '#F59E0B' },
  { id: 'org_8', hz: 164.3, name: 'Safra Kesesi Şifası', desc: 'Bastırılmış öfke, kararsızlık gerginliği ve safra meridyeni tıkanıklıklarını yumuşatır.', intent: 'Kararsızlığı ve acılığı bırakıyor, hayatımda net ve huzurlu seçimler yapıyorum.', color: '#84CC16' },
  { id: 'org_9', hz: 176.0, name: 'Kalın Bağırsak (Kolon) Şifası', desc: 'Geçmişe tutunma ve bırakamama yükünü çözer; sindirim sonu arınma ve detoksu destekler.', intent: 'Bana hizmet etmeyen tüm eski yükleri kolayca ve sağlıkla serbest bırakıyorum.', color: '#D97706' },
  { id: 'org_3', hz: 220.0, name: 'Akciğer & Solunum Şifası', desc: 'Akciğer kapasitesini açar, birikmiş keder/hüzün duygusunu çözer ve nefesi derinleştirir.', intent: 'Hayatın yaşam nefesini tam, özgür ve derinden içime çekiyorum.', color: '#34D399' },
  { id: 'org_10', hz: 281.0, name: 'İnce Bağırsak ("İkinci Beyin") Şifası', desc: 'Serotonin merkezi olan karın sinir ağını (enterik sistem) ve besin/bilgi özümsemesini dengeler.', intent: 'Karnımdaki bilge sinir ağı sakin; yalnızca bana şifa veren özü içime alıyorum.', color: '#FACC15' },
  { id: 'org_4', hz: 315.8, name: 'Beyin & Nöral Denge Şifası', desc: 'Zihinsel aşırı yüklenmeyi giderir, sağ ve sol beyin yarımküre fonksiyonlarını dengeler.', intent: 'Zihnim berrak, nöronlarım dingin ve yüksek bilincimle tam uyum içinde.', color: '#A78BFA' },
  { id: 'org_5', hz: 317.8, name: 'Karaciğer & Detoks Şifası', desc: 'Karaciğerin hücresel yenilenmesini, kan arınmasını ve birikmiş öfkenin dönüşümünü destekler.', intent: 'Bedenimdeki tüm toksinlerden ve öfkeden arınıyor, içsel ferahlığa kavuşuyorum.', color: '#10B981' },
  { id: 'org_6', hz: 319.9, name: 'Böbrek & Yaşam Özü (Jing) Şifası', desc: 'Böbrek enerjisini besler, derin korkulardan arınmaya ve yaşam özünü korumaya yardımcı olur.', intent: 'Korkuyu serbest bırakıyor, yaşam özümü (Jing) derin bir güvenle besliyorum.', color: '#38BDF8' },
  { id: 'org_7', hz: 321.9, name: 'Kan ve Dolaşım Şifası', desc: 'Kan hücrelerinin canlılığını destekler, yaşam sevincinin tüm damarlarda özgürce akmasını sağlar.', intent: 'Saf yaşam enerjisi ve neşe tüm damarlarımda özgürce dolaşıyor.', color: '#F43F5E' },
  { id: 'org_11', hz: 324.0, name: 'Kas & Bağ Dokusu Şifası', desc: 'Bedende biriken stres zırhını, omuz/sırt kas tutulmalarını ve fiziksel yorgunluğu çözer.', intent: 'Kaslarım savunma zırhını bırakıyor; esnek, güçlü ve tamamen gevşemiş haldeyim.', color: '#FB923C' },
  { id: 'org_12', hz: 330.0, name: 'Kalp & Perikard Şifası', desc: 'Kalp kasını ve perikard koruyucu zarını yatıştırır, duygusal sıkışma ve ritim gerginliğini dengeler.', intent: 'Kalbim sevgiyle, güvenle ve kusursuz bir doğal ritimle atıyor.', color: '#FB7185' },
  { id: 'org_13', hz: 352.0, name: 'Mesane & Su Dengesi Şifası', desc: 'Su elementini, pelvik taban gevşemesini ve bedenin sıvı-elektrolit akışını destekler.', intent: 'Duygularım ve bedenimin kutsal suyu dingin bir nehir gibi dengede akıyor.', color: '#60A5FA' },
  { id: 'org_14', hz: 418.3, name: 'Kemik, İskelet & İlik Şifası', desc: 'İskelet yapısının dayanıklılığını, kök güvenini ve kemik iliği rezonansını güçlendirir.', intent: 'Kemiklerim ve iliğim yaşam ışığıyla güçleniyor; sarsılmaz bir omurgaya sahibim.', color: '#E2E8F0' },
  { id: 'org_15', hz: 492.8, name: 'Böbrek Üstü Bezleri (Adrenal) Şifası', desc: 'Kronik tükenmişliği, sürekli tetikte olma halini ve aşırı kortizol (stres hormonu) yükünü sıfırlar.', intent: 'Savaş ya da kaç alarmını kapatıyorum; adrenal bezlerim derin dinlenme ve yenilenmede.', color: '#C084FC' },
];

const FALLBACK_PLANETARY: FreqItem[] = [
  { id: 'pln_sun', hz: 126.22, name: 'Güneş Frekansı (Tiferet • Yaşam Gücü)', desc: 'Güneş’in astronomik oktavı. Güneş saatinde veya düşük enerjide öz-güveni, iradeyi ve içsel ateşi uyandırır.', intent: 'İçimdeki merkez güneş parlıyor; yaşam gücüm, neşem ve öz-değerim tam.', color: '#FBBF24' },
  { id: 'pln_moon', hz: 210.42, name: 'Sinodik Ay Frekansı (Yesod • Dişil Akış)', desc: 'Ay döngüsü oktavı. Duygusal dalgalanmaları, bedenin su/lenf dengesini ve rüya/sezgi kanalını düzenler.', intent: 'Ay’ın dingin bilgeliğiyle uyumlanıyor, sezgilerime ve doğal döngülerime güveniyorum.', color: '#BAE6FD' },
  { id: 'pln_mercury', hz: 141.27, name: 'Merkür Frekansı (Hod • İdrak & İfade)', desc: 'Merkür yörünge oktavı. Öğrenme, yazma, hitabet ve analitik odaklanma çalışmalarında zihni keskinleştirir.', intent: 'Zihnim kristal berraklığında; bilgiyi hızla kavrıyor ve hikmetle ifade ediyorum.', color: '#38BDF8' },
  { id: 'pln_venus', hz: 221.23, name: 'Venüs Frekansı (Netzah • Sevgi & Zarafet)', desc: 'Venüs yörünge oktavı. Kalp çekimini, sanatsal ilhamı, estetik uyumu ve hücresel zarafeti besler.', intent: 'Hayatıma güzelliği, uyumu, zarafeti ve karşılıklı saf sevgiyi davet ediyorum.', color: '#F472B6' },
  { id: 'pln_mars', hz: 144.72, name: 'Mars Frekansı (Gevurah • İrade & Cesaret)', desc: 'Mars yörünge oktavı. Erteleme ataletini kırar, sağlıklı sınır koyma gücünü ve kararlı eylemi ateşler.', intent: 'Ataleti geride bırakıyor, enerjimi cesaret ve bilgece kararlılıkla eyleme dönüştürüyorum.', color: '#EF4444' },
  { id: 'pln_jupiter', hz: 183.58, name: 'Jüpiter Frekansı (Hesed • Bolluk & Bilgelik)', desc: 'Jüpiter yörünge oktavı. Bereket bilincini, yüksek felsefi kavrayışı, cömertliği ve ruhsal genişlemeyi açar.', intent: 'Evrenin sonsuz bolluğuna, yüksek bilgeliğine ve hayırlı fırsatlarına kalbimi açıyorum.', color: '#F59E0B' },
  { id: 'pln_saturn', hz: 147.85, name: 'Satürn Frekansı (Binah • Disiplin & Yapı)', desc: 'Satürn yörünge oktavı. Dağınık dikkati toplar, sabır, ustalık disiplini ve kalıcı köklenme sağlar.', intent: 'Zamanımı ve enerjimi ustalıkla yönetiyor, hedeflerimi sabır ve sağlamlıkla inşa ediyorum.', color: '#94A3B8' },
  { id: 'pln_neptune', hz: 211.44, name: 'Neptün Frekansı (Rüya & Mistik İlham)', desc: 'Neptün yörünge oktavı. Derin meditasyon, berrak rüya (lucid dream) hazırlığı ve ruhsal sezgi kapısını aralar.', intent: 'Görünenin ötesindeki ilahi ilhamı ve berrak rüya bilincini huzurla alıyorum.', color: '#818CF8' },
];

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

    function startAudio(baseHz) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      if (!audioCtx) audioCtx = new AudioContextClass();
      if (audioCtx.state === 'suspended') audioCtx.resume();

      if (masterGain && audioCtx) {
        try {
          masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
          masterGain.gain.setValueAtTime(masterGain.gain.value, audioCtx.currentTime);
          masterGain.gain.linearRampToValueAtTime(0.0001, audioCtx.currentTime + 0.14);
        } catch (e) {}
      }
      const prevOscs = activeOscs.slice();
      const prevGains = activeGains.slice();
      setTimeout(function() {
        prevOscs.forEach(function(o) {
          try { o.stop(); o.disconnect(); } catch (e) {}
        });
        prevGains.forEach(function(g) {
          try { g.disconnect(); } catch (e) {}
        });
      }, 155);
      activeOscs = [];
      activeGains = [];

      const master = audioCtx.createGain();
      master.gain.setValueAtTime(0.0001, audioCtx.currentTime);
      master.connect(audioCtx.destination);
      masterGain = master;
      activeGains.push(master);

      if (baseHz <= 35) {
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

        master.gain.linearRampToValueAtTime(0.44, audioCtx.currentTime + 0.12);
      } else {
        const safeHz = Math.min(4000, Math.max(20, baseHz));
        const peakGain = safeHz > 680 ? 0.30 : 0.45;

        const mainOsc = audioCtx.createOscillator();
        mainOsc.type = 'sine';
        mainOsc.frequency.setValueAtTime(safeHz, audioCtx.currentTime);
        mainOsc.connect(master);
        mainOsc.start();
        activeOscs.push(mainOsc);

        master.gain.linearRampToValueAtTime(peakGain, audioCtx.currentTime + 0.12);
      }
    }

    function handleMsg(event) {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'PLAY') {
          startAudio(data.freq);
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

  const { data: medData } = useContent<MeditationApiData>('/api/content/meditation?v=3');
  const COSMIC_FREQUENCIES = medData?.cosmic?.length ? medData.cosmic : FALLBACK_COSMIC;
  const CHAKRA_FREQUENCIES =
    medData?.chakra && medData.chakra.length >= 9 ? medData.chakra : FALLBACK_CHAKRA;
  const ORGAN_FREQUENCIES =
    medData?.organ && medData.organ.length >= 15 ? medData.organ : FALLBACK_ORGAN;
  const PLANETARY_FREQUENCIES = medData?.planetary?.length
    ? medData.planetary
    : FALLBACK_PLANETARY;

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
  const [openInfoId, setOpenInfoId] = useState<string | null>(null);
  const [activeFreq, setActiveFreq] = useState<FreqItem | 'CUSTOM' | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [customHz, setCustomHz] = useState<number>(432);
  const [customTimerStr, setCustomTimerStr] = useState<string>('');

  const [selectedDuration, setSelectedDuration] = useState<number | null>(null);
  const [timeRemaining, setTimeRemaining] = useState<number>(0);
  const [animBar] = useState(new Animated.Value(1));

  // Kökten Taç'a 7 Çakra Otomatik Akış Durumu
  const [isChakraJourney, setIsChakraJourney] = useState(false);
  const [chakraJourneyIndex, setChakraJourneyIndex] = useState(0);
  const [journeyPerChakraSecs, setJourneyPerChakraSecs] = useState(300);
  const stepEndTimeRef = useRef<number>(0);

  const sevenChakraSteps = useMemo(
    () =>
      SEVEN_CHAKRA_SHORT_LABELS.map((item) => {
        const matched =
          CHAKRA_FREQUENCIES.find((f) => Math.abs(f.hz - item.hz) < 0.5) ??
          FALLBACK_CHAKRA.find((f) => Math.abs(f.hz - item.hz) < 0.5)!;
        return {
          shortLabel: item.shortLabel,
          freq: matched,
        };
      }),
    [CHAKRA_FREQUENCIES]
  );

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
    (hz: number) => {
      sendToWebView({ type: 'PLAY', freq: hz });
      setIsPlaying(true);
    },
    [sendToWebView]
  );

  useFocusEffect(
    useCallback(() => {
      autoPlayedRef.current = false;
      return () => {
        stepEndTimeRef.current = 0;
        setIsChakraJourney(false);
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
          playSound(targetHz);
        }, 180);
      }
    }
  }, [webViewReady, params?.hz, params?.autoPlay, allPresets, playSound]);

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
    if (!isPlaying || selectedDuration === null) return;
    if (stepEndTimeRef.current <= Date.now()) {
      const initSecs = timeRemaining > 0 ? timeRemaining : Math.max(1, Math.round(selectedDuration * 60));
      stepEndTimeRef.current = Date.now() + initSecs * 1000;
    }

    const interval = setInterval(() => {
      const now = Date.now();
      const remainingMs = stepEndTimeRef.current - now;

      if (remainingMs <= 0) {
        if (isChakraJourney) {
          const perStepMs = Math.max(1000, journeyPerChakraSecs * 1000);
          const stepsAdvanced = 1 + Math.floor(-remainingMs / perStepMs);
          const nextIdx = chakraJourneyIndex + stepsAdvanced;

          if (nextIdx < sevenChakraSteps.length) {
            const nextStep = sevenChakraSteps[nextIdx];
            stepEndTimeRef.current += stepsAdvanced * perStepMs;
            const nextRemainingSecs = Math.max(1, Math.ceil((stepEndTimeRef.current - now) / 1000));
            setChakraJourneyIndex(nextIdx);
            setActiveFreq(nextStep.freq);
            setCustomHz(nextStep.freq.hz);
            setTimeRemaining(nextRemainingSecs);
            playSound(nextStep.freq.hz);
          } else {
            stepEndTimeRef.current = 0;
            setIsChakraJourney(false);
            setTimeRemaining(0);
            stopSound();
          }
        } else {
          stepEndTimeRef.current = 0;
          setTimeRemaining(0);
          stopSound();
        }
      } else {
        const secsLeft = Math.ceil(remainingMs / 1000);
        setTimeRemaining((prev) => (prev !== secsLeft ? secsLeft : prev));
      }
    }, 250);

    return () => clearInterval(interval);
  }, [
    isPlaying,
    selectedDuration,
    isChakraJourney,
    chakraJourneyIndex,
    journeyPerChakraSecs,
    sevenChakraSteps,
    timeRemaining,
    playSound,
    stopSound,
  ]);

  const matchedPreset = useMemo(() => {
    if (activeFreq && activeFreq !== 'CUSTOM') return activeFreq;
    return (
      allPresets.find((f) => Math.abs(f.hz - customHz) < 0.05) ??
      (Math.abs(customHz - 432) < 0.05 ? FALLBACK_COSMIC[0] : null)
    );
  }, [activeFreq, allPresets, customHz]);

  const currentGuidance = useMemo(
    () => getNaturalSourceAndDigitalGuidance(customHz),
    [customHz]
  );

  const startChakraJourney = (startIndex = 0) => {
    const typedSecs = parseCustomTimerSeconds(customTimerStr);
    let perChakraSecs = 300; // Süresiz (∞) seçiliyse varsayılan 5 dk
    if (typedSecs > 0) {
      perChakraSecs = typedSecs;
      setSelectedDuration(typedSecs / 60);
    } else if (selectedDuration !== null && selectedDuration > 0) {
      perChakraSecs = Math.max(1, Math.round(selectedDuration * 60));
    } else {
      perChakraSecs = 300;
      setSelectedDuration(5);
    }

    const safeIndex = Math.max(0, Math.min(sevenChakraSteps.length - 1, startIndex));
    const firstStep = sevenChakraSteps[safeIndex];
    setJourneyPerChakraSecs(perChakraSecs);
    setChakraJourneyIndex(safeIndex);
    setIsChakraJourney(true);
    setActiveFreq(firstStep.freq);
    setCustomHz(firstStep.freq.hz);
    setTimeRemaining(perChakraSecs);
    stepEndTimeRef.current = Date.now() + perChakraSecs * 1000;
    playSound(firstStep.freq.hz);
  };

  const stopChakraJourney = () => {
    stepEndTimeRef.current = 0;
    setIsChakraJourney(false);
    setTimeRemaining(0);
    stopSound();
  };

  const toggleMainPlay = () => {
    if (isPlaying) {
      stepEndTimeRef.current = 0;
      if (isChakraJourney) setIsChakraJourney(false);
      stopSound();
    } else {
      if (!activeFreq) setActiveFreq(matchedPreset ?? 'CUSTOM');
      if (selectedDuration !== null) {
        const secs = timeRemaining > 0 ? timeRemaining : Math.max(1, Math.round(selectedDuration * 60));
        setTimeRemaining(secs);
        stepEndTimeRef.current = Date.now() + secs * 1000;
      }
      playSound(customHz);
    }
  };

  const onCustomHzChange = (val: number) => {
    const rounded = Math.round(val);
    setIsChakraJourney(false);
    setCustomHz(rounded);
    setActiveFreq('CUSTOM');
    if (isPlaying) {
      playSound(rounded);
    }
  };

  const adjustCustomHz = (amount: number) => {
    const base = Math.round(customHz * 100) / 100;
    const newHz = Math.max(1, Math.min(2000, Math.round((base + amount) * 100) / 100));
    setIsChakraJourney(false);
    setCustomHz(newHz);
    setActiveFreq('CUSTOM');
    if (isPlaying) {
      playSound(newHz);
    }
  };

  const togglePresetPlay = (freq: FreqItem, autoFifteenMin = false) => {
    const isSameActive = !isChakraJourney && activeFreq !== 'CUSTOM' && activeFreq?.id === freq.id && isPlaying;
    if (isSameActive) {
      stepEndTimeRef.current = 0;
      stopSound();
      return;
    }

    setIsChakraJourney(false);
    setActiveFreq(freq);
    setCustomHz(freq.hz);

    if (autoFifteenMin) {
      setSelectedDuration(15);
      setTimeRemaining(15 * 60);
      stepEndTimeRef.current = Date.now() + 15 * 60 * 1000;
      setCustomTimerStr('');
    } else if (selectedDuration !== null) {
      const secs = Math.max(1, Math.round(selectedDuration * 60));
      setTimeRemaining(secs);
      stepEndTimeRef.current = Date.now() + secs * 1000;
    }

    playSound(freq.hz);
  };

  const handleDurationChange = (val: number | null) => {
    setSelectedDuration(val);
    if (val === null) {
      stepEndTimeRef.current = 0;
      setTimeRemaining(0);
      if (isChakraJourney) {
        setIsChakraJourney(false);
      }
    } else {
      const secs = Math.max(1, Math.round(val * 60));
      setTimeRemaining(secs);
      stepEndTimeRef.current = Date.now() + secs * 1000;
      if (isChakraJourney) {
        setJourneyPerChakraSecs(secs);
      }
    }
  };

  const applyCustomTimer = () => {
    const totalSecs = parseCustomTimerSeconds(customTimerStr);
    if (totalSecs > 0) {
      setSelectedDuration(totalSecs / 60);
      setTimeRemaining(totalSecs);
      stepEndTimeRef.current = Date.now() + totalSecs * 1000;
      if (isChakraJourney) {
        setJourneyPerChakraSecs(totalSecs);
      }
    }
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const renderFrequencyCard = (freq: FreqItem, autoFifteenMin = false) => {
    const isActive = activeFreq !== 'CUSTOM' && activeFreq?.id === freq.id;
    const isInfoOpen = openInfoId === freq.id;
    const cardGuidance = getNaturalSourceAndDigitalGuidance(freq.hz);

    return (
      <View
        key={freq.id}
        style={[
          styles.freqCard,
          isActive && { borderColor: freq.color, backgroundColor: 'rgba(255,255,255,0.08)' },
        ]}
      >
        <LinearGradient
          colors={isActive ? [freq.color + '35', 'transparent'] : ['transparent', 'transparent']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
        />

        {/* Kompakt Tek Satır Başlık: Sol Oynat + Başlık | Sağ "Açıklama ▾" */}
        <View style={styles.freqTopRow}>
          <TouchableOpacity
            style={styles.freqPlayTouch}
            onPress={() => togglePresetPlay(freq, autoFifteenMin)}
            activeOpacity={0.82}
          >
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
                <Ionicons name="pause" size={18} color={freq.color} />
              ) : (
                <Ionicons name="play" size={18} color={freq.color} style={{ marginLeft: 2 }} />
              )}
            </View>

            <View style={{ flex: 1 }}>
              <Text numberOfLines={1}>
                <Text style={[styles.hzText, { color: freq.color }]}>{formatHz(freq.hz)} Hz</Text>
                <Text style={styles.freqName}> — {freq.name}</Text>
              </Text>
            </View>
          </TouchableOpacity>

          {isActive && isPlaying && (
            <View style={styles.playingIndicator}>
              <Animated.View
                style={[
                  styles.bar,
                  { backgroundColor: freq.color, height: 12, transform: [{ scaleY: animBar }] },
                ]}
              />
              <Animated.View
                style={[
                  styles.bar,
                  { backgroundColor: freq.color, height: 20, transform: [{ scaleY: animBar }] },
                ]}
              />
              <Animated.View
                style={[
                  styles.bar,
                  { backgroundColor: freq.color, height: 9, transform: [{ scaleY: animBar }] },
                ]}
              />
            </View>
          )}

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setOpenInfoId((prev) => (prev === freq.id ? null : freq.id))}
            style={[styles.infoToggleBtn, isInfoOpen && styles.infoToggleBtnOpen]}
          >
            <Text style={[styles.infoToggleText, isInfoOpen && { color: '#FFF' }]}>
              {isInfoOpen ? 'Kapat' : 'Açıklama'}
            </Text>
            <Ionicons
              name={isInfoOpen ? 'chevron-up' : 'chevron-down'}
              size={14}
              color={isInfoOpen ? '#FFF' : 'rgba(255,255,255,0.72)'}
            />
          </TouchableOpacity>
        </View>

        {/* Yalnızca "Açıklama" Tıklanınca Açılan Detay Bölmesi */}
        {isInfoOpen && (
          <View style={styles.freqExpandedBody}>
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

            <View style={[styles.intentContainer, { borderColor: freq.color + '45' }]}>
              <Text style={[styles.intentTitle, { color: freq.color }]}>Odak Niyeti:</Text>
              <Text style={styles.intentText}>&ldquo;{freq.intent}&rdquo;</Text>
            </View>

            <View style={styles.guidanceBox}>
              <Text style={styles.guidanceLine}>
                <Text style={{ color: '#6EE7B7', fontWeight: '800' }}>🌿 Doğal / Fiziksel Kaynağı: </Text>
                {cardGuidance.naturalSource}
              </Text>
              <Text style={[styles.guidanceLine, { marginTop: 4 }]}>
                <Text style={{ color: '#FDE68A', fontWeight: '800' }}>Dijital Kapasite: </Text>
                {cardGuidance.digitalStatus}
              </Text>
              <Text style={[styles.guidanceLine, { marginTop: 4 }]}>
                <Text style={{ color: '#A5F3FC', fontWeight: '800' }}>Titreşim Notu: </Text>
                {cardGuidance.vibrationNote}
              </Text>
            </View>
          </View>
        )}
      </View>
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
          <Text style={styles.headerSub}>Saf Referans Tonları &amp; Doğal Kaynak Rehberi</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Tıklanınca Açılır Dijital Sınırlar & Doğal Kaynaklar Rehberi */}
        <View style={styles.guideWrap}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => setGuideOpen((o) => !o)}
            style={styles.guideHeader}
          >
            <View style={styles.guideIconBox}>
              <Ionicons name="leaf-outline" size={18} color="#6EE7B7" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.guideTitle}>
                Dijital Sesin Sınırı &amp; Doğal Kaynak Rehberi ({guideOpen ? 'Kapat' : 'Oku'})
              </Text>
              <Text style={styles.guideSub}>
                Hangi frekans telefondan dinlenir, hangisi doğadan veya kendi sesinizden alınır?
              </Text>
            </View>
            <Ionicons name={guideOpen ? 'chevron-up' : 'chevron-down'} size={20} color="#FDE68A" />
          </TouchableOpacity>

          {guideOpen && (
            <View style={styles.guideBody}>
              <Text style={styles.guideBodyText}>
                <Text style={{ color: '#6EE7B7', fontWeight: '800' }}>• 7.83 Hz Schumann &amp; 1–35 Hz Alanı: </Text>
                Dünya&apos;nın elektromanyetik kalp atışıdır; hiçbir hoparlör bunu tekil ses olarak üretemez (dijitalde yalnız kulaklıkla beyinde fark frekansı simüle edilir). Gerçek kaynağı çıplak ayakla toprağa, çimene veya deniz suyuna basmaktır.{'\n\n'}
                <Text style={{ color: '#FDE68A', fontWeight: '800' }}>• 110–190 Hz (128 Hz Kemik/Vagus, 136.1 Hz OM, 111 Hz Tapınak &amp; Alt Organlar): </Text>
                Telefon hoparlörü mekanik kemik iletimi yapamaz (dijitalde kulaklık takılmalıdır). Gerçek fiziksel kaynağı; kendi sesinizle göğüs kafesini titreterek derin &ldquo;HÛ / OM / MMMM&rdquo; tonlamak, vücuda değdirilen metal diyapazon çatalı, bendir ve gerçek dövme çanaktır.{'\n\n'}
                <Text style={{ color: '#A5F3FC', fontWeight: '800' }}>• 200–963 Hz (432 Hz, Çakralar ve Orta/Üst Organlar): </Text>
                Telefon hoparlöründen saf matematiksel akort referansı olarak doğru üretilir. Canlı karşılığı kamış ney, 432 Hz akortlu ud/tambur, kristal/bronz çanaklar ve akan kaynak suyudur.{'\n\n'}
                <Text style={{ color: '#DDD6FE', fontWeight: '800' }}>• Titreşim Seviyesi &amp; Güvenlik Uyarısı: </Text>
                741–963 Hz yüksek üst çakra frekanslarını kısık seste (%30) dinleyin; baş basıncı hissederseniz bitişte 2 dk 432 Hz veya toprak temasıyla dengeleyin. Epilepsi, kalp pili veya şiddetli kulak çınlamasında hekim onayı olmadan kullanmayın; araç sürerken dinlemeyin.
              </Text>
            </View>
          )}
        </View>

        {/* Sadeleştirilmiş Saf Frekans Üretici Paneli */}
        <View style={styles.generatorPanel}>
          <Text style={styles.generatorTitle}>Saf Frekans Üretici</Text>
          <View style={styles.hzDisplayContainer}>
            <Text style={styles.hzDisplayValue}>{formatHz(customHz)}</Text>
            <Text style={styles.hzDisplayUnit}>Hz</Text>
          </View>

          {/* Tıklanınca Açılır Kompakt Frekans Anlamı & Doğal Kaynak Kutusu */}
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
                    Özel Frekans ({formatHz(customHz)} Hz)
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
                <Text style={[styles.liveHwNote, { textAlign: 'left', marginTop: 0 }]}>
                  <Text style={{ color: '#FDE68A', fontWeight: '800' }}>Dijital Kapasite: </Text>
                  {currentGuidance.digitalStatus}
                </Text>
                <Text style={[styles.liveHwNote, { textAlign: 'left', marginTop: 4 }]}>
                  <Text style={{ color: '#6EE7B7', fontWeight: '800' }}>🌿 Doğal / Fiziksel Kaynağı: </Text>
                  {currentGuidance.naturalSource}
                </Text>
                <Text style={[styles.liveHwNote, { textAlign: 'left', marginTop: 4 }]}>
                  <Text style={{ color: '#A5F3FC', fontWeight: '800' }}>Titreşim Notu: </Text>
                  {currentGuidance.vibrationNote}
                </Text>
              </View>
            )}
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
              { label: '3 Dk', value: 3 },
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
            <Text style={styles.timeRemainingText}>
              {isChakraJourney
                ? `Çakra Kalan: ${formatTime(timeRemaining)}  •  Toplam Kalan: ${formatTime(
                    timeRemaining + (sevenChakraSteps.length - 1 - chakraJourneyIndex) * journeyPerChakraSecs
                  )}`
                : `Kalan Süre: ${formatTime(timeRemaining)}`}
            </Text>
          )}
        </View>

        {/* Kökten Taç'a 7 Çakra Otomatik Sıralı Akış Kartı */}
        {(() => {
          const previewTypedSecs = parseCustomTimerSeconds(customTimerStr);
          const effectivePerChakraSecs = isChakraJourney
            ? journeyPerChakraSecs
            : previewTypedSecs > 0
            ? previewTypedSecs
            : selectedDuration !== null && selectedDuration > 0
            ? Math.max(1, Math.round(selectedDuration * 60))
            : 300;
          const totalFlowSecs = effectivePerChakraSecs * 7;
          const activeStep = sevenChakraSteps[chakraJourneyIndex];

          return (
            <View
              style={[
                styles.chakraJourneyCard,
                isChakraJourney && isPlaying && styles.chakraJourneyCardActive,
              ]}
            >
              <View style={styles.chakraJourneyBadgeRow}>
                <View style={styles.chakraJourneyBadge}>
                  <Text style={styles.chakraJourneyBadgeText}>7 KATMAN OTOMATİK YÜKSELİŞ</Text>
                </View>
                {isChakraJourney && isPlaying && (
                  <View style={styles.chakraJourneyLivePill}>
                    <Text style={styles.chakraJourneyLivePillText}>
                      Adım {chakraJourneyIndex + 1}/7 • {activeStep.shortLabel} ({activeStep.freq.hz} Hz)
                    </Text>
                  </View>
                )}
              </View>

              <Text style={styles.chakraJourneyTitle}>
                Kökten Taç&apos;a 7 Çakra Otomatik Akış (396 → 963 Hz)
              </Text>
              <Text style={styles.chakraJourneyDesc}>
                Yukarıdaki <Text style={{ color: COLORS.primary, fontWeight: '800' }}>Dinleme Süresi</Text> alanında seçtiğiniz süre kadar Kök Çakra&apos;dan başlayıp Taç Çakra&apos;ya kadar sırayla hiç dokunmadan ilerler.{'\n'}
                <Text style={{ color: '#FDE68A', fontWeight: '700' }}>
                  Çakra Başına: {formatTime(effectivePerChakraSecs)} dk • Toplam 7 Çakra: {formatTime(totalFlowSecs)} dk
                  {selectedDuration === null && !previewTypedSecs && !isChakraJourney
                    ? ' (Süre seçilmezse varsayılan 5 dk uygulanır)'
                    : ''}
                </Text>
              </Text>

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => {
                  if (isChakraJourney && isPlaying) {
                    stopChakraJourney();
                  } else {
                    startChakraJourney(0);
                  }
                }}
                style={[
                  styles.chakraJourneyBtn,
                  isChakraJourney && isPlaying && styles.chakraJourneyBtnStop,
                ]}
              >
                <Ionicons
                  name={isChakraJourney && isPlaying ? 'stop' : 'play'}
                  size={18}
                  color="#000"
                />
                <Text style={styles.chakraJourneyBtnText}>
                  {isChakraJourney && isPlaying ? '7 Çakra Akışını Durdur' : "Kökten Taç'a Başlat"}
                </Text>
              </TouchableOpacity>

              {/* 7 Çakra Sıralı Adım Şeridi */}
              <View style={styles.chakraStepRow}>
                {sevenChakraSteps.map((step, idx) => {
                  const isStepCurrent = isChakraJourney && isPlaying && idx === chakraJourneyIndex;
                  const isStepDone = isChakraJourney && isPlaying && idx < chakraJourneyIndex;
                  return (
                    <TouchableOpacity
                      key={step.freq.hz}
                      activeOpacity={0.8}
                      onPress={() => startChakraJourney(idx)}
                      style={[
                        styles.chakraStepChip,
                        (isStepCurrent || isStepDone) && { borderColor: step.freq.color },
                        isStepCurrent && { backgroundColor: 'rgba(255,255,255,0.16)' },
                        isStepDone && { backgroundColor: 'rgba(255,255,255,0.06)', opacity: 0.85 },
                      ]}
                    >
                      <View
                        style={[styles.chakraStepDot, { backgroundColor: step.freq.color }]}
                      />
                      <Text style={styles.chakraStepLabel} numberOfLines={1}>
                        {isStepDone ? '✓' : step.shortLabel.replace(/^\d+\.\s*/, '')}
                      </Text>
                      <Text style={[styles.chakraStepHz, { color: step.freq.color }]}>
                        {step.freq.hz}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          );
        })()}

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
    backgroundColor: 'rgba(14,18,14,0.9)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(52,211,153,0.35)',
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
    backgroundColor: 'rgba(52,211,153,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideTitle: { color: '#FFF', fontSize: 12.5, fontWeight: '800' },
  guideSub: { color: 'rgba(209,250,229,0.72)', fontSize: 11, marginTop: 2 },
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
    marginBottom: 10,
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
    marginBottom: 14,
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
  matchedTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  liveHwNote: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 11,
    lineHeight: 16,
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
    fontSize: 13.5,
    fontWeight: 'bold',
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  chakraJourneyCard: {
    marginBottom: 18,
    padding: 15,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.4)',
    backgroundColor: 'rgba(32, 16, 48, 0.52)',
  },
  chakraJourneyCardActive: {
    borderColor: COLORS.primary,
    backgroundColor: 'rgba(44, 22, 62, 0.72)',
  },
  chakraJourneyBadgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  chakraJourneyBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 10,
    backgroundColor: 'rgba(212,175,55,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.45)',
  },
  chakraJourneyBadgeText: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  chakraJourneyLivePill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 10,
    backgroundColor: 'rgba(16,185,129,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(52,211,153,0.5)',
  },
  chakraJourneyLivePillText: {
    color: '#6EE7B7',
    fontSize: 10.5,
    fontWeight: '800',
  },
  chakraJourneyTitle: {
    color: '#FFFFFF',
    fontSize: 15.5,
    fontWeight: '800',
    marginBottom: 5,
  },
  chakraJourneyDesc: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 11.5,
    lineHeight: 17,
    marginBottom: 12,
  },
  chakraJourneyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: COLORS.primary,
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  chakraJourneyBtnStop: {
    backgroundColor: COLORS.error || '#FF3B30',
  },
  chakraJourneyBtnText: {
    color: '#000000',
    fontSize: 13.5,
    fontWeight: '800',
  },
  chakraStepRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 4,
    marginTop: 12,
  },
  chakraStepChip: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 2,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  chakraStepDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    marginBottom: 3,
  },
  chakraStepLabel: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  chakraStepHz: {
    fontSize: 8.5,
    fontWeight: '800',
    marginTop: 1,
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
    flexDirection: 'column',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    marginBottom: 9,
    backgroundColor: 'rgba(0,0,0,0.45)',
    overflow: 'hidden',
  },
  freqTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  freqPlayTouch: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  hzCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 11,
  },
  infoToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  infoToggleBtnOpen: {
    borderColor: 'rgba(255,255,255,0.3)',
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  infoToggleText: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 11,
    fontWeight: '700',
  },
  freqExpandedBody: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  freqInfo: {
    flex: 1,
  },
  hzText: {
    fontSize: 15.5,
    fontWeight: '800',
  },
  freqName: {
    fontSize: 13,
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
  naturalSourceLine: {
    fontSize: 11,
    color: 'rgba(167,243,208,0.85)',
    marginTop: 6,
    lineHeight: 16,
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
