import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  ScrollView,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { MaterialCommunityIcons } from '@expo/vector-icons';

type CreateAccountScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'CreateAccount'>;

export default function CreateAccountScreen() {
  const navigation = useNavigation<CreateAccountScreenNavigationProp>();

  return (
     <SafeAreaView style={{ flex: 1, backgroundColor: 'white'}} edges={['top', 'left', 'right']}>
          <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header with Back Button */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons name="arrow-left" size={24} color="#000000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Create new account</Text>
          <View style={styles.backButton} />
        </View>

        {/* Logo */}
        <View style={styles.logoContainer}>
          <Image
            source={require('../../assets/cc_icon.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>

        {/* Content */}
        <View style={styles.content}>
          <Text style={styles.description}>
            Begin with creating new free account. This helps you keep your learning way easier.
          </Text>

          {/* Continue with Email Button */}
          <TouchableOpacity
            style={styles.emailButton}
            onPress={() => navigation.navigate('RegistrationStep1')}
            activeOpacity={0.8}
          >
            <Text style={styles.emailButtonText}>Continue with email</Text>
          </TouchableOpacity>

          {/* Divider */}
          <Text style={styles.divider}>or</Text>

          {/* Social Login Buttons */}
          <View style={styles.socialButtons}>
            {/* Apple Button */}
            <TouchableOpacity
              style={styles.socialButton}
              onPress={() => {
                // TODO: Implement Apple Sign In
                alert('Apple Sign In - Coming Soon');
              }}
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons name="apple" size={20} color="#3A383F" />
              <Text style={styles.socialButtonText}>Continue with Apple</Text>
            </TouchableOpacity>

            {/* Facebook Button */}
            <TouchableOpacity
              style={styles.socialButton}
              onPress={() => {
                // TODO: Implement Facebook Sign In
                alert('Facebook Sign In - Coming Soon');
              }}
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons name="facebook" size={20} color="#4267B2" />
              <Text style={styles.socialButtonText}>Continue with Facebook</Text>
            </TouchableOpacity>

            {/* Google Button */}
            <TouchableOpacity
              style={styles.socialButton}
              onPress={() => {
                // TODO: Implement Google Sign In
                alert('Google Sign In - Coming Soon');
              }}
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons name="google" size={20} color="#DB4437" />
              <Text style={styles.socialButtonText}>Continue with Google</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Terms and Conditions Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          By using Campus Connect, you agree to the{' '}
          <Text style={styles.footerLink}>Terms</Text> and{' '}
          <Text style={styles.footerLink}>Privacy Policy</Text>.
        </Text>
      </View>
    </View>
     </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 80,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingTop: 24,
    paddingBottom: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000000',
    textAlign: 'center',
  },
  logoContainer: {
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 24,
  },
  logo: {
    width: 120,
    height: 120,
  },
  content: {
    paddingHorizontal: 24,
    gap: 24,
  },
  description: {
    fontSize: 16,
    fontWeight: '400',
    color: '#27252E',
    textAlign: 'center',
    lineHeight: 24,
  },
  emailButton: {
    backgroundColor: '#1e3a8a',
    paddingVertical: 18,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1e3a8a',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
    elevation: 8,
  },
  emailButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  divider: {
    fontSize: 16,
    fontWeight: '600',
    color: '#605D67',
    textAlign: 'center',
  },
  socialButtons: {
    gap: 12,
  },
  socialButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    paddingHorizontal: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#C7C5CC',
    backgroundColor: '#FFFFFF',
    gap: 8,
  },
  socialButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#3A383F',
  },
  footer: {
    position: 'absolute',
    bottom: 30,
    left: 0,
    right: 0,
    paddingVertical: 16,
    paddingHorizontal: 24,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    fontWeight: '400',
    color: '#605D67',
    textAlign: 'center',
    lineHeight: 22,
  },
  footerLink: {
    fontWeight: '600',
    color: '#605D67',
  },
});
