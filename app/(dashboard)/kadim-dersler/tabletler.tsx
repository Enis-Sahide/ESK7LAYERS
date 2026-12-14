import React from 'react';
import DisciplineLessonScreen from '@/components/DisciplineLessonScreen';

export default function KadimTabletlerScreen() {
  return (
    <DisciplineLessonScreen
      discipline="tabletler"
      accessPrefix="tabletler"
      pageTitle="Kadim Tabletler"
      pageSubtitle="Sümer, Babil & Hermetik Tablet Okumaları"
      iconName="document-text-outline"
      accentColor="#FBBF24"
      loadingLabel="Kadim tablet arşivleri açılıyor..."
      intros={{
        cirak: {
          title: '1. Derece: Sümer Kil Tabletleri & İlk Yazılı Hafıza',
          description:
            'Nippur ve Ninova kütüphanelerinden günümüze ulaşan çivi yazılı Sümer tabletleri: Yaratılış, Tufan (Ziusudra / Atrahasis), Gılgamış Destanı ve ME yasalarının sembolik okumaları.',
        },
        kalfa: {
          title: '2. Derece: Babil-Akad Kozmolojisi & Gök Tabletleri',
          description:
            'Enuma Eliş yaratılış tabletleri, İştar’ın Yeraltına İnişi (7 Kapı inisiyasyonu) ve MUL.APIN gök gözlem tabletlerinin ezoterik astrolojiyle bağları.',
        },
        ustat: {
          title: '3. Derece: Mısır Papirüsleri, Şabaka Taşı & Gnosis Kodeksleri',
          description:
            'Pert Em Hru (Işığa Çıkış) papirüslerinde Ma’at’ın tüy tartısı, Şabaka Taşı’nda Kalp (Sia) ve Söz (Hu) yaratılışı, Nag Hammadi kodeksleri ve 4 katmanlı içsel tablet okuma sanatı.',
        },
      }}
    />
  );
}
