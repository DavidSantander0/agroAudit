import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import configRepository from '../database/configRepository';
import { useHarvestStore } from '../store/useHarvestStore';

const buyers = ['Jaime Leopoldo', 'Comprador Mayorista', 'Venta General'];

const HomeScreen = ({ navigation }) => {
  const iniciarNuevoLote = useHarvestStore(state => state.iniciarNuevoLote);
  const clienteActual = useHarvestStore(state => state.clienteActual);
  const [nivelActual, setNivelActual] = React.useState(null);

  React.useEffect(() => {
    const cfg = configRepository.getConfig();
    if (cfg) setNivelActual(cfg.nivel_auditoria);
  }, []);

  const setNivel = (nivel) => {
    const ok = configRepository.updateConfig({ nivel_auditoria: nivel });
    if (ok) setNivelActual(nivel);
    return ok;
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Seleccionar Comprador</Text>
      {buyers.map(b => (
        <TouchableOpacity key={b} style={[styles.buyerButton, clienteActual === b && { backgroundColor: '#008080' }]} onPress={() => useHarvestStore.setState({ clienteActual: b })}>
          <Text style={[styles.buyerText, clienteActual === b && { color: '#fff' }]}>{b}</Text>
        </TouchableOpacity>
      ))}

      <Text style={[styles.title, { marginTop: 20 }]}>Nivel de Auditoría (Pruebas)</Text>
      <View style={{ flexDirection: 'row', justifyContent: 'space-around', marginBottom: 20 }}>
        <TouchableOpacity style={[styles.levelBtn, nivelActual === 1 && { backgroundColor: '#008080' }]} onPress={() => { setNivel(1); }}><Text style={nivelActual === 1 && { color: '#fff' }}>Nivel 1</Text></TouchableOpacity>
        <TouchableOpacity style={[styles.levelBtn, nivelActual === 2 && { backgroundColor: '#008080' }]} onPress={() => { setNivel(2); }}><Text style={nivelActual === 2 && { color: '#fff' }}>Nivel 2</Text></TouchableOpacity>
        <TouchableOpacity style={[styles.levelBtn, nivelActual === 3 && { backgroundColor: '#008080' }]} onPress={() => { setNivel(3); }}><Text style={nivelActual === 3 && { color: '#fff' }}>Nivel 3</Text></TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.startBtn} onPress={() => { iniciarNuevoLote(); navigation.navigate('Counter'); }}>
        <Text style={styles.startText}>INICIAR LOTE DE COSECHA</Text>
      </TouchableOpacity>

      <TouchableOpacity style={[styles.startBtn, { backgroundColor: '#ccc', marginTop: 12 }]} onPress={() => navigation.navigate('History')}>
        <Text>Historial</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { padding: 16 },
  title: { fontSize: 18, fontWeight: '700', marginBottom: 12 },
  buyerButton: { backgroundColor: '#eee', padding: 16, borderRadius: 8, marginBottom: 8 },
  buyerText: { fontWeight: '700' },
  levelBtn: { backgroundColor: '#ddd', padding: 12, borderRadius: 8 },
  startBtn: { backgroundColor: '#008080', padding: 16, borderRadius: 8, alignItems: 'center' },
  startText: { color: '#fff', fontWeight: '800' }
});

export default HomeScreen;
