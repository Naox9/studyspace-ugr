import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../utils/api';

export const fetchMisReservas = createAsyncThunk('reservas/fetchMias', async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/reservas/mis-reservas');
    return data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message);
  }
});

export const createReserva = createAsyncThunk('reservas/create', async (reservaData, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/reservas', reservaData);
    return data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Error al crear la reserva');
  }
});

export const hacerCheckin = createAsyncThunk('reservas/checkin', async (id, { rejectWithValue }) => {
  try {
    const { data } = await api.post(`/reservas/${id}/checkin`);
    return data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message);
  }
});

export const cancelarReserva = createAsyncThunk('reservas/cancelar', async (id, { rejectWithValue }) => {
  try {
    await api.delete(`/reservas/${id}`);
    return id;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message);
  }
});

const reservasSlice = createSlice({
  name: 'reservas',
  initialState: { list: [], loading: false, error: null, success: null },
  reducers: { clearMessages: (state) => { state.error = null; state.success = null; } },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMisReservas.pending, (state) => { state.loading = true; })
      .addCase(fetchMisReservas.fulfilled, (state, action) => { state.loading = false; state.list = action.payload; })
      .addCase(fetchMisReservas.rejected, (state, action) => { state.loading = false; state.error = action.payload; })
      .addCase(createReserva.fulfilled, (state, action) => {
        state.list.unshift(action.payload);
        state.success = 'Reserva creada correctamente. Recibirás un email de confirmación.';
      })
      .addCase(createReserva.rejected, (state, action) => { state.error = action.payload; })
      .addCase(hacerCheckin.fulfilled, (state, action) => {
        const idx = state.list.findIndex(r => r._id === action.payload._id);
        if (idx !== -1) state.list[idx] = action.payload;
        state.success = '✅ Check-in confirmado correctamente';
      })
      .addCase(hacerCheckin.rejected, (state, action) => { state.error = action.payload; })
      .addCase(cancelarReserva.fulfilled, (state, action) => {
        state.list = state.list.filter(r => r._id !== action.payload);
        state.success = 'Reserva cancelada correctamente';
      });
  },
});

export const { clearMessages } = reservasSlice.actions;
export default reservasSlice.reducer;
