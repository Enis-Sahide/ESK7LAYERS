import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Svg, { Path, Circle, Line, Text as SvgText } from 'react-native-svg';
import { COLORS } from '@/src/theme';

export interface MobilePalmFeature {
  id: string;
  kind: 'mount' | 'line';
  title: string;
  classicName: string;
  ruler: string;
  symbol: string;
  summary: string;
  balancedTrait: string;
  warningTrait: string;
  cx?: number;
  cy?: number;
  r?: number;
  svgPath?: string;
}

export const MOBILE_PALM_FEATURES: MobilePalmFeature[] = [
  {
    id: 'jupiter',
    kind: 'mount',
    title: 'Jüpiter Tepesi',
    classicName: 'Cebel-i Müşteri • Şehadet Parmağı Kökü',
    ruler: 'Jüpiter ♃',
    symbol: '♃',
    summary: 'İrade, liderlik, manevi otorite, onur, hikmet arayışı ve adil yöneticilik kapasitesini gösterir.',
    balancedTrait: 'Dolgun ve dengeliyse doğal rehberlik, öz saygı, cömertlik ve adalete bağlılık verir.',
    warningTrait: 'Aşırı yüksekse kibir meyli; sönükse öz değer çekingenliği görülebilir.',
    cx: 96,
    cy: 186,
    r: 19,
  },
  {
    id: 'saturn',
    kind: 'mount',
    title: 'Satürn Tepesi',
    classicName: 'Cebel-i Zühal • Orta Parmak Kökü',
    ruler: 'Satürn ♄',
    symbol: '♄',
    summary: 'Sabır, kader bilinci, tefekkür, sınır koruma, sorumluluk ve ezoterik ilimlere yatkınlık merkezidir.',
    balancedTrait: 'Sarsılmaz irade, sır saklama ehliyeti, ciddiyet ve uzun vadeli ustalık sağlar.',
    warningTrait: 'Fazla belirginse melankoli (sevda artışı); düzse disiplin dağınıklığı oluşturabilir.',
    cx: 136,
    cy: 174,
    r: 18,
  },
  {
    id: 'apollo',
    kind: 'mount',
    title: 'Güneş Tepesi',
    classicName: 'Cebel-i Şems • Yüzük Parmağı Kökü',
    ruler: 'Güneş ☉',
    symbol: '☉',
    summary: 'Yaratıcı nur, estetik idrak, sanatsal hüner, kalp neşesi ve özgün karizmayı temsil eder.',
    balancedTrait: 'Sıcaklık, sanat zevki, ilham üretkenliği ve doğal takdir toplama bereketi verir.',
    warningTrait: 'Aşırıysa gösteriş arzusu; zayıfsa kendi hünerini görünür kılmaktan kaçınma verir.',
    cx: 175,
    cy: 182,
    r: 18,
  },
  {
    id: 'mercury',
    kind: 'mount',
    title: 'Merkür Tepesi',
    classicName: 'Cebel-i Utarid • Serçe Parmak Kökü',
    ruler: 'Merkür ☿',
    symbol: '☿',
    summary: 'Hitabet, analitik zekâ, şifacılık, ticaret feraseti ve sezgisel iletişim köprüsüdür.',
    balancedTrait: 'Hızlı kavrayış, ikna gücü, şifa/hekimlik çizgileri ve pratik çözüm dehası taşır.',
    warningTrait: 'Aşırıysa zihinsel huzursuzluk; basıksa düşüncelerini söze dökmekte tutukluk görülür.',
    cx: 211,
    cy: 204,
    r: 16,
  },
  {
    id: 'venus',
    kind: 'mount',
    title: 'Venüs Tepesi',
    classicName: 'Cebel-i Zühre • Başparmak Kökü',
    ruler: 'Venüs ♀',
    symbol: '♀',
    summary: 'Hayati sıcaklık (Harâret-i Garîziyye), şefkat, muhabbet, yaşam sevinci ve kök enerjisidir.',
    balancedTrait: 'Yüksek yaşam enerjisi, sıcakkanlılık, merhamet ve sanatsal duyarlılık verir.',
    warningTrait: 'Aşırı şişkinse nefsani arzulara düşkünlük; düzse bedensel yorgunluk ve mesafe görülür.',
    cx: 92,
    cy: 308,
    r: 32,
  },
  {
    id: 'luna',
    kind: 'mount',
    title: 'Ay Tepesi',
    classicName: 'Cebel-i Kamer • Avuç Dış Alt Kenarı',
    ruler: 'Ay ☽',
    symbol: '☽',
    summary: 'Rüya hafızası, durugörü, muhayyile, bilinçdışı sezgi ve ruhsal alıcılık alanıdır.',
    balancedTrait: 'Derin empati, güçlü rüya rehberliği, şiirsel ilham ve su bilgeliği taşır.',
    warningTrait: 'Fazla taşkınsa duygusal dalgalanma; çok düzse kuru rasyonalizm görülür.',
    cx: 204,
    cy: 314,
    r: 28,
  },
  {
    id: 'mars',
    kind: 'mount',
    title: 'Mars Ovası',
    classicName: 'Sahrâ-yı Merih • Cesaret & Metanet',
    ruler: 'Mars ♂',
    symbol: '♂',
    summary: 'İç Mars fiziksel atılımı; Dış Mars ise zorluk karşısında sükûnet ve ahlaki direnci simgeler.',
    balancedTrait: 'Kriz anında soğukkanlılık, koruyucu cesaret ve hakkı savunma kudreti kazandırır.',
    warningTrait: 'Çukur avuç içi çabuk yorulmayı; aşırı sert Mars ise öfke/safra taşkınlığını gösterir.',
    cx: 152,
    cy: 252,
    r: 21,
  },
  {
    id: 'life_line',
    kind: 'line',
    title: 'Yaşam Çizgisi',
    classicName: 'Hatt-ı Hayat • Kök Vitalite',
    ruler: 'Toprak & Venüs',
    symbol: '〰',
    summary: 'Ömür süresini değil; bedenin yaşam cevherini, köklenme gücünü ve bağışıklık direncini gösterir.',
    balancedTrait: 'Geniş kavisli ve net çizgi güçlü dayanıklılık ve toprağa sağlam basma verir.',
    warningTrait: 'Dar kavis enerji tasarruflu temkini; zincirli yapı hassas sinir sistemini anlatır.',
    svgPath: 'M 74 228 Q 134 252 132 356',
  },
  {
    id: 'head_line',
    kind: 'line',
    title: 'Akıl Çizgisi',
    classicName: 'Hatt-ı Re’s • Zihin & Muhakeme',
    ruler: 'Merkür & Mars',
    symbol: '⚚',
    summary: 'Düşünme biçimini, odak derinliğini, mantık ile muhayyile arasındaki dengeyi gösterir.',
    balancedTrait: 'Düz çizgi pratik analitik aklı; Ay tepesine eğimli çizgi sembolik ve sezgisel zekâyı gösterir.',
    warningTrait: 'Yaşam çizgisinden ayrı başlaması yüksek bağımsızlığı; uzun bitişiklik derin ihtiyatı anlatır.',
    svgPath: 'M 75 224 Q 148 238 214 274',
  },
  {
    id: 'heart_line',
    kind: 'line',
    title: 'Kalp Çizgisi',
    classicName: 'Hatt-ı Kalb • Sevgi & Sadakat',
    ruler: 'Venüs & Jüpiter',
    symbol: '♡',
    summary: 'Sevgi dilini, duygusal sadakati ve kalp çakrası açıklığını yansıtır.',
    balancedTrait: 'Jüpiter’e uzanan kavis idealist vefayı; Satürn-Jüpiter arası olgun kalp dengesini gösterir.',
    warningTrait: 'Çok düz olması duyguları saklamayı; çok dallı olması yüksek empatik hassasiyeti anlatır.',
    svgPath: 'M 224 226 Q 158 218 104 196',
  },
  {
    id: 'fate_line',
    kind: 'line',
    title: 'Kader Çizgisi',
    classicName: 'Hatt-ı Mukadderat • Yaşam Ödevi',
    ruler: 'Satürn',
    symbol: '↑',
    summary: 'Dünyadaki vazife bilincini, öz iradeyle inşa edilen yolu ve sorumluluk omurgasını temsil eder.',
    balancedTrait: 'Berrak yükselen çizgi net hayat gayesini; Ay tepesinden doğması sezgi/insan odaklı yolu gösterir.',
    warningTrait: 'Yön değiştiren yapı, yaşamda birden fazla büyük mesleki/ruhsal dönüşüm evresini anlatır.',
    svgPath: 'M 150 358 Q 146 274 138 192',
  },
  {
    id: 'sun_line',
    kind: 'line',
    title: 'Güneş Çizgisi',
    classicName: 'Hatt-ı Şems • Fıtrat Hüneri',
    ruler: 'Güneş',
    symbol: '✦',
    summary: 'Kişinin öz cevherini ortaya koyduğunda ulaştığı içsel parlaklığı ve eser bereketini gösterir.',
    balancedTrait: 'Sanatta, ilimde veya rehberlikte özgün imza bırakma işaretidir.',
    warningTrait: 'Çoklu ince çizgi, aynı anda pek çok ilme yönelen polimat merakı simgeler.',
    svgPath: 'M 176 306 Q 176 248 175 198',
  },
];

