import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { getDB } from '../database/dbInit';
import syncService from '../services/syncService';
import { useState } from 'react';

const HistoryScreen = ({ navigation }) => {
  const db = getDB();
  const [ventas, setVentas] = useState([]);

  const load = () => {
    try {
      const rows = db.getAllSync(`SELECT v.*, (SELECT COUNT(*) FROM evidencias_auditoria e WHERE e.id_venta = v.id_venta) as evidencias_count FROM ventas v ORDER BY fecha_creacion DESC`, []);
      setVentas(rows);
    } catch (err) { console.error(err); }
  };

  React.useEffect(() => { load(); }, []);

  const onSync = async () => {
    await syncService.syncPending();
    load();
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Historial de Ventas</Text>
      <TouchableOpacity style={{ backgroundColor: '#008080', padding: 10, borderRadius: 8, marginBottom: 12 }} onPress={onSync}><Text style={{ color: '#fff' }}>Sincronizar pendientes</Text></TouchableOpacity>
      {ventas.map(v => (
        <View key={v.id_venta} style={styles.item}>
          <Text style={styles.buyer}>{v.nombre_comprador}</Text>
          <Text>{v.fecha_creacion}</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text>Racimos: {v.total_racimos}</Text>
            <Text>Monto: {v.monto_total}</Text>
            <Text>Evidencias: {v.evidencias_count}</Text>
            <Text>{v.estado_sync}</Text>
          </View>
        </View>
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({ container: { padding: 16 }, title: { fontSize: 18, fontWeight: '800', marginBottom: 12 }, item: { backgroundColor: '#fff', padding: 12, borderRadius: 8, marginBottom: 10 }, buyer: { fontWeight: '700' } });

export default HistoryScreen;
