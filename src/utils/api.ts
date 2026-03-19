import { supabase, Profile, Item, VerificationQuestion, Claim, Chat, Message } from './client';
import * as FileSystem from 'expo-file-system/legacy';

// Auth functions
export async function signUp(email: string, password: string, pseudonym: string, studentId: string) {
  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          pseudonym,
          student_id: studentId,
        },
      },
    });

    if (error) {
      if (error.message.includes('already registered')) {
        throw new Error('This email is already registered. Please login instead.');
      }
      if (error.message.includes('password')) {
        throw new Error('Password must be at least 6 characters long.');
      }
      throw new Error(error.message || 'Failed to create account. Please try again.');
    }

    if (!data.user) {
      throw new Error('Failed to create account. Please try again.');
    }

    // Create profile
    const { error: profileError } = await supabase
      .from('profiles')
      .insert({
        id: data.user.id,
        email,
        pseudonym,
        student_id: studentId,
        verification_status: 'Verified',
      });

    if (profileError) {
      console.error('Profile creation error:', profileError);
      throw new Error('Account created but profile setup failed. Please contact support.');
    }

    return { user: data.user };
  } catch (error: any) {
    console.error('Sign up error:', error);
    throw error;
  }
}

export async function signIn(email: string, password: string) {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      if (error.message.includes('Invalid login credentials')) {
        throw new Error('Incorrect email or password. Please try again.');
      }
      if (error.message.includes('Email not confirmed')) {
        throw new Error('Please verify your email address before logging in.');
      }
      throw new Error(error.message || 'Login failed. Please try again.');
    }

    if (!data.user) {
      throw new Error('Login failed. Please try again.');
    }

    return { user: data.user };
  } catch (error: any) {
    console.error('Sign in error:', error);
    throw error;
  }
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getCurrentUser() {
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}

export async function getSession() {
  const { data: { session } } = await supabase.auth.getSession();
  return session;
}

// Profile functions
export async function getProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) throw error;
  return data;
}

export async function updateProfile(userId: string, updates: Partial<Profile>) {
  const { error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId);

  if (error) throw error;
}

export async function uploadIdDocument(userId: string, file: File): Promise<string> {
  const fileExt = file.name.split('.').pop();
  const fileName = `${userId}-${Date.now()}.${fileExt}`;
  const filePath = `id-uploads/${fileName}`;

  const { error: uploadError } = await supabase.storage
    .from('campus-connect-uploads')
    .upload(filePath, file);

  if (uploadError) throw uploadError;

  const { data: { publicUrl } } = supabase.storage
    .from('campus-connect-uploads')
    .getPublicUrl(filePath);

  return publicUrl;
}

