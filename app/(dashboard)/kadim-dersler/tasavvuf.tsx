import React from 'react';
import DisciplineLessonScreen from '@/components/DisciplineLessonScreen';

export default function TasavvufScreen() {
  return (
    <DisciplineLessonScreen
      discipline="tasavvuf"
      accessPrefix="tasavvuf"
      pageTitle="Tasavvuf İrfanı & 7 Mertebe"
      pageSubtitle="Etvar-ı Seb’a, Vahdet-i Vücud & İlm-i Huruf"
      iconName="moon-outline"
      accentColor="#34D399"
      loadingLabel="Gönül aynası ve irfan dersleri açılıyor..."
      intros={{
        cirak: {
          title: '1. Derece: Dört Kapı & Nefsin 7 Mertebesi',
          description:
            'Kendini bilmekten Hakikati tanımaya: Etvar-ı Seb’a (Emmâre’den Kâmile’ye 7 bilinç basamağı), Murakabe ve Halvet der Encümen.',
        },
        kalfa: {
          title: '2. Derece: İbn Arabî, İlm-i Huruf & Mesnevî',
          description:
            'Vahdet-i Vücud felsefesi, Âlem-i Misâl, 28 harf ve Esma’nın kozmik nitelikleri ile Mevlânâ’nın dönüşüm sembolizmi.',
        },
        ustat: {
          title: '3. Derece: Letâif-i Seb’a, Fenâ & Bekâ',
          description:
            'İnsandaki 7 ince ışık merkezi (Letâif), çakra ve Sefirot paralelliği ile benliğin eriyip hakikatte kalıcı olma (Bekâ) ahlakı.',
        },
      }}
    />
  );
}
