import React, { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { COLORS } from '@/src/theme';

export default function MobileKadimUygulamalarRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/(dashboard)/breathwork');
  }, [router]);

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background, justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator size="large" color={COLORS.primary} />
    </View>
  );
}
