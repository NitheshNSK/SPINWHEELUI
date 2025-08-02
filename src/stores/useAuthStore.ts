import { create } from "zustand";
import { persist } from "zustand/middleware";
import { connectSocket, disconnectSocket } from "../socket";

interface AuthState {
  wallet: string | null;
  token: string | null;
  setWallet: (wallet: string) => void;
  setToken: (token: string) => void;
  logout: () => void;
}

const useAuthStore = create<AuthState>()(persist(
  (set, get) => ({
    wallet: null,
    token: null,
    setWallet: (wallet) => set({ wallet }),
    setToken: (token) => {
      set({ token });
      // Connect socket when token is set
      if (token) {
        connectSocket(token);
      }
    },
    logout: () => {
      set({ wallet: null, token: null });
      // Disconnect socket on logout
      disconnectSocket();
    },
  }),
  {
    name: 'auth-store',
    // Re-connect socket on page reload if token exists
    onRehydrateStorage: () => (state) => {
      if (state?.token) {
        connectSocket(state.token);
      }
    },
  }
));

export default useAuthStore;
