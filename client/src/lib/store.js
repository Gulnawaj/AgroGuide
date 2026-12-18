import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { loginUser, registerUser, logoutUser } from './api';

export const useAuthStore = create(
  persist(
    (set) => ({
      user: null,
      token: null,
      isLoading: false,
      error: null,

      login: async (email, password) => {
        set({ isLoading: true, error: null });
        try {
          const response = await loginUser({ email, password });
          const data = response?.data?.data || response?.data || {};
          const user = data.user || (data.email ? data : { email });
          const token = data.token || response?.data?.token || null;

          set({
            user,
            token,
            isLoading: false,
            error: null,
          });

          return data;
        } catch (err) {
          const errorMessage =
            err.response?.data?.message ||
            err.response?.data?.error ||
            err.message ||
            'Login failed. Please check your credentials.';
          set({
            error: errorMessage,
            isLoading: false,
          });
          throw err;
        }
      },

      register: async (name, email, password) => {
        set({ isLoading: true, error: null });
        try {
          const response = await registerUser({ name, email, password });
          const data = response?.data?.data || response?.data || {};
          const user = data.user || { name, email };

          // As specified: set user (no token until login)
          set({
            user,
            isLoading: false,
            error: null,
          });

          return data;
        } catch (err) {
          const errorMessage =
            err.response?.data?.message ||
            err.response?.data?.error ||
            err.message ||
            'Registration failed. Please try again.';
          set({
            error: errorMessage,
            isLoading: false,
          });
          throw err;
        }
      },

      logout: async () => {
        set({ isLoading: true });
        try {
          await logoutUser();
        } catch {
          // catch silently
        } finally {
          set({
            user: null,
            token: null,
            error: null,
            isLoading: false,
          });
          try {
            localStorage.removeItem('agroguide-auth');
          } catch {
            // ignore
          }
        }
      },

      clearError: () => set({ error: null }),
    }),
    {
      name: 'agroguide-auth',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
      }),
    }
  )
);
