import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'userSession';

export async function saveSession(session: any) {
  try {
    await SecureStore.setItemAsync(TOKEN_KEY, JSON.stringify(session));
    console.log('[sessionStore] Session saved:', session);
  } catch (e) {
    console.error('[sessionStore] Failed to save session:', e);
  }
}

export async function getSession() {
  try {
    const sessionStr = await SecureStore.getItemAsync(TOKEN_KEY);
    const session = sessionStr ? JSON.parse(sessionStr) : null;
    console.log('[sessionStore] Session loaded:', session);
    return session;
  } catch (e) {
    console.error('[sessionStore] Failed to get session:', e);
    return null;
  }
}

export async function clearSession() {
  try {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    console.log('[sessionStore] Session cleared');
  } catch (e) {
    console.error('[sessionStore] Failed to clear session:', e);
  }
}
