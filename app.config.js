import 'dotenv/config';

export default {
  expo: {
    name: 'CampusConnect',
    slug: 'CampusConnect',
    version: '1.0.0',
    sdkVersion: '54.0.0',
    orientation: 'portrait',
    icon: './assets/icon.png',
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
      adaptiveIcon: {
        foregroundImage: './assets/adaptive-icon.png',
        backgroundColor: '#ffffff',
      },
      edgeToEdgeEnabled: true,
      predictiveBackGestureEnabled: false,
    },
    web: {
      favicon: './assets/favicon.png',
    },
    plugins: ['expo-secure-store'],
    extra: {
      supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://hvnhinpqvxhrazpdrsnu.supabase.co',
      supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh2bmhpbnBxdnhocmF6cGRyc251Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjczMjkzMjAsImV4cCI6MjA4MjkwNTMyMH0.rLgUTEs1LPhvib_G_TZh4XVb1f_M0SqeZ0HK5UswUCQ',
    },
  },
};
