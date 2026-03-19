# CampusConnect Development Guide

## Project Overview

Campus Connect is a React Native mobile app (Expo) for a campus-wide lost & found platform. Students post lost or found items, claim items they recognize, and communicate via real-time chat.

**Tech Stack**: React Native + TypeScript + Expo + Supabase (PostgreSQL) + React Navigation + React Hook Form + Tailwind CSS (nativewind)

---

## Project Structure & Responsibilities

### 📂 `src/contexts/`
Global state management via React Context. 
- **`AuthContext.tsx`**: Manages user authentication, session persistence, and user profiles. Wraps the entire app; access via `useAuth()`.
- New contexts go here for cross-screen state (e.g., notifications, theme).

### 📂 `src/services/`
Business logic layer for API/database operations.
- **`chatService.ts`**: Handles all Supabase chat operations: creating chats/messages, fetching history, subscribing to realtime updates, filtering messages (prevents spam on chat creation), and scheduling message disappearance timers (messages auto-delete after 24h).
- Pattern: Services are **not** React hooks—they're utility modules. Call them from hooks or screens directly.
- Always wrap subscriptions to clean up listeners: `subscription?.unsubscribe()`.

### 📂 `src/hooks/`
Reusable business logic wrapped in React hooks.
- **`useChat.ts`**: Wraps `chatService` calls, manages chat state (loading, errors, messages), subscriptions, and adds unread message tracking.
- Pattern: Hooks call services and manage React state. Return an object with: `{ data, loading, error, functions }`.
- Always return cleanup functions to unsubscribe from realtime listeners.

### 📂 `src/screens/`
UI pages (one file per screen component).
- Follow naming: `{Feature}Screen.tsx` (e.g., `HomeScreen.tsx`, `ChatScreen.tsx`).
- **Auth flow**: `WelcomeScreen` → `LoginScreen` → `RegistrationStep1-4Screen` → `EmailVerifiedScreen`.
- **Main app**: `HomeScreen` (item list), `ItemDetailScreen` (claim/view), `ChatListScreen`, `ChatScreen`, `MyActivityScreen`, `ProfileScreen`.
- Pattern: Fetch data in `useEffect`, derive computed state (filtered items, form validation) from state/props.

### 📂 `src/navigation/`
React Navigation setup with deep linking.
- **`AppNavigator.tsx`**: Defines the navigation stack and auth-based routing (auth stack vs. main app stack).
- Screens receive navigation via `useNavigation<ScreenNameNavigationProp>()`.

### 📂 `src/utils/`
Helper functions and constants.
- **`client.ts`**: Supabase client initialization.
- **`auth.ts`**: Auth helper functions.
- **`api.ts`**: Top-level API wrappers (e.g., `getItems()`, `getUserClaims()`).
- **`sessionStore.ts`**: Local session persistence.
- **`chatEvents.ts`**: Event emitter for cross-component chat notifications.

### 📂 `src/components/`
Reusable UI components.
- Organized by category (e.g., `ui/`, `figma/`).
- Keep components small and focused.

### 📂 `src/supabase/`
Database migrations and schema.
- **`migrations/`**: SQL files that define the database schema.
- **`functions/`**: Supabase SQL functions/triggers.
- Key tables: `items`, `claims`, `chats`, `messages`, `users`.

---

## Key Patterns & Examples

### Fetching Data in Screens
```tsx
const [items, setItems] = useState<Item[]>([]);
const [loading, setLoading] = useState(true);

useEffect(() => {
  const loadItems = async () => {
    try {
      setLoading(true);
      const data = await getItems(); // from utils/api.ts
      setItems(data);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };
  loadItems();
}, []);
```

### Subscribing to Realtime Data (in Hooks)
Initialize subscriptions in a hook, not directly in screens:
```tsx
useEffect(() => {
  const subscription = chatService.subscribeToMessages(chatId, (messages) => {
    setMessages(messages); // filtered & processed
  });
  
  return () => subscription?.unsubscribe(); // cleanup on unmount
}, [chatId]);
```

### Showing/Hiding Data Based on Ownership
- **Lost items**: Show description & location to all users.
- **Found items**: Hide description & location unless the viewer owns the post or has claimed it.
- Example in `HomeScreen.renderItem()`: `{(item.type === 'lost' || isMyPost) && <Text>{item.description}</Text>}`.

### Filtering Chat Messages
Chat messages are filtered to prevent spam:
- Messages are only delivered to users in the chat room who didn't post the message.
- Check `chatService.subscribeToMessages()` for the filter logic.

### Message Disappearance Timers
- Messages are scheduled to disappear 24 hours after creation.
- Timer is set when message is fetched (`chatService.scheduleMessageDisappearance()`).
- Timer is stored in a `Map` keyed by message ID to avoid duplicates.

---

## TypeScript & Naming Conventions

- Use `interface` for shapes that describe user/item/chat data.
- Use `type` for unions or utility types.
- File-per-component: Each component gets its own file.
- Files are **not** indexed (no `index.tsx` barrels in `components/`—import directly from the file).
- Query strings in API endpoints: lowercase, underscore-separated (e.g., `is_verified`, `posted_by`).

---

## Styling

- Use **Tailwind CSS** via `nativewind` for React Native.
- Hard-coded colors are in `const colors = { ... }` or inline `backgroundColor: '#1e3a8a'`.
- Icons: `MaterialCommunityIcons` from `@expo/vector-icons`.
- Layout: Use `flexDirection: 'row'` / `'column'`, `flex` for proportional sizing, `gap` for spacing.

---

## Common Gotchas

### 1. Supabase Realtime Subscriptions
- **Always unsubscribe** in cleanup functions to prevent memory leaks.
- For chat updates, the filter in `chatService` prevents duplicate messages—check before adding locally.

### 2. Auth State & Loading
- `AuthContext` initializes on app startup. Check `loading` state before showing protected screens.
- Session is persisted locally; users don't lose login on app restart.

### 3. Chat Privacy
- Found items hide details until claimed. Update `renderItem()` logic in list screens when privacy rules change.
- Messages disappear after 24h—if you add features that depend on message history, account for this.

### 4. Navigation & Screen Refresh
- Screens re-fetch data when they gain focus (via `addListener('focus', ...)` in `useEffect`).
- This ensures fresh data after navigation back to a screen.

### 5. Animation Performance
- Use `useNativeDriver: true` for Animated values (improves FPS).
- Reset animation values when screens unmount to avoid leaks.

---

## Questions to Ask Yourself

- **Adding a new API endpoint?** Create a top-level function in `utils/api.ts` and use it from screens or hooks.
- **Adding realtime features?** Create a service method in `chatService.ts` (or new service), subscribe from a hook, and clean up.
- **Adding a new screen?** Follow the naming pattern, use `useAuth()` and `useNavigation()`, fetch data in `useEffect`.
- **Styling a component?** Use Tailwind or inline `StyleSheet` (avoid mixing); match the existing color palette.

