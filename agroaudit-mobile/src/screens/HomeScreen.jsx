import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Modal, Alert } from 'react-native';
import { verifyAdminPin } from '../database/configRepository';
import { useHarvestStore, DEFAULT_BUYER, OCCASIONAL_BUYER } from '../store/useHarvestStore';

const HomeScreen = ({ navigation }) => {
  const iniciarNuevoLote = useHarvestStore(state => state.iniciarNuevoLote);
  const [compradorSeleccionado, setCompradorSeleccionado] = React.useState(DEFAULT_BUYER);
  const [pinModalVisible, setPinModalVisible] = React.useState(false);
  const [pin, setPin] = React.useState('');

  React.useEffect(() => {
    const unsub = navigation.addListener('focus', () => {
      if (!useHarvestStore.getState().clienteActual) {
        setCompradorSeleccionado(DEFAULT_BUYER);
      }
    });
    return unsub;
  }, [navigation]);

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

  const isDefaultSelected = compradorSeleccionado === DEFAULT_BUYER;
  const isOccasionalSelected = compradorSeleccionado === OCCASIONAL_BUYER;

  return (
    <ScrollView contentContainerStyle={styles.container} style={styles.screen}>
      <TouchableOpacity onLongPress={() => setPinModalVisible(true)} delayLongPress={2000}>
        <Text style={styles.title}>AgroAudit v1.0.1</Text>
      </TouchableOpacity>

      <Text style={styles.sectionLabel}>Seleccionar comprador</Text>
      <View style={styles.buyerRow}>
        <TouchableOpacity
          style={[styles.buyerCard, isDefaultSelected && styles.buyerCardActive]}
          onPress={() => setCompradorSeleccionado(DEFAULT_BUYER)}
        >
          <Text style={[styles.buyerText, isDefaultSelected && styles.buyerTextActive]}>
            {DEFAULT_BUYER}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.buyerCard, isOccasionalSelected && styles.buyerCardActive]}
          onPress={() => setCompradorSeleccionado(OCCASIONAL_BUYER)}
        >
          <Text style={[styles.buyerText, isOccasionalSelected && styles.buyerTextActive]}>
            {OCCASIONAL_BUYER}
          </Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={styles.startBtn}
        onPress={() => {
          iniciarNuevoLote(compradorSeleccionado);
          navigation.navigate('Counter');
        }}
      >
        <Text style={styles.startText}>INICIAR LOTE DE COSECHA</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.historyBtn}
        onPress={() => navigation.navigate('History', { isAdmin: false })}
      >
        <Text style={styles.historyText}>Historial</Text>
      </TouchableOpacity>

      <Modal visible={pinModalVisible} transparent animationType="fade" onRequestClose={() => {}}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>PIN de administrador</Text>
            <Text style={styles.pinDots}>{'•'.repeat(pin.length)}</Text>
            <View style={styles.keypad}>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                <TouchableOpacity key={n} style={styles.key} onPress={() => pin.length < 6 && setPin((v) => `${v}${n}`)}>
                  <Text style={styles.keyText}>{n}</Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity style={styles.key} onPress={() => pin.length < 6 && setPin((v) => `${v}0`)}>
                <Text style={styles.keyText}>0</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.key, styles.delKey]} onPress={() => setPin((v) => v.slice(0, -1))}>
                <Text style={[styles.keyText, styles.delText]}>Borrar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.key, styles.okKey]} onPress={submitPin}>
                <Text style={[styles.keyText, styles.okText]}>Ingresar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.key, styles.cancelKey]} onPress={() => { setPin(''); setPinModalVisible(false); }}>
                <Text style={styles.cancelText}>Cancelar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F1F5F9' },
  container: { padding: 16, paddingBottom: 48 },
  title: { fontSize: 22, fontWeight: '700', marginBottom: 12, color: '#0F172A' },
  sectionLabel: { color: '#475569', fontWeight: '700', marginBottom: 8 },
  buyerRow: { flexDirection: 'row', alignItems: 'stretch', gap: 10, marginBottom: 16 },
  buyerCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingVertical: 16,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#94A3B8',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 78,
  },
  buyerCardActive: {
    backgroundColor: '#1E3A8A',
    borderColor: '#1E3A8A',
  },
  buyerText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
  },
  buyerTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  startBtn: { backgroundColor: '#0F5132', padding: 16, borderRadius: 8, alignItems: 'center' },
  startText: { color: '#FFFFFF', fontWeight: '800' },
  historyBtn: { backgroundColor: '#E2E8F0', padding: 16, borderRadius: 8, alignItems: 'center', marginTop: 12, borderWidth: 1, borderColor: '#94A3B8' },
  historyText: { color: '#0F172A', fontWeight: '700' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16 },
  modalTitle: { fontSize: 18, fontWeight: '800', marginBottom: 12, color: '#0F172A' },
  pinDots: { fontSize: 28, letterSpacing: 8, textAlign: 'center', marginBottom: 16, color: '#0F172A' },
  keypad: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  key: { width: '30%', backgroundColor: '#E2E8F0', paddingVertical: 14, borderRadius: 10, marginBottom: 10, alignItems: 'center', borderWidth: 1, borderColor: '#94A3B8' },
  cancelKey: { width: '100%', backgroundColor: '#CBD5E1' },
  cancelText: { fontWeight: '800', color: '#0F172A' },
  keyText: { fontWeight: '800', color: '#0F172A' },
  delKey: { backgroundColor: '#B91C1C', borderColor: '#B91C1C' },
  delText: { color: '#FFFFFF' },
  okKey: { backgroundColor: '#0F5132', borderColor: '#0F5132' },
  okText: { color: '#FFFFFF' },
});

export default HomeScreen;