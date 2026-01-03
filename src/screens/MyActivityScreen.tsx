import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  StyleSheet,
  Image,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { getUserItems, getUserClaims } from '../utils/api';
import { Item, Claim } from '../utils/client';
import { useAuth } from '../contexts/AuthContext';

type MyActivityNavigationProp = NativeStackNavigationProp<RootStackParamList, 'MyActivity'>;

type Tab = 'posts' | 'claims' | 'returns';

const STATUS_COLORS: Record<string, string> = {
  Open: '#10b981',
  Resolved: '#6b7280',
  Pending: '#f59e0b',
  Approved: '#10b981',
  Rejected: '#dc2626',
};

const STATUS_LABELS: Record<string, string> = {
  Open: 'Open',
  Resolved: 'Resolved',
  Pending: 'Pending',
  Approved: 'Approved',
  Rejected: 'Rejected',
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

  const renderPostItem = (item: Item) => (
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
          <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[item.status] }]}>
            <Text style={styles.statusBadgeText}>
              {STATUS_LABELS[item.status]}
            </Text>
          </View>
        </View>
        <MaterialCommunityIcons name="chevron-right" size={24} color="#9ca3af" />
      </View>
    </TouchableOpacity>
  );

  const renderClaimItem = (claim: Claim & { item?: Item }) => (
    <TouchableOpacity
      key={claim.id}
      style={styles.card}
      onPress={() => claim.item && navigation.navigate('ItemDetail', { itemId: claim.item_id })}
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
  );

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
    <SafeAreaView style={styles.container}>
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
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 16,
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
});
