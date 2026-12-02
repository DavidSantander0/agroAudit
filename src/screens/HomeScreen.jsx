import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Modal, Alert } from 'react-native';
import { verifyAdminPin } from '../database/configRepository';
import { useHarvestStore } from '../store/useHarvestStore';

const HomeScreen = ({ navigation }) => {
  const iniciarNuevoLote = useHarvestStore(state => state.iniciarNuevoLote);
  const clienteActual = useHarvestStore(state => state.clienteActual);
  const [pinModalVisible, setPinModalVisible] = React.useState(false);
  const [pin, setPin] = React.useState('');

  const submitPin = async () => {
    const ok = await verifyAdminPin(pin);
    if (ok) {
      setPin('');
      setPinModalVisible(false);
      navigation.navigate('Admin');
      return;
    }
    Alert.alert('PIN incorrecto');
    setPin('');
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <TouchableOpacity onLongPress={() => setPinModalVisible(true)} delayLongPress={2000}>
        <Text style={styles.title}>AgroAudit</Text>
      </TouchableOpacity>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>Comprador asignado</Text>
        <Text style={styles.cardValue}>{clienteActual || 'Jaime Leopoldo'}</Text>
      </View>

      <TouchableOpacity style={styles.startBtn} onPress={() => { iniciarNuevoLote(); navigation.navigate('Counter'); }}>
        <Text style={styles.startText}>INICIAR LOTE DE COSECHA</Text>
      </TouchableOpacity>

      <TouchableOpacity style={[styles.startBtn, { backgroundColor: '#ccc', marginTop: 12 }]} onPress={() => navigation.navigate('History', { isAdmin: false })}>
        <Text>Historial</Text>
      </TouchableOpacity>

      <Modal visible={pinModalVisible} transparent animationType="fade" onRequestClose={() => {}}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>PIN de administrador</Text>
            <Text style={styles.pinDots}>{'•'.repeat(pin.length)}</Text>
            <View style={styles.keypad}>
              {[1,2,3,4,5,6,7,8,9].map((n) => (
                <TouchableOpacity key={n} style={styles.key} onPress={() => pin.length < 6 && setPin((v) => `${v}${n}`)}>
                  <Text style={styles.keyText}>{n}</Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity style={styles.key} onPress={() => pin.length < 6 && setPin((v) => `${v}0`)}><Text style={styles.keyText}>0</Text></TouchableOpacity>
              <TouchableOpacity style={styles.key} onPress={() => setPin((v) => v.slice(0, -1))}><Text style={styles.keyText}>Borrar</Text></TouchableOpacity>
              <TouchableOpacity style={styles.key} onPress={submitPin}><Text style={styles.keyText}>Ingresar</Text></TouchableOpacity>
              <TouchableOpacity style={styles.key} onPress={() => { setPin(''); setPinModalVisible(false); }}><Text style={styles.keyText}>Cancelar</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { padding: 16 },
  title: { fontSize: 18, fontWeight: '700', marginBottom: 12 },
  card: { backgroundColor: '#f4f4f4', padding: 16, borderRadius: 12, marginBottom: 16 },
  cardLabel: { color: '#666', marginBottom: 4 },
  cardValue: { fontSize: 16, fontWeight: '800' },
  startBtn: { backgroundColor: '#008080', padding: 16, borderRadius: 8, alignItems: 'center' },
  startText: { color: '#fff', fontWeight: '800' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: '#fff', borderRadius: 16, padding: 16 },
  modalTitle: { fontSize: 18, fontWeight: '800', marginBottom: 12 },
  pinDots: { fontSize: 28, letterSpacing: 8, textAlign: 'center', marginBottom: 16 },
  keypad: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  key: { width: '30%', backgroundColor: '#eee', paddingVertical: 14, borderRadius: 10, marginBottom: 10, alignItems: 'center' },
  keyText: { fontWeight: '800' }
});

export default HomeScreen;
