import { create } from "zustand";
import { persist } from "zustand/middleware";

interface Profile {
  wallet: string;
  level: number;
  totalTaps: number;
  dailyTapsLeft: number;
  rewardBalance: number;
  lastTapReset: string;
  chipBalance?: number;
  dailySpins?: number;
  totalSpins?: number;
  totalWinnings?: number;
}

interface LevelConfig {
  level: number;
  tapsRequired: number;
  rewardMultiplier: number;
}

interface GameStats {
  chipBalance: number;
  dailySpins: number;
  dailyLimit: number;
  spinsRemaining: number;
  totalSpins: number;
  totalWinnings: number;
}

interface State {
  profile: Profile | null;
  levels: LevelConfig[];
  rewardBalance: number;
  gameStats: GameStats | null;
  setProfile: (profile: Profile) => void;
  setLevels: (levels: LevelConfig[]) => void;
  updateProfileStats: (stats: Partial<Profile>) => void;
  setRewardBalance: (val: number) => void;
  updateGameStats: (stats: Partial<GameStats>) => void;
  setChipBalance: (balance: number) => void;
}

export const useUserStore = create<State>()(persist(
  (set) => ({
    profile: null,
    levels: [],
    rewardBalance: 0,
    gameStats: null,
    setProfile: (profile) =>
      set({ profile, rewardBalance: profile.rewardBalance }),
    setLevels: (levels) => set({ levels }),
    updateProfileStats: (stats) =>
      set((state) => ({
        profile: { ...state.profile!, ...stats },
        rewardBalance: stats.rewardBalance ?? state.rewardBalance,
      })),
    setRewardBalance: (val) => set({ rewardBalance: val }),
    updateGameStats: (stats) =>
      set((state) => ({
        gameStats: { ...state.gameStats!, ...stats },
      })),
    setChipBalance: (balance) =>
      set((state) => ({
        gameStats: state.gameStats ? { ...state.gameStats, chipBalance: balance } : { chipBalance: balance, dailySpins: 0, dailyLimit: 10, spinsRemaining: 10, totalSpins: 0, totalWinnings: 0 },
        profile: state.profile ? { ...state.profile, chipBalance: balance } : null,
      })),
  }),
  {
    name: 'user-store',
  }
));

export interface UserProfile {
  wallet: string;
  rewardBalance: number;
  chipBalance?: number;
  // other fields
}

interface UserStore {
  profile: UserProfile | null;
  setProfile: (p: UserProfile) => void;
  // ...
}
