import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
  TextInput,
  Alert,
  Modal,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { getUserItems, getUserClaims, updateProfile } from '../utils/api';

export default function ProfileScreen() {
  const navigation = useNavigation();
  const { profile, user, loading: authLoading, signOut, refreshProfile } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [newPseudonym, setNewPseudonym] = useState('');
  const [saving, setSaving] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadProfileData();
    }, [user])
  );

  const loadProfileData = async () => {
    setRefreshing(false);
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadProfileData();
  };

  const handleEditPseudonym = () => {
    setNewPseudonym(profile?.pseudonym || '');
    setEditModalVisible(true);
  };

  const handleSavePseudonym = async () => {
    if (!user || !newPseudonym.trim()) {
      Alert.alert('Error', 'Please enter a valid pseudonym');
      return;
    }

    try {
      setSaving(true);
      await updateProfile(user.id, { pseudonym: newPseudonym.trim() });
      await refreshProfile();
      setEditModalVisible(false);
      Alert.alert('Success', 'Pseudonym updated successfully');
    } catch (error) {
      console.error('Error updating pseudonym:', error);
      Alert.alert('Error', 'Failed to update pseudonym. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    try {
      console.log('Logging out...');
      await signOut();
      console.log('Sign out successful, resetting navigation...');
      // Reset navigation stack to prevent going back to authenticated screens
      navigation.reset({
        index: 0,
        routes: [{ name: 'Welcome' as never }],
      });
    } catch (error) {
      console.error('Logout error:', error);
      Alert.alert('Error', 'Failed to log out. Please try again.');
    }
  };

  const getAvatarLetter = () => {
    if (profile?.pseudonym) {
      return profile.pseudonym.charAt(profile.pseudonym.startsWith('@') ? 1 : 0).toUpperCase();
    }
    return 'S';
  };

  const getVerificationBadge = () => {
    if (!profile) return null;
    
    const badges = {
      Verified: { 
        icon: 'check-decagram',
        text: 'Verified', 
        color: '#10b981', 
        bgColor: '#d1fae5' 
      },
      Pending: { 
        icon: 'clock-outline',
        text: 'Pending Verification', 
        color: '#f59e0b', 
        bgColor: '#fef3c7' 
      },
      Rejected: { 
        icon: 'close-circle',
        text: 'Verification Rejected', 
        color: '#dc2626', 
        bgColor: '#fee2e2' 
      },
    };

    const badge = badges[profile.verification_status];
    
    return (
      <View style={[styles.verifiedBadge, { backgroundColor: badge.bgColor }]}>
        <MaterialCommunityIcons name={badge.icon as any} size={16} color={badge.color} />
        <Text style={[styles.verifiedText, { color: badge.color }]}>{badge.text}</Text>
      </View>
    );
  };

  const getMemberSinceDate = () => {
    if (!profile?.created_at) return 'Recently joined';
    const date = new Date(profile.created_at);
    return `Member since ${date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`;
  };

  if (authLoading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color="#1e3a8a" />
      </View>
    );
  }

  const ProfileOption = ({ icon, title, onPress }: { icon: string; title: string; onPress?: () => void }) => (
    <TouchableOpacity
      onPress={onPress}
      style={styles.optionItem}
      activeOpacity={0.7}
    >
      <View style={styles.optionLeft}>
        <View style={styles.iconContainer}>
          <MaterialCommunityIcons name={icon as any} size={20} color="white" />
        </View>
        <Text style={styles.optionTitle}>{title}</Text>
      </View>
      <MaterialCommunityIcons name="chevron-right" size={24} color="#9ca3af" />
    </TouchableOpacity>
  );

  return (
  <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      <View style={styles.container}>
      <ScrollView 
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#1e3a8a']} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <MaterialCommunityIcons name="arrow-left" size={24} color="#1e293b" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Profile</Text>
            <View style={{ width: 24 }} />
          </View>

          {/* Profile Card */}
          <View style={styles.profileCard}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{getAvatarLetter()}</Text>
            </View>
            <Text style={styles.userName}>{profile?.pseudonym || 'Unknown User'}</Text>
            <Text style={styles.userEmail}>{profile?.email || 'No email'}</Text>
            <Text style={styles.memberSince}>{getMemberSinceDate()}</Text>
            {getVerificationBadge()}
          </View>

          {/* Options */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>ACCOUNT</Text>
            <ProfileOption icon="account-edit" title="Edit Pseudonym" onPress={handleEditPseudonym} />
            <ProfileOption icon="shield-check" title="Verification Status" />
            <ProfileOption icon="bell" title="Notifications" />
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>ACTIVITY</Text>
            <ProfileOption icon="clipboard-list" title="My Posts" />
            <ProfileOption icon="history" title="Activity History" />
            <ProfileOption icon="package-variant" title="Returns" />
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>MORE</Text>
            <ProfileOption icon="file-document" title="Terms of Service" />
            <ProfileOption icon="shield-account" title="Privacy Policy" />
            <ProfileOption icon="help-circle" title="Help & Support" />
            <ProfileOption icon="information" title="About" />
          </View>

          {/* Logout Button */}
          <TouchableOpacity
            onPress={handleLogout}
            style={styles.logoutButton}
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons name="logout" size={20} color="#dc2626" />
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Edit Pseudonym Modal */}
      <Modal
        visible={editModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Pseudonym</Text>
              <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                <MaterialCommunityIcons name="close" size={24} color="#6b7280" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalLabel}>New Pseudonym</Text>
            <TextInput
              style={styles.modalInput}
              value={newPseudonym}
              onChangeText={setNewPseudonym}
              placeholder="Enter your pseudonym"
              placeholderTextColor="#9ca3af"
              autoFocus
            />

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.modalButtonSecondary}
                onPress={() => setEditModalVisible(false)}
              >
                <Text style={styles.modalButtonSecondaryText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalButtonPrimary}
                onPress={handleSavePseudonym}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <Text style={styles.modalButtonPrimaryText}>Save</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 24,
    paddingVertical: 24,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  profileCard: {
    backgroundColor: 'white',
    borderRadius: 24,
    padding: 24,
    marginBottom: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  avatar: {
    width: 96,
    height: 96,
    backgroundColor: '#1e3a8a',
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  avatarText: {
    color: 'white',
    fontSize: 40,
    fontWeight: 'bold',
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#0f172a',
    marginBottom: 4,
  },
  userHandle: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 8,
  },
  memberSince: {
    fontSize: 13,
    color: '#9ca3af',
    marginBottom: 12,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  verifiedText: {
    fontSize: 12,
    fontWeight: '600',
  },
  section: {
    marginBottom: 16,
  },
  sectionTitle: {
    color: '#6b7280',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 40,
    height: 40,
    backgroundColor: '#1e3a8a',
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  optionTitle: {
    color: '#0f172a',
    fontWeight: '500',
  },
  logoutButton: {
    backgroundColor: '#fef2f2',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutText: {
    color: '#dc2626',
    fontWeight: '600',
    marginLeft: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: 'white',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  modalLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  modalInput: {
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
    fontSize: 16,
    color: '#1f2937',
    marginBottom: 24,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButtonSecondary: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
  },
  modalButtonSecondaryText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6b7280',
  },
  modalButtonPrimary: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#1e3a8a',
    alignItems: 'center',
  },
  modalButtonPrimaryText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
});
