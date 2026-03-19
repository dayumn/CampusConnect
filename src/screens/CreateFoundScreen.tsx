import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Image,
  TextInput,
  Alert,
  Switch,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { createItem, createVerificationQuestions, uploadItemImage } from '../utils/api';
import { StepIndicator } from '../components/ui/StepIndicator';
import { Button } from '../components/ui/button';

type CreateFoundNavigationProp = NativeStackNavigationProp<RootStackParamList, 'CreateFound'>;

const CATEGORIES = [
  'Electronics',
  'Personal Items',
  'Documents',
  'Accessories',
  'Clothing',
  'Books',
  'Keys',
  'Others',
];

interface FormData {
  photos: string[];
  category: string;
  title: string;
  description: string;
  foundDate: Date;
  foundTime: Date;
  foundLocationBuilding: string;
  foundLocationDetails: string;
  willHandOver: boolean;
  verificationQuestions: string[];
}

export default function CreateFoundScreen() {
  const navigation = useNavigation<CreateFoundNavigationProp>();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState<FormData>({
    photos: [],
    category: '',
    title: '',
    description: '',
    foundDate: new Date(),
    foundTime: new Date(),
    foundLocationBuilding: '',
    foundLocationDetails: '',
    willHandOver: true,
    verificationQuestions: ['', '', ''],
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
        photos: [...prev.photos, ...newPhotos].slice(0, 3),
      }));
    }
  };

  const removePhoto = (index: number) => {
    setFormData(prev => ({
      ...prev,
      photos: prev.photos.filter((_, i) => i !== index),
    }));
  };

  const updateQuestion = (index: number, value: string) => {
    setFormData(prev => {
      const updated = [...prev.verificationQuestions];
      updated[index] = value;
      return { ...prev, verificationQuestions: updated };
    });
  };

  const canProceed = () => {
    switch (step) {
      case 1:
        return formData.photos.length > 0 && formData.category && formData.title && formData.description;
      case 2:
        return formData.foundDate && formData.foundTime && formData.foundLocationBuilding;
      case 3:
        return true; // Handover and questions are optional
      default:
        return false;
    }
  };

  const handleNext = () => {
    if (step < 3) {
      setStep(step + 1);
    } else {
      handleSubmit();
    }
  };

  const handleSubmit = async () => {
    try {
      setSubmitting(true);

      // Upload photo to Supabase storage if available
      let imageUrl: string | undefined = undefined;
      if (formData.photos.length > 0 && formData.photos[0]) {
        try {
          imageUrl = await uploadItemImage(formData.photos[0]);
        } catch (error) {
          console.error('Error uploading image:', error);
          Alert.alert('Warning', 'Failed to upload image, but item will be posted without it.');
        }
      }

      // Format location
      const location = formData.foundLocationDetails 
        ? `${formData.foundLocationBuilding} - ${formData.foundLocationDetails}`
        : formData.foundLocationBuilding;

      // Format date and time
      const dateStr = formData.foundDate.toISOString().split('T')[0];
      const timeStr = formData.foundTime.toTimeString().split(' ')[0];
      const dateTimeStr = `${dateStr} ${timeStr}`;

      const newItem = await createItem({
        type: 'found',
        category: formData.category,
        title: formData.title,
        description: formData.description,
        location: location,
        date_lost_found: dateTimeStr,
        image_url: imageUrl,
      });

      // Add verification questions if any were provided
      const nonEmptyQuestions = formData.verificationQuestions.filter(q => q.trim());
      if (nonEmptyQuestions.length > 0) {
        const questionsWithAnswers = nonEmptyQuestions.map(q => ({
          question: q,
          answer: '', // Empty answer - will be filled by claimant
        }));
        await createVerificationQuestions(newItem.id, questionsWithAnswers);
      }

      Alert.alert(
        'Success!',
        'Your found item has been posted. You will be notified when someone claims it.',
        [{ text: 'OK', onPress: () => navigation.navigate('Home') }]
      );
    } catch (error) {
      console.error('Error creating found item:', error);
      Alert.alert('Error', 'Failed to post item. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <MaterialCommunityIcons name="arrow-left" size={24} color="#1e293b" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Report Found Item</Text>
          <View style={{ width: 24 }} />
        </View>
        <StepIndicator currentStep={step} totalSteps={3} />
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
        {/* Step 1: Basic Information */}
        {step === 1 && (
          <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>Item Information</Text>
            <Text style={styles.stepSubtitle}>Provide details about the found item</Text>

            {/* Photos */}
            <View style={styles.section}>
              <View style={styles.labelRow}>
                <Text style={styles.inputLabel}>Photos *</Text>
                <Text style={styles.required}>Required</Text>
              </View>
              <Text style={styles.helperText}>
                Clear photos help owners identify their items faster
              </Text>
              <View style={styles.photoGrid}>
                {formData.photos.map((photo, index) => (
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
                {formData.photos.length < 3 && (
                  <TouchableOpacity style={styles.photoUpload} onPress={pickImage}>
                    <MaterialCommunityIcons name="camera-plus" size={32} color="#6b7280" />
                    <Text style={styles.photoUploadText}>
                      {formData.photos.length === 0 ? 'Add Photo' : 'Add More'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* Category */}
            <View style={styles.section}>
              <Text style={styles.inputLabel}>Category *</Text>
              <View style={styles.categoryGrid}>
                {CATEGORIES.map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[
                      styles.categoryChip,
                      formData.category === cat && styles.categoryChipActive,
                    ]}
                    onPress={() => setFormData({ ...formData, category: cat })}
                  >
                    <Text
                      style={[
                        styles.categoryChipText,
                        formData.category === cat && styles.categoryChipTextActive,
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Title */}
            <View style={styles.section}>
              <Text style={styles.inputLabel}>Item Name *</Text>
              <TextInput
                style={styles.textInput}
                value={formData.title}
                onChangeText={(text) => setFormData({ ...formData, title: text })}
                placeholder="e.g., Blue iPhone 13"
                placeholderTextColor="#9ca3af"
              />
            </View>

            {/* Description */}
            <View style={styles.section}>
              <Text style={styles.inputLabel}>Description *</Text>
              <Text style={styles.helperText}>
                Be specific but don't include sensitive details like PINs or passwords
              </Text>
              <TextInput
                style={[styles.textInput, styles.textArea]}
                value={formData.description}
                onChangeText={(text) => setFormData({ ...formData, description: text })}
                placeholder="Describe the item's appearance, color, brand, condition, etc."
                placeholderTextColor="#9ca3af"
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>
          </View>
        )}

        {/* Step 2: When and Where */}
        {step === 2 && (
          <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>When & Where</Text>
            <Text style={styles.stepSubtitle}>Tell us when and where you found this item</Text>

            {/* Date */}
            <View style={styles.section}>
              <Text style={styles.inputLabel}>Date Found *</Text>
              <TouchableOpacity
                style={styles.dateButton}
                onPress={() => setShowDatePicker(true)}
              >
                <MaterialCommunityIcons name="calendar" size={20} color="#6b7280" />
                <Text style={styles.dateButtonText}>
                  {formData.foundDate.toLocaleDateString('en-US', { 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric' 
                  })}
                </Text>
              </TouchableOpacity>
              {showDatePicker && (
                <DateTimePicker
                  value={formData.foundDate}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={(event, selectedDate) => {
                    setShowDatePicker(Platform.OS === 'ios');
                    if (selectedDate) {
                      setFormData({ ...formData, foundDate: selectedDate });
                    }
                  }}
                  maximumDate={new Date()}
                />
              )}
            </View>

            {/* Time */}
            <View style={styles.section}>
              <Text style={styles.inputLabel}>Time Found *</Text>
              <TouchableOpacity
                style={styles.dateButton}
                onPress={() => setShowTimePicker(true)}
              >
                <MaterialCommunityIcons name="clock-outline" size={20} color="#6b7280" />
                <Text style={styles.dateButtonText}>
                  {formData.foundTime.toLocaleTimeString('en-US', { 
                    hour: 'numeric', 
                    minute: '2-digit',
                    hour12: true 
                  })}
                </Text>
              </TouchableOpacity>
              {showTimePicker && (
                <DateTimePicker
                  value={formData.foundTime}
                  mode="time"
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={(event, selectedTime) => {
                    setShowTimePicker(false);
                    if (selectedTime) {
                      setFormData({ ...formData, foundTime: selectedTime });
                    }
                  }}
                />
              )}
            </View>

            {/* Location Building */}
            <View style={styles.section}>
              <Text style={styles.inputLabel}>Location Building *</Text>
              <View style={styles.categoryGrid}>
                {CAMPUS_BUILDINGS.map((building) => (
                  <TouchableOpacity
                    key={building}
                    style={[
                      styles.categoryChip,
                      formData.foundLocationBuilding === building && styles.categoryChipActive,
                    ]}
                    onPress={() => setFormData({ ...formData, foundLocationBuilding: building })}
                  >
                    <Text
                      style={[
                        styles.categoryChipText,
                        formData.foundLocationBuilding === building && styles.categoryChipTextActive,
                      ]}
                    >
                      {building}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Location Details */}
            <View style={styles.section}>
              <Text style={styles.inputLabel}>Specific Location (Optional)</Text>
              <TextInput
                style={styles.textInput}
                value={formData.foundLocationDetails}
                onChangeText={(text) => setFormData({ ...formData, foundLocationDetails: text })}
                placeholder="e.g., 2nd floor near computers, beside the entrance"
                placeholderTextColor="#9ca3af"
              />
            </View>

            <View style={styles.infoBox}>
              <MaterialCommunityIcons name="map-marker" size={20} color="#1e3a8a" />
              <Text style={styles.infoText}>
                The more specific you are about the location, the easier it will be for the owner to verify they lost it there.
              </Text>
            </View>
          </View>
        )}

        {/* Step 3: Handover & Verification */}
        {step === 3 && (
          <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>Handover & Verification</Text>
            <Text style={styles.stepSubtitle}>
              Set up verification to protect both you and the owner
            </Text>

            {/* Handover Option */}
            <View style={styles.section}>
              <View style={styles.switchRow}>
                <View style={styles.switchInfo}>
                  <Text style={styles.switchLabel}>I will personally handover this item</Text>
                  <Text style={styles.switchHelper}>
                    You'll arrange the handover directly with the owner
                  </Text>
                </View>
                <Switch
                  value={formData.willHandOver}
                  onValueChange={(value) =>
                    setFormData({ ...formData, willHandOver: value })
                  }
                  trackColor={{ false: '#d1d5db', true: '#93c5fd' }}
                  thumbColor={formData.willHandOver ? '#1e3a8a' : '#f3f4f6'}
                />
              </View>
            </View>

            {/* Verification Questions */}
            <View style={styles.section}>
              <Text style={styles.inputLabel}>Custom Verification Questions (Optional)</Text>
              <Text style={styles.helperText}>
                Add up to 3 questions to help verify the real owner. For example, ask about distinctive features only the owner would know.
              </Text>

              {formData.verificationQuestions.map((question, index) => (
                <View key={index} style={styles.questionInput}>
                  <View style={styles.questionHeader}>
                    <Text style={styles.questionNumber}>Question {index + 1}</Text>
                    {question && (
                      <TouchableOpacity onPress={() => updateQuestion(index, '')}>
                        <Text style={styles.clearText}>Clear</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                  <TextInput
                    style={styles.textInput}
                    value={question}
                    onChangeText={(text) => updateQuestion(index, text)}
                    placeholder={`e.g., What color is the keychain attached?`}
                    placeholderTextColor="#9ca3af"
                  />
                </View>
              ))}
            </View>

            <View style={styles.exampleBox}>
              <Text style={styles.exampleTitle}>Good verification questions:</Text>
              <View style={styles.exampleList}>
                <Text style={styles.exampleItem}>• "What's inside the wallet?"</Text>
                <Text style={styles.exampleItem}>• "What color is the phone case?"</Text>
                <Text style={styles.exampleItem}>• "What's the wallpaper on the device?"</Text>
                <Text style={styles.exampleItem}>• "What brand is the item?"</Text>
              </View>
            </View>

            <View style={styles.warningBox}>
              <MaterialCommunityIcons name="shield-check" size={20} color="#10b981" />
              <Text style={styles.warningText}>
                <Text style={styles.warningBold}>Verification helps: </Text>
                These questions ensure only the real owner can claim the item. You can approve or reject claims based on their answers.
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
          style={styles.footerButton}
        >
          {step === 3 ? 'Post Item' : 'Continue'}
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
  header: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    backgroundColor: 'white'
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
    gap: 24,
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  stepSubtitle: {
    fontSize: 16,
    color: '#6b7280',
    marginTop: -16,
  },
  section: {
    gap: 8,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inputLabel: {
    fontSize: 15,
    fontWeight: '500',
    color: '#374151',
  },
  requiredAsterisk: {
    color: '#dc2626',
    fontWeight: '600',
  },
  required: {
    fontSize: 13,
    color: '#dc2626',
  },
  helperText: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: -4,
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
    borderWidth: 2,
    borderColor: 'transparent',
  },
  categoryChipActive: {
    backgroundColor: '#dbeafe',
    borderColor: '#1e3a8a',
  },
  categoryChipText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6b7280',
  },
  categoryChipTextActive: {
    color: '#1e3a8a',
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
  textArea: {
    minHeight: 120,
    paddingTop: 14,
    textAlignVertical: 'top',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f9fafb',
    padding: 16,
    borderRadius: 12,
  },
  switchInfo: {
    flex: 1,
    marginRight: 16,
  },
  switchLabel: {
    fontSize: 15,
    fontWeight: '500',
    color: '#0f172a',
    marginBottom: 4,
  },
  switchHelper: {
    fontSize: 13,
    color: '#6b7280',
  },
  questionInput: {
    gap: 8,
  },
  questionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  questionNumber: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6b7280',
    textTransform: 'uppercase',
  },
  clearText: {
    fontSize: 13,
    color: '#1e3a8a',
    fontWeight: '500',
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
  warningBox: {
    flexDirection: 'row',
    backgroundColor: '#d1fae5',
    borderWidth: 1,
    borderColor: '#6ee7b7',
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  warningText: {
    flex: 1,
    fontSize: 14,
    color: '#065f46',
    lineHeight: 20,
  },
  warningBold: {
    fontWeight: '700',
  },
  exampleBox: {
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 16,
  },
  exampleTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  exampleList: {
    gap: 6,
  },
  exampleItem: {
    fontSize: 14,
    color: '#6b7280',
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
