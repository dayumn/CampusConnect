import React, { useEffect } from 'react';
import { Alert } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import * as Linking from 'expo-linking';
import { validateDeepLink } from '../utils/deepLinkValidator';

// Import screens
import WelcomeScreen from '../screens/WelcomeScreen';
import CreateAccountScreen from '../screens/CreateAccountScreen';
import LoginScreen from '../screens/LoginScreen';
import EmailVerifiedScreen from '../screens/EmailVerifiedScreen';
import RegistrationStep1Screen from '../screens/RegistrationStep1Screen';
import RegistrationStep1VerifyScreen from '../screens/RegistrationStep1VerifyScreen';
import RegistrationStep2Screen from '../screens/RegistrationStep2Screen';
import RegistrationStep3Screen from '../screens/RegistrationStep3Screen';
import RegistrationStep4Screen from '../screens/RegistrationStep4Screen';
import RegistrationScreen from '../screens/RegistrationScreen';
import HomeScreen from '../screens/HomeScreen';
import ProfileScreen from '../screens/ProfileScreen';
import ItemDetailScreen from '../screens/ItemDetailScreen';
import ClaimFlowScreen from '../screens/ClaimFlowScreen';
import CreateLostScreen from '../screens/CreateLostScreen';
import CreateFoundScreen from '../screens/CreateFoundScreen';
import MyActivityScreen from '../screens/MyActivityScreen';
import ViewClaimsScreen from '../screens/ViewClaimsScreen';
import ChatListScreen from '../screens/ChatListScreen';
import ChatScreen from '../screens/ChatScreen';

export type RootStackParamList = {
  Welcome: undefined;
  CreateAccount: undefined;
  Login: undefined;
  EmailVerified: undefined;
  RegistrationStep1: undefined;
  RegistrationStep1Verify: { email: string; password: string };
  RegistrationStep2: { email: string; password: string };
  RegistrationStep3: { email: string; password: string };
  RegistrationStep4: { email: string; password: string; studentId: string; pseudonym: string };
  Registration: undefined; // Keep old registration for backward compatibility
  Home: undefined;
  Profile: undefined;
  ItemDetail: { itemId: string };
  ClaimFlow: { itemId: string; itemType: 'lost' | 'found' };
  CreateLost: undefined;
  CreateFound: undefined;
  MyActivity: undefined;
  ViewClaims: { itemId: string };
  ChatList: undefined;
  Chat: { chatId: string; otherUser?: { pseudonym: string; id: string } };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const linking = {
  prefixes: ['campusconnect://', 'https://campusconnect.app'],
  config: {
    screens: {
      Welcome: 'welcome',
      Login: 'login',
      EmailVerified: 'auth/verify',
      Home: 'home',
      ItemDetail: 'item/:itemId',
    },
  },
  // Custom URL parser with validation
  getStateFromPath: (path: string, options: any) => {
    // Validate the deep link before processing
    const validation = validateDeepLink(`campusconnect://${path}`);
    
    if (!validation.isValid) {
      console.warn('[Navigation] Blocked invalid deep link:', validation.error);
      // Return null to reject the link - will stay on current screen
      return undefined;
    }

    // Use default parsing for valid links
    const { getStateFromPath: defaultGetState } = require('@react-navigation/native');
    return defaultGetState(path, options);
  },
};

export function AppNavigator() {
  // Listen for deep links and validate them
  useEffect(() => {
    const handleDeepLink = (event: { url: string }) => {
      const validation = validateDeepLink(event.url);
      
      if (!validation.isValid) {
        Alert.alert(
          'Invalid Link',
          'This link could not be opened. It may be malformed or unauthorized.',
          [{ text: 'OK' }]
        );
      }
    };

    // Listen for incoming links while app is open
    const subscription = Linking.addEventListener('url', handleDeepLink);

    return () => {
      subscription.remove();
    };
  }, []);

  return (
    <NavigationContainer linking={linking}>
      <Stack.Navigator
        initialRouteName="Welcome"
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
        }}
      >
        {/* Auth Stack */}
        <Stack.Screen 
          name="Welcome" 
          component={WelcomeScreen}
          options={{ animation: 'fade' }}
        />
        <Stack.Screen name="CreateAccount" component={CreateAccountScreen} />
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen 
          name="EmailVerified" 
          component={EmailVerifiedScreen}
          options={{ animation: 'fade' }}
        />
        <Stack.Screen 
          name="RegistrationStep1" 
          component={RegistrationStep1Screen}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen 
          name="RegistrationStep1Verify" 
          component={RegistrationStep1VerifyScreen}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen 
          name="RegistrationStep2" 
          component={RegistrationStep2Screen}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen 
          name="RegistrationStep3" 
          component={RegistrationStep3Screen}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen 
          name="RegistrationStep4" 
          component={RegistrationStep4Screen}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen name="Registration" component={RegistrationScreen} />
        
        {/* Main Stack */}
        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen name="Profile" component={ProfileScreen} />
        <Stack.Screen name="ItemDetail" component={ItemDetailScreen} />
        <Stack.Screen name="ClaimFlow" component={ClaimFlowScreen} />
        <Stack.Screen name="CreateLost" component={CreateLostScreen} />
        <Stack.Screen name="CreateFound" component={CreateFoundScreen} />
        <Stack.Screen name="MyActivity" component={MyActivityScreen} />
        <Stack.Screen name="ViewClaims" component={ViewClaimsScreen} />
        
        {/* Chat Stack */}
        <Stack.Screen 
          name="ChatList" 
          component={ChatListScreen}
          options={{ 
            headerShown: true,
            title: 'Messages',
            animation: 'slide_from_right'
          }}
        />
        <Stack.Screen 
          name="Chat" 
          component={ChatScreen}
          options={{ 
            headerShown: true,
            title: 'Chat',
            animation: 'slide_from_right'
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
