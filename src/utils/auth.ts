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
 * Check if pseudonym already exists
 */
export async function checkPseudonymExists(pseudonym: string): Promise<boolean> {
  const formattedPseudonym = pseudonym.startsWith('@') ? pseudonym : `@${pseudonym}`;
  
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id')
      .eq('pseudonym', formattedPseudonym)
      .maybeSingle();
    
    if (error) {
      console.error('Error checking pseudonym:', error);
      return false; // Return false on error to allow user to proceed (will be caught at signup)
    }
    
    // Return true if data exists (pseudonym is taken)
    return !!data;
  } catch (err) {
    console.error('Exception checking pseudonym:', err);
    return false;
  }
}

/**
 * Send verification code to email using Supabase OTP
 */
export async function sendVerificationCode(email: string): Promise<{ error: string | null }> {
  try {
    // Use Supabase's built-in OTP system
    const { error } = await supabase.auth.signInWithOtp({
      email: email,
    });

    if (error) {
      console.error('Email error:', error);
      return { error: 'Failed to send verification email' };
    }

    return { error: null };
  } catch (err: any) {
    console.error('Exception sending verification code:', err);
    return { error: err.message || 'Failed to send verification code' };
  }
}

/**
 * Verify email code using Supabase OTP
 */
export async function verifyEmailCode(email: string, code: string): Promise<{ verified: boolean; error: string | null }> {
  try {
    const { data, error } = await supabase.auth.verifyOtp({
      email: email,
      token: code,
      type: 'signup',
    });

    if (error) {
      console.error('Verification error:', error);
      return { verified: false, error: 'Invalid or expired code' };
    }

    // Keep the session active - user will continue registration
    return { verified: true, error: null };
  } catch (err: any) {
    console.error('Exception verifying code:', err);
    return { verified: false, error: err.message || 'Verification failed' };
  }
}

/**
 * Complete registration by creating profile (account already exists from OTP)
 */
export async function signUp(
  email: string,
  password: string,
  studentId: string,
  pseudonym: string,
  idDocumentUrl?: string
): Promise<AuthResponse> {
  try {
    // Check if pseudonym already exists
    const pseudonymExists = await checkPseudonymExists(pseudonym);
    if (pseudonymExists) {
      return {
        user: null,
        session: null,
        error: { 
          message: 'This pseudonym is already taken. Please choose a different one.',
          name: 'PseudonymError',
          status: 400
        } as AuthError
      };
    }

    // Sign in with the email and password (account already created during OTP)
    const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
      email: email,
      password: password,
    });

    if (signInError) {
      console.error('Sign in error:', signInError);
      return { user: null, session: null, error: signInError };
    }

    // Create profile if sign in was successful
    if (signInData.user) {
      try {
        // Wait a moment for the session to be fully established
        await new Promise(resolve => setTimeout(resolve, 500));
        
        await createProfile(signInData.user.id, email, studentId, pseudonym, idDocumentUrl);
        
        return { user: signInData.user, session: signInData.session, error: null };
      } catch (profileError: any) {
        console.error('Profile creation error:', profileError);
        
        // Return error with specific message
        const errorMessage = profileError.message?.includes('pseudonym') 
          ? 'This pseudonym is already taken. Please choose a different one.'
          : profileError.message?.includes('security policy')
          ? 'Account setup incomplete. Please run CLEAN_RLS_POLICIES.sql in your Supabase dashboard.'
          : 'Failed to create profile. Please try again.';
        
        return {
          user: null,
          session: null,
          error: {
            message: errorMessage,
            name: 'ProfileError',
            status: 400
          } as AuthError
        };
      }
    }

    return { user: signInData.user, session: signInData.session, error: null };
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
      
      // Provide user-friendly error messages
      if (insertError.code === '42501') {
        throw new Error('Profile creation blocked by security policy. Please run the SQL setup in SUPABASE_RLS_FIX.md');
      }
      
      if (insertError.code === '23505' && insertError.message.includes('pseudonym')) {
        throw new Error('This pseudonym is already taken. Please choose a different one.');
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
