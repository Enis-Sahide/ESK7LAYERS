export interface AncientBreathGuide {
  origin: string;
  postureAndMudra: string;
  steps: string[];
  durationTip: string;
  caution: string;
}

export const ANCIENT_BREATH_GUIDES: Record<string, AncientBreathGuide> = {
  nadishodhan: {
    origin:
      'Hatha Yoga Pradipika (2. Bölüm) & Gheranda Samhita. Sol kanal (İda • Ay • Dişil/Sakinleştirici) ile sağ kanalı (Pingala • Güneş • Eril/Canlandırıcı) eşitleyerek 72.000 enerji hattını (nadi) temizler.',
    postureAndMudra:
      'Dik oturun. Sağ elinizle "Vishnu Mudra" yapın: İşaret ve orta parmağınızı avuç içine bükün (veya iki kaş arasına hafifçe koyun). Sağ başparmağınız sağ burun deliğini, sağ yüzük parmağınız ise sol burun deliğini kapatmak için kullanılır.',
    steps: [
      '1. Sağ burun deliğini başparmağınızla kapatın ve SOL delikten 4 sn sessizce nefes alın.',
      '2. Sol deliği yüzük parmağınızla kapatıp SAĞ delikten 6 sn yavaşça verin.',
      '3. Hemen açık olan SAĞ delikten 4 sn nefes alın.',
      '4. Sağ deliği başparmakla kapatıp SOL delikten 6 sn verin. (Bu 4 adım 1 tam turdur.)',
    ],
    durationTip: 'Sabah veya meditasyon öncesi 9 ila 12 tam tur (yaklaşık 3–4 dakika) idealdir.',
    caution:
      'Burun tıkanıklığı varsa zorlamayın. Nefes sesi duyulmayacak kadar yumuşak olmalıdır.',
  },
  '448': {
    origin:
      'Yogik Langhana (Yatıştırıcı) Rechaka Pranayama geleneği. Nefes verme süresini (8 sn) alma süresinin iki katına çıkarmak Vagus sinirini uyararak stresi hızla kapatır.',
    postureAndMudra:
      'Omurganız dik oturun; omuzlarınızı ve çenenizi tamamen serbest bırakın.',
    steps: [
      '1. Burnunuzdan diyaframınızı şişirerek 4 sn nefes alın.',
      '2. Boğazınızı kasmadan nefesi 4 sn dinginlikle tutun.',
      '3. Burnunuzdan veya hafif aralık dudaktan 8 sn boyunca ince bir ip gibi yavaşça verin.',
    ],
    durationTip: 'Gün içi gerginlikte 6–10 tur (2–3 dakika) yeterlidir.',
    caution:
      'Verişin ilk saniyelerinde havayı hızlı kaçırmayın; 8 saniyeye eşit yayın.',
  },
  '478': {
    origin:
      'Kadim Pranayama Kumbhaka oranlarından uyarlanan derin sinir sistemi mührü. Uykuya geçişi kolaylaştırır ve kaygıyı yatıştırır.',
    postureAndMudra:
      'Oturarak veya yatarak uygulayın. Çalışma boyunca dilinizin ucunu üst ön dişlerinizin hemen arkasındaki damağa değdirin.',
    steps: [
      '1. Başlamadan önce akciğerlerinizdeki havayı tamamen boşaltın.',
      '2. Ağzınızı kapatıp burnunuzdan sessizce 4 sn nefes alın.',
      '3. Nefesinizi 7 sn içeride sakin şekilde tutun.',
      '4. Diliniz damakta kalırken ağzınızdan duyulabilir bir "hıııış" sesiyle 8 saniyede verin.',
    ],
    durationTip: 'Başlangıçta tek oturuşta 4 tam turu geçmeyin; zamanla 8 tura çıkabilirsiniz.',
    caution:
      'İlk turlarda hafif tatlı bir sersemlik yapabilir; ayakta uygulamayın.',
  },
  box: {
    origin:
      'Klasik Yoga "Chaturanga Sama Vritti" (4 Eşit Köşeli Kumbhaka). Hem zihni keskinleştirir hem duygusal dalgalanmayı dengeler.',
    postureAndMudra:
      'Omurga dik, eller dizlerde rahat. Zihninizde her 4 saniyede bir karenin bir kenarını çizdiğinizi hayal edin.',
    steps: [
      '1. Burnunuzdan 4 sn eşit hızda nefes alın.',
      '2. Akciğerler doluyken omuzları kasmadan 4 sn tutun.',
      '3. Burnunuzdan 4 saniyede tüm havayı sakin şekilde boşaltın.',
      '4. Akciğerler boşken yeni nefes için acele etmeden 4 sn huzurla bekleyin.',
    ],
    durationTip: 'Odaklanma öncesi 5–8 tur (2–3 dakika) önerilir.',
    caution:
      'Hamileler veya düşük tansiyonu olanlar boş beklemede zorlanırsa Sama Vritti (6-6) seçmelidir.',
  },
  ujjayi: {
    origin:
      'Hatha Yoga Pradipika (2:59–65) — "Bhastrika Pranayama" (Demirci Körüğü / Ateş Nefesi). Göbekteki yaşam ateşini (Agni) uyandırır, uyuşukluğu anında dağıtır.',
    postureAndMudra:
      'Dik oturun. Göğüs ve omuzlar sabit kalmalı; yalnızca alt karnınız bir körük gibi ileri-geri çalışmalıdır.',
    steps: [
      '1. Burnunuzdan karnı dışarı iterek 2 sn güçlü ve canlı nefes alın.',
      '2. Karın kaslarını içeri çekerek havayı burnunuzdan 2 saniyede güçlüce dışarı pompalayın.',
      '3. 10–15 tur sonunda durup gözler kapalı 30–60 sn doğal nefesle dinlenin.',
    ],
    durationTip: 'Sabahları aç karnına 10–15 nefeslik 1–3 set yeterlidir; gece yatmadan yapılmaz.',
    caution:
      'Hamileler, yüksek tansiyon, kalp, fıtık, ülser veya epilepsisi olanlar UYGULAMAMALIDIR. Baş dönmesi olursa hemen durun.',
  },
  relax: {
    origin:
      'Yogik yavaş boşaltım ve büzülü dudak (Pursed-Lip) gevşeme tekniği. Göğüs sıkışmasını ve akut kaygıyı yatıştırır.',
    postureAndMudra:
      'Omuzlarınızı aşağı bırakın; bir elinizi karnınızın üzerine koyarak diyafram hareketini hissedin.',
    steps: [
      '1. Burnunuzdan çiçek koklar gibi 4 sn diyafram nefesi alın.',
      '2. Nefesi kasmadan 4 sn yumuşakça tutun.',
      '3. Dudaklarınızı mum alevini söndürmeden titretecekmiş gibi büzüp 6 sn yavaşça üfleyin.',
      '4. Yeni nefese geçmeden 2 sn dinginlikte dinlenin.',
    ],
    durationTip: 'Stres ve çarpıntı anlarında 5–10 tur uygulayın.',
    caution:
      'Üflerken yanakları şişirmeyin veya zorla itmeyin; hava kendiliğinden süzülsün.',
  },
  bhramari: {
    origin:
      'Hatha Yoga Pradipika (2:68) — "Bhramari Pranayama" (Arı Nefesi). Kafa boşluğundaki ses titreşimi nitrik oksit salınımını artırır, epifiz bezini uyarır ve zihni susturur.',
    postureAndMudra:
      'Dik oturun. Başparmaklarla kulak kıkırdağını nazikçe kapatıp gözleri yumun (Shanmukhi Mudra). Dil ucu üst damakta, dişler hafif aralık olsun.',
    steps: [
      '1. Burnunuzdan 4 sn derin nefes alın.',
      '2. Ağzınız kapalıyken arı vızıltısı gibi kesintisiz "Mmmmm..." sesi çıkararak 8 sn burnunuzdan verin.',
      '3. Kafatasınızdaki tatlı titreşime odaklanın.',
    ],
    durationTip: 'Gece veya meditasyon öncesi 7–11 tur önerilir.',
    caution:
      'Yatarak yapılmaz; dik oturarak uygulayın. Kulak iltihabı varsa kulağa bastırmadan yapın.',
  },
  sama: {
    origin:
      'Patanjali Yoga Sutraları — "Sama Vritti" (Eşit Dalga) ve 0.1 Hz Kalp-Beyin Koherans (dakikada 5 tam nefes) frekansı.',
    postureAndMudra:
      'Dik oturun, sağ elinizi kalp merkezinize koyun, dil ucu üst damakta olsun.',
    steps: [
      '1. Burnunuzdan 6 sn pürüzsüz ve eşit hızda nefes alın.',
      '2. Hiç tutmadan bir deniz dalgası gibi dönerek burnunuzdan 6 sn aynı hızda verin.',
      '3. Kalbinizde sakin bir şükür duygusu tutun.',
    ],
    durationTip: '3–5 dakika (15–25 tur) sağ-sol beyin loblarını ve kalp ritmini tam uyuma sokar.',
    caution:
      'Nefes tutma içermez; herkes günün her saati güvenle uygulayabilir.',
  },
  tummo: {
    origin:
      'Tibet Vajrayana "gtum-mo" (İçsel Ateş) öğretisinin Kalfa seviyesi temel hazırlık formu. (Tam 15 körük + Vazo laboratuvarı Kadim Uygulamalar → Tummo ekranındadır.)',
    postureAndMudra:
      'Omurga dik, odak göbek deliğinin 4 parmak altındaki ısı merkezinde (Alt Dantian).',
    steps: [
      '1. Burnunuzdan alt karnınıza 4 sn derin nefes alın.',
      '2. 4 sn tutarken pelvik tabanı (Kök Kilidi) hafif yukarı çekip karındaki kor sıcaklığın parladığını imgeleyin.',
      '3. Kilidi gevşetip sıcaklığı tüm bedene yayarak 8 saniyede yavaşça verin.',
    ],
    durationTip: 'Düşük enerjide veya sabah pratiklerinde 7–10 tur önerilir.',
    caution:
      'Hamileler, yüksek tansiyon veya kalp rahatsızlığı olanlar nefes tutma ve kök kilidi uygulamamalıdır.',
  },
};
