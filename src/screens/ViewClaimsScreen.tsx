import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { getItemById, getClaims, confirmHandover, rejectClaim, getVerificationQuestions } from '../utils/api';
import { Item, Claim, VerificationQuestion } from '../utils/client';
import { getOrCreateChat } from '../services/chatService';

type ViewClaimsRouteProp = RouteProp<RootStackParamList, 'ViewClaims'>;
type ViewClaimsNavigationProp = NativeStackNavigationProp<RootStackParamList, 'ViewClaims'>;

export default function ViewClaimsScreen() {
  const navigation = useNavigation<ViewClaimsNavigationProp>();
  const route = useRoute<ViewClaimsRouteProp>();
  const { itemId } = route.params;
  
  const [item, setItem] = useState<Item | null>(null);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [verificationQuestions, setVerificationQuestions] = useState<VerificationQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingClaimId, setProcessingClaimId] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, [itemId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [itemData, claimsData, questionsData] = await Promise.all([
        getItemById(itemId),
        getClaims(itemId),
        getVerificationQuestions(itemId)
      ]);
      setItem(itemData);
      setClaims(claimsData);
      setVerificationQuestions(questionsData);
    } catch (error) {
      console.error('Error loading claims:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmHandover = async (claim: Claim) => {
    try {
      setProcessingClaimId(claim.id);
      const claimantAlreadyConfirmed = claim.claimant_confirmed;
      
      console.log('ViewClaimsScreen: Starting confirmation for claim:', claim.id);
      console.log('ViewClaimsScreen: Claimant already confirmed?', claimantAlreadyConfirmed);
      
      const result = await confirmHandover(claim.id, true); // true = is owner
      
      console.log('ViewClaimsScreen: Confirmation result:', result);
      
      // Check if transaction is complete (both parties confirmed)
      if (result.isComplete) {
        console.log('ViewClaimsScreen: Transaction complete!');
        // Both parties confirmed - claim is approved and item is resolved
        Alert.alert(
          'Transaction Complete! 🎉',
          `The handover is complete! The claim has been approved and the item has been removed from the feed. You can view this transaction in your Activity history.`,
          [{ 
            text: 'OK', 
            onPress: () => {
              // Navigate to Home to trigger refresh
              navigation.navigate('Home');
            } 
          }]
        );
      } else {
        console.log('ViewClaimsScreen: Waiting for other party');
        // Reload data to show updated state
        await loadData();
        
        // Only owner confirmed, waiting for claimant
        Alert.alert(
          'Handover Confirmed',
          `You have confirmed the handover. The ${isLost ? 'returner' : 'claimant'} must also confirm before the claim is approved and the item is removed from the feed.`
        );
      }
    } catch (error) {
      console.error('Error confirming handover:', error);
      Alert.alert('Error', 'Failed to confirm handover. Please try again.');
    } finally {
      setProcessingClaimId(null);
    }
  };

  const handleRejectClaim = async (claimId: string) => {
    try {
      setProcessingClaimId(claimId);
      await rejectClaim(claimId);
      // Reload claims
      await loadData();
      Alert.alert('Claim Rejected', 'The claim has been rejected.');
    } catch (error) {
      console.error('Error rejecting claim:', error);
      Alert.alert('Error', 'Failed to reject claim. Please try again.');
    } finally {
      setProcessingClaimId(null);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#1e3a8a" />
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
        </View>
      </SafeAreaView>
    );
  }

  const isLost = item.type === 'lost';
  const pendingClaims = claims.filter(c => c.status === 'Pending');
  const approvedClaims = claims.filter(c => c.status === 'Approved');
  const rejectedClaims = claims.filter(c => c.status === 'Rejected');

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <MaterialCommunityIcons name="arrow-left" size={24} color="#0f172a" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {isLost ? 'Return Offers' : 'Claims'}
        </Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content}>
        {/* Item Summary */}
        <View style={styles.itemSummary}>
          {item.image_url && (
            <Image
              source={{ uri: item.image_url }}
              style={styles.itemImage}
              contentFit="cover"
              transition={300}
              cachePolicy="disk"
            />
          )}
          <View style={styles.itemInfo}>
            <Text style={styles.itemTitle}>{item.title}</Text>
            <View style={styles.itemMeta}>
              <View style={[styles.typeBadge, isLost ? styles.lostBadge : styles.foundBadge]}>
                <Text style={[styles.typeText, isLost ? styles.lostText : styles.foundText]}>
                  {isLost ? 'LOST' : 'FOUND'}
                </Text>
              </View>
              <Text style={styles.categoryText}>{item.category}</Text>
            </View>
          </View>
        </View>

        {/* Stats - removed, pending count now shown in section title */}

        {/* Item Details - For cross-checking with claimants' answers */}
        {!isLost && claims.length > 0 && (
          <View style={styles.itemDetailsSection}>
            <View style={styles.detailsHeader}>
              <MaterialCommunityIcons name="clipboard-list" size={20} color="#1e3a8a" />
              <Text style={styles.detailsHeaderTitle}>Your Item Details</Text>
            </View>
            <View style={styles.detailsContent}>
              <Text style={styles.detailsDescription}>{item.description}</Text>
              <View style={styles.detailsGrid}>
                <View style={styles.detailItem}>
                  <MaterialCommunityIcons name="map-marker" size={16} color="#6b7280" />
                  <Text style={styles.detailItemLabel}>Location:</Text>
                  <Text style={styles.detailItemValue}>{item.location}</Text>
                </View>
                <View style={styles.detailItem}>
                  <MaterialCommunityIcons name="calendar" size={16} color="#6b7280" />
                  <Text style={styles.detailItemLabel}>Date Found:</Text>
                  <Text style={styles.detailItemValue}>
                    {new Date(item.date_lost_found).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric'
                    })}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* Claims List */}
        {claims.length === 0 ? (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="inbox" size={64} color="#cbd5e1" />
            <Text style={styles.emptyTitle}>
              No {isLost ? 'return offers' : 'claims'} yet
            </Text>
            <Text style={styles.emptySubtitle}>
              When someone tries to {isLost ? 'return' : 'claim'} your item, they'll appear here
            </Text>
          </View>
        ) : (
          <View style={styles.claimsList}>
            {/* Pending Claims */}
            {pendingClaims.length > 0 && (
              <>
                <Text style={styles.sectionTitle}>Pending Review ({pendingClaims.length})</Text>
                {pendingClaims.map((claim) => (
                  <ClaimCard
                    key={claim.id}
                    claim={claim}
                    isLost={isLost}
                    processing={processingClaimId === claim.id}
                    verificationQuestions={verificationQuestions}
                    item={item}
                    navigation={navigation}
                    onConfirm={() => handleConfirmHandover(claim)}
                    onReject={() => handleRejectClaim(claim.id)}
                  />
                ))}
              </>
            )}

            {/* Approved Claims */}
            {approvedClaims.length > 0 && (
              <>
                <Text style={styles.sectionTitle}>Approved</Text>
                {approvedClaims.map((claim) => (
                  <ClaimCard
                    key={claim.id}
                    claim={claim}
                    isLost={isLost}
                    processing={false}
                    verificationQuestions={verificationQuestions}
                    item={item}
                    navigation={navigation}
                  />
                ))}
              </>
            )}

            {/* Rejected Claims */}
            {rejectedClaims.length > 0 && (
              <>
                <Text style={styles.sectionTitle}>Rejected</Text>
                {rejectedClaims.map((claim) => (
                  <ClaimCard
                    key={claim.id}
                    claim={claim}
                    isLost={isLost}
                    processing={false}
                    verificationQuestions={verificationQuestions}
                    item={item}
                    navigation={navigation}
                  />
                ))}
              </>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

interface ClaimCardProps {
  claim: Claim;
  isLost: boolean;
  processing: boolean;
  verificationQuestions: VerificationQuestion[];
  item: Item | null;
  navigation: NativeStackNavigationProp<RootStackParamList>;
  onConfirm?: () => void;
  onReject?: () => void;
}

function ClaimCard({ claim, isLost, processing, verificationQuestions, item, navigation, onConfirm, onReject }: ClaimCardProps) {
  const [expanded, setExpanded] = React.useState(false);
  const isPending = claim.status === 'Pending';
  const isApproved = claim.status === 'Approved';
  const isRejected = claim.status === 'Rejected';
  
  const ownerConfirmed = claim.owner_confirmed || false;
  const claimantConfirmed = claim.claimant_confirmed || false;

  // Parse additional_info JSON
  let claimDetails: any = null;
  try {
    if (claim.additional_info) {
      claimDetails = JSON.parse(claim.additional_info);
    }
  } catch (e) {
    console.error('Error parsing claim details:', e);
  }

  const handleConfirm = () => {
    Alert.alert(
      'Confirm Handover',
      `Are you sure you have ${isLost ? 'received' : 'returned'} this item?\n\n` +
      'By confirming, you acknowledge that the item has been physically handed over. ' +
      `Once both you and the ${isLost ? 'returner' : 'claimant'} confirm, the claim will be automatically approved and the item will be marked as resolved.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: `Yes, I've ${isLost ? 'Received It' : 'Returned It'}`,
          style: 'default',
          onPress: onConfirm 
        }
      ]
    );
  };

  const handleReject = () => {
    Alert.alert(
      `Reject ${isLost ? 'Return' : 'Claim'}`,
      `Are you sure this person should not receive your item?\n\n` +
      'This action cannot be undone. The person will be notified.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Reject',
          style: 'destructive',
          onPress: onReject 
        }
      ]
    );
  };

  return (
    <View style={styles.claimCard}>
      {/* Claim Header - Always Visible */}
      <TouchableOpacity 
        style={styles.claimHeader}
        onPress={() => setExpanded(!expanded)}
        activeOpacity={0.7}
      >
        <View style={styles.claimerInfo}>
          <View style={styles.claimerAvatar}>
            <Text style={styles.claimerAvatarText}>
              {claim.profile?.pseudonym?.charAt(0)?.toUpperCase() || 'U'}
            </Text>
          </View>
          <View style={styles.claimerDetails}>
            <Text style={styles.claimerName}>
              {claim.profile?.pseudonym || 'Anonymous'}
            </Text>
            <Text style={styles.claimDate}>
              {new Date(claim.created_at).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric'
              })}
            </Text>
          </View>
        </View>
        <View style={styles.headerRight}>
          {!expanded && isPending && (
            <TouchableOpacity
              style={styles.quickMessageButton}
              onPress={async () => {
                if (!item) return;
                try {
                  const { chat, error } = await getOrCreateChat(
                    item.id,
                    item.posted_by!,
                    claim.claimant_id
                  );
                  
                  if (error) {
                    Alert.alert('Error', 'Failed to start chat. Please try again.');
                    return;
                  }
                  
                  if (chat) {
                    navigation.navigate('Chat', {
                      chatId: chat.id,
                      otherUser: {
                        id: claim.claimant_id,
                        pseudonym: claim.profile?.pseudonym || 'User',
                      },
                    });
                  }
                } catch (error) {
                  Alert.alert('Error', 'An unexpected error occurred.');
                }
              }}
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons name="chat-outline" size={20} color="#1e3a8a" />
            </TouchableOpacity>
          )}
          {isPending && (
            <View style={[
              styles.statusBadge,
              { backgroundColor: '#fbbf24' }
            ]}>
              <Text style={styles.statusText}>Pending</Text>
            </View>
          )}
          {!isPending && (
            <View style={[
              styles.statusBadge,
              isApproved && styles.approvedBadge,
              isRejected && styles.rejectedBadge
            ]}>
              <Text style={styles.statusText}>{claim.status}</Text>
            </View>
          )}
          <MaterialCommunityIcons 
            name={expanded ? 'chevron-up' : 'chevron-down'} 
            size={24} 
            color="#6b7280" 
          />
        </View>
      </TouchableOpacity>

      {/* Expanded Details */}
      {expanded && (
        <>
          {/* Claim Details */}
          <View style={styles.claimDetails}>
            {/* System Questions */}
            {claimDetails && (
              <View style={styles.systemQuestionsSection}>
                <Text style={styles.sectionTitle}>Basic Information</Text>
                {claimDetails.lastSeenDate && claimDetails.lastSeenTime && (
                  <View style={styles.detailRow}>
                    <MaterialCommunityIcons name="clock-outline" size={16} color="#6b7280" />
                    <Text style={styles.detailLabel}>Date & Time:</Text>
                    <Text style={styles.detailValue}>
                      {claimDetails.lastSeenDate} at {claimDetails.lastSeenTime}
                    </Text>
                  </View>
                )}
                {claimDetails.lastSeenLocation && (
                  <View style={styles.detailRow}>
                    <MaterialCommunityIcons name="map-marker" size={16} color="#6b7280" />
                    <Text style={styles.detailLabel}>Location:</Text>
                    <Text style={styles.detailValue}>{claimDetails.lastSeenLocation}</Text>
                  </View>
                )}
                {claimDetails.distinctiveFeatures && (
                  <View style={styles.descriptionRow}>
                    <MaterialCommunityIcons name="text" size={16} color="#6b7280" />
                    <View style={styles.descriptionContent}>
                      <Text style={styles.descriptionLabel}>Distinctive Features:</Text>
                      <Text style={styles.descriptionText}>{claimDetails.distinctiveFeatures}</Text>
                    </View>
                  </View>
                )}
              </View>
            )}

            {/* Custom Verification Answers */}
            {claim.answers && Object.keys(claim.answers).length > 0 && verificationQuestions.length > 0 && (
              <View style={styles.answersSection}>
                <Text style={styles.sectionTitle}>Verification Question Answers</Text>
                {verificationQuestions.map((question, index) => {
                  const answerKey = `question_${question.id}`;
                  const answer = claim.answers?.[answerKey];
                  if (!answer) return null;
                  
                  const isLast = index === verificationQuestions.length - 1;
                  return (
                    <View key={question.id} style={[styles.answerRow, isLast && { borderBottomWidth: 0, paddingBottom: 0, marginBottom: 0 }]}>
                      <Text style={styles.answerQuestion}>Q{index + 1}: {question.question}</Text>
                      <Text style={styles.answerValue}>{answer as string}</Text>
                    </View>
                  );
                })}
              </View>
            )}

            {/* Supporting Photo */}
            {claim.supporting_photo_url && (
              <View style={styles.photoSection}>
                <Text style={styles.photoLabel}>Supporting Photo:</Text>
                <Image
                  source={{ uri: claim.supporting_photo_url }}
                  style={styles.supportingPhoto}
                  contentFit="cover"
                  transition={300}
                  cachePolicy="disk"
                />
              </View>
            )}
          </View>

          {/* Confirmation Status for Pending Claims */}
          {isPending && (
            <View style={styles.confirmationStatus}>
              <View style={styles.confirmationItem}>
                <MaterialCommunityIcons 
                  name={ownerConfirmed ? 'check-circle' : 'clock-outline'} 
                  size={20} 
                  color={ownerConfirmed ? '#10b981' : '#f59e0b'} 
                />
                <Text style={styles.confirmationText}>
                  {ownerConfirmed ? 'You confirmed handover' : 'Pending - Waiting for your confirmation'}
                </Text>
              </View>
              <View style={styles.confirmationItem}>
                <MaterialCommunityIcons 
                  name={claimantConfirmed ? 'check-circle' : 'clock-outline'} 
                  size={20} 
                  color={claimantConfirmed ? '#10b981' : '#f59e0b'} 
                />
                <Text style={styles.confirmationText}>
                  {claimantConfirmed 
                    ? `${isLost ? 'Returner' : 'Claimant'} confirmed` 
                    : `Pending - Waiting for ${isLost ? 'returner' : 'claimant'}`}
                </Text>
              </View>
            </View>
          )}

          {/* Action Buttons */}
          {isPending && onConfirm && onReject && (
            <View style={styles.claimActions}>
              {/* Primary CTA: Message */}
              <TouchableOpacity
                style={styles.messageButton}
                onPress={async () => {
                  if (!item) return;
                  try {
                    const { chat, error } = await getOrCreateChat(
                      item.id,
                      item.posted_by!,
                      claim.claimant_id
                    );
                    
                    if (error) {
                      Alert.alert('Error', 'Failed to start chat. Please try again.');
                      return;
                    }
                    
                    if (chat) {
                      navigation.navigate('Chat', {
                        chatId: chat.id,
                        otherUser: {
                          id: claim.claimant_id,
                          pseudonym: claim.profile?.pseudonym || 'User',
                        },
                      });
                    }
                  } catch (error) {
                    Alert.alert('Error', 'An unexpected error occurred.');
                  }
                }}
                activeOpacity={0.7}
              >
                <MaterialCommunityIcons name="chat-outline" size={20} color="white" />
                <Text style={styles.messageButtonText}>Message {isLost ? 'Returner' : 'Claimant'}</Text>
              </TouchableOpacity>

              {/* Handover Confirmation */}
              <View style={styles.handoverSection}>
                <View style={styles.handoverInfo}>
                  <MaterialCommunityIcons name="information" size={20} color="#1e3a8a" />
                  <Text style={styles.handoverInfoText}>
                    Once you've physically handed over the item, confirm below. Both parties must confirm to complete.
                  </Text>
                </View>
                
                <TouchableOpacity
                  style={[styles.confirmButton, ownerConfirmed && styles.confirmButtonDisabled]}
                  onPress={handleConfirm}
                  disabled={processing || ownerConfirmed}
                  activeOpacity={0.7}
                >
                  {processing ? (
                    <ActivityIndicator size="small" color="white" />
                  ) : (
                    <>
                      <MaterialCommunityIcons 
                        name={ownerConfirmed ? 'check-circle' : 'hand-okay'} 
                        size={20} 
                        color="white" 
                      />
                      <Text style={styles.confirmButtonText}>
                        {ownerConfirmed 
                          ? 'You Confirmed Handover' 
                          : `I've ${isLost ? 'Received' : 'Returned'} the Item`}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>

                {/* Reject Option */}
                <TouchableOpacity
                  style={styles.rejectLink}
                  onPress={handleReject}
                  disabled={processing}
                  activeOpacity={0.7}
                >
                  <MaterialCommunityIcons name="close-circle-outline" size={16} color="#dc2626" />
                  <Text style={styles.rejectLinkText}>This person should not receive my item</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorText: {
    fontSize: 18,
    color: '#6b7280',
    marginTop: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
  },
  itemSummary: {
    flexDirection: 'row',
    backgroundColor: 'white',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  itemImage: {
    width: 80,
    height: 80,
    borderRadius: 12,
    backgroundColor: '#f3f4f6',
  },
  itemInfo: {
    flex: 1,
    marginLeft: 16,
    justifyContent: 'center',
  },
  itemTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0f172a',
    marginBottom: 8,
  },
  itemMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  lostBadge: {
    backgroundColor: '#fee2e2',
  },
  foundBadge: {
    backgroundColor: '#dcfce7',
  },
  typeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  lostText: {
    color: '#991b1b',
  },
  foundText: {
    color: '#15803d',
  },
  categoryText: {
    fontSize: 14,
    color: '#6b7280',
  },
  itemDetailsSection: {
    backgroundColor: 'white',
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 8,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  detailsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#eff6ff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#dbeafe',
  },
  detailsHeaderTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1e3a8a',
  },
  detailsContent: {
    padding: 16,
  },
  detailsDescription: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
    marginBottom: 12,
  },
  detailsGrid: {
    gap: 8,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailItemLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: '#6b7280',
  },
  detailItemValue: {
    fontSize: 13,
    color: '#0f172a',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 48,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6b7280',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
  },
  claimsList: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0f172a',
    marginBottom: 12,
    marginTop: 8,
  },
  claimCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  claimHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 12,
  },
  claimerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  claimerDetails: {
    flex: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  quickMessageButton: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: '#eff6ff',
  },
  confirmationBadges: {
    flexDirection: 'row',
    gap: 4,
  },
  claimerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1e3a8a',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  claimerAvatarText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },
  claimerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0f172a',
  },
  claimDate: {
    fontSize: 12,
    color: '#9ca3af',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9999,
  },
  approvedBadge: {
    backgroundColor: '#dcfce7',
  },
  rejectedBadge: {
    backgroundColor: '#fee2e2',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0f172a',
  },
  claimDetails: {
    gap: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  systemQuestionsSection: {
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailLabel: {
    fontSize: 14,
    color: '#6b7280',
  },
  detailValue: {
    fontSize: 14,
    color: '#0f172a',
    fontWeight: '500',
  },
  descriptionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  descriptionContent: {
    flex: 1,
  },
  descriptionLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6b7280',
    marginBottom: 4,
  },
  descriptionText: {
    fontSize: 14,
    color: '#0f172a',
    lineHeight: 20,
  },
  answersSection: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#f9fafb',
    borderRadius: 8,
  },
  answersTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6b7280',
    marginBottom: 8,
  },
  answerRow: {
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  answerQuestion: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4b5563',
    marginBottom: 6,
    lineHeight: 18,
  },
  answerValue: {
    fontSize: 14,
    color: '#0f172a',
    lineHeight: 20,
  },
  photoSection: {
    marginTop: 12,
  },
  photoLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6b7280',
    marginBottom: 8,
  },
  supportingPhoto: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    backgroundColor: '#f3f4f6',
  },
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  claimActions: {
    gap: 12,
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  confirmationStatus: {
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 12,
    gap: 8,
    marginTop: 12,
  },
  confirmationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  confirmationText: {
    fontSize: 14,
    color: '#374151',
  },
  handoverSection: {
    gap: 12,
  },
  handoverInfo: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: '#dbeafe',
    padding: 12,
    borderRadius: 12,
  },
  handoverInfoText: {
    flex: 1,
    fontSize: 13,
    color: '#1e3a8a',
    lineHeight: 18,
  },
  confirmButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: '#10b981',
    gap: 8,
    shadowColor: '#10b981',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  confirmButtonDisabled: {
    backgroundColor: '#9ca3af',
    shadowOpacity: 0,
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  rejectLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    gap: 6,
  },
  rejectLinkText: {
    fontSize: 13,
    color: '#dc2626',
    textDecorationLine: 'underline',
  },
  messageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#1e3a8a',
    gap: 8,
    shadowColor: '#1e3a8a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  messageButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
});
