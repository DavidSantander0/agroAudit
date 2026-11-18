
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useHarvestStore } from '../store/useHarvestStore';
import { shouldTriggerSurprise } from '../services/auditEngine';

const increments = [1, 2, 3, 5, 10];

const QuickKeypad = ({ onTriggerSurprise }) => {
  const agregarRacimos = useHarvestStore(state => state.agregarRacimos);
  const registrarTap = useHarvestStore(state => state.registrarTap);
  const bloqueoDeshacer = useHarvestStore(state => state.bloqueoDeshacer);

  const handlePress = (value) => {
    agregarRacimos(value);
    registrarTap(useHarvestStore.getState().tamanoActivo);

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
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 10,
    backgroundColor: '#eee',
  },
  button: {
    flex: 1,
    marginHorizontal: 6,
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

export default QuickKeypad;