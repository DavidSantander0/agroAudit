import  { useEffect, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { initDB } from './src/database/dbInit';
import CounterScreen from './src/screens/CounterScreen';
import { View, ActivityIndicator } from 'react-native';

export default function App() {
  const [dbReady, setDbReady] = useState(false);

  useEffect(() => {
    async function prepare() {
      await initDB();
      setDbReady(true);
    }
    prepare();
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
      <CounterScreen />
    </SafeAreaProvider>
  );
}
