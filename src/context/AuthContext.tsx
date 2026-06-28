import type { Session, User } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Profile } from '../types';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  isAdmin: boolean;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, fullName: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function isAdminEmail(email?: string | null) {
  const adminEmails = String(import.meta.env.VITE_ADMIN_EMAILS ?? '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

  return Boolean(email && adminEmails.includes(email.toLowerCase()));
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = async (userId: string, authUser?: User) => {
    const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
    if (error) {
      console.error('Could not load profile. Check Supabase RLS policies for public.profiles.', error);
      setProfile(null);
      return;
    }

    if (data) {
      const admin = Boolean(data.is_admin) || isAdminEmail(data.email ?? authUser?.email);
      setProfile({
        ...data,
        full_name: data.full_name ?? data.name ?? '',
        name: data.name ?? data.full_name ?? '',
        is_admin: admin,
      });
      return;
    }

    if (!authUser?.email) {
      setProfile(null);
      return;
    }

    const fallbackName = authUser.user_metadata?.full_name ?? authUser.user_metadata?.name ?? authUser.email.split('@')[0];
    const avatarUrl = authUser.user_metadata?.avatar_url ?? authUser.user_metadata?.picture ?? null;
    const profilePayload = {
      id: userId,
      name: fallbackName,
      full_name: fallbackName,
      email: authUser.email,
    };
    const richProfilePayload = {
      ...profilePayload,
      avatar_url: avatarUrl,
    };

    const { data: created, error: createError } = await supabase
      .from('profiles')
      .upsert(richProfilePayload, { onConflict: 'id' })
      .select('*')
      .single();

    if (createError) {
      const canRetryWithoutAvatar =
        createError.code === 'PGRST204' ||
        createError.message.includes('avatar_url') ||
        createError.message.includes('schema cache');

      if (canRetryWithoutAvatar) {
        const { data: fallbackCreated, error: fallbackCreateError } = await supabase
          .from('profiles')
          .upsert(profilePayload, { onConflict: 'id' })
          .select('*')
          .single();

        if (!fallbackCreateError && fallbackCreated) {
          const admin = Boolean(fallbackCreated.is_admin) || isAdminEmail(fallbackCreated.email ?? authUser.email);
          setProfile({
            ...fallbackCreated,
            full_name: fallbackCreated.full_name ?? fallbackCreated.name ?? '',
            name: fallbackCreated.name ?? fallbackCreated.full_name ?? '',
            avatar_url: null,
            is_admin: admin,
          });
          return;
        }
      }

      console.error('Could not create profile. Check Supabase insert policy for public.profiles.', createError);
      setProfile({
        id: userId,
        name: fallbackName,
        full_name: fallbackName,
        email: authUser.email,
        avatar_url: avatarUrl,
        is_admin: isAdminEmail(authUser.email),
        created_at: new Date().toISOString(),
      });
      return;
    }
    const admin = Boolean(created.is_admin) || isAdminEmail(created.email ?? authUser.email);
    setProfile({
      ...created,
      full_name: created.full_name ?? created.name ?? '',
      name: created.name ?? created.full_name ?? '',
      is_admin: admin,
    });
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (data.session?.user) {
        loadProfile(data.session.user.id, data.session.user).finally(() => setLoading(false));
      } else {
        setLoading(false);
      }
    }).catch((error) => {
      console.error('Could not restore Supabase session.', error);
      setLoading(false);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession?.user) {
        loadProfile(nextSession.user.id, nextSession.user).catch(console.error);
      } else {
        setProfile(null);
      }
    });

    return () => subscription.subscription.unsubscribe();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      isAdmin: Boolean(profile?.is_admin) || isAdminEmail(session?.user?.email),
      loading,
      signIn: async (email, password) => {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      },
      signUp: async (email, password, fullName) => {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName } },
        });
        if (error) throw error;
      },
      signInWithGoogle: async () => {
        const { error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo: window.location.origin },
        });
        if (error) throw error;
      },
      signOut: async () => {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
      },
      refreshProfile: async () => {
        if (session?.user) await loadProfile(session.user.id, session.user);
      },
    }),
    [loading, profile, session],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
