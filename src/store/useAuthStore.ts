import { create } from 'zustand';
import type { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { LatLng } from '../types/domain';

export type StaffRole = 'pedagang' | 'kurir' | 'admin';
export type AccountRole = 'pembeli' | StaffRole;

export interface StaffProfile {
  id: string;
  email: string;
  nama: string;
  role: StaffRole;
  noHp: string;
}

export interface BuyerProfile {
  id: string;
  email: string;
  nama: string;
  noHp: string;
  alamat: string;
  lokasi?: LatLng;
  titikSerahId?: string;
}

interface AuthState {
  initialized: boolean;
  loading: boolean;
  user: User | null;
  profile: StaffProfile | null;
  buyerProfile: BuyerProfile | null;
  role: AccountRole | null;
  error: string | null;

  initAuth: () => () => void;
  signIn: (email: string, password: string) => Promise<{ ok: boolean; role?: AccountRole; error?: string }>;
  signUpBuyer: (params: {
    email: string;
    password: string;
    nama: string;
    noHp: string;
    alamat: string;
    lokasi?: LatLng;
  }) => Promise<{ ok: boolean; needsEmailConfirm?: boolean; error?: string }>;
  saveBuyerProfile: (patch: {
    nama: string;
    noHp: string;
    alamat: string;
    lokasi?: LatLng;
    titikSerahId?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
  clearError: () => void;
}

function isStaffRole(val: unknown): val is StaffRole {
  return val === 'pedagang' || val === 'kurir' || val === 'admin';
}

async function resolveAccount(
  user: User
): Promise<{ role: AccountRole; staff: StaffProfile | null; buyer: BuyerProfile | null }> {
  const appRole = user.app_metadata?.role;

  // 1. Check staff role first (pedagang / kurir / admin)
  if (isStaffRole(appRole)) {
    if (supabase) {
      const { data } = await supabase
        .from('profiles')
        .select('id, email, nama, role, no_hp')
        .eq('id', user.id)
        .maybeSingle();

      if (data && isStaffRole(data.role)) {
        return {
          role: appRole,
          staff: {
            id: data.id,
            email: data.email,
            nama: data.nama,
            role: appRole,
            noHp: data.no_hp ?? '',
          },
          buyer: null,
        };
      }
    }
    return {
      role: appRole,
      staff: {
        id: user.id,
        email: user.email ?? '',
        nama: (user.user_metadata?.nama as string | undefined) ?? user.email ?? 'Pengguna',
        role: appRole,
        noHp: '',
      },
      buyer: null,
    };
  }

  // 2. Otherwise treat as buyer ('pembeli') and load public.buyer_profiles
  if (supabase) {
    const { data } = await supabase
      .from('buyer_profiles')
      .select('id, email, nama, no_hp, alamat, lat, lng, titik_serah_id')
      .eq('id', user.id)
      .maybeSingle();

    if (data) {
      return {
        role: 'pembeli',
        staff: null,
        buyer: {
          id: data.id,
          email: data.email,
          nama: data.nama ?? '',
          noHp: data.no_hp ?? '',
          alamat: data.alamat ?? '',
          lokasi:
            data.lat !== null && data.lng !== null
              ? { lat: Number(data.lat), lng: Number(data.lng) }
              : undefined,
          titikSerahId: data.titik_serah_id ?? undefined,
        },
      };
    }
  }

  return {
    role: 'pembeli',
    staff: null,
    buyer: {
      id: user.id,
      email: user.email ?? '',
      nama: (user.user_metadata?.nama as string | undefined) ?? '',
      noHp: (user.user_metadata?.no_hp as string | undefined) ?? '',
      alamat: (user.user_metadata?.alamat as string | undefined) ?? '',
    },
  };
}

export const useAuthStore = create<AuthState>((set, get) => ({
  initialized: false,
  loading: false,
  user: null,
  profile: null,
  buyerProfile: null,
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
        set({ user: null, profile: null, buyerProfile: null, role: null, initialized: true });
        return;
      }
      const resolved = await resolveAccount(user);
      if (!active) return;
      set({
        user,
        role: resolved.role,
        profile: resolved.staff,
        buyerProfile: resolved.buyer,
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
          ? 'Email atau kata sandi salah. Periksa kembali akun Anda.'
          : error?.message ?? 'Gagal masuk ke akun.';
      set({ loading: false, error: friendly });
      return { ok: false, error: friendly };
    }

    const resolved = await resolveAccount(data.user);
    set({
      loading: false,
      error: null,
      user: data.user,
      role: resolved.role,
      profile: resolved.staff,
      buyerProfile: resolved.buyer,
    });
    return { ok: true, role: resolved.role };
  },

  signUpBuyer: async ({ email, password, nama, noHp, alamat, lokasi }) => {
    if (!supabase) {
      const msg = 'Konfigurasi Supabase belum tersedia.';
      set({ error: msg });
      return { ok: false, error: msg };
    }

    set({ loading: true, error: null });
    const cleanEmail = email.trim().toLowerCase();
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          nama: nama.trim(),
          no_hp: noHp.trim(),
          alamat: alamat.trim(),
        },
      },
    });

    if (error || !data.user) {
      const friendly = error?.message ?? 'Gagal mendaftarkan akun pembeli.';
      set({ loading: false, error: friendly });
      return { ok: false, error: friendly };
    }

    // If session is immediately available, upsert buyer_profiles right away
    if (data.session) {
      await supabase.from('buyer_profiles').upsert({
        id: data.user.id,
        email: cleanEmail,
        nama: nama.trim(),
        no_hp: noHp.trim(),
        alamat: alamat.trim(),
        lat: lokasi?.lat ?? -7.6664,
        lng: lokasi?.lng ?? 109.6535,
        updated_at: new Date().toISOString(),
      });

      const resolved = await resolveAccount(data.user);
      set({
        loading: false,
        error: null,
        user: data.user,
        role: resolved.role,
        profile: resolved.staff,
        buyerProfile: resolved.buyer,
      });
      return { ok: true, needsEmailConfirm: false };
    }

    set({ loading: false, error: null });
    return { ok: true, needsEmailConfirm: true };
  },

  saveBuyerProfile: async ({ nama, noHp, alamat, lokasi, titikSerahId }) => {
    const state = get();
    if (!supabase || !state.user) {
      return { ok: false, error: 'Silakan masuk ke akun pembeli terlebih dahulu.' };
    }

    set({ loading: true, error: null });
    const email = state.user.email ?? state.buyerProfile?.email ?? '';

    const { error } = await supabase.from('buyer_profiles').upsert({
      id: state.user.id,
      email,
      nama: nama.trim(),
      no_hp: noHp.trim(),
      alamat: alamat.trim(),
      lat: lokasi?.lat ?? null,
      lng: lokasi?.lng ?? null,
      titik_serah_id: titikSerahId ?? null,
      updated_at: new Date().toISOString(),
    });

    if (error) {
      set({ loading: false, error: error.message });
      return { ok: false, error: error.message };
    }

    set({
      loading: false,
      buyerProfile: {
        id: state.user.id,
        email,
        nama: nama.trim(),
        noHp: noHp.trim(),
        alamat: alamat.trim(),
        lokasi,
        titikSerahId,
      },
    });
    return { ok: true };
  },

  signOut: async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    set({ user: null, profile: null, buyerProfile: null, role: null, error: null });
  },

  clearError: () => set({ error: null }),
}));
