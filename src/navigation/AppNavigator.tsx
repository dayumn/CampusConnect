import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

// Import screens
import LoginScreen from '../screens/LoginScreen';
import RegistrationScreen from '../screens/RegistrationScreen';
import HomeScreen from '../screens/HomeScreen';
import ProfileScreen from '../screens/ProfileScreen';
import ItemDetailScreen from '../screens/ItemDetailScreen';
import ClaimFlowScreen from '../screens/ClaimFlowScreen';
import CreateLostScreen from '../screens/CreateLostScreen';
import CreateFoundScreen from '../screens/CreateFoundScreen';
import MyActivityScreen from '../screens/MyActivityScreen';
import ViewClaimsScreen from '../screens/ViewClaimsScreen';

export type RootStackParamList = {
  Login: undefined;
  Registration: undefined;
  Home: undefined;
  Profile: undefined;
  ItemDetail: { itemId: string };
  ClaimFlow: { itemId: string; itemType: 'lost' | 'found' };
  CreateLost: undefined;
  CreateFound: undefined;
  MyActivity: undefined;
  ViewClaims: { itemId: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Login"
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
        }}
      >
        {/* Auth Stack */}
        <Stack.Screen name="Login" component={LoginScreen} />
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
      </Stack.Navigator>
    </NavigationContainer>
  );
}
