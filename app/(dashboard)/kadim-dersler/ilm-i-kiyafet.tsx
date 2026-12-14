import React from 'react';
import DisciplineLessonScreen from '@/components/DisciplineLessonScreen';
import InteractivePalmSvgAtlas from '@/components/InteractivePalmSvgAtlas';

export default function IlmiKiyafetLessonScreen() {
  return (
    <DisciplineLessonScreen
      discipline="ilm_i_kiyafet"
      accessPrefix="ilm_i_kiyafet"
      pageTitle="İlm-i Kıyâfet & El Mizacı"
      pageSubtitle="İbn Sînâ 4 Mizaç & İlm-i Kef Atlası"
      iconName="hand-left-outline"
      accentColor="#FBBF24"
      loadingLabel="Kadim mizaç ve İlm-i Kef külliyatı açılıyor..."
      visualAtlas={<InteractivePalmSvgAtlas />}
      intros={{
        cirak: {
          title: '1. Derece: Anasır-ı Erbaa, İbn Sînâ 4 Mizaç & El Elementleri',
          description:
            'El-Kânûn fi’t-Tıb’da dört temel nitelik (Sıcak, Soğuk, Kuru, Nemli), Demevî-Safravî-Balgamî-Sevdavî mizaçların bedensel tezahürleri ve Ateş-Toprak-Hava-Su el formlarının anatomik tanımı.',
        },
        kalfa: {
          title: '2. Derece: İlm-i Kef — 7 Gezegen Tepesi & 5 Ana Hat',
          description:
            'Avuç içindeki 7 gezegen tepesinin astrolojik yöneticilikleri; Hayat, Akıl, Kalp, Kader ve Güneş çizgilerinin sağ (iradî) ve sol (fıtrî) eldeki karşılaştırmalı okunuşu.',
        },
        ustat: {
          title: '3. Derece: Marifetnâme Kıyâfetnâmesi & Harita Çapraz Sentezi',
          description:
            'Erzurumlu İbrahim Hakkı geleneğinde suretten sirete feraset ilkeleri, doğum haritası ile fiziksel beden mizacının çapraz sentezi ve mizaca özgü beslenme-nefes dengeleme sanatı.',
        },
      }}
    />
  );
}