const PALM_SILHOUETTE_PATH =
  'M 94 374 C 66 364, 46 334, 38 296 C 32 268, 22 246, 18 224 C 15 206, 28 196, 42 206 C 54 215, 62 230, 68 240 ' +
  'L 72 102 C 72 86, 94 86, 96 102 L 104 166 ' +
  'L 116 72 C 118 56, 142 56, 144 72 L 146 162 ' +
  'L 162 84 C 164 68, 186 70, 186 86 L 184 170 ' +
  'L 204 114 C 208 100, 226 104, 224 120 L 220 212 ' +
  'C 234 252, 238 308, 216 352 C 202 374, 180 384, 152 384 C 126 384, 108 380, 94 374 Z';

export default function InteractivePalmSvgAtlas({
  highlightedMountId,
}: {
  highlightedMountId?: string;
}) {
  const [selectedId, setSelectedId] = useState<string>(highlightedMountId || 'jupiter');
  const active = MOBILE_PALM_FEATURES.find((f) => f.id === selectedId) || MOBILE_PALM_FEATURES[0];
  const mounts = MOBILE_PALM_FEATURES.filter((f) => f.kind === 'mount');
  const lines = MOBILE_PALM_FEATURES.filter((f) => f.kind === 'line');

  return (
    <View style={styles.container}>
      <Text style={styles.kicker}>İLM-İ KEF • İNTERAKTİF AVUÇ ATLASI</Text>
      <Text style={styles.title}>7 Gezegen Tepesi & 5 Kadim Hat</Text>
      <Text style={styles.subtitle}>Avuç üzerindeki sembollere veya aşağıdaki butonlara dokunun</Text>

      <View style={styles.svgBox}>
        <Svg width={240} height={355} viewBox="0 0 265 400">
          <Circle cx={145} cy={245} r={116} fill="none" stroke="rgba(212,175,55,0.16)" strokeDasharray="3 5" />
          <Path
            d={PALM_SILHOUETTE_PATH}
            fill="rgba(212,175,55,0.05)"
            stroke="rgba(212,175,55,0.6)"
            strokeWidth={2}
          />
          <Line x1={77} y1={134} x2={97} y2={134} stroke="rgba(212,175,55,0.22)" strokeWidth={1} />
          <Line x1={119} y1={116} x2={143} y2={116} stroke="rgba(212,175,55,0.22)" strokeWidth={1} />
          <Line x1={163} y1={124} x2={185} y2={125} stroke="rgba(212,175,55,0.22)" strokeWidth={1} />
          <Line x1={203} y1={154} x2={221} y2={157} stroke="rgba(212,175,55,0.22)" strokeWidth={1} />

          {lines.map((ln) => {
            const isSel = selectedId === ln.id;
            return (
              <Path
                key={ln.id}
                d={ln.svgPath || ''}
                fill="none"
                stroke={isSel ? '#FDE047' : 'rgba(212,175,55,0.55)'}
                strokeWidth={isSel ? 3.8 : 2}
                strokeDasharray={ln.id === 'fate_line' || ln.id === 'sun_line' ? '4 2.5' : undefined}
                onPress={() => setSelectedId(ln.id)}
              />
            );
          })}

          {mounts.map((m) => {
            const isSel = selectedId === m.id;
            return (
              <React.Fragment key={m.id}>
                <Circle
                  cx={m.cx}
                  cy={m.cy}
                  r={m.r}
                  fill={isSel ? 'rgba(212,175,55,0.34)' : 'rgba(212,175,55,0.1)'}
                  stroke={isSel ? '#FDE047' : 'rgba(212,175,55,0.48)'}
                  strokeWidth={isSel ? 2.2 : 1.2}
                  onPress={() => setSelectedId(m.id)}
                />
                <SvgText
                  x={m.cx}
                  y={(m.cy || 0) + 5}
                  textAnchor="middle"
                  fill={isSel ? '#FEF08A' : '#D4AF37'}
                  fontSize="14"
                  fontWeight="bold"
                  onPress={() => setSelectedId(m.id)}
                >
                  {m.symbol}
                </SvgText>
              </React.Fragment>
            );
          })}
        </Svg>
      </View>

      <View style={styles.pillWrap}>
        {MOBILE_PALM_FEATURES.map((item) => {
          const isSel = selectedId === item.id;
          return (
            <TouchableOpacity
              key={item.id}
              onPress={() => setSelectedId(item.id)}
              style={[styles.pill, isSel && styles.pillActive]}
            >
              <Text style={[styles.pillText, isSel && styles.pillTextActive]}>
                {item.symbol} {item.title}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.detailCard}>
        <Text style={styles.classicLabel}>{active.classicName} • {active.ruler}</Text>
        <Text style={styles.detailTitle}>{active.symbol} {active.title}</Text>
        <Text style={styles.detailSummary}>{active.summary}</Text>
        <View style={styles.traitBoxGood}>
          <Text style={styles.traitGoodLabel}>✦ Dengeli Tezahür</Text>
          <Text style={styles.traitText}>{active.balancedTrait}</Text>
        </View>
        <View style={styles.traitBoxWarn}>
          <Text style={styles.traitWarnLabel}>⚖️ Aşırılık / Zayıflık İkazı</Text>
          <Text style={styles.traitText}>{active.warningTrait}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'rgba(14, 12, 6, 0.88)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.32)',
    padding: 16,
    marginBottom: 18,
  },
  kicker: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 1.2,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 4,
  },
  subtitle: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 2,
    marginBottom: 12,
  },
  svgBox: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.2)',
    paddingVertical: 8,
    marginBottom: 12,
  },
  pillWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  pillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  pillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#E5E7EB',
  },
  pillTextActive: {
    color: '#000000',
  },
  detailCard: {
    backgroundColor: 'rgba(0,0,0,0.65)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.28)',
    padding: 13,
  },
  classicLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.primary,
  },
  detailTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 3,
    marginBottom: 6,
  },
  detailSummary: {
    fontSize: 13,
    color: '#E5E7EB',
    lineHeight: 19,
    marginBottom: 10,
  },
  traitBoxGood: {
    backgroundColor: 'rgba(16,185,129,0.1)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.28)',
    padding: 10,
    marginBottom: 8,
  },
  traitGoodLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#6EE7B7',
    marginBottom: 3,
  },
  traitBoxWarn: {
    backgroundColor: 'rgba(245,158,11,0.1)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.28)',
    padding: 10,
  },
  traitWarnLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FCD34D',
    marginBottom: 3,
  },
  traitText: {
    fontSize: 12,
    color: '#D1D5DB',
    lineHeight: 18,
  },
});
