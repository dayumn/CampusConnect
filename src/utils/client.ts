import { createClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

const supabaseUrl = Constants.expoConfig?.extra?.supabaseUrl || '';
const supabaseAnonKey = Constants.expoConfig?.extra?.supabaseAnonKey || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

export const isSupabaseConfigured = !!(supabaseUrl && supabaseAnonKey);

// Database types
export interface Profile {
  id: string;
  email: string;
  pseudonym: string;
  student_id: string | null;
  verification_status: 'Pending' | 'Verified' | 'Rejected';
  id_upload_url: string | null;
  created_at: string;
  updated_at: string;
  // Computed properties (not in database)
  system_handle?: string;
  full_name?: string;
  avatar_url?: string;
}

export interface Item {
  id: string;
  title: string;
  description: string;
  category: string;
  location: string;
  date_lost_found: string;
  type: 'lost' | 'found';
  status: 'Open' | 'Resolved';
  image_url: string | null;
  posted_by: string | null;
  created_at: string;
  updated_at: string;
  profile?: Profile;
}

export interface VerificationQuestion {
  id: string;
  item_id: string;
  question: string;
  answer: string;
  created_at: string;
}

export interface Claim {
  id: string;
  item_id: string;
  claimant_id: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  owner_confirmed: boolean;
  claimant_confirmed: boolean;
  owner_confirmed_at: string | null;
  claimant_confirmed_at: string | null;
  answers: Record<string, string> | null;
  supporting_photo_url: string | null;
  additional_info: string | null;
  created_at: string;
  updated_at: string;
  profile?: Profile;
  item?: Item;
}

export interface Chat {
  id: string;
  item_id: string;
  user1_id: string;
  user2_id: string;
  expires_at: string;
  created_at: string;
  item?: Item;
  user1?: Profile;
  user2?: Profile;
}

export interface Message {
  id: string;
  chat_id: string;
  sender_id: string;
  recipient_id?: string | null;
  content: string;
  is_read?: boolean;
  created_at: string;
  disappear_after?: number | null;
  is_system_message?: boolean;
  profile?: Profile;
}