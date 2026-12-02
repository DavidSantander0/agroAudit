
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { useHarvestStore } from '../store/useHarvestStore';
import React, { useRef } from 'react';

const SequenceTape = () => {
  const categoriaActiva = useHarvestStore(state => state.categoriaActiva);
  const tamanoActivo = useHarvestStore(state => state.tamanoActivo);
  const conteo = useHarvestStore(state => state.conteo);

  const sequence = (conteo[categoriaActiva] && conteo[categoriaActiva][tamanoActivo]) || [];

  const scrollRef = useRef(null);
  return (
    <ScrollView ref={scrollRef} horizontal={true} style={styles.scroll} contentContainerStyle={styles.contentContainer} showsHorizontalScrollIndicator={false} onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}>
      {sequence.length === 0 ? (
        <Text style={styles.emptyText}>No hay racimos agregados</Text>
      ) : (
        sequence.map((item, index) => (
          <View key={index} style={styles.itemContainer}>
            <Text style={styles.itemText}>{item}</Text>
            {index < sequence.length - 1 && <Text style={styles.plusSign}>+</Text>}
          </View>
        ))
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scroll: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#CBD5E1',
    flexGrow: 0,
  },
  contentContainer: {
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  itemContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 8,
  },
  itemText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#0F172A',
  },
  plusSign: {
    marginLeft: 4,
    fontSize: 20,
    fontWeight: '600',
    color: '#0F5132',
  },
  emptyText: {
    color: '#64748B',
    fontStyle: 'italic',
  },
});

export default SequenceTape;