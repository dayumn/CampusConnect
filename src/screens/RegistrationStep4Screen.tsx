import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import StepProgressHeader from '../components/StepProgressHeader';
import { signUp } from '../utils/auth';

type RegistrationStep4NavigationProp = NativeStackNavigationProp<RootStackParamList, 'RegistrationStep4'>;
type RegistrationStep4RouteProp = RouteProp<RootStackParamList, 'RegistrationStep4'>;

export default function RegistrationStep4Screen() {
  const navigation = useNavigation<RegistrationStep4NavigationProp>();
  const route = useRoute<RegistrationStep4RouteProp>();
  const { email, password, studentId, pseudonym } = route.params;

  const [idDocument, setIdDocument] = useState<any>(null);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [documentError, setDocumentError] = useState('');

  const pickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert(
          'Permission Required',
          'Please allow access to your photos to upload your ID document.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.8,
        aspect: [4, 3],
      });

      if (!result.canceled && result.assets[0]) {
        setIdDocument(result.assets[0]);
        setDocumentError('');
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image. Please try again.');
    }
  };

  const pickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['image/*', 'application/pdf'],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets[0]) {
        setIdDocument(result.assets[0]);
        setDocumentError('');
      }
    } catch (error) {
      console.error('Error picking document:', error);
      Alert.alert('Error', 'Failed to pick document. Please try again.');
    }
  };

  const showPickerOptions = () => {
    Alert.alert(
      'Upload ID Document',
      'Choose an option',
      [
        {
          text: 'Take Photo',
          onPress: takePhoto,
        },
        {
          text: 'Choose from Library',
          onPress: pickImage,
        },
        {
          text: 'Choose Document',
          onPress: pickDocument,
        },
        {
          text: 'Cancel',
          style: 'cancel',
        },
      ],
      { cancelable: true }
    );
  };

  const takePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert(
          'Permission Required',
          'Please allow access to your camera to take a photo of your ID.'
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        quality: 0.8,
        aspect: [4, 3],
      });

      if (!result.canceled && result.assets[0]) {
        setIdDocument(result.assets[0]);
        setDocumentError('');
      }
    } catch (error) {
      console.error('Error taking photo:', error);
      Alert.alert('Error', 'Failed to take photo. Please try again.');
    }
  };

  const removeDocument = () => {
    setIdDocument(null);
  };

  const handleSubmit = async () => {
    if (!idDocument) {
      setDocumentError('Please upload your ID document');
      return;
    }

    if (!agreedToTerms) {
      Alert.alert('Terms Required', 'Please agree to the terms and conditions to continue.');
      return;
    }

    setIsLoading(true);
    setDocumentError('');

    try {
      const result = await signUp(email, password, studentId, pseudonym, idDocument);
      
      if (!result.error && result.user) {
        Alert.alert(
          'Success!',
          'Your account has been created successfully. Please check your email to verify your account.',
          [
            {
              text: 'OK',
              onPress: () => navigation.navigate('Login'),
            },
          ]
        );
      } else {
        const errorMessage = result.error?.message || 'Failed to create account. Please try again.';
        Alert.alert('Error', errorMessage);
      }
    } catch (error: any) {
      console.error('Registration error:', error);
      Alert.alert('Error', error.message || 'An unexpected error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const canSubmit = idDocument && agreedToTerms && !isLoading;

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
            currentStep={4}
            totalSteps={4}
            title="Verify identity"
            onBack={() => navigation.goBack()}
          />

          {/* Content */}
          <View style={styles.content}>
            <Text style={styles.description}>
              Upload a photo of your updated student ID or registration form to verify your
              identity.
            </Text>

            {/* Document Upload Section */}
            {!idDocument ? (
              <TouchableOpacity
                style={styles.uploadButton}
                onPress={showPickerOptions}
                activeOpacity={0.7}
              >
                <MaterialCommunityIcons name="cloud-upload" size={48} color="#1e3a8a" />
                <Text style={styles.uploadTitle}>Upload ID Document</Text>
                <Text style={styles.uploadSubtitle}>
                  Tap to choose from camera, gallery, or files
                </Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.documentPreview}>
                {idDocument.uri && (idDocument.mimeType?.startsWith('image/') || !idDocument.mimeType) ? (
                  <Image source={{ uri: idDocument.uri }} style={styles.previewImage} />
                ) : (
                  <View style={styles.documentIcon}>
                    <MaterialCommunityIcons name="file-document" size={64} color="#1e3a8a" />
                    <Text style={styles.documentName} numberOfLines={1}>
                      {idDocument.name}
                    </Text>
                  </View>
                )}
                <TouchableOpacity
                  style={styles.removeButton}
                  onPress={removeDocument}
                  activeOpacity={0.7}
                >
                  <MaterialCommunityIcons name="close-circle" size={28} color="#DC2626" />
                </TouchableOpacity>
              </View>
            )}

            {documentError ? <Text style={styles.errorText}>{documentError}</Text> : null}

            {/* Terms and Conditions Checkbox */}
            <TouchableOpacity
              style={styles.checkboxContainer}
              onPress={() => setAgreedToTerms(!agreedToTerms)}
              activeOpacity={0.7}
            >
              <View style={[styles.checkbox, agreedToTerms && styles.checkboxChecked]}>
                {agreedToTerms && (
                  <MaterialCommunityIcons name="check" size={16} color="#FFFFFF" />
                )}
              </View>
              <Text style={styles.checkboxLabel}>
                I agree to the{' '}
                <Text style={styles.checkboxLink}>Terms and Conditions</Text> and{' '}
                <Text style={styles.checkboxLink}>Privacy Policy</Text>
              </Text>
            </TouchableOpacity>

            {/* Submit Button */}
            <TouchableOpacity
              style={[styles.submitButton, !canSubmit && styles.submitButtonDisabled]}
              onPress={handleSubmit}
              activeOpacity={0.8}
              disabled={!canSubmit}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.submitButtonText}>Create Account</Text>
              )}
            </TouchableOpacity>

            <View style={styles.securityNoteContainer}>
              <MaterialCommunityIcons name="lock-outline" size={16} color="#605D67" />
              <Text style={styles.securityNote}>
                Your documents are encrypted and stored securely
              </Text>
            </View>
          </View>
        </ScrollView>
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
    paddingBottom: 40,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 24,
    gap: 24,
  },
  description: {
    fontSize: 16,
    fontWeight: '400',
    color: '#605D67',
    lineHeight: 24,
    textAlign: 'center',
  },
  uploadButton: {
    borderWidth: 2,
    borderColor: '#1e3a8a',
    borderStyle: 'dashed',
    borderRadius: 16,
    paddingVertical: 48,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#eff6ff',
    gap: 12,
  },
  uploadTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e3a8a',
  },
  uploadSubtitle: {
    fontSize: 14,
    fontWeight: '400',
    color: '#605D67',
    textAlign: 'center',
  },
  documentPreview: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#F5F5F5',
    position: 'relative',
  },
  previewImage: {
    width: '100%',
    height: 250,
    resizeMode: 'cover',
  },
  documentIcon: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    gap: 12,
  },
  documentName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#121A2C',
    paddingHorizontal: 24,
  },
  removeButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  errorText: {
    fontSize: 14,
    color: '#DC2626',
    textAlign: 'center',
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 8,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#9EA1A8',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  checkboxChecked: {
    backgroundColor: '#1e3a8a',
    borderColor: '#1e3a8a',
  },
  checkboxLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: '400',
    color: '#605D67',
    lineHeight: 22,
  },
  checkboxLink: {
    fontWeight: '600',
    color: '#1e3a8a',
  },
  submitButton: {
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
  submitButtonDisabled: {
    backgroundColor: '#93c5fd',
    opacity: 0.6,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  securityNoteContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 12,
  },
  securityNote: {
    fontSize: 13,
    fontWeight: '400',
    color: '#605D67',
    lineHeight: 20,
  },
});
