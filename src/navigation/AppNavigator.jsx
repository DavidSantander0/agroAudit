import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import HomeScreen from '../screens/HomeScreen';
import CounterScreen from '../screens/CounterScreen';
import CheckoutScreen from '../screens/CheckoutScreen';
import HistoryScreen from '../screens/HistoryScreen';
import AdminScreen from '../screens/AdminScreen';
import SaleDetailScreen from '../screens/SaleDetailScreen';

const Stack = createNativeStackNavigator();

const AppNavigator = () => {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Home">
        <Stack.Screen name="Home" component={HomeScreen} options={{ title: 'AgroAudit - Inicio' }} />
        <Stack.Screen name="Counter" component={CounterScreen} options={{ title: 'Conteo de Cosecha' }} />
        <Stack.Screen name="Checkout" component={CheckoutScreen} options={{ title: 'Resumen y Cierre' }} />
        <Stack.Screen name="History" component={HistoryScreen} options={{ title: 'Historial de Ventas' }} />
        <Stack.Screen name="Admin" component={AdminScreen} options={{ title: 'Panel de Administración' }} />
        <Stack.Screen name="SaleDetail" component={SaleDetailScreen} options={{ title: 'Detalle de Auditoría' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
