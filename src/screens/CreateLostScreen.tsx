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
import { createItem, uploadItemImage } from '../utils/api';
import { StepIndicator } from '../components/ui/StepIndicator';
import { Button } from '../components/ui/button';

type CreateLostNavigationProp = NativeStackNavigationProp<RootStackParamList, 'CreateLost'>;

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
  lastSeenDate: Date;
  lastSeenTime: Date;
  lastSeenLocationBuilding: string;
  lastSeenLocationDetails: string;
  distinctiveCharacteristics: string;
}

export default function CreateLostScreen() {
  const navigation = useNavigation<CreateLostNavigationProp>();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState<FormData>({
    photos: [],
    category: '',
    title: '',
    description: '',
    lastSeenDate: new Date(),
    lastSeenTime: new Date(),
    lastSeenLocationBuilding: '',
    lastSeenLocationDetails: '',
    distinctiveCharacteristics: '',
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

  const canProceed = () => {
    switch (step) {
      case 1:
        return formData.category && formData.title && formData.description;
      case 2:
        return formData.lastSeenDate && formData.lastSeenTime && formData.lastSeenLocationBuilding;
      case 3:
        return formData.distinctiveCharacteristics.trim().length > 0;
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
      const location = formData.lastSeenLocationDetails 
        ? `${formData.lastSeenLocationBuilding} - ${formData.lastSeenLocationDetails}`
        : formData.lastSeenLocationBuilding;

      // Format date and time
      const dateStr = formData.lastSeenDate.toISOString().split('T')[0];
      const timeStr = formData.lastSeenTime.toTimeString().split(' ')[0];
      const dateTimeStr = `${dateStr} ${timeStr}`;

      await createItem({
        type: 'lost',
        category: formData.category,
        title: formData.title,
        description: `${formData.description}\n\nDistinctive Features: ${formData.distinctiveCharacteristics}`,
        location: location,
        date_lost_found: dateTimeStr,
        image_url: imageUrl,
      });

      Alert.alert(
        'Success!',
        'Your lost item has been posted. You will be notified if someone finds it.',
        [{ text: 'OK', onPress: () => navigation.navigate('Home') }]
      );
    } catch (error) {
      console.error('Error creating lost item:', error);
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
          <Text style={styles.headerTitle}>Report Lost Item</Text>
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
            <Text style={styles.stepSubtitle}>Provide details about the lost item</Text>

            {/* Photos */}
            <View style={styles.section}>
              <View style={styles.labelRow}>
                <Text style={styles.inputLabel}>Photos (Optional)</Text>
                <Text style={styles.optional}>Optional</Text>
              </View>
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
                    <Text style={styles.photoUploadText}>Add Photo</Text>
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
              <TextInput
                style={[styles.textInput, styles.textArea]}
                value={formData.description}
                onChangeText={(text) => setFormData({ ...formData, description: text })}
                placeholder="Provide a detailed description of the item"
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
            <Text style={styles.stepSubtitle}>Tell us when and where you last saw this item</Text>

            {/* Date */}
            <View style={styles.section}>
              <Text style={styles.inputLabel}>Date Last Seen *</Text>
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
            <View style={styles.section}>
              <Text style={styles.inputLabel}>Time Last Seen *</Text>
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
                    setShowTimePicker(false);
                    if (selectedTime) {
                      setFormData({ ...formData, lastSeenTime: selectedTime });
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
            <View style={styles.section}>
              <Text style={styles.inputLabel}>Specific Location (Optional)</Text>
              <TextInput
                style={styles.textInput}
                value={formData.lastSeenLocationDetails}
                onChangeText={(text) => setFormData({ ...formData, lastSeenLocationDetails: text })}
                placeholder="e.g., 2nd floor near computers, beside the entrance"
                placeholderTextColor="#9ca3af"
              />
            </View>

            <View style={styles.infoBox}>
              <MaterialCommunityIcons name="lightbulb-on" size={20} color="#1e3a8a" />
              <Text style={styles.infoText}>
                Be as specific as possible. The more details you provide, the easier it will be for someone to identify your item.
              </Text>
            </View>
          </View>
        )}

        {/* Step 3: Distinctive Characteristics */}
        {step === 3 && (
          <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>Distinctive Characteristics</Text>
            <Text style={styles.stepSubtitle}>
              Help us identify your item by describing unique features
            </Text>

            <View style={styles.section}>
              <Text style={styles.inputLabel}>What makes this item unique? *</Text>
              <TextInput
                style={[styles.textInput, styles.textArea]}
                value={formData.distinctiveCharacteristics}
                onChangeText={(text) =>
                  setFormData({ ...formData, distinctiveCharacteristics: text })
                }
                placeholder="e.g., Has a blue case with a scratch on the corner, custom wallpaper, red keychain attached"
                placeholderTextColor="#9ca3af"
                multiline
                numberOfLines={6}
                textAlignVertical="top"
              />
            </View>

            <View style={styles.exampleBox}>
              <Text style={styles.exampleTitle}>Examples of distinctive features:</Text>
              <View style={styles.exampleList}>
                <Text style={styles.exampleItem}>• Scratches, dents, or wear marks</Text>
                <Text style={styles.exampleItem}>• Custom decorations or stickers</Text>
                <Text style={styles.exampleItem}>• Unique accessories attached</Text>
                <Text style={styles.exampleItem}>• Specific brand, model, or color</Text>
                <Text style={styles.exampleItem}>• Serial numbers or engravings</Text>
              </View>
            </View>

            <View style={styles.warningBox}>
              <MaterialCommunityIcons name="shield-check" size={20} color="#10b981" />
              <Text style={styles.warningText}>
                <Text style={styles.warningBold}>Privacy Tip: </Text>
                Don't include sensitive information like passwords, PINs, or private content in your description.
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
  optional: {
    fontSize: 13,
    color: '#9ca3af',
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
  textArea: {
    minHeight: 120,
    paddingTop: 14,
    textAlignVertical: 'top',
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
