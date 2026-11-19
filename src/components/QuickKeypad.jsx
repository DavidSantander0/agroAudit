
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal } from 'react-native';
import { useHarvestStore } from '../store/useHarvestStore';
import { shouldTriggerSurprise } from '../services/auditEngine';

const increments = [1, 2, 3, 5, 10];

const QuickKeypad = ({ onTriggerSurprise }) => {
  const agregarRacimos = useHarvestStore(state => state.agregarRacimos);
  const bloqueoDeshacer = useHarvestStore(state => state.bloqueoDeshacer);
  const [modalVisible, setModalVisible] = React.useState(false);
  const [inputValue, setInputValue] = React.useState('');

  const handlePress = (value) => {
    agregarRacimos(value);

    // evaluar sorpresa
    try {
      if (shouldTriggerSurprise()) {
        // notificar al padre para abrir modal
        if (onTriggerSurprise) onTriggerSurprise({ producto: useHarvestStore.getState().categoriaActiva, tamano: useHarvestStore.getState().tamanoActivo, cantidad: value });
      }
    } catch (err) {
      console.error('Error evaluando sorpresa:', err);
    }
  };

  const openOther = () => {
    setInputValue('');
    setModalVisible(true);
  };

  const onNumpadPress = (key) => {
    if (key === 'DEL') {
      setInputValue(prev => prev.slice(0, -1));
      return;
    }
    if (key === 'OK') {
      const n = parseInt(inputValue || '0', 10);
      if (n > 0) handlePress(n);
      setInputValue('');
      setModalVisible(false);
      return;
    }
    setInputValue(prev => (prev + key).replace(/^0+/, '') );
  };

  return (
    <View style={styles.container}>
      {increments.map(value => (
        <TouchableOpacity
          key={value}
          style={[styles.button, bloqueoDeshacer && { opacity: 0.7 }]}
          onPress={() => handlePress(value)}
          disabled={false}
        >
          <Text style={styles.text}>+{value}</Text>
        </TouchableOpacity>
      ))}
      <TouchableOpacity style={[styles.button, { backgroundColor: '#444' }]} onPress={openOther}>
        <Text style={styles.text}>+ Otro</Text>
      </TouchableOpacity>

      <Modal transparent visible={modalVisible} animationType="fade">
        <View style={modalStyles.overlay}>
          <View style={modalStyles.modal}>
            <Text style={modalStyles.display}>{inputValue === '' ? '0' : inputValue}</Text>
            <View style={modalStyles.grid}>
              {['1','2','3','4','5','6','7','8','9','0','DEL','OK'].map(k => (
                <TouchableOpacity key={k} style={modalStyles.key} onPress={() => onNumpadPress(k)}>
                  <Text style={modalStyles.keyText}>{k === 'DEL' ? 'Borrar' : k === 'OK' ? 'Aceptar' : k}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 5,
    backgroundColor: '#eee',
    flexWrap: 'wrap',
  },
  button: {
    width: '30%',
    marginVertical: 6,
    backgroundColor: '#008080',
    borderRadius: 8,
    paddingVertical: 18,
    alignItems: 'center',
  },
  text: {
    fontSize: 18,
    color: '#fff',
    fontWeight: 'bold',
  },
});

const modalStyles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center' },
  modal: { width: '90%', backgroundColor: '#fff', borderRadius: 12, padding: 16, alignItems: 'center' },
  display: { fontSize: 48, fontWeight: '800', marginBottom: 12 },
  grid: { width: '100%', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  key: { width: '30%', aspectRatio: 1, marginVertical: 8, backgroundColor: '#eee', borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  keyText: { fontSize: 20, fontWeight: '700' }
});

export default QuickKeypad;