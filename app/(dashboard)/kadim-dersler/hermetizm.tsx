import React from 'react';
import DisciplineLessonScreen from '@/components/DisciplineLessonScreen';

export default function HermetizmScreen() {
  return (
    <DisciplineLessonScreen
      discipline="hermetizm"
      accessPrefix="hermetizm"
      pageTitle="Hermetizm & İçsel Simya"
      pageSubtitle="Corpus Hermeticum, 7 Yasa & Magnum Opus"
      iconName="flame-outline"
      accentColor="#F59E0B"
      loadingLabel="Hermetik yazıtlar açılıyor..."
      intros={{
        cirak: {
          title: '1. Derece: Hermetik Felsefe & 7 Yasa',
          description:
            'Astroloji, Kabala, Tarot ve Sembolizmin ortak felsefi anayasası: Hermes Trismegistus, Zümrüt Tablet ve Kybalion’un 7 Evrensel Yasası.',
        },
        kalfa: {
          title: '2. Derece: Magnum Opus & İçsel Simya',
          description:
            'Nigredo, Albedo, Citrinitas ve Rubedo aşamaları, Tria Prima ilkeleri ve zihinsel dönüşüm sanatı.',
        },
        ustat: {
          title: '3. Derece: Simya Psikolojisi & Felsefe Taşı',
          description:
            'Carl Jung’un simya okumaları, Gölge ve Kutsal Birleşme (Coniunctio) üzerinden pratik Hermetik inisiyasyon.',
        },
      }}
    />
  );
}
