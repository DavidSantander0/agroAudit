
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useHarvestStore } from '../store/useHarvestStore';

const categories = ['MAQUENO', 'VERDE', 'SEDA', 'ORITO'];

const CategoryTabs = () => {
  const categoriaActiva = useHarvestStore(state => state.categoriaActiva);
  const setCategoriaActiva = useHarvestStore(state => state.setCategoriaActiva);
  
  return (
    <View style={styles.container}>
      {categories.map(cat => {
        const active = cat === categoriaActiva;
        return (
          <TouchableOpacity
            key={cat}
            style={[styles.tabButton, active && styles.activeTab]}
            onPress={() => setCategoriaActiva(cat)}
          >
            <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.tabText, active && styles.activeTabText]}>{cat}</Text>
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
    backgroundColor: '#E2E8F0',
    borderBottomWidth: 1,
    borderBottomColor: '#CBD5E1',
    paddingVertical: 8,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    marginHorizontal: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#94A3B8',
  },
  activeTab: {
    backgroundColor: '#0F5132',
    borderColor: '#0F5132',
  },
  tabText: {
    color: '#0F172A',
    fontWeight: 'bold',
  },
  activeTabText: {
    color: '#fff',
  },
});

export default CategoryTabs;