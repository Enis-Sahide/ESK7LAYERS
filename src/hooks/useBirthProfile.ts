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
  analysisFullName: string | null;
  analysisGivenName: string | null;
  analysisSurname: string | null;
  birthDate: string | null;
  birthTime: string | null;
  birthCity: MobileBirthCity | null;
  currentCity: MobileBirthCity | null;
}

export function splitSavedProfileName(
  profile?: {
    fullName?: string | null;
    analysisFullName?: string | null;
    analysisGivenName?: string | null;
    analysisSurname?: string | null;
  } | null
): { givenNames: string; surname: string } {
  if (!profile) return { givenNames: '', surname: '' };
  if (profile.analysisGivenName || profile.analysisSurname) {
    return {
      givenNames: (profile.analysisGivenName || '').trim(),
      surname: (profile.analysisSurname || '').trim(),
    };
  }
  const raw = (profile.analysisFullName || profile.fullName || '').trim().replace(/\s+/g, ' ');
  if (!raw) return { givenNames: '', surname: '' };
  const parts = raw.split(' ').filter(Boolean);
  if (parts.length <= 1) return { givenNames: raw, surname: '' };
  return {
    givenNames: parts.slice(0, -1).join(' '),
    surname: parts[parts.length - 1],
  };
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
        const analysisFullName = bp.analysisFullName ?? me.user?.analysisFullName ?? null;
        const analysisGivenName = bp.analysisGivenName ?? me.user?.analysisGivenName ?? null;
        const analysisSurname = bp.analysisSurname ?? me.user?.analysisSurname ?? null;
        setProfile({
          fullName: analysisFullName || bp.fullName || me.user?.fullName || null,
          analysisFullName,
          analysisGivenName,
          analysisSurname,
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
