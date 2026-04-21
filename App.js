import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import mobileAds from 'react-native-google-mobile-ads';
import AppNavigator from './src/navigation/AppNavigator';

export default function App() {
  useEffect(() => {
    // Start AdMob logic once when app opens
    mobileAds()
      .initialize()
      .then((status) => console.log('[ADMOB] Ready status:', status));
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" backgroundColor="#000000" />
      <AppNavigator />
    </SafeAreaProvider>
  );
}
