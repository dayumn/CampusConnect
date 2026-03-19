import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  StyleSheet,
  Alert,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { signUp, checkPseudonymExists } from '../utils/auth';

type RegistrationScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Registration'>;

interface FormData {
  email: string;
  password: string;
  confirmPassword: string;
  studentId: string;
  pseudonym: string;
  idDocument: any;
}

interface FormErrors {
  email?: string;
  password?: string;
  confirmPassword?: string;
  studentId?: string;
  pseudonym?: string;
  idDocument?: string;
  general?: string;
}

export default function RegistrationScreen() {
  const navigation = useNavigation<RegistrationScreenNavigationProp>();
  
  const [formData, setFormData] = useState<FormData>({
    email: '',
    password: '',
    confirmPassword: '',
    studentId: '',
    pseudonym: '',
    idDocument: null,
  });
  
  const [errors, setErrors] = useState<FormErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [isPseudonymChecking, setIsPseudonymChecking] = useState(false);
  const [pseudonymAvailable, setPseudonymAvailable] = useState<boolean | null>(null);
  const [pseudonymCheckTimeout, setPseudonymCheckTimeout] = useState<NodeJS.Timeout | null>(null);

  const validateEmail = (email: string): boolean => {
    if (!email) {
      setErrors(prev => ({ ...prev, email: 'Email is required' }));
      return false;
    }
    // More permissive email regex that accepts common formats
    const emailRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(email)) {
      setErrors(prev => ({ ...prev, email: 'Please enter a valid email address' }));
      return false;
    }
    setErrors(prev => ({ ...prev, email: undefined }));
    return true;
  };

  const validatePassword = (password: string): boolean => {
    if (!password) {
      setErrors(prev => ({ ...prev, password: 'Password is required' }));
      return false;
    }
    if (password.length < 8) {
      setErrors(prev => ({ ...prev, password: 'Password must be at least 8 characters' }));
      return false;
    }
    setErrors(prev => ({ ...prev, password: undefined }));
    return true;
  };

  const validateConfirmPassword = (password: string, confirmPassword: string): boolean => {
    if (!confirmPassword) {
      setErrors(prev => ({ ...prev, confirmPassword: 'Please confirm your password' }));
      return false;
    }
    if (password !== confirmPassword) {
      setErrors(prev => ({ ...prev, confirmPassword: 'Passwords do not match' }));
      return false;
    }
    setErrors(prev => ({ ...prev, confirmPassword: undefined }));
    return true;
  };

  const validateStudentId = (id: string): boolean => {
    if (!id.trim()) {
      setErrors(prev => ({ ...prev, studentId: 'Student ID is required' }));
      return false;
    }
    setErrors(prev => ({ ...prev, studentId: undefined }));
    return true;
  };

  const validatePseudonym = (pseudonym: string): boolean => {
    if (!pseudonym.trim()) {
      setErrors(prev => ({ ...prev, pseudonym: 'Pseudonym is required' }));
      setPseudonymAvailable(null);
      return false;
    }
    if (pseudonym.trim().length < 3) {
      setErrors(prev => ({ ...prev, pseudonym: 'Pseudonym must be at least 3 characters' }));
      setPseudonymAvailable(null);
      return false;
    }
    if (!/^[a-zA-Z0-9_]+$/.test(pseudonym)) {
      setErrors(prev => ({ ...prev, pseudonym: 'Only letters, numbers, and underscores allowed' }));
      setPseudonymAvailable(null);
      return false;
    }
    setErrors(prev => ({ ...prev, pseudonym: undefined }));
    return true;
  };

  const checkPseudonymAvailability = async (pseudonym: string) => {
    if (!validatePseudonym(pseudonym)) {
      return;
    }

    setIsPseudonymChecking(true);
    try {
      const exists = await checkPseudonymExists(pseudonym);
      if (exists) {
        setErrors(prev => ({ ...prev, pseudonym: 'This pseudonym is already taken' }));
        setPseudonymAvailable(false);
      } else {
        setErrors(prev => ({ ...prev, pseudonym: undefined }));
        setPseudonymAvailable(true);
      }
    } catch (error) {
      console.error('Error checking pseudonym:', error);
    } finally {
      setIsPseudonymChecking(false);
    }
  };

  const handlePseudonymChange = (value: string) => {
    setFormData(prev => ({ ...prev, pseudonym: value }));
    setPseudonymAvailable(null);
    setErrors(prev => ({ ...prev, pseudonym: undefined }));

    // Clear existing timeout
    if (pseudonymCheckTimeout) {
      clearTimeout(pseudonymCheckTimeout);
    }

    // Basic validation first
    if (!value.trim() || value.trim().length < 3 || !/^[a-zA-Z0-9_]+$/.test(value)) {
      validatePseudonym(value);
      return;
    }

    // Debounce the API call
    const timeout = setTimeout(() => {
      checkPseudonymAvailability(value);
    }, 500);
    setPseudonymCheckTimeout(timeout);
  };

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (pseudonymCheckTimeout) {
        clearTimeout(pseudonymCheckTimeout);
      }
    };
  }, [pseudonymCheckTimeout]);

  const pickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['image/*', 'application/pdf'],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setFormData(prev => ({ ...prev, idDocument: result.assets[0] }));
        setErrors(prev => ({ ...prev, idDocument: undefined }));
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick document');
    }
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow access to your photos');
      return;
    }

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.8,
      });

      if (!result.canceled) {
        setFormData(prev => ({ ...prev, idDocument: result.assets[0] }));
        setErrors(prev => ({ ...prev, idDocument: undefined }));
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow access to your camera');
      return;
    }

    try {
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        quality: 0.8,
      });

      if (!result.canceled) {
        setFormData(prev => ({ ...prev, idDocument: result.assets[0] }));
        setErrors(prev => ({ ...prev, idDocument: undefined }));
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to take photo');
    }
  };

  const showDocumentPicker = () => {
    Alert.alert(
      'Upload ID Document',
      'Choose how to upload your student ID or registration form',
      [
        { text: 'Take Photo', onPress: takePhoto },
        { text: 'Choose from Library', onPress: pickImage },
        { text: 'Choose Document', onPress: pickDocument },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const handleRegister = async () => {
    setErrors({});

    // Validate all fields
    const isEmailValid = validateEmail(formData.email);
    const isPasswordValid = validatePassword(formData.password);
    const isConfirmPasswordValid = validateConfirmPassword(formData.password, formData.confirmPassword);
    const isStudentIdValid = validateStudentId(formData.studentId);
    const isPseudonymValid = validatePseudonym(formData.pseudonym);

    if (!formData.idDocument) {
      setErrors(prev => ({ ...prev, idDocument: 'Please upload your student ID or registration form' }));
    }

    if (!agreedToTerms) {
      setErrors(prev => ({ ...prev, general: 'Please agree to the Terms and Privacy Policy' }));
      return;
    }

    // Check if pseudonym is available
    if (!pseudonymAvailable) {
      setErrors(prev => ({ ...prev, pseudonym: 'Please choose an available pseudonym' }));
      return;
    }

    if (!isEmailValid || !isPasswordValid || !isConfirmPasswordValid || 
        !isStudentIdValid || !isPseudonymValid || !formData.idDocument) {
      return;
    }

    setIsLoading(true);

    try {
      // Upload ID document if provided
      let idDocumentUrl: string | undefined;
      if (formData.idDocument) {
        // TODO: Implement file upload to Supabase Storage
        // For now, we'll skip the upload and just pass undefined
        // idDocumentUrl = await uploadFile(formData.idDocument);
      }

      // Register the user
      const { user, session, error: authError } = await signUp(
        formData.email,
        formData.password,
        formData.studentId,
        formData.pseudonym,
        idDocumentUrl
      );

      if (authError) {
        // Handle specific error cases
        const errorMsg = authError.message || '';
        const errorStatus = authError.status || 0;
        
        if (errorMsg.includes('already registered') || 
            errorMsg.includes('User already registered') ||
            errorMsg.includes('duplicate key') ||
            errorStatus === 422 ||
            errorMsg.toLowerCase().includes('already exists')) {
          setErrors({ email: 'This email is already registered. Please sign in instead.' });
        } else if (errorMsg.toLowerCase().includes('pseudonym')) {
          setErrors({ pseudonym: errorMsg });
          setPseudonymAvailable(false);
        } else if (errorMsg.includes('Invalid email') || errorMsg.includes('disposable')) {
          setErrors({ email: 'This email domain is not allowed. Please use a valid institutional or personal email.' });
        } else if (errorMsg.includes('Password')) {
          setErrors({ password: errorMsg });
        } else {
          // Show the actual error message for debugging
          console.log('Registration error:', authError);
          setErrors({ general: errorMsg || 'Registration failed. Please try again.' });
        }
        return;
      }

      if (!user) {
        setErrors({ general: 'Registration failed. Please try again.' });
        return;
      }

      // Auto-login after successful registration
      if (session) {
        Alert.alert(
          'Registration Successful! 🎉',
          'Your account has been created and you are now logged in!',
          [
            {
              text: 'OK',
              onPress: () => navigation.navigate('Home' as never),
            },
          ]
        );
      } else {
        // Fallback: Navigate to login if session not available
        Alert.alert(
          'Registration Successful! 🎉',
          'Your account has been created! Please log in to continue.',
          [
            {
              text: 'OK',
              onPress: () => navigation.navigate('Login'),
            },
          ]
        );
      }
    } catch (error: any) {
      console.error('Registration error:', error);
      if (error.message?.includes('pseudonym')) {
        setErrors({ pseudonym: 'This pseudonym is already taken. Please choose a different one.' });
      } else if (error.message?.includes('security policy')) {
        setErrors({ general: 'Account setup incomplete. Please contact support or check database configuration.' });
      } else {
        setErrors({ general: error.message || 'Registration failed. Please try again.' });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const updateField = (field: keyof FormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setErrors(prev => ({ ...prev, [field]: undefined, general: undefined }));
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: 'white'}} edges={['top', 'left', 'right']}>
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            <Image 
              source={require('../../assets/cc_icon.png')}
              style={styles.logo}
              resizeMode="contain"
            />
          </View>
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>Join Campus Connect</Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
          {errors.general && (
            <View style={styles.errorBox}>
              <MaterialCommunityIcons name="alert-circle" size={20} color="#dc2626" style={styles.errorIcon} />
              <Text style={styles.errorText}>{errors.general}</Text>
            </View>
          )}

          {/* Email */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Email Address *</Text>
            <TextInput
              value={formData.email}
              onChangeText={(value) => updateField('email', value)}
              onBlur={() => formData.email && validateEmail(formData.email)}
              style={[styles.input, errors.email && styles.inputError]}
              placeholder="your.email@campus.test"
              placeholderTextColor="#9ca3af"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              editable={!isLoading}
            />
            {errors.email && (
              <View style={styles.fieldErrorContainer}>
                <MaterialCommunityIcons name="alert-circle-outline" size={14} color="#dc2626" />
                <Text style={styles.fieldError}>{errors.email}</Text>
              </View>
            )}
          </View>

          {/* Student ID */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Student ID Number *</Text>
            <TextInput
              value={formData.studentId}
              onChangeText={(value) => updateField('studentId', value)}
              onBlur={() => formData.studentId && validateStudentId(formData.studentId)}
              style={[styles.input, errors.studentId && styles.inputError]}
              placeholder="Enter your student ID"
              placeholderTextColor="#9ca3af"
              autoCapitalize="characters"
              editable={!isLoading}
            />
            {errors.studentId && (
              <View style={styles.fieldErrorContainer}>
                <MaterialCommunityIcons name="alert-circle-outline" size={14} color="#dc2626" />
                <Text style={styles.fieldError}>{errors.studentId}</Text>
              </View>
            )}
          </View>

          {/* Pseudonym */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Choose a Pseudonym *</Text>
            <Text style={styles.hint}>
              This will be your public display name. Your real identity stays private.
            </Text>
            <View style={styles.pseudonymInputContainer}>
              <TextInput
                value={formData.pseudonym}
                onChangeText={handlePseudonymChange}
                style={[
                  styles.input, 
                  styles.pseudonymInput,
                  errors.pseudonym && styles.inputError,
                  pseudonymAvailable && styles.inputSuccess
                ]}
                placeholder="e.g., nightowl_42"
                placeholderTextColor="#9ca3af"
                autoCapitalize="none"
                editable={!isLoading}
              />
              {isPseudonymChecking && (
                <View style={styles.pseudonymStatusIcon}>
                  <ActivityIndicator size="small" color="#1e3a8a" />
                </View>
              )}
              {!isPseudonymChecking && pseudonymAvailable === true && (
                <View style={styles.pseudonymStatusIcon}>
                  <MaterialCommunityIcons name="check-circle" size={20} color="#10b981" />
                </View>
              )}
              {!isPseudonymChecking && pseudonymAvailable === false && (
                <View style={styles.pseudonymStatusIcon}>
                  <MaterialCommunityIcons name="close-circle" size={20} color="#dc2626" />
                </View>
              )}
            </View>
            {errors.pseudonym && (
              <View style={styles.fieldErrorContainer}>
                <MaterialCommunityIcons name="alert-circle-outline" size={14} color="#dc2626" />
                <Text style={styles.fieldError}>{errors.pseudonym}</Text>
              </View>
            )}
            {pseudonymAvailable === true && !errors.pseudonym && (
              <View style={styles.fieldSuccessContainer}>
                <MaterialCommunityIcons name="check-circle-outline" size={14} color="#10b981" />
                <Text style={styles.fieldSuccess}>This pseudonym is available!</Text>
              </View>
            )}
          </View>

          {/* Password */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Password *</Text>
            <View style={styles.passwordContainer}>
              <TextInput
                value={formData.password}
                onChangeText={(value) => updateField('password', value)}
                onBlur={() => formData.password && validatePassword(formData.password)}
                style={[styles.input, styles.passwordInput, errors.password && styles.inputError]}
                placeholder="At least 8 characters"
                placeholderTextColor="#9ca3af"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoComplete="password"
                editable={!isLoading}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                style={styles.eyeButton}
                disabled={isLoading}
              >
                <MaterialCommunityIcons
                  name={showPassword ? 'eye-off' : 'eye'}
                  size={24}
                  color="#6b7280"
                />
              </TouchableOpacity>
            </View>
            {errors.password && (
              <View style={styles.fieldErrorContainer}>
                <MaterialCommunityIcons name="alert-circle-outline" size={14} color="#dc2626" />
                <Text style={styles.fieldError}>{errors.password}</Text>
              </View>
            )}
          </View>

          {/* Confirm Password */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Confirm Password *</Text>
            <View style={styles.passwordContainer}>
              <TextInput
                value={formData.confirmPassword}
                onChangeText={(value) => updateField('confirmPassword', value)}
                onBlur={() => formData.confirmPassword && validateConfirmPassword(formData.password, formData.confirmPassword)}
                style={[styles.input, styles.passwordInput, errors.confirmPassword && styles.inputError]}
                placeholder="Re-enter your password"
                placeholderTextColor="#9ca3af"
                secureTextEntry={!showConfirmPassword}
                autoCapitalize="none"
                editable={!isLoading}
              />
              <TouchableOpacity
                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                style={styles.eyeButton}
                disabled={isLoading}
              >
                <MaterialCommunityIcons
                  name={showConfirmPassword ? 'eye-off' : 'eye'}
                  size={24}
                  color="#6b7280"
                />
              </TouchableOpacity>
            </View>
            {errors.confirmPassword && (
              <View style={styles.fieldErrorContainer}>
                <MaterialCommunityIcons name="alert-circle-outline" size={14} color="#dc2626" />
                <Text style={styles.fieldError}>{errors.confirmPassword}</Text>
              </View>
            )}
          </View>

          {/* ID Upload */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Student ID Verification *</Text>
            <Text style={styles.hint}>
              Upload a photo of your student ID or registration form. This is only used to verify you are a student and will never be shown to others.
            </Text>
            <TouchableOpacity
              onPress={showDocumentPicker}
              style={[styles.uploadButton, errors.idDocument && styles.uploadButtonError]}
              disabled={isLoading}
            >
              <MaterialCommunityIcons
                name={formData.idDocument ? 'check-circle' : 'cloud-upload'}
                size={24}
                color={formData.idDocument ? '#10b981' : '#1e3a8a'}
              />
              <Text style={[styles.uploadButtonText, formData.idDocument && styles.uploadButtonTextSuccess]}>
                {formData.idDocument ? `${formData.idDocument.name || 'Document uploaded'}` : 'Upload ID Document'}
              </Text>
            </TouchableOpacity>
            {errors.idDocument && (
              <View style={styles.fieldErrorContainer}>
                <MaterialCommunityIcons name="alert-circle-outline" size={14} color="#dc2626" />
                <Text style={styles.fieldError}>{errors.idDocument}</Text>
              </View>
            )}
          </View>

          {/* Terms & Privacy */}
          <TouchableOpacity
            onPress={() => setAgreedToTerms(!agreedToTerms)}
            style={styles.checkboxContainer}
            disabled={isLoading}
          >
            <View style={[styles.checkbox, agreedToTerms && styles.checkboxChecked]}>
              {agreedToTerms && (
                <MaterialCommunityIcons name="check" size={16} color="white" />
              )}
            </View>
            <Text style={styles.checkboxLabel}>
              I agree to the <Text style={styles.link}>Terms of Service</Text> and{' '}
              <Text style={styles.link}>Privacy Policy</Text>
            </Text>
          </TouchableOpacity>

          {/* Register Button */}
          <TouchableOpacity
            onPress={handleRegister}
            disabled={isLoading}
            style={[styles.registerButton, isLoading && styles.registerButtonDisabled]}
            activeOpacity={0.8}
          >
            {isLoading ? (
              <View style={styles.buttonContent}>
                <ActivityIndicator color="white" style={styles.spinner} />
                <Text style={styles.buttonText}>Creating Account...</Text>
              </View>
            ) : (
              <Text style={styles.buttonText}>Create Account</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account?</Text>
          <TouchableOpacity
            onPress={() => navigation.navigate('Login')}
            disabled={isLoading}
          >
            <Text style={styles.linkText}>Sign In →</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
     </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 32,
  },
  header: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 32,
    backgroundColor: '#ffffff',
  },
  logoContainer: {
    marginBottom: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 70,
    height: 70,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#0f172a',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#64748b',
  },
  form: {
    paddingHorizontal: 24,
  },
  errorBox: {
    backgroundColor: '#fef2f2',
    borderWidth: 2,
    borderColor: '#fecaca',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  errorIcon: {
    marginRight: 8,
  },
  errorText: {
    flex: 1,
    fontSize: 14,
    color: '#dc2626',
    fontWeight: '500',
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 8,
  },
  hint: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 8,
    lineHeight: 16,
  },
  input: {
    backgroundColor: '#ffffff',
    borderWidth: 2,
    borderColor: '#cbd5e1',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#1e293b',
  },
  inputError: {
    borderColor: '#fecaca',
    backgroundColor: '#fef2f2',
  },
  inputSuccess: {
    borderColor: '#86efac',
    backgroundColor: '#f0fdf4',
  },
  pseudonymInputContainer: {
    position: 'relative',
  },
  pseudonymInput: {
    paddingRight: 48,
  },
  pseudonymStatusIcon: {
    position: 'absolute',
    right: 16,
    top: 14,
  },
  passwordContainer: {
    position: 'relative',
  },
  passwordInput: {
    paddingRight: 48,
  },
  eyeButton: {
    position: 'absolute',
    right: 16,
    top: 14,
  },
  fieldError: {
    fontSize: 12,
    color: '#dc2626',
    marginLeft: 4,
  },
  fieldErrorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  fieldSuccessContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  fieldSuccess: {
    fontSize: 12,
    color: '#10b981',
    marginLeft: 4,
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f1f5f9',
    borderWidth: 2,
    borderColor: '#1e3a8a',
    borderStyle: 'dashed',
    borderRadius: 16,
    paddingVertical: 20,
    paddingHorizontal: 16,
  },
  uploadButtonError: {
    borderColor: '#fecaca',
    backgroundColor: '#fef2f2',
  },
  uploadButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e3a8a',
    marginLeft: 12,
  },
  uploadButtonTextSuccess: {
    color: '#10b981',
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 24,
    marginTop: 8,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 2,
    borderColor: '#cbd5e1',
    borderRadius: 6,
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#1e3a8a',
    borderColor: '#1e3a8a',
  },
  checkboxLabel: {
    flex: 1,
    fontSize: 14,
    color: '#475569',
    lineHeight: 20,
  },
  link: {
    color: '#1e3a8a',
    fontWeight: '600',
  },
  registerButton: {
    backgroundColor: '#1e3a8a',
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
    marginTop: 8,
    shadowColor: '#1e3a8a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  registerButtonDisabled: {
    opacity: 0.5,
    shadowOpacity: 0,
    elevation: 0,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  spinner: {
    marginRight: 8,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 32,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 12,
  },
  linkText: {
    fontSize: 14,
    color: '#1e3a8a',
    fontWeight: '600',
  },
});
