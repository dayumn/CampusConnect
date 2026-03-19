import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Image,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { getUserItems, getUserClaims, confirmHandover } from '../utils/api';
import { Item, Claim } from '../utils/client';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../utils/client';
import { Alert } from 'react-native';

type MyActivityNavigationProp = NativeStackNavigationProp<RootStackParamList, 'MyActivity'>;

type Tab = 'posts' | 'claims' | 'returns';

const STATUS_COLORS: Record<string, string> = {
  Resolved: '#6b7280',
  Pending: '#f59e0b',
  Approved: '#10b981',
  Rejected: '#dc2626',
  Claimed: '#10b981',
  Returned: '#10b981',
};

const STATUS_LABELS: Record<string, string> = {
  Resolved: 'Resolved',
  Pending: 'Pending',
  Approved: 'Approved',
  Rejected: 'Rejected',
  Claimed: 'Claimed',
  Returned: 'Returned',
};

export default function MyActivityScreen() {
  const navigation = useNavigation<MyActivityNavigationProp>();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('posts');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [posts, setPosts] = useState<Item[]>([]);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [returns, setReturns] = useState<Claim[]>([]);
  const [itemClaimsMap, setItemClaimsMap] = useState<Record<string, Claim[]>>({});

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const loadData = async (isRefresh = false) => {
    if (!user) return;

    try {
      if (!isRefresh) setLoading(true);
      
      const [userPosts, userClaims] = await Promise.all([
        getUserItems(user.id),
        getUserClaims(user.id),
      ]);

      setPosts(userPosts);
      
      // Separate claims and returns based on item type
      const claimsData: Claim[] = [];
      const returnsData: Claim[] = [];
      const itemClaimsMapData: Record<string, Claim[]> = {};
      
      // Build a map of claims for each item the user posted
      for (const post of userPosts) {
        const { data: itemClaims } = await supabase
          .from('claims')
          .select('*')
          .eq('item_id', post.id);
        if (itemClaims) {
          itemClaimsMapData[post.id] = itemClaims;
        }
      }
      
      for (const claim of userClaims) {
        // Check the item type from the claim's item property
        // If item type is 'lost', this is a return; if 'found', this is a claim
        if (claim.item?.type === 'lost') {
          returnsData.push(claim);
        } else {
          claimsData.push(claim);
        }
      }
      
      setClaims(claimsData);
      setReturns(returnsData);
      setItemClaimsMap(itemClaimsMapData);
    } catch (error) {
      console.error('Error loading activity:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadData(true);
  };

  const renderPostItem = (item: Item) => {
    // Determine status based on claims
    const itemClaims = itemClaimsMap[item.id] || [];
    const hasPendingClaims = itemClaims.some(c => c.status === 'Pending');
    const hasApprovedClaims = itemClaims.some(c => c.status === 'Approved');
    
    let displayStatus = null;
    let statusLabel = '';
    
    if (hasPendingClaims) {
      displayStatus = 'Pending';
      statusLabel = STATUS_LABELS['Pending'] ?? 'Pending';
    } else if (hasApprovedClaims) {
      displayStatus = item.type === 'lost' ? 'Returned' : 'Claimed';
      statusLabel = item.type === 'lost' ? (STATUS_LABELS['Returned'] ?? 'Returned') : (STATUS_LABELS['Claimed'] ?? 'Claimed');
    }
    
    return (
      <TouchableOpacity
        key={item.id}
        style={styles.card}
        onPress={() => navigation.navigate('ItemDetail', { itemId: item.id })}
      >
        <View style={styles.cardHeader}>
          {item.image_url && (
            <Image source={{ uri: item.image_url }} style={styles.cardImage} />
          )}
          <View style={styles.cardInfo}>
            <Text style={styles.cardTitle} numberOfLines={1}>
              {item.title}
            </Text>
            <Text style={styles.cardCategory}>{item.category}</Text>
            <Text style={styles.cardLocation} numberOfLines={1}>
              <MaterialCommunityIcons name="map-marker" size={14} color="#9ca3af" />
              {' '}{item.location}
            </Text>
          </View>
        </View>

        <View style={styles.cardFooter}>
          <View style={styles.cardMeta}>
            <View style={[styles.typeBadge, item.type === 'lost' ? styles.lostBadge : styles.foundBadge]}>
              <MaterialCommunityIcons
                name={item.type === 'lost' ? 'alert-circle' : 'check-circle'}
                size={14}
                color="white"
              />
              <Text style={styles.typeBadgeText}>
                {item.type === 'lost' ? 'Lost' : 'Found'}
              </Text>
            </View>
            {displayStatus && (
              <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[displayStatus] }]}>
                <Text style={styles.statusBadgeText}>
                  {statusLabel}
                </Text>
              </View>
            )}
          </View>
          <MaterialCommunityIcons name="chevron-right" size={24} color="#9ca3af" />
        </View>
      </TouchableOpacity>
    );
  };

  const handleConfirmHandover = async (claim: Claim) => {
    const isFound = claim.item?.type === 'found';
    const ownerAlreadyConfirmed = claim.owner_confirmed;
    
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
              console.log('MyActivityScreen: Starting confirmation for claim:', claim.id);
              console.log('MyActivityScreen: Owner already confirmed?', ownerAlreadyConfirmed);
              
              const result = await confirmHandover(claim.id, false); // false = is claimant
              
              console.log('MyActivityScreen: Confirmation result:', result);
              
              // Check if transaction is complete (both parties confirmed)
              if (result.isComplete) {
                console.log('MyActivityScreen: Transaction complete!');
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
                console.log('MyActivityScreen: Waiting for other party');
                // Reload data to show updated state
                await loadData();
                
                // Only claimant confirmed, waiting for owner
                Alert.alert(
                  'Handover Confirmed',
                  `You have confirmed the handover. Once the ${isFound ? 'finder' : 'owner'} also confirms, the claim will be approved and the item will be removed from the feed.`
                );
              }
            } catch (error) {
              console.error('Error confirming handover:', error);
              Alert.alert('Error', 'Failed to confirm handover. Please try again.');
            }
          }
        }
      ]
    );
  };

  const renderClaimItem = (claim: Claim & { item?: Item }) => {
    const isPending = claim.status === 'Pending';
    const ownerConfirmed = claim.owner_confirmed || false;
    const claimantConfirmed = claim.claimant_confirmed || false;
    const isFound = claim.item?.type === 'found';
    
    return (
      <View key={claim.id} style={styles.card}>
        <TouchableOpacity
          onPress={() => claim.item && navigation.navigate('ItemDetail', { itemId: claim.item_id })}
          activeOpacity={0.7}
        >
          <View style={styles.cardHeader}>
            {claim.item?.image_url && (
              <Image source={{ uri: claim.item.image_url }} style={styles.cardImage} />
            )}
            <View style={styles.cardInfo}>
              <Text style={styles.cardTitle} numberOfLines={1}>
                {claim.item?.title || 'Item'}
              </Text>
              <Text style={styles.cardCategory}>{claim.item?.category || 'Unknown'}</Text>
              <Text style={styles.cardDate}>
                Claimed on {new Date(claim.created_at).toLocaleDateString()}
              </Text>
            </View>
          </View>

          <View style={styles.cardFooter}>
            <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[claim.status] }]}>
              <MaterialCommunityIcons
                name={
                  claim.status === 'Approved'
                    ? 'check-circle'
                    : claim.status === 'Rejected'
                    ? 'close-circle'
                    : 'clock'
                }
                size={14}
                color="white"
              />
              <Text style={styles.statusBadgeText}>
                {STATUS_LABELS[claim.status]}
              </Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={24} color="#9ca3af" />
          </View>
        </TouchableOpacity>

        {/* Confirmation Section for Pending Claims */}
        {isPending && (
          <View style={styles.confirmationSection}>
            <View style={styles.confirmationStatusRow}>
              <View style={styles.confirmationItem}>
                <MaterialCommunityIcons 
                  name={ownerConfirmed ? 'check-circle' : 'clock-outline'} 
                  size={18} 
                  color={ownerConfirmed ? '#10b981' : '#f59e0b'} 
                />
                <Text style={styles.confirmationLabel}>
                  {isFound ? 'Finder' : 'Owner'}: {ownerConfirmed ? 'Confirmed' : 'Pending'}
                </Text>
              </View>
              <View style={styles.confirmationItem}>
                <MaterialCommunityIcons 
                  name={claimantConfirmed ? 'check-circle' : 'clock-outline'} 
                  size={18} 
                  color={claimantConfirmed ? '#10b981' : '#f59e0b'} 
                />
                <Text style={styles.confirmationLabel}>
                  You: {claimantConfirmed ? 'Confirmed' : 'Pending'}
                </Text>
              </View>
            </View>

            {!ownerConfirmed && (
              <View style={styles.confirmationWaiting}>
                <MaterialCommunityIcons name="clock-alert-outline" size={20} color="#f59e0b" />
                <Text style={styles.confirmationWaitingText}>
                  Waiting for the {isFound ? 'finder' : 'owner'} to confirm they've handed over the item.
                </Text>
              </View>
            )}

            {ownerConfirmed && !claimantConfirmed && (
              <View style={styles.confirmationAlert}>
                <MaterialCommunityIcons name="alert-circle" size={20} color="#f59e0b" />
                <Text style={styles.confirmationAlertText}>
                  The {isFound ? 'finder' : 'owner'} has confirmed the handover. Please confirm once you've received the item.
                </Text>
              </View>
            )}

            {ownerConfirmed && (
              <TouchableOpacity
                style={[styles.confirmHandoverButton, claimantConfirmed && styles.confirmHandoverButtonDisabled]}
                onPress={() => handleConfirmHandover(claim)}
                disabled={claimantConfirmed}
                activeOpacity={0.7}
              >
                <MaterialCommunityIcons 
                  name={claimantConfirmed ? 'check-circle' : 'hand-okay'} 
                  size={20} 
                  color="white" 
                />
                <Text style={styles.confirmHandoverButtonText}>
                  {claimantConfirmed 
                    ? 'You Confirmed Handover' 
                    : `I've ${isFound ? 'Received' : 'Returned'} the Item`}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <MaterialCommunityIcons name="arrow-left" size={24} color="#1e293b" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>My Activity</Text>
            <View style={{ width: 24 }} />
          </View>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#1e3a8a" />
          <Text style={styles.loadingText}>Loading activity...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: 'white' }}>
      <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <MaterialCommunityIcons name="arrow-left" size={24} color="#1e293b" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>My Activity</Text>
          <View style={{ width: 24 }} />
        </View>

        {/* Tabs */}
        <View style={styles.tabs}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'posts' && styles.tabActive]}
            onPress={() => setActiveTab('posts')}
          >
            <Text style={[styles.tabText, activeTab === 'posts' && styles.tabTextActive]}>
              Posts ({posts.length})
            </Text>
            {activeTab === 'posts' && <View style={styles.tabIndicator} />}
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'claims' && styles.tabActive]}
            onPress={() => setActiveTab('claims')}
          >
            <Text style={[styles.tabText, activeTab === 'claims' && styles.tabTextActive]}>
              Claims ({claims.length})
            </Text>
            {activeTab === 'claims' && <View style={styles.tabIndicator} />}
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'returns' && styles.tabActive]}
            onPress={() => setActiveTab('returns')}
          >
            <Text style={[styles.tabText, activeTab === 'returns' && styles.tabTextActive]}>
              Returns ({returns.length})
            </Text>
            {activeTab === 'returns' && <View style={styles.tabIndicator} />}
          </TouchableOpacity>
        </View>
      </View>

      {/* Content */}
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#1e3a8a']} />
        }
      >
        {activeTab === 'posts' ? (
          posts.length > 0 ? (
            posts.map(renderPostItem)
          ) : (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconContainer}>
                <MaterialCommunityIcons name="package-variant" size={64} color="#d1d5db" />
              </View>
              <Text style={styles.emptyTitle}>No Posts Yet</Text>
              <Text style={styles.emptySubtitle}>
                When you report a lost or found item, it will appear here
              </Text>
              <TouchableOpacity
                style={styles.emptyButton}
                onPress={() => navigation.navigate('Home')}
              >
                <MaterialCommunityIcons name="plus" size={20} color="white" />
                <Text style={styles.emptyButtonText}>Post an Item</Text>
              </TouchableOpacity>
            </View>
          )
        ) : activeTab === 'claims' ? (
          claims.length > 0 ? (
            claims.map(renderClaimItem)
          ) : (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconContainer}>
                <MaterialCommunityIcons name="check-circle-outline" size={64} color="#d1d5db" />
              </View>
              <Text style={styles.emptyTitle}>No Claims Yet</Text>
              <Text style={styles.emptySubtitle}>
                When you claim a found item, it will appear here
              </Text>
              <TouchableOpacity
                style={styles.emptyButton}
                onPress={() => navigation.navigate('Home')}
              >
                <MaterialCommunityIcons name="magnify" size={20} color="white" />
                <Text style={styles.emptyButtonText}>Browse Items</Text>
              </TouchableOpacity>
            </View>
          )
        ) : (
          returns.length > 0 ? (
            returns.map(renderClaimItem)
          ) : (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconContainer}>
                <MaterialCommunityIcons name="package-variant-closed" size={64} color="#d1d5db" />
              </View>
              <Text style={styles.emptyTitle}>No Returns Yet</Text>
              <Text style={styles.emptySubtitle}>
                When you return a lost item to its owner, it will appear here
              </Text>
              <TouchableOpacity
                style={styles.emptyButton}
                onPress={() => navigation.navigate('Home')}
              >
                <MaterialCommunityIcons name="magnify" size={20} color="white" />
                <Text style={styles.emptyButtonText}>Browse Items</Text>
              </TouchableOpacity>
            </View>
          )
        )}
      </ScrollView>
    </View>
  </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  tabs: {
    flexDirection: 'row',
    paddingHorizontal: 24,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    position: 'relative',
  },
  tabActive: {
    // Active state handled by indicator
  },
  tabText: {
    fontSize: 15,
    fontWeight: '500',
    color: '#6b7280',
  },
  tabTextActive: {
    color: '#1e3a8a',
  },
  tabIndicator: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: '#1e3a8a',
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
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  cardImage: {
    width: 72,
    height: 72,
    borderRadius: 12,
    backgroundColor: '#f3f4f6',
    marginRight: 12,
  },
  cardInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0f172a',
    marginBottom: 4,
  },
  cardCategory: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4,
  },
  cardLocation: {
    fontSize: 13,
    color: '#9ca3af',
  },
  cardDate: {
    fontSize: 13,
    color: '#9ca3af',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardMeta: {
    flexDirection: 'row',
    gap: 8,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 4,
  },
  lostBadge: {
    backgroundColor: '#dc2626',
  },
  foundBadge: {
    backgroundColor: '#10b981',
  },
  typeBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: 'white',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 4,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: 'white',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 64,
    paddingHorizontal: 32,
  },
  emptyIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0f172a',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 15,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e3a8a',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  emptyButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  confirmationSection: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  confirmationStatusRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 12,
  },
  confirmationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  confirmationLabel: {
    fontSize: 13,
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
    backgroundColor: '#eff6ff',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  confirmationWaitingText: {
    flex: 1,
    fontSize: 13,
    color: '#1e3a8a',
    lineHeight: 18,
  },
  confirmHandoverButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#10b981',
    paddingVertical: 12,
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
