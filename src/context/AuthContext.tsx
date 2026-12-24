import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { User as SupabaseUser } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { siteOrigin } from '@/lib/seo';
import { deleteUserReviewPhotos } from '@/lib/storage';
import type { User, UserRole } from '@/types';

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
  /** Şifreyi doğrular, ardından hesabı ve bağlı verileri kalıcı olarak siler. */
  deleteAccount: (password: string) => Promise<void>;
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
  const [user, setUser] = useState<User | null>(null);
  const queryClient = useQueryClient();

  // Oturumu ve profili takip et.
  useEffect(() => {
    let active = true;

    const apply = async (authUser: SupabaseUser) => {
      const { data } = await supabase.from('profiles').select('*').eq('id', authUser.id).maybeSingle();
      if (!active) return;
      setUser(data ? profileToUser(data as ProfileRow, authUser) : metaToUser(authUser));
    };

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      if (data.session) void apply(data.session.user);
      else setUser(null);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) void apply(session.user);
      else setUser(null);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const login = useCallback(async (email: string, password?: string): Promise<User> => {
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
  }, []);

  const register = useCallback(async (payload: RegisterPayload): Promise<RegisterResult> => {
    // Doğrulama e-postasındaki linkin gerçek site adresine yönlenmesi için
    // mevcut origin'i Supabase'e bildiriyoruz. Boş bırakılırsa dashboard'daki
    // Site URL (geliştirme sırasında localhost) kullanılır.
    const { data, error } = await supabase.auth.signUp({
      email: payload.email.trim(),
      password: payload.password,
      options: {
        emailRedirectTo: `${siteOrigin()}/login`,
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
  }, []);

  const continueAsGuest = useCallback(() => {
    void supabase.auth.signOut();
    setUser(null);
  }, []);

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
    setUser(null);
  }, []);

  const deleteAccount = useCallback(
    async (password: string) => {
      const { data: sessionData } = await supabase.auth.getSession();
      const current = sessionData.session?.user;
      if (!current?.email) throw new Error('Hesabını silmek için giriş yapmalısın.');

      const { error: authError } = await supabase.auth.signInWithPassword({
        email: current.email,
        password,
      });
      if (authError) {
        throw new Error(
          authError.code === 'invalid_credentials'
            ? 'Şifre hatalı. Lütfen tekrar dene.'
            : 'Şifre doğrulanamadı. Lütfen biraz sonra tekrar dene.',
        );
      }

      // Fotoğraflar geri getirilemez; sunucu silmeye izin vermiyorsa onlara dokunma.
      const { error: checkError } = await supabase.rpc('delete_my_account', { p_check_only: true });
      if (checkError) throw new Error('Hesap şu anda silinemiyor. Lütfen biraz sonra tekrar dene.');

      // Önce fotoğraflar: hesap silindikten sonra yarım kalan silme yeniden denenemez.
      await deleteUserReviewPhotos(current.id);
      const { error } = await supabase.rpc('delete_my_account');
      if (error) throw new Error('Hesap silinemedi. Lütfen tekrar dene.');

      await supabase.auth.signOut({ scope: 'local' });
      setUser(null);
      queryClient.clear();
    },
    [queryClient],
  );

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
      deleteAccount,
    }),
    [user, login, register, continueAsGuest, logout, deleteAccount],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth, AuthProvider içinde kullanılmalıdır.');
  return context;
}
