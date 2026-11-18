// Estructura base del Store en Zustand (JavaScript)
import { create } from 'zustand';

export const useHarvestStore = create((set, get) => ({
  clienteActual: null,
  categoriaActiva: 'MAQUENO', // MAQUENO, VERDE, SEDA, ORITO
  tamanoActivo: 'G',          // G, M, P
  fotosSorpresaTomadas: 0,
  
  // Registro de secuencias idéntico a la libreta física
  conteo: {
    MAQUENO: { G: [], M: [], P: [] },
    VERDE:   { G: [], M: [], P: [] },
    SEDA:    { G: [], M: [], P: [] },
    ORITO:   { G: [], M: [], P: [] },
  },
  
  evidenciasTemp: [],

  agregarRacimos: (cantidad) => set((state) => {
    const cat = state.categoriaActiva;
    const tam = state.tamanoActivo;
    const nuevaSecuencia = [...state.conteo[cat][tam], cantidad];
    return {
      conteo: {
        ...state.conteo,
        [cat]: { ...state.conteo[cat], [tam]: nuevaSecuencia }
      }
    };
  }),

  reiniciarVenta: () => set({
    clienteActual: null,
    fotosSorpresaTomadas: 0,
    evidenciasTemp: [],
    conteo: {
      MAQUENO: { G: [], M: [], P: [] },
      VERDE:   { G: [], M: [], P: [] },
      SEDA:    { G: [], M: [], P: [] },
      ORITO:   { G: [], M: [], P: [] },
    }
  })
}));