// Item functions
export async function getItems(): Promise<Item[]> {
  const { data, error } = await supabase
    .from('items')
    .select(`
      *,
      profile:profiles(*)
    `)
    .neq('status', 'Resolved')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function getItemById(itemId: string): Promise<Item | null> {
  const { data, error } = await supabase
    .from('items')
    .select(`
      *,
      profile:profiles(*)
    `)
    .eq('id', itemId)
    .single();

  if (error) throw error;
  return data;
}

export async function createItem(item: {
  title: string;
  description: string;
  category: string;
  location: string;
  date_lost_found: string;
  type: 'lost' | 'found';
  image_url?: string;
}) {
  const user = await getCurrentUser();
  if (!user) throw new Error('User not authenticated');

  const { data, error } = await supabase
    .from('items')
    .insert({
      ...item,
      posted_by: user.id,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateItem(itemId: string, updates: Partial<Item>) {
  const { error } = await supabase
    .from('items')
    .update(updates)
    .eq('id', itemId);

  if (error) throw error;
}

export async function getUserItems(userId: string): Promise<Item[]> {
  const { data, error } = await supabase
    .from('items')
    .select('*')
    .eq('posted_by', userId)
    .neq('status', 'Resolved')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function uploadItemImage(uri: string): Promise<string> {
  try {
    console.log('Starting image upload for URI:', uri);
    
    // Create a unique filename
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.jpg`;
    const filePath = `item-images/${fileName}`;

    // For React Native, use FormData with the file URI
    const formData = new FormData();
    formData.append('file', {
      uri: uri,
      name: fileName,
      type: 'image/jpeg',
    } as any);

    console.log('FormData created for file:', fileName);

    // Upload to Supabase Storage using FormData
    const { data, error: uploadError } = await supabase.storage
      .from('campus-connect-uploads')
      .upload(filePath, formData, {
        contentType: 'image/jpeg',
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadError) {
      console.error('Upload error:', uploadError);
      throw uploadError;
    }

    console.log('Upload successful:', data);

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('campus-connect-uploads')
      .getPublicUrl(filePath);

    console.log('Image uploaded successfully:', publicUrl);
    return publicUrl;
  } catch (error) {
    console.error('Error uploading image:', error);
    throw error;
  }
}

// Verification questions
export async function createVerificationQuestions(
  itemId: string,
  questions: { question: string; answer: string }[]
) {
  const questionsData = questions.map(q => ({
    item_id: itemId,
    question: q.question,
    answer: q.answer.toLowerCase().trim(),
  }));

  const { error } = await supabase
    .from('verification_questions')
    .insert(questionsData);

  if (error) throw error;
}

export async function getVerificationQuestions(itemId: string): Promise<VerificationQuestion[]> {
  const { data, error } = await supabase
    .from('verification_questions')
    .select('*')
    .eq('item_id', itemId);

  if (error) throw error;
  return data || [];
}

// Claims
export async function createClaim(claim: {
  item_id: string;
  answers: Record<string, string>;
  supporting_photo_url?: string;
  additional_info?: string;
}) {
  const user = await getCurrentUser();
  if (!user) throw new Error('User not authenticated');

  const { data, error } = await supabase
    .from('claims')
    .insert({
      ...claim,
      claimant_id: user.id,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getClaims(itemId: string): Promise<Claim[]> {
  const { data, error } = await supabase
    .from('claims')
    .select(`
      *,
      profile:profiles(*),
      item:items(*)
    `)
    .eq('item_id', itemId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function getUserClaims(userId: string): Promise<Claim[]> {
  // Add timestamp to prevent caching
  const timestamp = Date.now();
  const { data, error } = await supabase
    .from('claims')
    .select(`
      *,
      item:items(*)
    `)
    .eq('claimant_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  console.log(`getUserClaims fetched at ${timestamp}:`, data?.length, 'claims');
  return data || [];
}

export async function confirmHandover(
  claimId: string,
  isOwner: boolean
) {
  console.log('=== CONFIRM HANDOVER START ===');
  console.log('Claim ID:', claimId);
  console.log('Is Owner:', isOwner);

  // Get the claim first to check current confirmation states
  const { data: claim, error: getClaimError } = await supabase
    .from('claims')
    .select('owner_confirmed, claimant_confirmed, item_id, status')
    .eq('id', claimId)
    .single();

  if (getClaimError) {
    console.error('Error fetching claim:', getClaimError);
    throw getClaimError;
  }

  console.log('Current claim state:', {
    owner_confirmed: claim.owner_confirmed,
    claimant_confirmed: claim.claimant_confirmed,
    status: claim.status,
    item_id: claim.item_id
  });

  // Check if OTHER party has already confirmed (before we update)
  const otherPartyAlreadyConfirmed = isOwner 
    ? claim.claimant_confirmed  // if owner is confirming, check if claimant confirmed
    : claim.owner_confirmed;    // if claimant is confirming, check if owner confirmed

  console.log('Other party already confirmed:', otherPartyAlreadyConfirmed);

  // Update the appropriate confirmation field with timestamp
  const updateData = isOwner 
    ? { owner_confirmed: true, owner_confirmed_at: new Date().toISOString() }
    : { claimant_confirmed: true, claimant_confirmed_at: new Date().toISOString() };

  console.log('Updating claim with:', updateData);

  const { data: confirmData, error: updateError } = await supabase
    .from('claims')
    .update(updateData)
    .eq('id', claimId)
    .select();

  if (updateError) {
    console.error('Error updating claim confirmation:', updateError);
    throw updateError;
  }

  if (!confirmData || confirmData.length === 0) {
    console.error('⚠️ UPDATE RETURNED NO ROWS - RLS policy may be blocking this update!');
    throw new Error('Failed to update claim confirmation. Permission denied or claim not found.');
  }

  console.log('Claim confirmation updated successfully:', confirmData[0]);

  // If the other party had already confirmed, both parties have now confirmed
  // So we should approve the claim and resolve the item
  if (otherPartyAlreadyConfirmed) {
    console.log('Both parties confirmed! Approving claim and resolving item...');
    
    // Update claim status to Approved
    const { data: approveData, error: statusError } = await supabase
      .from('claims')
      .update({ status: 'Approved' })
      .eq('id', claimId)
      .select();

    if (statusError) {
      console.error('Error approving claim:', statusError);
      throw statusError;
    }

    if (!approveData || approveData.length === 0) {
      console.error('⚠️ APPROVE UPDATE RETURNED NO ROWS - RLS policy may be blocking!');
      throw new Error('Failed to approve claim. Permission denied.');
    }

    console.log('Claim approved successfully:', approveData[0].status);

    // Mark item as resolved
    const { data: itemData, error: itemError } = await supabase
      .from('items')
      .update({ status: 'Resolved' })
      .eq('id', claim.item_id)
      .select();

    if (itemError) {
      console.error('Error resolving item:', itemError);
      throw itemError;
    }

    if (!itemData || itemData.length === 0) {
      console.error('⚠️ ITEM UPDATE RETURNED NO ROWS - RLS policy may be blocking!');
      throw new Error('Failed to resolve item. Permission denied.');
    }

    console.log('Item resolved successfully:', itemData[0].status);
    console.log('=== TRANSACTION COMPLETE ===');
    
    // Fetch and return the fresh claim data with item details
    const { data: updatedClaim, error: fetchError } = await supabase
      .from('claims')
      .select('*, item:items(*)')
      .eq('id', claimId)
      .single();
    
    if (fetchError) {
      console.error('Error fetching updated claim:', fetchError);
    } else {
      console.log('Fetched updated claim, status:', updatedClaim?.status, 'claimant_confirmed:', updatedClaim?.claimant_confirmed);
    }
    
    return { isComplete: true, claim: updatedClaim };
  } else {
    console.log('Waiting for other party to confirm');
    console.log('=== HANDOVER PARTIALLY CONFIRMED ===');
    return { isComplete: false };
  }
}

export async function rejectClaim(claimId: string) {
  const { error } = await supabase
    .from('claims')
    .update({ status: 'Rejected' })
    .eq('id', claimId);

  if (error) throw error;
}

// Legacy function - keeping for backwards compatibility but deprecated
export async function updateClaimStatus(
  claimId: string,
  status: 'Approved' | 'Rejected'
) {
  if (status === 'Rejected') {
    return rejectClaim(claimId);
  }
  
  // For approval, should use confirmHandover instead
  const { error: claimError } = await supabase
    .from('claims')
    .update({ status })
    .eq('id', claimId);

  if (claimError) throw claimError;

  if (status === 'Approved') {
    const { data: claim, error: getClaimError } = await supabase
      .from('claims')
      .select('item_id')
      .eq('id', claimId)
      .single();

    if (getClaimError) throw getClaimError;

    const { error: itemError } = await supabase
      .from('items')
      .update({ status: 'Resolved' })
      .eq('id', claim.item_id);

    if (itemError) throw itemError;
  }
}

// Chats
export async function createChat(itemId: string, otherUserId: string): Promise<Chat> {
  const user = await getCurrentUser();
  if (!user) throw new Error('User not authenticated');

  // Chat expires after 24 hours
  const expiresAt = new Date();
  expiresAt.setHours(expiresAt.getHours() + 24);

  const { data, error } = await supabase
    .from('chats')
    .insert({
      item_id: itemId,
      user1_id: user.id,
      user2_id: otherUserId,
      expires_at: expiresAt.toISOString(),
    })
    .select(`
      *,
      item:items(*),
      user1:profiles!chats_user1_id_fkey(*),
      user2:profiles!chats_user2_id_fkey(*)
    `)
    .single();

  if (error) {
    // Chat might already exist, try to fetch it
    const { data: existingChat, error: fetchError } = await supabase
      .from('chats')
      .select(`
        *,
        item:items(*),
        user1:profiles!chats_user1_id_fkey(*),
        user2:profiles!chats_user2_id_fkey(*)
      `)
      .eq('item_id', itemId)
      .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
      .or(`user1_id.eq.${otherUserId},user2_id.eq.${otherUserId}`)
      .single();

    if (fetchError) {
      console.error('Error fetching existing chat:', fetchError);
      throw fetchError;
    }
    return existingChat;
  }

  return data;
}

export async function getUserChats(userId: string): Promise<Chat[]> {
  const { data, error } = await supabase
    .from('chats')
    .select(`
      *,
      item:items(*),
      user1:profiles!chats_user1_id_fkey(*),
      user2:profiles!chats_user2_id_fkey(*)
    `)
    .or(`user1_id.eq.${userId},user2_id.eq.${userId}`)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error loading user chats:', error);
    throw error;
  }
  return data || [];
}

// Messages
export async function sendMessage(chatId: string, content: string) {
  const user = await getCurrentUser();
  if (!user) throw new Error('User not authenticated');

  const { data, error } = await supabase
    .from('messages')
    .insert({
      chat_id: chatId,
      sender_id: user.id,
      content,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getMessages(chatId: string): Promise<Message[]> {
  const { data, error } = await supabase
    .from('messages')
    .select(`
      *,
      profile:profiles(*)
    `)
    .eq('chat_id', chatId)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return data || [];
}

// Real-time subscriptions
export function subscribeToMessages(chatId: string, callback: (message: Message) => void) {
  return supabase
    .channel(`messages:${chatId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `chat_id=eq.${chatId}`,
      },
      async (payload) => {
        // Fetch the complete message with profile
        const { data } = await supabase
          .from('messages')
          .select(`
            *,
            profile:profiles(*)
          `)
          .eq('id', payload.new.id)
          .single();

        if (data) callback(data);
      }
    )
    .subscribe();
}

export function subscribeToItems(callback: (item: Item) => void) {
  return supabase
    .channel('items')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'items',
      },
      async (payload) => {
        if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
          const { data } = await supabase
            .from('items')
            .select(`
              *,
              profile:profiles(*)
            `)
            .eq('id', payload.new.id)
            .single();

          if (data) callback(data);
        }
      }
    )
    .subscribe();
}