
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useHarvestStore } from '../store/useHarvestStore';

const categories = ['MAQUENO', 'VERDE', 'SEDA', 'ORITO'];

const CategoryTabs = () => {
  const categoriaActiva = useHarvestStore(state => state.categoriaActiva);
  
  const setCategory = (cat) => {
    useHarvestStore.setState({ categoriaActiva: cat });
  };

  return (
    <View style={styles.container}>
      {categories.map(cat => {
        const active = cat === categoriaActiva;
        return (
          <TouchableOpacity
            key={cat}
            style={[styles.tabButton, active && styles.activeTab]}
            onPress={() => setCategory(cat)}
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
    backgroundColor: '#eee',
    paddingVertical: 8,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    backgroundColor: '#bbb',
    marginHorizontal: 4,
    borderRadius: 8,
  },
  activeTab: {
    backgroundColor: '#008080',
  },
  tabText: {
    color: '#444',
    fontWeight: 'bold',
  },
  activeTabText: {
    color: '#fff',
  },
});

export default CategoryTabs;