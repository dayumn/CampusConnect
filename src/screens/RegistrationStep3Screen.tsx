import React, { useState, useEffect } from 'react';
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
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import StepProgressHeader from '../components/StepProgressHeader';
import { checkPseudonymExists } from '../utils/auth';

type RegistrationStep3NavigationProp = NativeStackNavigationProp<RootStackParamList, 'RegistrationStep3'>;
type RegistrationStep3RouteProp = RouteProp<RootStackParamList, 'RegistrationStep3'>;

export default function RegistrationStep3Screen() {
  const navigation = useNavigation<RegistrationStep3NavigationProp>();
  const route = useRoute<RegistrationStep3RouteProp>();
  const { email, password } = route.params;

  const [studentId, setStudentId] = useState('');
  const [pseudonym, setPseudonym] = useState('');
  const [studentIdError, setStudentIdError] = useState('');
  const [pseudonymError, setPseudonymError] = useState('');
  const [isPseudonymChecking, setIsPseudonymChecking] = useState(false);
  const [pseudonymAvailable, setPseudonymAvailable] = useState<boolean | null>(null);
  const [pseudonymCheckTimeout, setPseudonymCheckTimeout] = useState<NodeJS.Timeout | null>(null);

  // Real-time pseudonym validation with debouncing
  useEffect(() => {
    if (pseudonym.length >= 3) {
      // Clear previous timeout
      if (pseudonymCheckTimeout) {
        clearTimeout(pseudonymCheckTimeout);
      }

      // Set new timeout for debouncing
      const timeout = setTimeout(async () => {
        setIsPseudonymChecking(true);
        setPseudonymAvailable(null);

        try {
          const exists = await checkPseudonymExists(pseudonym);
          console.log(`Pseudonym check for "${pseudonym}":`, exists ? 'TAKEN' : 'AVAILABLE');
          setPseudonymAvailable(!exists);
          if (exists) {
            setPseudonymError('This pseudonym is already taken');
          } else {
            setPseudonymError('');
          }
        } catch (error) {
          console.error('Error checking pseudonym:', error);
          setPseudonymError('Could not verify pseudonym availability');
          setPseudonymAvailable(null);
        } finally {
          setIsPseudonymChecking(false);
        }
      }, 500);

      setPseudonymCheckTimeout(timeout);
    } else {
      setPseudonymAvailable(null);
      if (pseudonym.length > 0 && pseudonym.length < 3) {
        setPseudonymError('Pseudonym must be at least 3 characters');
      } else {
        setPseudonymError('');
      }
    }

    return () => {
      if (pseudonymCheckTimeout) {
        clearTimeout(pseudonymCheckTimeout);
      }
    };
  }, [pseudonym]);

  const validateStudentId = (studentId: string): boolean => {
    if (!studentId) {
      setStudentIdError('Student ID is required');
      return false;
    }
    if (studentId.length < 5) {
      setStudentIdError('Student ID must be at least 5 characters');
      return false;
    }
    setStudentIdError('');
    return true;
  };

  const validatePseudonym = (pseudonym: string): boolean => {
    if (!pseudonym) {
      setPseudonymError('Pseudonym is required');
      return false;
    }
    if (pseudonym.length < 3 || pseudonym.length > 20) {
      setPseudonymError('Pseudonym must be between 3 and 20 characters');
      return false;
    }
    if (!/^[a-zA-Z0-9_]+$/.test(pseudonym)) {
      setPseudonymError('Pseudonym can only contain letters, numbers, and underscores');
      return false;
    }
    if (pseudonymAvailable === false) {
      setPseudonymError('This pseudonym is already taken');
      return false;
    }
    setPseudonymError('');
    return true;
  };

  const handleNext = () => {
    const isStudentIdValid = validateStudentId(studentId);
    const isPseudonymValid = validatePseudonym(pseudonym);

    if (isStudentIdValid && isPseudonymValid && pseudonymAvailable === true) {
      // Navigate to next step with accumulated data
      navigation.navigate('RegistrationStep4', { email, password, studentId, pseudonym });
    }
  };

  const handleStudentIdChange = (text: string) => {
    setStudentId(text);
    if (studentIdError) setStudentIdError('');
  };

  const handlePseudonymChange = (text: string) => {
    setPseudonym(text);
    if (pseudonymError && text.length >= 3) setPseudonymError('');
  };

  const canProceed = studentId && pseudonym && pseudonymAvailable === true && !isPseudonymChecking;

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
            currentStep={3}
            totalSteps={4}
            title="Student info"
            onBack={() => navigation.goBack()}
          />

          {/* Content */}
          <View style={styles.content}>
            {/* Student ID Input */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Student ID</Text>
              <TextInput
                style={[styles.input, studentIdError && styles.inputError]}
                placeholder="Enter your student ID"
                placeholderTextColor="#9EA1A8"
                value={studentId}
                onChangeText={handleStudentIdChange}
                autoCapitalize="none"
                autoCorrect={false}
                autoFocus={true}
              />
              {studentIdError ? (
                <Text style={styles.errorText}>{studentIdError}</Text>
              ) : null}
            </View>

            {/* Pseudonym Input */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Pseudonym</Text>
              <View style={styles.passwordInputContainer}>
                <TextInput
                  style={[
                    styles.input,
                    pseudonymError && styles.inputError,
                    pseudonymAvailable === true && styles.inputSuccess,
                  ]}
                  placeholder="Choose your anonymous name"
                  placeholderTextColor="#9EA1A8"
                  value={pseudonym}
                  onChangeText={handlePseudonymChange}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                {/* Pseudonym Validation Indicator */}
                <View style={styles.validationIcon}>
                  {isPseudonymChecking ? (
                    <ActivityIndicator size="small" color="#1e3a8a" />
                  ) : pseudonymAvailable === true ? (
                    <MaterialCommunityIcons name="check-circle" size={20} color="#10B981" />
                  ) : pseudonymAvailable === false ? (
                    <MaterialCommunityIcons name="close-circle" size={20} color="#DC2626" />
                  ) : null}
                </View>
              </View>
              {pseudonymError ? (
                <Text style={styles.errorText}>{pseudonymError}</Text>
              ) : pseudonymAvailable === true ? (
                <Text style={styles.successText}>Pseudonym is available!</Text>
              ) : (
                <Text style={styles.helperText}>
                  3-20 characters, letters, numbers, and underscores only
                </Text>
              )}
            </View>

            {/* Next Button */}
            <TouchableOpacity
              style={[styles.nextButton, !canProceed && styles.nextButtonDisabled]}
              onPress={handleNext}
              activeOpacity={0.8}
              disabled={!canProceed}
            >
              <Text style={styles.nextButtonText}>Continue</Text>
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
  label: {
    fontSize: 16,
    fontWeight: '400',
    color: '#121A2C',
    marginBottom: 4,
  },
  passwordInputContainer: {
    position: 'relative',
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#9EA1A8',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    paddingRight: 48,
    fontSize: 16,
    color: '#121A2C',
  },
  inputError: {
    borderColor: '#DC2626',
  },
  inputSuccess: {
    borderColor: '#10B981',
  },
  validationIcon: {
    position: 'absolute',
    right: 16,
    top: 14,
    padding: 4,
  },
  errorText: {
    fontSize: 14,
    color: '#DC2626',
    marginTop: 4,
  },
  successText: {
    fontSize: 14,
    color: '#10B981',
    marginTop: 4,
  },
  helperText: {
    fontSize: 14,
    color: '#9EA1A8',
    marginTop: 4,
  },
  nextButton: {
    backgroundColor: '#1e3a8a',
    paddingVertical: 18,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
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
