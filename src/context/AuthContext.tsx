import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { User as SupabaseUser } from '@supabase/supabase-js';
import { CURRENT_USER } from '@/data/users';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { User, UserRole } from '@/types';

const STORAGE_KEY = 'md.session.v1';

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  city: string;
  interests: string[];
  notifyByEmail: boolean;
}

/** 'pending-confirmation': kayıt alındı ancak e-posta doğrulaması bekleniyor. */
export type RegisterResult = 'authenticated' | 'pending-confirmation';

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isGuest: boolean;
  isAdmin: boolean;
  login: (email: string, password?: string) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<RegisterResult>;
  continueAsGuest: () => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

interface ProfileRow {
  id: string;
  name: string | null;
  email: string | null;
  role: UserRole | null;
  city: string | null;
  points: number | null;
  review_count: number | null;
  suggestion_count: number | null;
  joined_at: string | null;
}

function readSession(): User | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

function profileToUser(row: ProfileRow, authUser: SupabaseUser): User {
  return {
    id: row.id,
    name: row.name || authUser.email?.split('@')[0] || 'Kullanıcı',
    email: row.email ?? authUser.email ?? '',
    role: (row.role ?? 'member') as UserRole,
    city: row.city ?? '',
    points: row.points ?? 0,
    reviewCount: row.review_count ?? 0,
    suggestionCount: row.suggestion_count ?? 0,
    joinedAt: row.joined_at ?? new Date().toISOString(),
  };
}

function metaToUser(authUser: SupabaseUser): User {
  const meta = (authUser.user_metadata ?? {}) as Record<string, unknown>;
  return {
    id: authUser.id,
    name: (meta.name as string) || authUser.email?.split('@')[0] || 'Kullanıcı',
    email: authUser.email ?? '',
    role: 'member',
    city: (meta.city as string) ?? '',
    points: 0,
    reviewCount: 0,
    suggestionCount: 0,
    joinedAt: authUser.created_at ?? new Date().toISOString(),
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => (isSupabaseConfigured ? null : readSession()));

  // Demo modu: oturumu cihazda sakla.
  useEffect(() => {
    if (isSupabaseConfigured) return;
    if (user) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  }, [user]);

  // Supabase modu: oturumu ve profili takip et.
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    const client = supabase;
    let active = true;

    const apply = async (authUser: SupabaseUser) => {
      const { data } = await client.from('profiles').select('*').eq('id', authUser.id).maybeSingle();
      if (!active) return;
      setUser(data ? profileToUser(data as ProfileRow, authUser) : metaToUser(authUser));
    };

    client.auth.getSession().then(({ data }) => {
      if (!active) return;
      if (data.session) void apply(data.session.user);
      else setUser(null);
    });

    const { data: sub } = client.auth.onAuthStateChange((_event, session) => {
      if (session) void apply(session.user);
      else setUser(null);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const login = useCallback(async (email: string, password?: string): Promise<User> => {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: password ?? '',
      });
      if (error) throw new Error(error.message);
      if (!data.user) throw new Error('Giriş yapılamadı.');
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .maybeSingle();
      const nextUser = profile ? profileToUser(profile as ProfileRow, data.user) : metaToUser(data.user);
      setUser(nextUser);
      return nextUser;
    }

    await new Promise((resolve) => setTimeout(resolve, 600));
    // Demo modu: 'admin' ile başlayan e-posta adresleri yönetici olarak giriş yapar.
    const nextUser: User = {
      ...CURRENT_USER,
      email: email.trim() || CURRENT_USER.email,
      role: email.trim().toLocaleLowerCase('tr-TR').startsWith('admin') ? 'admin' : CURRENT_USER.role,
    };
    setUser(nextUser);
    return nextUser;
  }, []);

  const register = useCallback(async (payload: RegisterPayload): Promise<RegisterResult> => {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email: payload.email.trim(),
        password: payload.password,
        options: {
          data: {
            name: payload.name.trim(),
            city: payload.city,
            interests: payload.interests,
            notify_by_email: payload.notifyByEmail,
          },
        },
      });
      if (error) throw new Error(error.message);

      if (data.session && data.user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', data.user.id)
          .maybeSingle();
        setUser(profile ? profileToUser(profile as ProfileRow, data.user) : metaToUser(data.user));
        return 'authenticated';
      }
      return 'pending-confirmation';
    }

    await new Promise((resolve) => setTimeout(resolve, 700));
    setUser({
      ...CURRENT_USER,
      name: payload.name.trim() || CURRENT_USER.name,
      email: payload.email.trim() || CURRENT_USER.email,
      city: payload.city || CURRENT_USER.city,
      role: 'member',
      points: 10,
      reviewCount: 0,
      suggestionCount: 0,
      joinedAt: new Date().toISOString(),
    });
    return 'authenticated';
  }, []);

  const continueAsGuest = useCallback(() => {
    if (isSupabaseConfigured && supabase) void supabase.auth.signOut();
    setUser(null);
  }, []);

  const logout = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isGuest: !user,
      isAdmin: user?.role === 'admin',
      login,
      register,
      continueAsGuest,
      logout,
    }),
    [user, login, register, continueAsGuest, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth, AuthProvider içinde kullanılmalıdır.');
  return context;
}
