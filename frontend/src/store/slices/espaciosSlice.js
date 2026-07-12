import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../utils/api';

export const fetchEspacios = createAsyncThunk('espacios/fetch', async (filtros = {}, { rejectWithValue }) => {
  try {
    const params = new URLSearchParams(filtros).toString();
    const { data } = await api.get(`/espacios${params ? '?' + params : ''}`);
    return data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Error al cargar espacios');
  }
});

export const updateEstadoEspacio = createAsyncThunk('espacios/updateEstado', async ({ id, estado }, { rejectWithValue }) => {
  try {
    const { data } = await api.patch(`/espacios/${id}/estado`, { estado });
    return data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message);
  }
});

export const createEspacio = createAsyncThunk('espacios/create', async (espacioData, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/espacios', espacioData);
    return data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message);
  }
});

const espaciosSlice = createSlice({
  name: 'espacios',
  initialState: { list: [], loading: false, error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchEspacios.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchEspacios.fulfilled, (state, action) => { state.loading = false; state.list = action.payload; })
      .addCase(fetchEspacios.rejected, (state, action) => { state.loading = false; state.error = action.payload; })
      .addCase(updateEstadoEspacio.fulfilled, (state, action) => {
        const idx = state.list.findIndex(e => e._id === action.payload._id);
        if (idx !== -1) state.list[idx] = action.payload;
      })
      .addCase(createEspacio.fulfilled, (state, action) => { state.list.push(action.payload); });
  },
});

export default espaciosSlice.reducer;
