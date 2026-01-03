import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Image } from 'expo-image';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { getItemById, getUserClaims } from '../utils/api';
import { useAuth } from '../contexts/AuthContext';
import { Item, Claim } from '../utils/client';

type ItemDetailRouteProp = RouteProp<RootStackParamList, 'ItemDetail'>;
type ItemDetailNavigationProp = NativeStackNavigationProp<RootStackParamList, 'ItemDetail'>;

export default function ItemDetailScreen() {
  const navigation = useNavigation<ItemDetailNavigationProp>();
  const route = useRoute<ItemDetailRouteProp>();
  const { itemId } = route.params;
  const { user } = useAuth();
  
  const [item, setItem] = useState<Item | null>(null);
  const [loading, setLoading] = useState(true);
  const [userClaims, setUserClaims] = useState<Claim[]>([]);

  useEffect(() => {
    loadItem();
    if (user) {
      loadUserClaims();
    }
  }, [itemId, user]);

  const loadItem = async () => {
    try {
      setLoading(true);
      const fetchedItem = await getItemById(itemId);
      setItem(fetchedItem);
    } catch (error) {
      console.error('Error loading item:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadUserClaims = async () => {
    if (!user) return;
    try {
      const claims = await getUserClaims(user.id);
      setUserClaims(claims);
    } catch (error) {
      console.error('Error loading claims:', error);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#1e3a8a" />
          <Text style={styles.loadingText}>Loading item...</Text>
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
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const isOwner = user?.id === item.posted_by;
  const isLost = item.type === 'lost';
  
  // Check if user already has a claim for this item
  const existingClaim = userClaims.find(claim => claim.item_id === item.id);
  const hasExistingClaim = !!existingClaim;
  const canClaim = !isOwner && !hasExistingClaim;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <MaterialCommunityIcons name="arrow-left" size={24} color="#1e293b" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Item Details</Text>
            <View style={{ width: 24 }} />
          </View>
        </View>

        {/* Content */}
        <View style={styles.content}>
          {/* Item Image */}
          {item.image_url && (
            <View style={styles.imageContainer}>
              <Image 
                source={{ uri: item.image_url }} 
                style={styles.itemImage}
                contentFit="cover"
                transition={300}
                cachePolicy="disk"
                placeholder={require('../../assets/placeholder.png')}
              />
            </View>
          )}

          {/* Status Badge */}
          <View style={styles.badgeRow}>
            <View style={[styles.statusBadge, isLost ? styles.lostBadge : styles.foundBadge]}>
              <MaterialCommunityIcons 
                name={isLost ? 'alert-circle' : 'check-circle'} 
                size={12} 
                color={isLost ? '#dc2626' : '#10b981'}
                style={styles.badgeIcon}
              />
              <Text style={[styles.statusText, isLost ? styles.lostText : styles.foundText]}>
                {isLost ? 'LOST' : 'FOUND'}
              </Text>
            </View>
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryText}>{item.category}</Text>
            </View>
          </View>

          {/* Title & Description */}
          <Text style={styles.title}>{item.title}</Text>
          
          {/* Disclaimer for found items about hidden details */}
          {!isLost && isOwner && (
            <View style={styles.disclaimerCard}>
              <MaterialCommunityIcons name="information" size={20} color="#1e3a8a" />
              <Text style={styles.disclaimerText}>
                Note: Item details are hidden from other users to ensure fair verification. They can only see the title and category.
              </Text>
            </View>
          )}
          
          {/* Hide description and details for found items from non-owners */}
          {(isOwner || isLost) ? (
            <>
              <Text style={styles.description}>{item.description}</Text>

              {/* Details */}
              <View style={styles.detailsCard}>
                <View style={styles.detailRow}>
                  <MaterialCommunityIcons name="map-marker" size={20} color="#6b7280" />
                  <Text style={styles.detailText}>{item.location}</Text>
                </View>
                <View style={styles.detailRow}>
                  <MaterialCommunityIcons name="calendar" size={20} color="#6b7280" />
                  <Text style={styles.detailText}>
                    {new Date(item.date_lost_found).toLocaleDateString('en-US', { 
                      month: 'long', 
                      day: 'numeric', 
                      year: 'numeric' 
                    })}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <MaterialCommunityIcons 
                    name={item.status === 'Open' ? 'progress-clock' : 'check-circle'} 
                    size={20} 
                    color={item.status === 'Open' ? '#f59e0b' : '#10b981'} 
                  />
                  <Text style={styles.detailText}>{item.status}</Text>
                </View>
              </View>
            </>
          ) : (
            <View style={styles.hiddenInfoCard}>
              <MaterialCommunityIcons name="lock" size={24} color="#6b7280" />
              <Text style={styles.hiddenInfoTitle}>Details Hidden</Text>
              <Text style={styles.hiddenInfoText}>
                Item details are hidden to ensure fair verification. Submit a claim with accurate information to prove ownership.
              </Text>
            </View>
          )}

          {/* Poster Info */}
          <View style={styles.posterCard}>
            <Text style={styles.posterLabel}>POSTED BY</Text>
            <View style={styles.posterRow}>
              <View style={styles.posterAvatar}>
                <Text style={styles.posterAvatarText}>
                  {item.profile?.pseudonym?.charAt(0)?.toUpperCase() || 'U'}
                </Text>
              </View>
              <View style={styles.posterInfo}>
                <Text style={styles.posterName}>
                  {item.profile?.pseudonym || 'Anonymous Student'}
                </Text>
                <View style={styles.verificationRow}>
                  {item.profile?.verification_status === 'Verified' && (
                    <>
                      <MaterialCommunityIcons name="check-decagram" size={14} color="#10b981" />
                      <Text style={styles.verifiedText}>Verified Member</Text>
                    </>
                  )}
                  {item.profile?.verification_status === 'Pending' && (
                    <>
                      <MaterialCommunityIcons name="clock-outline" size={14} color="#f59e0b" />
                      <Text style={styles.pendingText}>Pending Verification</Text>
                    </>
                  )}
                </View>
              </View>
            </View>
          </View>

          {/* Action Buttons */}
          <View style={styles.actions}>
            {!isOwner && (
              <>
                {canClaim ? (
                  <TouchableOpacity
                    style={styles.primaryButton}
                    activeOpacity={0.8}
                    onPress={() => {
                      if (isLost) {
                        navigation.navigate('ClaimFlow', { itemId: item.id, itemType: 'lost' });
                      } else {
                        navigation.navigate('ClaimFlow', { itemId: item.id, itemType: 'found' });
                      }
                    }}
                  >
                    <View style={styles.buttonContent}>
                      <MaterialCommunityIcons 
                        name={isLost ? 'hand-back-right' : 'hand-front-right'} 
                        size={20} 
                        color="white" 
                      />
                      <Text style={styles.primaryButtonText}>
                        {isLost ? "I'll Return This" : "Claim This Item"}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ) : (
                  <View style={styles.disabledButton}>
                    <MaterialCommunityIcons 
                      name="check-circle" 
                      size={20} 
                      color="#6b7280" 
                    />
                    <Text style={styles.disabledButtonText}>
                      {existingClaim?.status === 'Approved' 
                        ? (isLost ? 'Return Approved - Check Activity' : 'Claim Approved - Check Activity')
                        : existingClaim?.status === 'Pending'
                        ? (isLost ? 'Return Pending - Awaiting Review' : 'Claim Pending - Awaiting Review')
                        : (isLost ? 'You already submitted a return' : 'You already claimed this item')}
                    </Text>
                  </View>
                )}

                <TouchableOpacity
                  style={styles.secondaryButton}
                  activeOpacity={0.8}
                  onPress={() => {
                    // Navigate to chat with owner
                    console.log('Message owner');
                  }}
                >
                  <View style={styles.buttonContent}>
                    <MaterialCommunityIcons name="message-text" size={20} color="#1e3a8a" />
                    <Text style={styles.secondaryButtonText}>Message Reporter</Text>
                  </View>
                </TouchableOpacity>
              </>
            )}

            {isOwner && (
              <View style={styles.ownerSection}>
                <View style={styles.ownerBadge}>
                  <MaterialCommunityIcons name="account-circle" size={20} color="#1e3a8a" />
                  <Text style={styles.ownerBadgeText}>You posted this item</Text>
                </View>
                <TouchableOpacity
                  style={styles.secondaryButton}
                  activeOpacity={0.8}
                  onPress={() => {
                    navigation.navigate('ViewClaims', { itemId: item.id });
                  }}
                >
                  <View style={styles.buttonContent}>
                    <MaterialCommunityIcons name="clipboard-list" size={20} color="#1e3a8a" />
                    <Text style={styles.secondaryButtonText}>
                      {isLost ? 'View Returns' : 'View Claims'}
                    </Text>
                  </View>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'white',
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    color: '#6b7280',
    fontSize: 16,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorText: {
    marginTop: 16,
    fontSize: 18,
    fontWeight: '600',
    color: '#dc2626',
  },
  backButton: {
    marginTop: 24,
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: '#1e3a8a',
    borderRadius: 8,
  },
  backButtonText: {
    color: 'white',
    fontWeight: '600',
  },
  header: {
    paddingHorizontal: 24,
    paddingVertical: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  content: {
    paddingHorizontal: 24,
    paddingVertical: 24,
  },
  imageContainer: {
    marginBottom: 24,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#f1f5f9',
  },
  itemImage: {
    width: '100%',
    height: 250,
    resizeMode: 'cover',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9999,
    marginRight: 12,
  },
  lostBadge: {
    backgroundColor: '#fee2e2',
  },
  foundBadge: {
    backgroundColor: '#d1fae5',
  },
  badgeIcon: {
    marginRight: 4,
  },
  statusText: {
    fontWeight: '600',
    fontSize: 12,
  },
  lostText: {
    color: '#dc2626',
  },
  foundText: {
    color: '#10b981',
  },
  categoryBadge: {
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  categoryText: {
    color: '#6b7280',
    fontSize: 14,
  },
  title: {
    fontSize: 30,
    fontWeight: 'bold',
    color: '#0f172a',
    marginBottom: 12,
  },
  disclaimerCard: {
    flexDirection: 'row',
    backgroundColor: '#dbeafe',
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: '#93c5fd',
  },
  disclaimerText: {
    flex: 1,
    fontSize: 13,
    color: '#1e3a8a',
    lineHeight: 18,
  },
  description: {
    color: '#6b7280',
    marginBottom: 24,
    lineHeight: 24,
    fontSize: 16,
  },
  disclaimerCard: {
    flexDirection: 'row',
    backgroundColor: '#dbeafe',
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: '#93c5fd',
  },
  disclaimerText: {
    flex: 1,
    fontSize: 13,
    color: '#1e3a8a',
    lineHeight: 18,
  },
  detailsCard: {
    backgroundColor: '#f9fafb',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  detailText: {
    color: '#374151',
    marginLeft: 8,
    flex: 1,
    fontSize: 15,
  },
  hiddenInfoCard: {
    backgroundColor: '#f9fafb',
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#e5e7eb',
    borderStyle: 'dashed',
  },
  hiddenInfoTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    marginTop: 12,
    marginBottom: 8,
  },
  hiddenInfoText: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  posterCard: {
    backgroundColor: 'white',
    borderWidth: 2,
    borderColor: '#e5e7eb',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
  },
  posterLabel: {
    color: '#6b7280',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 12,
  },
  posterRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  posterAvatar: {
    width: 48,
    height: 48,
    backgroundColor: '#1e3a8a',
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  posterAvatarText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  posterInfo: {
    flex: 1,
  },
  posterName: {
    color: '#0f172a',
    fontWeight: '600',
    fontSize: 16,
    marginBottom: 4,
  },
  verificationRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  verifiedText: {
    color: '#10b981',
    fontSize: 14,
    marginLeft: 4,
  },
  pendingText: {
    color: '#f59e0b',
    fontSize: 14,
    marginLeft: 4,
  },
  actions: {
    gap: 12,
  },
  primaryButton: {
    backgroundColor: '#1e3a8a',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#1e3a8a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  primaryButtonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 16,
    marginLeft: 8,
  },
  secondaryButton: {
    backgroundColor: '#f1f5f9',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#1e3a8a',
  },
  secondaryButtonText: {
    color: '#1e3a8a',
    fontWeight: '600',
    fontSize: 16,
    marginLeft: 8,
  },
  disabledButton: {
    backgroundColor: '#f3f4f6',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#e5e7eb',
  },
  disabledButtonText: {
    color: '#6b7280',
    fontWeight: '600',
    fontSize: 15,
    marginLeft: 8,
  },
  ownerSection: {
    gap: 12,
  },
  ownerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#dbeafe',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  ownerBadgeText: {
    color: '#1e3a8a',
    fontWeight: '600',
    fontSize: 15,
    marginLeft: 8,
  },
});
