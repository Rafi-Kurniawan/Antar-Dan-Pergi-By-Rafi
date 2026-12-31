import { create } from 'zustand';
import type { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

export type StaffRole = 'pedagang' | 'kurir' | 'admin';

export interface StaffProfile {
  id: string;
  email: string;
  nama: string;
  role: StaffRole;
  noHp: string;
}

interface AuthState {
  initialized: boolean;
  loading: boolean;
  user: User | null;
  profile: StaffProfile | null;
  role: StaffRole | null;
  error: string | null;

  initAuth: () => () => void;
  signIn: (email: string, password: string) => Promise<{ ok: boolean; role?: StaffRole; error?: string }>;
  signOut: () => Promise<void>;
  clearError: () => void;
}

function isStaffRole(val: unknown): val is StaffRole {
  return val === 'pedagang' || val === 'kurir' || val === 'admin';
}

async function resolveProfile(user: User): Promise<StaffProfile | null> {
  const appRole = user.app_metadata?.role;
  const fallbackRole: StaffRole | null = isStaffRole(appRole) ? appRole : null;

  if (supabase) {
    const { data } = await supabase
      .from('profiles')
      .select('id, email, nama, role, no_hp')
      .eq('id', user.id)
      .maybeSingle();

    if (data && isStaffRole(data.role)) {
      return {
        id: data.id,
        email: data.email,
        nama: data.nama,
        // Prefer JWT app_metadata.role as authoritative role if present
        role: fallbackRole ?? data.role,
        noHp: data.no_hp ?? '',
      };
    }
  }

  if (!fallbackRole) return null;
  return {
    id: user.id,
    email: user.email ?? '',
    nama: (user.user_metadata?.nama as string | undefined) ?? user.email ?? 'Pengguna',
    role: fallbackRole,
    noHp: '',
  };
}

export const useAuthStore = create<AuthState>((set) => ({
  initialized: false,
  loading: false,
  user: null,
  profile: null,
  role: null,
  error: null,

  initAuth: () => {
    if (!supabase) {
      set({ initialized: true });
      return () => {};
    }

    let active = true;

    const syncUser = async (user: User | null) => {
      if (!active) return;
      if (!user) {
        set({ user: null, profile: null, role: null, initialized: true });
        return;
      }
      const profile = await resolveProfile(user);
      if (!active) return;
      set({
        user,
        profile,
        role: profile?.role ?? null,
        initialized: true,
      });
    };

    void supabase.auth.getSession().then(({ data }) => {
      void syncUser(data.session?.user ?? null);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      void syncUser(session?.user ?? null);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  },

  signIn: async (email, password) => {
    if (!supabase) {
      const msg = 'Konfigurasi Supabase belum tersedia.';
      set({ error: msg });
      return { ok: false, error: msg };
    }

    set({ loading: true, error: null });
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (error || !data.user) {
      const friendly =
        error?.message === 'Invalid login credentials'
          ? 'Email atau kata sandi salah. Periksa kembali akun role Anda.'
          : error?.message ?? 'Gagal masuk ke akun.';
      set({ loading: false, error: friendly });
      return { ok: false, error: friendly };
    }

    const profile = await resolveProfile(data.user);
    if (!profile) {
      await supabase.auth.signOut();
      const msg = 'Akun ini belum memiliki role Pedagang, Kurir, atau Admin.';
      set({ loading: false, error: msg, user: null, profile: null, role: null });
      return { ok: false, error: msg };
    }

    set({
      loading: false,
      error: null,
      user: data.user,
      profile,
      role: profile.role,
    });
    return { ok: true, role: profile.role };
  },

  signOut: async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    set({ user: null, profile: null, role: null, error: null });
  },

  clearError: () => set({ error: null }),
}));
