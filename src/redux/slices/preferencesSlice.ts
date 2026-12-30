import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { DEFAULT_PREFERENCES, type UserPreferences } from '../../models/preferencesModel';

const initialState: UserPreferences = DEFAULT_PREFERENCES;

const preferencesSlice = createSlice({
  name: 'preferences',
  initialState,
  reducers: {
    hydratePreferences(_state, action: PayloadAction<UserPreferences>) {
      return action.payload;
    },
    updatePreferences(state, action: PayloadAction<Partial<UserPreferences>>) {
      Object.assign(state, action.payload);
    },
    recordExploredCountry(state, action: PayloadAction<{ code: string; name: string }>) {
      const code = action.payload.code.toUpperCase();
      if (!code || code.length !== 2) return;
      state.exploredCountries = [
        { code, name: action.payload.name, visitedAt: Date.now() },
        ...state.exploredCountries.filter((c) => c.code !== code),
      ].slice(0, 12);
    },
  },
});

export const { hydratePreferences, updatePreferences, recordExploredCountry } =
  preferencesSlice.actions;

export default preferencesSlice.reducer;
