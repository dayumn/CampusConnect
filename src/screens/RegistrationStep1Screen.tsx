import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import StepProgressHeader from '../components/StepProgressHeader';
import { supabase } from '../utils/client';

type RegistrationStep1NavigationProp = NativeStackNavigationProp<RootStackParamList, 'RegistrationStep1'>;

export default function RegistrationStep1Screen() {
  const navigation = useNavigation<RegistrationStep1NavigationProp>();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  
  // Refs to check actual input values (iOS autofill workaround)
  const passwordInputRef = useRef<TextInput>(null);
  const confirmPasswordInputRef = useRef<TextInput>(null);

  const validateEmail = (email: string): boolean => {
    if (!email) {
      setEmailError('Email is required');
      return false;
    }
    const emailRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(email)) {
      setEmailError('Please enter a valid email address');
      return false;
    }
    setEmailError('');
    return true;
  };

  const validatePassword = (): boolean => {
    // Clear previous errors
    setPasswordError('');
    
    if (!password) {
      setPasswordError('Password is required');
      return false;
    }
    if (password.length < 8) {
      setPasswordError('Password must be at least 8 characters');
      return false;
    }
    // Check for lowercase
    if (!/[a-z]/.test(password)) {
      setPasswordError('Password must contain at least one lowercase letter');
      return false;
    }
    // Check for uppercase
    if (!/[A-Z]/.test(password)) {
      setPasswordError('Password must contain at least one uppercase letter');
      return false;
    }
    // Check for number
    if (!/[0-9]/.test(password)) {
      setPasswordError('Password must contain at least one number');
      return false;
    }
    return true;
  };

  const validateConfirmPassword = (): boolean => {
    // Clear previous errors
    setPasswordError('');
    
    if (!confirmPassword) {
      setPasswordError('Please confirm your password');
      return false;
    }
    if (password !== confirmPassword) {
      setPasswordError('Passwords do not match');
      return false;
    }
    return true;
  };

  const handleNext = async () => {
    console.log('\n🚀 === handleNext called ===');
    console.log('Email:', email);
    console.log('Email length:', email?.length);
    console.log('Password:', password);
    console.log('Password length:', password?.length);
    console.log('Confirm password:', confirmPassword);
    console.log('Confirm password length:', confirmPassword?.length);
    console.log('allRequirementsMet:', allRequirementsMet);
    console.log('passwordTouched:', passwordTouched);

    // Step 1: Validate all fields are filled
    if (!email || !email.trim()) {
      console.log('❌ Email is empty');
      setEmailError('Email is required');
      return;
    }
    
    if (!password || !password.trim()) {
      console.log('❌ Password is empty');
      setPasswordError('Password is required');
      return;
    }
    
    if (!confirmPassword || !confirmPassword.trim()) {
      console.log('❌ Confirm password is empty');
      setPasswordError('Please confirm your password');
      return;
    }

    console.log('✓ All fields have content');

    // Step 2: Validate email format
    console.log('Validating email format...');
    const isEmailValid = validateEmail(email);
    console.log('Email valid?', isEmailValid);
    if (!isEmailValid) {
      console.log('❌ Email validation failed');
      return;
    }
    
    // Step 3: Validate password requirements
    console.log('Validating password requirements...');
    const isPasswordValid = validatePassword();
    console.log('Password valid?', isPasswordValid);
    if (!isPasswordValid) {
      console.log('❌ Password validation failed');
      return;
    }
    
    // Step 4: Validate passwords match
    console.log('Validating passwords match...');
    const isConfirmPasswordValid = validateConfirmPassword();
    console.log('Confirm password valid?', isConfirmPasswordValid);
    if (!isConfirmPasswordValid) {
      console.log('❌ Confirm password validation failed');
      return;
    }

    console.log('✓ All field validations passed');
    
    // Attempt signup - Supabase will handle validation
    console.log('📧 Attempting to send verification code...');
    setIsLoading(true);
    setEmailError('');
    setPasswordError('');

    try {
      // First check if a profile already exists with this email
      console.log('🔍 Step 1: Checking profiles table for existing email...');
      const { data: existingProfiles, error: profileError } = await supabase
        .from('profiles')
        .select('id, email')
        .eq('email', email.toLowerCase())
        .limit(1);

      console.log('Profile query result:', existingProfiles);
      console.log('Profile query error:', profileError);

      if (profileError && profileError.code !== 'PGRST116') {
        // PGRST116 means no rows found, which is fine
        console.log('⚠️ Profile check error:', profileError);
        setIsLoading(false);
        setEmailError('Unable to verify email availability. Please try again.');
        return;
      }

      if (existingProfiles && existingProfiles.length > 0) {
        console.log('❌ STOP! Profile already exists with this email:', existingProfiles[0]);
        setIsLoading(false);
        setEmailError('An account with this email already exists.');
        Alert.alert(
          'Account Already Exists',
          'An account with this email is already registered. Would you like to log in instead?',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Go to Login', onPress: () => navigation.navigate('Login') }
          ]
        );
        return;
      }

      console.log('✓ No existing profile found');

      // Step 2: Check auth.users by attempting signUp
      console.log('🔍 Step 2: Calling supabase.auth.signUp...');
      const { data, error } = await supabase.auth.signUp({
        email: email,
        password: password,
      });

      setIsLoading(false);

      if (error) {
        console.log('❌ Signup error:', error);
        console.log('Error message:', error.message);
        console.log('Error status:', error.status);
        
        // Handle existing account errors
        if (error.message.includes('already registered') || 
            error.message.includes('User already registered') ||
            error.message.includes('already been registered') ||
            error.message.toLowerCase().includes('user with this email') ||
            error.status === 422 ||
            error.message.includes('Email rate limit exceeded')) {
          
          setEmailError('An account with this email already exists.');
          Alert.alert(
            'Account Exists',
            'An account with this email already exists. Please sign in instead.',
            [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Go to Login', onPress: () => navigation.navigate('Login') }
            ]
          );
          return;
        }
        
        // Handle other errors
        const errorMessage = error.message || 'Failed to create account. Please try again.';
        if (errorMessage.toLowerCase().includes('password')) {
          setPasswordError(errorMessage);
        } else {
          setEmailError(errorMessage);
        }
        return;
      }

      console.log('✅ Signup API call successful');
      console.log('✅ No error, processing response...');
      console.log('Has user?', !!data.user);
      console.log('Has session?', !!data.session);

      // Check if email confirmation is required
      if (data.user && !data.session) {
        console.log('✅ Signup successful, user created without session');
        console.log('User ID:', data.user.id);
        console.log('User email:', data.user.email);
        console.log('Navigating to verification screen...');
        // Email confirmation required - navigate to verification
        navigation.navigate('RegistrationStep1Verify', { email, password });
      } else if (data.session) {
        console.log('✅ Signup successful with session (unexpected)');
        console.log('Session ID:', data.session.access_token.substring(0, 20) + '...');
        console.log('Signing out and navigating to verification...');
        // Already confirmed - should not happen in normal flow
        // Sign out and navigate to verification anyway
        await supabase.auth.signOut();
        navigation.navigate('RegistrationStep1Verify', { email, password });
      }
    } catch (err: any) {
      console.log('❌ Exception in handleNext:', err);
      console.log('Exception message:', err.message);
      console.log('Exception stack:', err.stack);
      setIsLoading(false);
      setEmailError(err.message || 'An error occurred. Please try again.');
    }
  };

  const handleEmailChange = (text: string) => {
    setEmail(text);
    if (emailError) setEmailError('');
  };

  const handlePasswordChange = (text: string) => {
    console.log('=== handlePasswordChange ==>');
    console.log('New text value:', text);
    console.log('Text length:', text?.length);
    console.log('Text trimmed length:', text?.trim()?.length);
    console.log('Previous password:', password);
    
    // Detect if iOS cleared the field (long password becomes empty)
    if (password.length > 15 && text.length === 0) {
      console.log('⚠️⚠️⚠️ iOS AUTOFILL CLEAR DETECTED! ⚠️⚠️⚠️');
      console.log('Previous password was autofilled, now empty - user clicked "Choose My Own"');
      // Also clear confirm password if it had the same autofilled value
      if (confirmPassword === password) {
        console.log('Clearing confirmPassword to match');
        setConfirmPassword('');
      }
    }
    
    setPassword(text);
    if (!passwordTouched) {
      console.log('Setting passwordTouched to true');
      setPasswordTouched(true);
    }
    if (passwordError) {
      console.log('Clearing password error');
      setPasswordError('');
    }
    console.log('<== handlePasswordChange ===\n');
  };

  const handlePasswordBlur = () => {
    // Validate on blur to catch iOS autofill clear issues
    console.log('Password blur, current value:', password, 'length:', password?.length);
    if (!password || password.trim() === '') {
      setPassword('');
      setPasswordTouched(false);
    }
  };

  const handlePasswordFocus = () => {
    // On focus, check if the value is actually empty despite state
    console.log('Password focus, current value:', password, 'length:', password?.length);
    if (password && password.trim() === '') {
      console.log('Detected whitespace-only password on focus, clearing...');
      setPassword('');
      setPasswordTouched(false);
    }
  };

  const handleConfirmPasswordChange = (text: string) => {
    console.log('=== handleConfirmPasswordChange ==>');
    console.log('New text value:', text);
    console.log('Text length:', text?.length);
    console.log('Password:', password);
    console.log('Match?', password === text);
    setConfirmPassword(text);
    if (passwordError) setPasswordError('');
    // Validate match if both fields have values
    if (password && text && password !== text) {
      console.log('Passwords do not match, setting error');
      setPasswordError('Passwords do not match');
    }
    console.log('<== handleConfirmPasswordChange ===\n');
  };

  const handleConfirmPasswordBlur = () => {
    // Validate on blur
    console.log('Confirm password blur, current value:', confirmPassword, 'length:', confirmPassword?.length);
    if (!confirmPassword || confirmPassword.trim() === '') {
      setConfirmPassword('');
    }
  };

  const handleConfirmPasswordFocus = () => {
    // On focus, validate state
    console.log('Confirm password focus, current value:', confirmPassword, 'length:', confirmPassword?.length);
    if (confirmPassword && confirmPassword.trim() === '') {
      console.log('Detected whitespace-only confirm password on focus, clearing...');
      setConfirmPassword('');
    }
  };

  // Helper function to check password requirements
  const getPasswordRequirements = () => {
    const hasContent = password && password.length > 0;
    return {
      minLength: hasContent && password.length >= 8,
      hasLowercase: hasContent && /[a-z]/.test(password),
      hasUppercase: hasContent && /[A-Z]/.test(password),
      hasNumber: hasContent && /[0-9]/.test(password),
    };
  };

  const requirements = getPasswordRequirements();
  const allRequirementsMet = password.length > 0 && requirements.minLength && requirements.hasLowercase && requirements.hasUppercase && requirements.hasNumber;

  // Monitor password state to detect iOS autofill issues
  useEffect(() => {
    console.log('=== useEffect [password] ==>');
    console.log('Current password state:', password);
    console.log('Password length:', password?.length);
    console.log('Password trimmed length:', password?.trim()?.length);
    // If password state exists but is invalid/empty, clear it
    if (password !== undefined && password !== null) {
      const trimmed = password.trim();
      console.log('Trimmed value:', trimmed);
      if (trimmed === '' && password !== '') {
        console.log('⚠️ Detected empty password with whitespace, clearing...');
        setPassword('');
        setPasswordTouched(false);
      }
    }
    console.log('<== useEffect [password] ===\n');
  }, [password]);

  useEffect(() => {
    console.log('=== useEffect [confirmPassword] ==>');
    console.log('Current confirmPassword state:', confirmPassword);
    console.log('Confirm password length:', confirmPassword?.length);
    // Same for confirm password
    if (confirmPassword !== undefined && confirmPassword !== null) {
      const trimmed = confirmPassword.trim();
      console.log('Trimmed value:', trimmed);
      if (trimmed === '' && confirmPassword !== '') {
        console.log('⚠️ Detected empty confirm password with whitespace, clearing...');
        setConfirmPassword('');
      }
    }
    console.log('<== useEffect [confirmPassword] ===\n');
  }, [confirmPassword]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Step Progress Header */}
          <StepProgressHeader
            currentStep={1}
            totalSteps={4}
            title="Create your account"
            onBack={() => navigation.goBack()}
          />

          {/* Content */}
          <View style={styles.content}>
            {/* Email Input */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Email</Text>
              <TextInput
                style={[styles.input, emailError && styles.inputError]}
                placeholder="example@example.com"
                placeholderTextColor="#9EA1A8"
                value={email}
                onChangeText={handleEmailChange}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoFocus={true}
              />
              {emailError ? (
                <View style={styles.errorContainer}>
                  <MaterialCommunityIcons name="alert-circle" size={16} color="#DC2626" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.errorText}>{emailError}</Text>
                    {emailError.includes('already exists') && (
                      <TouchableOpacity 
                        onPress={() => navigation.navigate('Login')}
                        style={{ marginTop: 4 }}
                      >
                        <Text style={styles.linkText}>Go to Login →</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              ) : null}
            </View>

            {/* Password Input */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Password</Text>
              <View style={styles.passwordInputWrapper}>
                <TextInput
                  ref={passwordInputRef}
                  style={[styles.input, styles.passwordInput, passwordTouched && !allRequirementsMet && styles.inputError]}
                  placeholder="At least 8 characters"
                  placeholderTextColor="#9EA1A8"
                  value={password}
                  onChangeText={handlePasswordChange}
                  onFocus={handlePasswordFocus}
                  onBlur={handlePasswordBlur}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <TouchableOpacity
                  style={styles.eyeIcon}
                  onPress={() => setShowPassword(!showPassword)}
                  activeOpacity={0.7}
                >
                  <MaterialCommunityIcons
                    name={showPassword ? 'eye-off' : 'eye'}
                    size={24}
                    color="#9EA1A8"
                  />
                </TouchableOpacity>
              </View>
              {passwordTouched && password && password.length > 0 && (
                <View style={styles.requirementsContainer}>
                  <View style={styles.requirementRow}>
                    <MaterialCommunityIcons 
                      name={requirements.minLength ? 'check-circle' : 'circle-outline'} 
                      size={16} 
                      color={requirements.minLength ? '#10B981' : '#9EA1A8'} 
                    />
                    <Text style={[styles.requirementText, requirements.minLength && styles.requirementMet]}>
                      At least 8 characters
                    </Text>
                  </View>
                  <View style={styles.requirementRow}>
                    <MaterialCommunityIcons 
                      name={requirements.hasLowercase ? 'check-circle' : 'circle-outline'} 
                      size={16} 
                      color={requirements.hasLowercase ? '#10B981' : '#9EA1A8'} 
                    />
                    <Text style={[styles.requirementText, requirements.hasLowercase && styles.requirementMet]}>
                      One lowercase letter (a-z)
                    </Text>
                  </View>
                  <View style={styles.requirementRow}>
                    <MaterialCommunityIcons 
                      name={requirements.hasUppercase ? 'check-circle' : 'circle-outline'} 
                      size={16} 
                      color={requirements.hasUppercase ? '#10B981' : '#9EA1A8'} 
                    />
                    <Text style={[styles.requirementText, requirements.hasUppercase && styles.requirementMet]}>
                      One uppercase letter (A-Z)
                    </Text>
                  </View>
                  <View style={styles.requirementRow}>
                    <MaterialCommunityIcons 
                      name={requirements.hasNumber ? 'check-circle' : 'circle-outline'} 
                      size={16} 
                      color={requirements.hasNumber ? '#10B981' : '#9EA1A8'} 
                    />
                    <Text style={[styles.requirementText, requirements.hasNumber && styles.requirementMet]}>
                      One number (0-9)
                    </Text>
                  </View>
                </View>
              )}
              {passwordError && passwordError !== 'Passwords do not match' && (
                <View style={styles.errorContainer}>
                  <MaterialCommunityIcons name="alert-circle" size={16} color="#DC2626" />
                  <Text style={styles.errorText}>{passwordError}</Text>
                </View>
              )}
            </View>

            {/* Confirm Password Input */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Confirm Password</Text>
              <View style={styles.passwordInputWrapper}>
                <TextInput
                  ref={confirmPasswordInputRef}
                  style={[styles.input, styles.passwordInput, confirmPassword && password !== confirmPassword && styles.inputError]}
                  placeholder="Re-enter your password"
                  placeholderTextColor="#9EA1A8"
                  value={confirmPassword}
                  onChangeText={handleConfirmPasswordChange}
                  onFocus={handleConfirmPasswordFocus}
                  onBlur={handleConfirmPasswordBlur}
                  secureTextEntry={!showConfirmPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <TouchableOpacity
                  style={styles.eyeIcon}
                  onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                  activeOpacity={0.7}
                >
                  <MaterialCommunityIcons
                    name={showConfirmPassword ? 'eye-off' : 'eye'}
                    size={24}
                    color="#9EA1A8"
                  />
                </TouchableOpacity>
              </View>
              {confirmPassword && password !== confirmPassword && (
                <View style={styles.errorContainer}>
                  <MaterialCommunityIcons name="alert-circle" size={16} color="#DC2626" />
                  <Text style={styles.errorText}>Passwords do not match</Text>
                </View>
              )}
            </View>

            {/* Next Button */}
            <TouchableOpacity
              style={[
                styles.nextButton, 
                (!email || !password || !confirmPassword || !allRequirementsMet || password !== confirmPassword || isLoading) && styles.nextButtonDisabled
              ]}
              onPress={handleNext}
              activeOpacity={0.8}
              disabled={!email || !password || !confirmPassword || !allRequirementsMet || password !== confirmPassword || isLoading}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.nextButtonText}>Send Verification Code</Text>
              )}
            </TouchableOpacity>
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
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingTop: 67,
    paddingBottom: 100,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 24,
    gap: 24,
  },
  inputContainer: {
    gap: 4,
  },
  passwordInputWrapper: {
    position: 'relative',
  },
  passwordInput: {
    paddingRight: 50,
  },
  eyeIcon: {
    position: 'absolute',
    right: 12,
    top: '50%',
    transform: [{ translateY: -12 }],
    padding: 4,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  requirementsContainer: {
    marginTop: 8,
    gap: 6,
  },
  requirementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  requirementText: {
    fontSize: 13,
    color: '#6B7280',
  },
  requirementMet: {
    color: '#10B981',
  },
  linkText: {
    fontSize: 14,
    color: '#2563eb',
    fontWeight: '600',
  },
  label: {
    fontSize: 16,
    fontWeight: '400',
    color: '#121A2C',
    marginBottom: 4,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#9EA1A8',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#121A2C',
  },
  inputError: {
    borderColor: '#DC2626',
  },
  errorText: {
    fontSize: 14,
    color: '#DC2626',
    flex: 1,
  },
  nextButton: {
    backgroundColor: '#1e3a8a',
    paddingVertical: 18,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1e3a8a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 4,
  },
  nextButtonDisabled: {
    backgroundColor: '#93c5fd',
    opacity: 0.6,
  },
  nextButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  footer: {
    position: 'absolute',
    bottom: 0,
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
