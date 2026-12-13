
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useHarvestStore, PRODUCT_SIZES } from '../store/useHarvestStore';

const sizeNames = { G: 'Grande', M: 'Mediano', P: 'Pequeño', U: 'Único ($1)' };

const SizeSelector = () => {
  const categoriaActiva = useHarvestStore(state => state.categoriaActiva);
  const tamanoActivo = useHarvestStore(state => state.tamanoActivo);
  const setTamanoActivo = useHarvestStore(state => state.setTamanoActivo);
  const sizes = PRODUCT_SIZES[categoriaActiva] || [];

  return (
    <View style={styles.container}>
      {sizes.map(size => {
        const active = size === tamanoActivo;
        return (
          <TouchableOpacity
            key={size}
            style={[styles.sizeButton, active && styles.activeButton]}
            onPress={() => setTamanoActivo(size)}
          >
            <Text style={[styles.sizeText, active && styles.activeText]}>{sizeNames[size]}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 10,
    backgroundColor: '#E2E8F0',
    borderBottomWidth: 1,
    borderBottomColor: '#CBD5E1',
  },
  sizeButton: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    marginHorizontal: 6,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#94A3B8',
  },
  activeButton: {
    backgroundColor: '#1E3A8A',
    borderColor: '#1E3A8A',
  },
  sizeText: {
    color: '#0F172A',
    fontWeight: 'bold',
  },
  activeText: {
    color: '#fff',
  },
});

export default SizeSelector;