import React, { createContext, useContext, useEffect, useState } from 'react';
import { saveSession, getSession as getStoredSession, clearSession } from '../utils/sessionStore';
import { supabase } from '../utils/client';
import { Session, User } from '@supabase/supabase-js';
import { Profile, getUserProfile } from '../utils/auth';

interface AuthContextType {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  session: null,
  user: null,
  profile: null,
  loading: true,
  signOut: async () => {},
  refreshProfile: async () => {},
});

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = async (userId: string) => {
    try {
      const { profile: userProfile, error } = await getUserProfile(userId);
      if (error) {
        // Only log error if it's not a "no profile found" error
        if (error.code !== 'PGRST116') {
          console.error('Error loading profile:', error);
        }
        // User doesn't have a profile yet (still in registration process)
        return;
      }
      setProfile(userProfile);
    } catch (error) {
      console.error('Failed to load profile:', error);
    }
  };

  const refreshProfile = async () => {
    if (user?.id) {
      await loadProfile(user.id);
    }
  };

  useEffect(() => {
    // Try to load session from SecureStore first
    (async () => {
      const storedSession = await getStoredSession();
      if (storedSession) {
        setSession(storedSession);
        setUser(storedSession.user ?? null);
        if (storedSession.user) {
          await loadProfile(storedSession.user.id);
        }
        setLoading(false);
      } else {
        // Fallback to Supabase session (in case SecureStore is empty)
        supabase.auth.getSession().then(({ data: { session } }) => {
          setSession(session);
          setUser(session?.user ?? null);
          if (session?.user) {
            loadProfile(session.user.id).finally(() => setLoading(false));
          } else {
            setLoading(false);
          }
        });
      }
    })();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session) {
        saveSession(session);
      } else {
        clearSession();
      }
      if (session?.user) {
        loadProfile(session.user.id);
      } else {
        setProfile(null);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    try {
      console.log('AuthContext: Signing out...');
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error('Supabase signOut error:', error);
        throw error;
      }
      await clearSession();
      console.log('AuthContext: Session cleared');
      setSession(null);
      setUser(null);
      setProfile(null);
    } catch (error) {
      console.error('Error signing out:', error);
      throw error;
    }
  };

  const value = {
    session,
    user,
    profile,
    loading,
    signOut,
    refreshProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
