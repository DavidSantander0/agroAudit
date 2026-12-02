import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal } from 'react-native';
import { useHarvestStore } from '../store/useHarvestStore';
import { shouldTriggerSurprise } from '../services/auditEngine';

const increments = [1, 2, 3, 4, 5];

const QuickKeypad = ({ onTriggerSurprise }) => {
  const agregarRacimos = useHarvestStore(state => state.agregarRacimos);
  const [modalVisible, setModalVisible] = React.useState(false);
  const [inputValue, setInputValue] = React.useState('');

  const handlePress = (value) => {
    agregarRacimos(value);

    try {
      if (shouldTriggerSurprise({
        categoria: useHarvestStore.getState().categoriaActiva,
        tamano: useHarvestStore.getState().tamanoActivo,
        valor: value,
      })) {
        if (onTriggerSurprise) {
          const { categoriaActiva, tamanoActivo } = useHarvestStore.getState();
          onTriggerSurprise({
            producto: categoriaActiva,
            tamano: tamanoActivo,
            cantidad: value,
          });
        }
      }
    } catch (err) {
      console.error('Error evaluando sorpresa:', err);
    }
  };

  const openOther = () => {
    setInputValue('');
    setModalVisible(true);
  };

  const closeOther = () => {
    setInputValue('');
    setModalVisible(false);
  };

  const onNumpadPress = (key) => {
    if (key === 'DEL') {
      setInputValue(prev => prev.slice(0, -1));
      return;
    }
    if (key === 'OK') {
      const n = parseInt(inputValue || '0', 10);
      if (n > 0) handlePress(n);
      closeOther();
      return;
    }
    setInputValue(prev => {
      if (prev.length >= 3) return prev;
      return (prev + key).replace(/^0+/, '');
    });
  };

  return (
    <View style={styles.container}>
      {increments.map(value => (
        <TouchableOpacity
          key={value}
          style={styles.button}
          onPress={() => handlePress(value)}
        >
          <Text style={styles.text}>+{value}</Text>
        </TouchableOpacity>
      ))}
      <TouchableOpacity style={[styles.button, styles.otherButton]} onPress={openOther}>
        <Text style={styles.text}>[+ Otro]</Text>
      </TouchableOpacity>

      <Modal transparent visible={modalVisible} animationType="fade" onRequestClose={closeOther}>
        <View style={modalStyles.overlay}>
          <View style={modalStyles.modal}>
            <Text style={modalStyles.display}>{inputValue === '' ? '0' : inputValue}</Text>
            <View style={modalStyles.grid}>
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'DEL', 'OK'].map(k => (
                <TouchableOpacity
                  key={k}
                  style={[
                    modalStyles.key,
                    k === 'OK' && modalStyles.okKey,
                    k === 'DEL' && modalStyles.delKey,
                  ]}
                  onPress={() => onNumpadPress(k)}
                >
                  <Text
                    style={[
                      modalStyles.keyText,
                      (k === 'OK' || k === 'DEL') && { color: '#fff' },
                    ]}
                  >
                    {k === 'DEL' ? 'Borrar' : k === 'OK' ? 'Aceptar' : k}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity style={modalStyles.cancelBtn} onPress={closeOther}>
              <Text style={modalStyles.cancelText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
    backgroundColor: '#eee',
    flexWrap: 'wrap',
    paddingHorizontal: 6,
  },
  button: {
    width: '31%',
    marginVertical: 6,
    backgroundColor: '#0F766E',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  otherButton: {
    backgroundColor: '#1E293B',
  },
  text: {
    fontSize: 18,
    color: '#fff',
    fontWeight: 'bold',
  },
});

const modalStyles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'center', alignItems: 'center' },
  modal: { width: '90%', backgroundColor: '#fff', borderRadius: 12, padding: 14, alignItems: 'center' },
  display: { fontSize: 40, fontWeight: '800', marginBottom: 10, color: '#0F172A' },
  grid: { width: '100%', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  key: {
    width: '31%',
    paddingVertical: 14,
    marginVertical: 5,
    backgroundColor: '#E2E8F0',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#94A3B8',
  },
  okKey: { backgroundColor: '#0F5132' },
  delKey: { backgroundColor: '#B91C1C' },
  keyText: { fontSize: 18, fontWeight: '700', color: '#0F172A' },
  cancelBtn: { marginTop: 8, paddingVertical: 10, width: '100%', alignItems: 'center' },
  cancelText: { fontSize: 16, fontWeight: '700', color: '#334155' },
});

export default QuickKeypad;