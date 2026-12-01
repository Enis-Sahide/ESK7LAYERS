import { useEffect, useState } from 'react';
import { getMe } from '@/src/core/api/client';

export interface MobileBirthCity {
  name: string;
  country?: string;
  admin1?: string;
  lat: number;
  lon: number;
  tz?: string;
  latitude?: number;
  longitude?: number;
  timezone?: string;
}

export interface MobileBirthProfile {
  fullName: string | null;
  birthDate: string | null;
  birthTime: string | null;
  birthCity: MobileBirthCity | null;
  currentCity: MobileBirthCity | null;
}

export function useBirthProfile(): MobileBirthProfile | null {
  const [profile, setProfile] = useState<MobileBirthProfile | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const me: any = await getMe();
        if (!active || !me) return;
        const bp = me.birthProfile || me.user || {};
        setProfile({
          fullName: me.user?.fullName ?? bp.fullName ?? null,
          birthDate: bp.birthDate ?? null,
          birthTime: bp.birthTime ?? null,
          birthCity: bp.birthCity ?? null,
          currentCity: bp.currentCity ?? null,
        });
      } catch {
        // Misafir veya ağ hatası — sessizce geç
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return profile;
}
