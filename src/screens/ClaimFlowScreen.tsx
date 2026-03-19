import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Image,
  TextInput,
  Alert,
  ActivityIndicator,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { getItemById, getVerificationQuestions, createClaim, uploadItemImage } from '../utils/api';
import { Item, VerificationQuestion } from '../utils/client';
import { StepIndicator } from '../components/ui/StepIndicator';
import { Button } from '../components/ui/button';

type ClaimFlowRouteProp = RouteProp<RootStackParamList, 'ClaimFlow'>;
type ClaimFlowNavigationProp = NativeStackNavigationProp<RootStackParamList, 'ClaimFlow'>;

interface FormData {
  lastSeenDate: Date;
  lastSeenTime: Date;
  lastSeenLocationBuilding: string;
  lastSeenLocationDetails: string;
  distinctiveFeatures: string;
  customAnswers: string[];
  proofPhotos: string[];
}

export default function ClaimFlowScreen() {
  const navigation = useNavigation<ClaimFlowNavigationProp>();
  const route = useRoute<ClaimFlowRouteProp>();
  const { itemId, itemType } = route.params;

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [item, setItem] = useState<Item | null>(null);
  const [questions, setQuestions] = useState<VerificationQuestion[]>([]);
  const [formData, setFormData] = useState<FormData>({
    lastSeenDate: new Date(),
    lastSeenTime: new Date(),
    lastSeenLocationBuilding: '',
    lastSeenLocationDetails: '',
    distinctiveFeatures: '',
    customAnswers: [],
    proofPhotos: [],
  });
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  const CAMPUS_BUILDINGS = [
    'Library',
    'Canteen',
    'Regina Building',
    'AVR Building',
    'Main Building',
    'Cosmetics Building',
    'VSR Building',
    'HUMS Building',
    'Parking',
  ];

  const isReturn = itemType === 'lost';
  const totalSteps = 4;

  useEffect(() => {
    loadData();
  }, [itemId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [itemData, questionsData] = await Promise.all([
        getItemById(itemId),
        getVerificationQuestions(itemId),
      ]);
      
      setItem(itemData);
      setQuestions(questionsData);
      setFormData(prev => ({
        ...prev,
        customAnswers: questionsData.map(() => ''),
      }));
    } catch (error) {
      console.error('Error loading data:', error);
      Alert.alert('Error', 'Failed to load item details');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Please grant camera roll permissions to upload photos');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.8,
      allowsEditing: false,
    });

    if (!result.canceled && result.assets) {
      const newPhotos = result.assets.map(asset => asset.uri);
      setFormData(prev => ({
        ...prev,
        proofPhotos: [...prev.proofPhotos, ...newPhotos].slice(0, 3),
      }));
    }
  };

  const removePhoto = (index: number) => {
    setFormData(prev => ({
      ...prev,
      proofPhotos: prev.proofPhotos.filter((_, i) => i !== index),
    }));
  };

  const updateCustomAnswer = (index: number, value: string) => {
    setFormData(prev => {
      const updated = [...prev.customAnswers];
      updated[index] = value;
      return { ...prev, customAnswers: updated };
    });
  };

  const canProceed = () => {
    switch (step) {
      case 1:
        return true; // Just confirmation
      case 2:
        // Check system questions AND verification questions
        const systemValid = formData.lastSeenDate && formData.lastSeenTime && formData.lastSeenLocationBuilding && formData.distinctiveFeatures;
        const questionsValid = questions.length === 0 || formData.customAnswers.every(a => a.trim());
        return systemValid && questionsValid;
      case 3:
      case 4:
        return true; // Photos optional, review always allowed
      default:
        return false;
    }
  };

  const handleNext = () => {
    if (step < totalSteps) {
      setStep(step + 1);
    } else {
      handleSubmit();
    }
  };

  const handleSubmit = async () => {
    try {
      setSubmitting(true);

      // Upload supporting photo to Supabase storage if available
      let supportingPhotoUrl: string | undefined = undefined;
      if (formData.proofPhotos.length > 0 && formData.proofPhotos[0]) {
        try {
          supportingPhotoUrl = await uploadItemImage(formData.proofPhotos[0]);
        } catch (error) {
          console.error('Error uploading supporting photo:', error);
          Alert.alert('Warning', 'Failed to upload photo, but claim will be submitted without it.');
        }
      }

      // Format location
      const location = formData.lastSeenLocationDetails 
        ? `${formData.lastSeenLocationBuilding} - ${formData.lastSeenLocationDetails}`
        : formData.lastSeenLocationBuilding;

      // Format date and time
      const dateStr = formData.lastSeenDate.toISOString().split('T')[0];
      const timeStr = formData.lastSeenTime.toTimeString().split(' ')[0];
      const dateTimeStr = `${dateStr} ${timeStr}`;

      // Create answers object for verification questions
      const answers: Record<string, string> = {
        lastSeenLocation: location,
        lastSeenTime: dateTimeStr,
        distinctiveFeatures: formData.distinctiveFeatures,
      };

      // Add custom question answers
      questions.forEach((q, index) => {
        answers[`question_${q.id}`] = formData.customAnswers[index] ?? '';
      });

      // Store all claim details in additional_info as JSON
      const claimDetails = {
        lastSeenDate: dateStr,
        lastSeenTime: timeStr,
        lastSeenLocation: location,
        distinctiveFeatures: formData.distinctiveFeatures,
        photoCount: formData.proofPhotos.length,
      };

      await createClaim({
        item_id: itemId,
        answers,
        supporting_photo_url: supportingPhotoUrl,
        additional_info: JSON.stringify(claimDetails),
      });

      Alert.alert(
        'Success!',
        isReturn 
          ? 'Your return request has been submitted. The owner will be notified.'
          : 'Your claim has been submitted. The finder will review your answers.',
        [{ text: 'OK', onPress: () => navigation.navigate('Home') }]
      );
    } catch (error) {
      console.error('Error submitting claim:', error);
      Alert.alert('Error', 'Failed to submit claim. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#1e3a8a" />
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!item) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <MaterialCommunityIcons name="alert-circle" size={64} color="#dc2626" />
          <Text style={styles.errorText}>Item not found</Text>
          <Button onPress={() => navigation.goBack()}>Go Back</Button>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <MaterialCommunityIcons name="arrow-left" size={24} color="#1e293b" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{isReturn ? 'Return Item' : 'Claim Item'}</Text>
          <View style={{ width: 24 }} />
        </View>
        <StepIndicator currentStep={step} totalSteps={totalSteps} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        <ScrollView 
          style={styles.content} 
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
        {/* Step 1: Confirm Item */}
        {step === 1 && (
          <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>
              {isReturn ? 'Confirm You Found This Item' : 'Confirm This Is Your Item'}
            </Text>
            <Text style={styles.stepSubtitle}>Review the item details carefully</Text>

            <View style={styles.itemPreview}>
              {item.image_url && (
                <Image source={{ uri: item.image_url }} style={styles.previewImage} />
              )}
              <View style={styles.previewInfo}>
                <Text style={styles.previewTitle}>{item.title}</Text>
                <Text style={styles.previewCategory}>{item.category}</Text>
                <Text style={styles.previewLocation}>{item.location}</Text>
              </View>
            </View>

            <View style={styles.warningBox}>
              <MaterialCommunityIcons name="alert" size={20} color="#f59e0b" />
              <Text style={styles.warningText}>
                <Text style={styles.warningBold}>Important: </Text>
                {isReturn
                  ? 'Only proceed if you genuinely found this item. Provide accurate information to help reunite the owner with their belongings.'
                  : 'Only claim items that are truly yours. False claims may result in account suspension.'}
              </Text>
            </View>
          </View>
        )}

        {/* Step 2: System Questions */}
        {step === 2 && (
          <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>Verification Questions</Text>
            <Text style={styles.stepSubtitle}>
              {isReturn
                ? 'Provide details about where and when you found this item'
                : 'Answer these questions to verify ownership'}
            </Text>

            {/* Date */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>
                {isReturn ? 'Date Found' : 'Date Last Seen'} *
              </Text>
              <TouchableOpacity
                style={styles.dateButton}
                onPress={() => setShowDatePicker(true)}
              >
                <MaterialCommunityIcons name="calendar" size={20} color="#6b7280" />
                <Text style={styles.dateButtonText}>
                  {formData.lastSeenDate.toLocaleDateString('en-US', { 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric' 
                  })}
                </Text>
              </TouchableOpacity>
              {showDatePicker && (
                <DateTimePicker
                  value={formData.lastSeenDate}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={(event, selectedDate) => {
                    setShowDatePicker(Platform.OS === 'ios');
                    if (selectedDate) {
                      setFormData({ ...formData, lastSeenDate: selectedDate });
                    }
                  }}
                  maximumDate={new Date()}
                />
              )}
            </View>

            {/* Time */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>
                {isReturn ? 'Time Found' : 'Time Last Seen'} *
              </Text>
              <TouchableOpacity
                style={styles.dateButton}
                onPress={() => setShowTimePicker(true)}
              >
                <MaterialCommunityIcons name="clock-outline" size={20} color="#6b7280" />
                <Text style={styles.dateButtonText}>
                  {formData.lastSeenTime.toLocaleTimeString('en-US', { 
                    hour: 'numeric', 
                    minute: '2-digit',
                    hour12: true 
                  })}
                </Text>
              </TouchableOpacity>
              {showTimePicker && (
                <DateTimePicker
                  value={formData.lastSeenTime}
                  mode="time"
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={(event, selectedTime) => {
                    setShowTimePicker(Platform.OS === 'ios');
                    if (selectedTime) {
                      setFormData({ ...formData, lastSeenTime: selectedTime });
                    }
                  }}
                />
              )}
            </View>

            {/* Location Building */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>
                {isReturn ? 'Location Building Where Found' : 'Location Building Last Seen'} *
              </Text>
              <View style={styles.categoryGrid}>
                {CAMPUS_BUILDINGS.map((building) => (
                  <TouchableOpacity
                    key={building}
                    style={[
                      styles.categoryChip,
                      formData.lastSeenLocationBuilding === building && styles.categoryChipActive,
                    ]}
                    onPress={() => setFormData({ ...formData, lastSeenLocationBuilding: building })}
                  >
                    <Text
                      style={[
                        styles.categoryChipText,
                        formData.lastSeenLocationBuilding === building && styles.categoryChipTextActive,
                      ]}
                    >
                      {building}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Location Details */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Specific Location (Optional)</Text>
              <TextInput
                style={styles.textInput}
                value={formData.lastSeenLocationDetails}
                onChangeText={(text) => setFormData({ ...formData, lastSeenLocationDetails: text })}
                placeholder="e.g., 2nd floor near computers, beside the entrance"
                placeholderTextColor="#9ca3af"
              />
            </View>

            <View style={[styles.inputGroup, { marginBottom: 0 }]}>
              <Text style={styles.inputLabel}>
                Describe distinctive features <Text style={styles.requiredAsterisk}>*</Text>
              </Text>
              <TextInput
                style={[styles.textInput, styles.textArea]}
                value={formData.distinctiveFeatures}
                onChangeText={(text) => setFormData({ ...formData, distinctiveFeatures: text })}
                placeholder="e.g., Blue keychain, scratch on the back, etc."
                placeholderTextColor="#9ca3af"
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>

            {/* Verification Questions (if any) */}
            {questions.length > 0 && (
              <View style={styles.verificationSection}>
                <View style={styles.sectionDivider} />
                <Text style={styles.sectionTitle}>Verification Questions</Text>
                <Text style={styles.sectionSubtitle}>
                  {isReturn 
                    ? 'The owner has set these questions. Answer them accurately to prove you found this item.' 
                    : 'Answer these questions to help verify you are the owner.'}
                </Text>

                <View style={styles.infoBox}>
                  <MaterialCommunityIcons name="shield-check" size={20} color="#1e3a8a" />
                  <Text style={styles.infoText}>
                    Your answers will be reviewed by the {isReturn ? 'owner' : 'finder'} to verify authenticity.
                  </Text>
                </View>

                {questions.map((question, index) => (
                  <View key={question.id} style={styles.inputGroup}>
                    <Text style={styles.questionLabel}>
                      Question {index + 1} <Text style={styles.requiredAsterisk}>*</Text>
                    </Text>
                    <Text style={styles.questionText}>{question.question}</Text>
                    <TextInput
                      style={[styles.textInput, styles.answerInput]}
                      value={formData.customAnswers[index]}
                      onChangeText={(text) => updateCustomAnswer(index, text)}
                      placeholder="Type your answer here..."
                      placeholderTextColor="#9ca3af"
                      multiline
                      numberOfLines={3}
                      textAlignVertical="top"
                    />
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* Step 3: Supporting Photos */}
        {step === 3 && (

          <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>Supporting Photos (Optional)</Text>
            <Text style={styles.stepSubtitle}>
              Add photos that can help verify ownership (e.g., receipts, similar items)
            </Text>

            <View style={styles.photoGrid}>
              {formData.proofPhotos.map((photo, index) => (
                <View key={index} style={styles.photoContainer}>
                  <Image source={{ uri: photo }} style={styles.photo} />
                  <TouchableOpacity
                    style={styles.removePhoto}
                    onPress={() => removePhoto(index)}
                  >
                    <MaterialCommunityIcons name="close" size={16} color="white" />
                  </TouchableOpacity>
                </View>
              ))}
              {formData.proofPhotos.length < 3 && (
                <TouchableOpacity style={styles.photoUpload} onPress={pickImage}>
                  <MaterialCommunityIcons name="camera-plus" size={32} color="#6b7280" />
                  <Text style={styles.photoUploadText}>Add Photo</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}

        {/* Step 5: Review */}
        {step === totalSteps && (
          <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>
              {isReturn ? 'Review Return Details' : 'Review Your Claim'}
            </Text>
            <Text style={styles.stepSubtitle}>Please verify all information before submitting</Text>

            <View style={styles.reviewCard}>
              <Text style={styles.reviewLabel}>Item</Text>
              <Text style={styles.reviewValue}>{item.title}</Text>
            </View>

            <View style={styles.reviewCard}>
              <Text style={styles.reviewLabel}>
                {isReturn ? 'Found Location' : 'Last Seen Location'}
              </Text>
              <Text style={styles.reviewValue}>
                {formData.lastSeenLocationDetails 
                  ? `${formData.lastSeenLocationBuilding} - ${formData.lastSeenLocationDetails}`
                  : formData.lastSeenLocationBuilding}
              </Text>
            </View>

            <View style={styles.reviewCard}>
              <Text style={styles.reviewLabel}>
                {isReturn ? 'Found Date & Time' : 'Last Seen Date & Time'}
              </Text>
              <Text style={styles.reviewValue}>
                {formData.lastSeenDate.toLocaleDateString('en-US', { 
                  year: 'numeric', 
                  month: 'long', 
                  day: 'numeric' 
                })} at {formData.lastSeenTime.toLocaleTimeString('en-US', { 
                  hour: 'numeric', 
                  minute: '2-digit',
                  hour12: true 
                })}
              </Text>
            </View>

            <View style={styles.reviewCard}>
              <Text style={styles.reviewLabel}>Distinctive Features</Text>
              <Text style={styles.reviewValue}>{formData.distinctiveFeatures}</Text>
            </View>

            {/* Verification Answers */}
            {questions.length > 0 && (
              <View style={styles.reviewCard}>
                <Text style={styles.reviewLabel}>Verification Question Answers</Text>
                {questions.map((question, index) => (
                  <View key={question.id} style={styles.reviewAnswerItem}>
                    <Text style={styles.reviewQuestionText}>Q{index + 1}: {question.question}</Text>
                    <Text style={styles.reviewAnswerText}>{formData.customAnswers[index]}</Text>
                  </View>
                ))}
              </View>
            )}

            {formData.proofPhotos.length > 0 && (
              <View style={styles.reviewCard}>
                <Text style={styles.reviewLabel}>Supporting Photos</Text>
                <View style={styles.reviewPhotoGrid}>
                  {formData.proofPhotos.map((photo, index) => (
                    <Image 
                      key={index}
                      source={{ uri: photo }} 
                      style={styles.reviewPhoto} 
                    />
                  ))}
                </View>
              </View>
            )}

            <View style={styles.infoBox}>
              <MaterialCommunityIcons name="information" size={20} color="#1e3a8a" />
              <Text style={styles.infoText}>
                {isReturn
                  ? 'Once submitted, the owner will be notified and can review your return offer. They may contact you to arrange the return.'
                  : 'The finder will review your answers. If everything matches, they will approve your claim and contact you for handover.'}
              </Text>
            </View>
          </View>
        )}
      </ScrollView>
      </KeyboardAvoidingView>

      {/* Footer */}
      <View style={styles.footer}>
        {step > 1 && (
          <Button
            onPress={() => setStep(step - 1)}
            variant="outline"
            style={styles.footerButton}
          >
            Back
          </Button>
        )}
        <Button
          onPress={handleNext}
          disabled={!canProceed()}
          loading={submitting}
          style={step === 1 ? { ...styles.footerButton, ...styles.footerButtonFull } : styles.footerButton}
        >
          {step === totalSteps ? 'Submit' : 'Continue'}
        </Button>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'white',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6b7280',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#dc2626',
    marginTop: 16,
    marginBottom: 24,
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    backgroundColor: 'white',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 100,
  },
  stepContainer: {
    gap: 20,
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  stepSubtitle: {
    fontSize: 16,
    color: '#6b7280',
    marginTop: -12,
  },
  itemPreview: {
    backgroundColor: 'white',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#e5e7eb',
    padding: 16,
    flexDirection: 'row',
    gap: 16,
  },
  previewImage: {
    width: 80,
    height: 80,
    borderRadius: 12,
    backgroundColor: '#f3f4f6',
  },
  previewInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  previewTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#0f172a',
    marginBottom: 4,
  },
  previewCategory: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4,
  },
  previewLocation: {
    fontSize: 14,
    color: '#9ca3af',
  },
  warningBox: {
    flexDirection: 'row',
    backgroundColor: '#fffbeb',
    borderWidth: 1,
    borderColor: '#fbbf24',
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  warningText: {
    flex: 1,
    fontSize: 14,
    color: '#92400e',
    lineHeight: 20,
  },
  warningBold: {
    fontWeight: '700',
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: '#dbeafe',
    borderWidth: 1,
    borderColor: '#93c5fd',
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: '#1e3a8a',
    lineHeight: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  verificationSection: {
    marginTop: 24,
    gap: 16,
  },
  sectionDivider: {
    height: 1,
    backgroundColor: '#e5e7eb',
    marginVertical: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 20,
    marginBottom: 8,
  },
  inputLabel: {
    fontSize: 15,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  requiredAsterisk: {
    color: '#dc2626',
    fontWeight: '600',
  },
  textInput: {
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
    fontSize: 16,
    color: '#1f2937',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'transparent',
    gap: 12,
  },
  dateButtonText: {
    fontSize: 16,
    color: '#1f2937',
    flex: 1,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  categoryChipActive: {
    backgroundColor: '#1e3a8a',
    borderColor: '#1e3a8a',
  },
  categoryChipText: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
  },
  categoryChipTextActive: {
    color: 'white',
  },
  textArea: {
    minHeight: 100,
    paddingTop: 14,
    textAlignVertical: 'top',
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  photoContainer: {
    width: 100,
    height: 100,
    position: 'relative',
  },
  photo: {
    width: '100%',
    height: '100%',
    borderRadius: 12,
    backgroundColor: '#f3f4f6',
  },
  removePhoto: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#dc2626',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoUpload: {
    width: 100,
    height: 100,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#e5e7eb',
    borderStyle: 'dashed',
    backgroundColor: '#f9fafb',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  photoUploadText: {
    fontSize: 12,
    color: '#6b7280',
  },
  reviewCard: {
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 16,
  },
  reviewLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  reviewValue: {
    fontSize: 16,
    color: '#0f172a',
    lineHeight: 22,
  },
  reviewAnswerItem: {
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  reviewQuestionText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4b5563',
    marginBottom: 6,
    lineHeight: 18,
  },
  reviewAnswerText: {
    fontSize: 15,
    color: '#0f172a',
    lineHeight: 21,
  },
  reviewPhotoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  reviewPhoto: {
    width: 100,
    height: 100,
    borderRadius: 12,
    backgroundColor: '#f3f4f6',
  },
  questionLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  questionText: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 12,
    lineHeight: 20,
  },
  answerInput: {
    minHeight: 80,
    paddingTop: 12,
    textAlignVertical: 'top',
  },
  noQuestionsBox: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 48,
    backgroundColor: '#f9fafb',
    borderRadius: 16,
    gap: 12,
  },
  noQuestionsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  noQuestionsText: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  footer: {
    flexDirection: 'row',
    padding: 24,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    backgroundColor: 'white',
  },
  footerButton: {
    flex: 1,
  },
  footerButtonFull: {
    flex: 1,
  },
});
