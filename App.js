import  { useEffect, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { initDB } from './src/database/dbInit';
import AppNavigator from './src/navigation/AppNavigator';
import { View, ActivityIndicator } from 'react-native';
import { pullRemoteConfig, syncPendingSales, startAutoSync } from './src/services/syncService';

export default function App() {
  const [dbReady, setDbReady] = useState(false);

  useEffect(() => {
    let stopAutoSync = null;
    function prepare() {
      initDB();
      setDbReady(true);
      stopAutoSync = startAutoSync();
      pullRemoteConfig().catch(() => {});
      syncPendingSales().catch(() => {});
    }
    prepare();
    return () => {
      if (typeof stopAutoSync === 'function') stopAutoSync();
    };
  }, []);

  if (!dbReady) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#008080" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <AppNavigator />
    </SafeAreaProvider>
  );
}
