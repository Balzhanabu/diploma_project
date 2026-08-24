import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import axios from 'axios'

export const login = createAsyncThunk('auth/login', async ({ login, password }, { rejectWithValue }) => {
  try {
    const { data } = await axios.post('/api/auth/login', { login, password })
    localStorage.setItem('access_token', data.access_token)
    localStorage.setItem('refresh_token', data.refresh_token)
    const me = await axios.get('/api/users/me', {
      headers: { Authorization: `Bearer ${data.access_token}` },
    })
    return { tokens: data, user: me.data }
  } catch (err) {
    return rejectWithValue(err.response?.data?.detail || 'Ошибка входа')
  }
})

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: null,
    loading: false,
    error: null,
  },
  reducers: {
    logout(state) {
      state.user = null
      localStorage.clear()
    },
    setUser(state, action) {
      state.user = action.payload
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => { state.loading = true; state.error = null })
      .addCase(login.fulfilled, (state, action) => {
        state.loading = false
        state.user = action.payload.user
      })
      .addCase(login.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
  },
})

export const { logout, setUser } = authSlice.actions
export default authSlice.reducer
