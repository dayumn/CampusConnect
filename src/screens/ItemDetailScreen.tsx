import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { getItemById, getUserClaims, confirmHandover } from '../utils/api';
import { useAuth } from '../contexts/AuthContext';
import { Item, Claim } from '../utils/client';
import { getOrCreateChat } from '../services/chatService';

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
  const [processingConfirmation, setProcessingConfirmation] = useState(false);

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
      console.log('ItemDetailScreen: Loading user claims for user:', user.id);
      const claims = await getUserClaims(user.id);
      console.log('ItemDetailScreen: Loaded', claims.length, 'claims');
      if (claims.length > 0) {
        console.log('ItemDetailScreen: First claim status:', claims[0]?.status);
      }
      setUserClaims(claims);
    } catch (error) {
      console.error('Error loading claims:', error);
    }
  };

  const handleConfirmHandover = async () => {
    if (!existingClaim) return;
    
    const isFound = item?.type === 'found';
    const ownerAlreadyConfirmed = existingClaim.owner_confirmed;
    
    Alert.alert(
      'Confirm Handover',
      `Are you sure you have ${isFound ? 'received' : 'returned'} this item?\n\n` +
      'By confirming, you acknowledge that the item has been physically handed over. ' +
      `Once both you and the ${isFound ? 'finder' : 'owner'} confirm, the claim will be automatically approved and the item will be removed from the main feed.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: `Yes, I've ${isFound ? 'Received It' : 'Returned It'}`,
          style: 'default',
          onPress: async () => {
            try {
              setProcessingConfirmation(true);
              console.log('ItemDetailScreen: Starting confirmation for claim:', existingClaim.id);
              console.log('ItemDetailScreen: Owner already confirmed?', ownerAlreadyConfirmed);
              
              const result = await confirmHandover(existingClaim.id, false); // false = is claimant
              
              console.log('ItemDetailScreen: Confirmation result:', result);
              
              // Check if transaction is complete (both parties confirmed)
              if (result.isComplete) {
                console.log('ItemDetailScreen: Transaction complete!');
                // Both parties confirmed - claim is approved and item is resolved
                Alert.alert(
                  'Transaction Complete! 🎉',
                  `The handover is complete! The claim has been approved and the item has been removed from the feed. You can view this transaction in your Activity history.`,
                  [{ 
                    text: 'OK', 
                    onPress: () => { 
                      // Navigate back to home to refresh the feed
                      navigation.navigate('Home');
                    } 
                  }]
                );
              } else {
                console.log('ItemDetailScreen: Waiting for other party');
                // Reload data to show updated state
                await loadUserClaims();
                
                // Only claimant confirmed, waiting for owner
                Alert.alert(
                  'Handover Confirmed',
                  `You have confirmed the handover. Once the ${isFound ? 'finder' : 'owner'} also confirms, the claim will be approved and the item will be removed from the feed.`,
                  [{ text: 'OK', onPress: () => {} }]
                );
              }
            } catch (error: any) {
              console.error('Error confirming handover:', error);
              Alert.alert(
                'Error', 
                `Failed to confirm handover: ${error.message || 'Unknown error'}. Please check the console for details.`
              );
            } finally {
              setProcessingConfirmation(false);
            }
          }
        }
      ]
    );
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
                  <MaterialCommunityIcons name="clock-outline" size={20} color="#6b7280" />
                  <Text style={styles.detailText}>
                    {new Date(item.date_lost_found).toLocaleTimeString('en-US', { 
                      hour: 'numeric', 
                      minute: '2-digit',
                      hour12: true 
                    })}
                  </Text>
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
                  <>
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

                    {/* Two-Way Confirmation Section */}
                    {existingClaim?.status === 'Pending' && (
                      <View style={styles.confirmationCard}>
                        <View style={styles.confirmationHeader}>
                          <MaterialCommunityIcons name="handshake" size={24} color="#1e3a8a" />
                          <Text style={styles.confirmationTitle}>Handover Confirmation</Text>
                        </View>

                        <View style={styles.confirmationStatusRow}>
                          <View style={styles.confirmationStatusItem}>
                            <MaterialCommunityIcons 
                              name={existingClaim.owner_confirmed ? 'check-circle' : 'clock-outline'} 
                              size={20} 
                              color={existingClaim.owner_confirmed ? '#10b981' : '#f59e0b'} 
                            />
                            <Text style={styles.confirmationStatusLabel}>
                              {isLost ? 'Owner' : 'Finder'}: {existingClaim.owner_confirmed ? 'Confirmed' : 'Pending'}
                            </Text>
                          </View>
                          <View style={styles.confirmationStatusItem}>
                            <MaterialCommunityIcons 
                              name={existingClaim.claimant_confirmed ? 'check-circle' : 'clock-outline'} 
                              size={20} 
                              color={existingClaim.claimant_confirmed ? '#10b981' : '#f59e0b'} 
                            />
                            <Text style={styles.confirmationStatusLabel}>
                              You: {existingClaim.claimant_confirmed ? 'Confirmed' : 'Pending'}
                            </Text>
                          </View>
                        </View>

                        {/* Show waiting message if owner hasn't confirmed yet */}
                        {!existingClaim.owner_confirmed && (
                          <View style={styles.confirmationWaiting}>
                            <MaterialCommunityIcons name="clock-alert-outline" size={20} color="#f59e0b" />
                            <Text style={styles.confirmationWaitingText}>
                              Waiting for the {isLost ? 'owner' : 'finder'} to confirm they've handed over the item. You'll be able to confirm once they do.
                            </Text>
                          </View>
                        )}

                        {/* Show alert when owner confirmed but claimant hasn't */}
                        {existingClaim.owner_confirmed && !existingClaim.claimant_confirmed && (
                          <View style={styles.confirmationAlert}>
                            <MaterialCommunityIcons name="alert-circle" size={20} color="#f59e0b" />
                            <Text style={styles.confirmationAlertText}>
                              The {isLost ? 'owner' : 'finder'} has confirmed the handover. Please confirm once you've {isLost ? 'returned' : 'received'} the item.
                            </Text>
                          </View>
                        )}

                        <View style={styles.confirmationInfo}>
                          <MaterialCommunityIcons name="information" size={18} color="#6b7280" />
                          <Text style={styles.confirmationInfoText}>
                            Both parties must confirm the physical handover to complete the process.
                          </Text>
                        </View>

                        {/* Only show button if owner has confirmed first */}
                        {existingClaim.owner_confirmed && (
                          <TouchableOpacity
                            style={[
                              styles.confirmHandoverButton,
                              existingClaim.claimant_confirmed && styles.confirmHandoverButtonDisabled
                            ]}
                            onPress={handleConfirmHandover}
                            disabled={processingConfirmation || existingClaim.claimant_confirmed}
                            activeOpacity={0.7}
                          >
                            {processingConfirmation ? (
                              <ActivityIndicator size="small" color="white" />
                            ) : (
                              <>
                                <MaterialCommunityIcons 
                                  name={existingClaim.claimant_confirmed ? 'check-circle' : 'hand-okay'} 
                                  size={20} 
                                  color="white" 
                                />
                                <Text style={styles.confirmHandoverButtonText}>
                                  {existingClaim.claimant_confirmed 
                                    ? 'You Confirmed Handover' 
                                    : `I've ${isLost ? 'Returned' : 'Received'} the Item`}
                                </Text>
                              </>
                            )}
                          </TouchableOpacity>
                        )}
                      </View>
                    )}
                  </>
                )}

                <TouchableOpacity
                  style={styles.secondaryButton}
                  activeOpacity={0.8}
                  onPress={async () => {
                    if (!user || !item) return;
                    
                    if (user.id === item.posted_by) {
                      Alert.alert('Info', 'You cannot message yourself.');
                      return;
                    }
                    
                    try {
                      console.log('Attempting to create chat:', {
                        itemId: item.id,
                        currentUserId: user.id,
                        otherUserId: item.posted_by,
                        hasProfile: !!item.profile,
                        profileData: item.profile
                      });
                      
                      const { chat, error } = await getOrCreateChat(
                        item.id,
                        user.id,
                        item.posted_by!
                      );
                      
                      if (error) {
                        console.error('Chat error details:', {
                          error,
                          currentUserId: user.id,
                          otherUserId: item.posted_by,
                          itemId: item.id
                        });
                        Alert.alert('Error', 'Failed to start chat. Please try again.');
                        return;
                      }
                      
                      if (chat) {
                        navigation.navigate('Chat', {
                          chatId: chat.id,
                          otherUser: {
                            id: item.posted_by!,
                            pseudonym: item.profile?.pseudonym || 'Reporter',
                          },
                        });
                      }
                    } catch (error) {
                      Alert.alert('Error', 'An unexpected error occurred.');
                      console.error('Chat error:', error);
                    }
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
  confirmationCard: {
    backgroundColor: '#f8fafc',
    borderWidth: 2,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
  },
  confirmationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  confirmationTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0f172a',
  },
  confirmationStatusRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 12,
  },
  confirmationStatusItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  confirmationStatusLabel: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
  },
  confirmationAlert: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#fef3c7',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  confirmationAlertText: {
    flex: 1,
    fontSize: 13,
    color: '#92400e',
    lineHeight: 18,
  },
  confirmationWaiting: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#fef3c7',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  confirmationWaitingText: {
    flex: 1,
    fontSize: 13,
    color: '#92400e',
    lineHeight: 18,
  },
  confirmationInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#f1f5f9',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  confirmationInfoText: {
    flex: 1,
    fontSize: 13,
    color: '#475569',
    lineHeight: 18,
  },
  confirmHandoverButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#10b981',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  confirmHandoverButtonDisabled: {
    backgroundColor: '#6b7280',
  },
  confirmHandoverButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: 'white',
  },
});
