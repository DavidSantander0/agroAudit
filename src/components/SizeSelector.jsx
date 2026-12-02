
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
    backgroundColor: '#ddd',
  },
  sizeButton: {
    flex: 1,
    backgroundColor: '#bbb',
    marginHorizontal: 6,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  activeButton: {
    backgroundColor: '#008080',
  },
  sizeText: {
    color: '#444',
    fontWeight: 'bold',
  },
  activeText: {
    color: '#fff',
  },
});

export default SizeSelector;