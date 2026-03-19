import 'dotenv/config';

export default {
  expo: {
    name: 'Campus Connect',
    slug: 'CampusConnect',
    version: '1.0.0',
    sdkVersion: '54.0.0',
    orientation: 'portrait',
    icon: './assets/cc_icon.png',
    userInterfaceStyle: 'light',
    newArchEnabled: true,
    splash: {
      image: './assets/splash-icon.png',
      resizeMode: 'contain',
      backgroundColor: '#ffffff',
    },
    ios: {
      supportsTablet: true,
    },
    android: {
      package: 'com.enyad.campusconnect',
      adaptiveIcon: {
        foregroundImage: './assets/cc_icon.png',
        backgroundColor: '#ffffff',
      },
      edgeToEdgeEnabled: true,
      predictiveBackGestureEnabled: false,
    },
    web: {
      favicon: './assets/cc_icon.png',
    },
    plugins: ['expo-secure-store'],
    extra: {
      eas: {
        projectId: 'a098adc9-b8ca-4843-87d9-6b6ecb71d475',
      },
      // SECURITY: API keys must be provided via environment variables
      // Create a .env file with EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY
      supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
      supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
    },
  },
};
