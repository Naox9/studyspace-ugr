import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import espaciosReducer from './slices/espaciosSlice';
import reservasReducer from './slices/reservasSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    espacios: espaciosReducer,
    reservas: reservasReducer,
  },
});
