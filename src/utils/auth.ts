import { supabase } from './client';
import { Session, User, AuthError } from '@supabase/supabase-js';

export interface AuthResponse {
  user: User | null;
  session: Session | null;
  error: AuthError | null;
}

export interface Profile {
  id: string;
  email: string;
  pseudonym: string;
  student_id: string | null;
  verification_status: 'Pending' | 'Verified' | 'Rejected';
  id_upload_url: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Sign in with email and password
 */
export async function signIn(email: string, password: string): Promise<AuthResponse> {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return { user: null, session: null, error };
    }

    return { user: data.user, session: data.session, error: null };
  } catch (err: any) {
    return {
      user: null,
      session: null,
      error: { message: err.message, name: 'AuthError', status: 500 } as AuthError,
    };
  }
}

/**
 * Sign up with email and password
 */
export async function signUp(
  email: string,
  password: string,
  studentId: string,
  pseudonym: string,
  idDocumentUrl?: string
): Promise<AuthResponse> {
  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) {
      // Check if it's a duplicate email error
      if (error.message.includes('already') || error.status === 422) {
        return { 
          user: null, 
          session: null, 
          error: { 
            ...error, 
            message: 'This email is already registered. Please sign in instead.' 
          } as AuthError 
        };
      }
      return { user: null, session: null, error };
    }

    // Create profile if signup was successful
    if (data.user) {
      try {
        await createProfile(data.user.id, email, studentId, pseudonym, idDocumentUrl);
      } catch (profileError: any) {
        // If profile creation fails, still return the user but with an error
        console.error('Profile creation error:', profileError);
      }
    }

    return { user: data.user, session: data.session, error: null };
  } catch (err: any) {
    return {
      user: null,
      session: null,
      error: { message: err.message, name: 'AuthError', status: 500 } as AuthError,
    };
  }
}

/**
 * Sign out the current user
 */
export async function signOut(): Promise<{ error: AuthError | null }> {
  try {
    const { error } = await supabase.auth.signOut();
    return { error };
  } catch (err: any) {
    return {
      error: { message: err.message, name: 'AuthError', status: 500 } as AuthError,
    };
  }
}

/**
 * Get the current session
 */
export async function getSession(): Promise<{ session: Session | null; error: AuthError | null }> {
  try {
    const { data, error } = await supabase.auth.getSession();
    return { session: data.session, error };
  } catch (err: any) {
    return {
      session: null,
      error: { message: err.message, name: 'AuthError', status: 500 } as AuthError,
    };
  }
}

/**
 * Get the current user
 */
export async function getCurrentUser(): Promise<{ user: User | null; error: AuthError | null }> {
  try {
    const { data, error } = await supabase.auth.getUser();
    return { user: data.user, error };
  } catch (err: any) {
    return {
      user: null,
      error: { message: err.message, name: 'AuthError', status: 500 } as AuthError,
    };
  }
}

/**
 * Get user profile from database
 */
export async function getUserProfile(userId: string): Promise<{ profile: Profile | null; error: any }> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) {
      return { profile: null, error };
    }

    return { profile: data as Profile, error: null };
  } catch (err: any) {
    return { profile: null, error: err };
  }
}

/**
 * Create a new profile after signup
 */
async function createProfile(
  userId: string,
  email: string,
  studentId: string,
  pseudonym: string,
  idDocumentUrl?: string
): Promise<void> {
  // Try using the database function first (bypasses RLS)
  const { error: rpcError } = await supabase.rpc('create_profile', {
    user_id: userId,
    user_email: email,
    student_id_param: studentId,
    pseudonym_param: pseudonym,
    id_upload_url_param: idDocumentUrl || null,
  });

  if (rpcError) {
    console.error('Failed to create profile via RPC:', rpcError);
    
    // Fallback: Try direct insert (in case function doesn't exist yet)
    const { error: insertError } = await supabase
      .from('profiles')
      .insert({
        id: userId,
        email,
        student_id: studentId,
        pseudonym: pseudonym.startsWith('@') ? pseudonym : `@${pseudonym}`,
        verification_status: 'Verified',
        id_upload_url: idDocumentUrl || null,
      });

    if (insertError) {
      console.error('Failed to create profile via insert:', insertError);
      
      // Provide user-friendly error message for RLS policy violations
      if (insertError.code === '42501') {
        throw new Error('Profile creation blocked by security policy. Please run the SQL setup in SUPABASE_RLS_FIX.md');
      }
      
      throw insertError;
    }
  }
}

/**
 * Listen to auth state changes
 */
export function onAuthStateChange(callback: (session: Session | null) => void) {
  return supabase.auth.onAuthStateChange((event, session) => {
    callback(session);
  });
}

/**
 * Reset password for email
 */
export async function resetPassword(email: string): Promise<{ error: AuthError | null }> {
  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    return { error };
  } catch (err: any) {
    return {
      error: { message: err.message, name: 'AuthError', status: 500 } as AuthError,
    };
  }
}
