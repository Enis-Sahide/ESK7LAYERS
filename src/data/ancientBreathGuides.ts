export interface AncientBreathGuide {
  origin: string;
  postureAndMudra: string;
  steps: string[];
  durationTip: string;
  caution: string;
}

export const ANCIENT_BREATH_GUIDES: Record<string, AncientBreathGuide> = {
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
  relax: {
    origin:
      'Yogik yavaş boşaltım ve büzülü dudak (Pursed-Lip) gevşeme tekniği. Göğüs sıkışmasını ve akut kaygıyı yatıştırır.',
    postureAndMudra:
      'Omuzlarınızı aşağı bırakın; bir elinizi karnınızın üzerine koyarak diyafram hareketini hissedin.',
    steps: [
      '1. Burnunuzdan 4 sn diyafram nefesi alın.',
      '2. Nefesi kasmadan 4 sn yumuşakça tutun.',
      '3. Dudaklarınızı mum alevini söndürmeden titretecekmiş gibi büzüp 6 sn yavaşça üfleyin.',
      '4. Yeni nefese geçmeden 2 sn dinginlikte dinlenin.',
    ],
    durationTip: 'Stres ve çarpıntı anlarında 5–10 tur uygulayın.',
    caution:
      'Üflerken yanakları şişirmeyin veya zorla itmeyin; hava kendiliğinden süzülsün.',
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
  ujjayi_ocean: {
    origin:
      'Hatha Yoga Pradipika (2:51–53) — "Ujjayi Pranayama" (Okyanus / Zafer Nefesi). Boğaz kapısının hafif daraltılması tiroid-boğaz çakrasını ve Vagus reseptörlerini dengeler.',
    postureAndMudra:
      'Dik oturun, çeneyi çok hafif içeri alın, eller Gyan Mudra (başparmak + işaret parmağı birleşik) halinde dizlerde olsun.',
    steps: [
      '1. Önce bir camı buğulandırır gibi boğazdan hafif fısıltı hissini yakalayın ve ağzınızı kapatın.',
      '2. Boğaz kapısındaki hafif daralmayı koruyarak burnunuzdan 5 sn okyanus dalgası fısıltısıyla nefes alın.',
      '3. Aynı yumuşak okyanus fısıltısıyla burnunuzdan 5 sn pürüzsüzce verin.',
    ],
    durationTip: '10–15 tur zihni meditasyon ve çakra çalışmalarına mükemmel kilitler.',
    caution:
      'Boğazı aşırı sıkarak sert horlama sesi çıkarmayın; yalnızca sizin duyacağınız ipeksi bir fısıltı olmalıdır.',
  },
  nadishodhan: {
    origin:
      'Hatha Yoga Pradipika (2. Bölüm) & Gheranda Samhita. Sol kanal (İda • Ay • Dişil) ile sağ kanalı (Pingala • Güneş • Eril) eşitleyerek 72.000 nadi hattını temizler.',
    postureAndMudra:
      'Dik oturun. Sağ elinizle "Vishnu Mudra" yapın: Sağ başparmağınız sağ burun deliğini, sağ yüzük parmağınız sol burun deliğini kapatır.',
    steps: [
      '1. Sağ burun deliğini başparmağınızla kapatın ve SOL delikten 4 sn tamamen sessizce nefes alın.',
      '2. Sol deliği yüzük parmağınızla kapatıp SAĞ delikten 6 sn yavaşça verin.',
      '3. Hemen açık olan SAĞ delikten 4 sn nefes alın.',
      '4. Sağ deliği başparmakla kapatıp SOL delikten 6 sn verin. (Bu 4 adım 1 tam turdur.)',
    ],
    durationTip: 'İleri enerji çalışmalarından önce 9 ila 12 tam tur (3–4 dakika) önerilir.',
    caution:
      'Burun tıkanıklığı varsa zorlamayın. Nefes sesi duyulmayacak kadar yumuşak olmalıdır.',
  },
  sitali: {
    origin:
      'Hatha Yoga Pradipika (2:57–58) — "Sitali / Sitkari" (Serinletici Ay İksiri). Aşırı içsel harareti, öfkeyi (safra/karaciğer ateşini) ve sıcak basmasını soğutan Yin nefestir.',
    postureAndMudra:
      'Dik oturun. Dilinizi hafifçe dışarı çıkarıp yanlarını oluk/pipet gibi kıvırın (kıvrılmıyorsa dişleri hafif birleştirip dudakları aralayarak Sitkari yapın).',
    steps: [
      '1. Islak dil oluğundan (veya dişler arasından) havayı serinleterek 5 sn ağızdan içe çekin.',
      '2. Dili içeri alıp üst damağa değdirin, ağzı kapatıp 2 sn tutun.',
      '3. Burnunuzdan 7 sn sakin ve uzun şekilde verin.',
    ],
    durationTip: 'Öfke, sıcak basması veya ateşli pratikler sonrası 9–12 tur uygulayın.',
    caution:
      'Çok soğuk havada, akut astım/bronşitte veya kronik düşük tansiyonda uygulanmamalıdır.',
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
  surya_bhedana: {
    origin:
      'Hatha Yoga Pradipika (2:48–50) — "Surya Bhedana" (Güneş Delici Nefes). Sağ burun kanalını (Pingala / Güneş) ateşleyerek uyuşukluğu, üşümeyi ve zihinsel sisi deler.',
    postureAndMudra:
      'Dik oturun, Vishnu Mudra yapın. Nadi Shodhana’dan farkı: Her turda SADECE SAĞDAN nefes alınır ve SADECE SOLDAN verilir!',
    steps: [
      '1. Sol deliği yüzük parmağıyla kapatıp SAĞ (Güneş) delikten 4 sn derin nefes alın.',
      '2. İki deliği kapatıp güneş enerjisini 4 sn içeride tutun.',
      '3. Yalnızca SOL (Ay) delikten 6 sn yavaşça verin.',
    ],
    durationTip: 'Sabah/öğle düşük enerjide 7–10 tur önerilir; gece yatmadan önce yapılmaz.',
    caution:
      'Yüksek tansiyon, ateşli hastalık veya kalp ritim bozukluğunda uygulanmamalıdır.',
  },
  bhastrika: {
    origin:
      'Hatha Yoga Pradipika (2:59–65) — "Bhastrika Pranayama" (Demirci Körüğü / Ateş Nefesi). Göbekteki yaşam ateşini (Agni) uyandırır ve Tummo’ya hazırlar.',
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
};
