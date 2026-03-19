import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Animated,
  Easing,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { getItems, getUserClaims } from '../utils/api';
import { Item as DBItem, Claim } from '../utils/client';
import { useAuth } from '../contexts/AuthContext';
import { useChatList } from '../hooks/useChat';

type HomeScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Home'>;

type ItemType = 'lost' | 'found';
type ItemStatus = 'Open' | 'Resolved';

interface Item {
  id: string;
  title: string;
  description: string;
  category: string;
  location: string;
  type: ItemType;
  status: ItemStatus;
  date_lost_found: string;
  posted_by: string;
  image_url?: string;
  profile?: {
    pseudonym: string;
    verification_status: string;
  };
}

const categories = ['All', 'Phone', 'Wallet', 'ID', 'Keys', 'Bag', 'Notebook', 'Clothing', 'Others'];

export default function HomeScreen() {
  const navigation = useNavigation<HomeScreenNavigationProp>();
  const { user } = useAuth();
  const { chats, refetch: refetchChats } = useChatList(user?.id || null);
  const [activeTab, setActiveTab] = useState<'all' | 'lost' | 'found'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFabMenu, setShowFabMenu] = useState(false);
  const [userClaims, setUserClaims] = useState<Claim[]>([]);
  
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const overlayOpacity = useRef(new Animated.Value(0)).current;
  const menuItemsAnim = useRef(new Animated.Value(0)).current;

  // Refresh chat list when screen gains focus (e.g., after marking messages as read)
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      console.log('[HomeScreen] Screen focused, refreshing chat list...');
      if (refetchChats) {
        refetchChats();
      }
    });

    return unsubscribe;
  }, [navigation, refetchChats]);

  const toggleFabMenu = () => {
    const nextState = !showFabMenu;
    const toValue = nextState ? 1 : 0;
    
    // If opening, set state immediately; if closing, wait for animation
    if (nextState) {
      setShowFabMenu(true);
    }
    
    Animated.parallel([
      Animated.timing(rotateAnim, {
        toValue,
        duration: 300,
        easing: Easing.bezier(0.4, 0.0, 0.2, 1),
        useNativeDriver: true,
      }),
      Animated.timing(overlayOpacity, {
        toValue,
        duration: 300,
        easing: Easing.bezier(0.4, 0.0, 0.2, 1),
        useNativeDriver: true,
      }),
      Animated.spring(menuItemsAnim, {
        toValue,
        friction: 7,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start(() => {
      // If closing, set state after animation completes
      if (!nextState) {
        setShowFabMenu(false);
      }
    });
  };

  const handleMenuItemPress = (navigateTo: 'CreateFound' | 'CreateLost') => {
    // Navigate immediately without waiting for animation
    setShowFabMenu(false);
    navigation.navigate(navigateTo);
    
    // Reset animations immediately for next time
    rotateAnim.setValue(0);
    overlayOpacity.setValue(0);
    menuItemsAnim.setValue(0);
  };

  const rotation = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '45deg'],
  });

  const menuItemTranslateY = menuItemsAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [20, 0],
  });

  const menuItemOpacity = menuItemsAnim;

  useEffect(() => {
    loadItems();
    if (user) {
      loadUserClaims();
    }
    
    // Reset animation values when screen mounts
    const unsubscribe = navigation.addListener('focus', () => {
      rotateAnim.setValue(0);
      overlayOpacity.setValue(0);
      menuItemsAnim.setValue(0);
      setShowFabMenu(false);
      // Reload data when screen comes into focus
      loadItems();
      if (user) {
        loadUserClaims();
      }
    });
    
    return unsubscribe;
  }, [navigation, user]);

  const loadItems = async () => {
    try {
      setLoading(true);
      const fetchedItems = await getItems();
      setItems(fetchedItems as Item[]);
    } catch (error) {
      console.error('Error loading items:', error);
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

  const filteredItems = items.filter((item) => {
    // Note: Resolved items are already filtered out by the API
    
    if (user) {
      // Hide items where current user has an approved claim (as claimant)
      const approvedClaim = userClaims.find(
        claim => claim.item_id === item.id && claim.status === 'Approved'
      );
      if (approvedClaim) return false;
    }
    
    // Tab filter
    if (activeTab !== 'all' && item.type !== activeTab) return false;
    
    // Search filter
    if (searchQuery && 
        !item.title.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !item.description.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }
    
    // Category filter
    if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
    
    return true;
  });

  const renderItem = ({ item }: { item: Item }) => {
    const isMyPost = user && item.posted_by === user.id;
    const myClaim = userClaims.find(claim => claim.item_id === item.id);
    const hasActiveClaim = myClaim && myClaim.status !== 'Rejected';

    return (
      <TouchableOpacity
        onPress={() => navigation.navigate('ItemDetail', { itemId: item.id })}
        style={styles.itemCard}
        activeOpacity={0.7}
      >
        {/* Item Image with Lazy Loading & Caching */}
        {item.image_url ? (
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
        ) : (
          // Fallback placeholder if no image
          <View style={[styles.itemImage, styles.imagePlaceholder]}>
            <MaterialCommunityIcons 
              name={item.type === 'lost' ? 'alert-circle-outline' : 'check-circle-outline'} 
              size={48} 
              color="#cbd5e1" 
            />
          </View>
        )}
        
        {/* Status Labels */}
        <View style={styles.itemLabels}>
          {isMyPost && (
            <View style={styles.myPostLabel}>
              <MaterialCommunityIcons name="account" size={12} color="white" />
              <Text style={styles.myPostText}>Your Post</Text>
            </View>
          )}
          {hasActiveClaim && (
            <View style={[
              styles.claimStatusLabel,
              myClaim.status === 'Pending' && styles.pendingLabel,
              myClaim.status === 'Approved' && styles.approvedLabel,
            ]}>
              <MaterialCommunityIcons 
                name={myClaim.status === 'Pending' ? 'clock-outline' : 'check-circle'} 
                size={12} 
                color="white" 
              />
              <Text style={styles.claimStatusText}>
                {item.type === 'found' 
                  ? myClaim.status === 'Pending' ? 'Claim Pending' : 'Claim Approved'
                  : myClaim.status === 'Pending' ? 'Return Pending' : 'Return Approved'
                }
              </Text>
            </View>
          )}
        </View>

        <View style={styles.itemHeader}>
          <View style={styles.itemRow}>
            <View style={[styles.badge, item.type === 'lost' ? styles.lostBadge : styles.foundBadge]}>
              <MaterialCommunityIcons 
                name={item.type === 'lost' ? 'alert-circle' : 'check-circle'} 
                size={12} 
                color={item.type === 'lost' ? '#dc2626' : '#10b981'}
                style={styles.badgeIcon}
              />
              <Text style={[styles.badgeText, item.type === 'lost' ? styles.lostBadgeText : styles.foundBadgeText]}>
                {item.type === 'lost' ? 'LOST' : 'FOUND'}
              </Text>
            </View>
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryText}>{item.category}</Text>
            </View>
          </View>
          <Text style={styles.itemTitle}>{item.title}</Text>
          {/* Show description for lost items OR if user owns the found item */}
          {(item.type === 'lost' || isMyPost) && (
            <Text style={styles.itemDescription} numberOfLines={2}>
              {item.description}
            </Text>
          )}
          {/* Show privacy notice for found items that are not owned by the user */}
          {item.type === 'found' && !isMyPost && (
            <View style={styles.privacyNotice}>
              <MaterialCommunityIcons name="lock-outline" size={14} color="#6b7280" />
              <Text style={styles.privacyNoticeText}>
                Details hidden for privacy. Claim to view full information.
              </Text>
            </View>
          )}
        </View>
        {/* Show location and date for lost items OR if user owns the found item */}
        {(item.type === 'lost' || isMyPost) && (
          <View style={styles.itemFooter}>
            <View style={styles.locationRow}>
              <MaterialCommunityIcons name="map-marker" size={16} color="#6b7280" />
              <Text style={styles.locationText}>{item.location}</Text>
            </View>
            <Text style={styles.dateText}>
              {new Date(item.date_lost_found).toLocaleDateString('en-US', { 
                month: 'short', 
                day: 'numeric' 
              })}
            </Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#rgba(255, 255, 255, 0.9)' }}>
      <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.headerLeft}>
            <View style={styles.logoContainer}>
              <Image 
                source={require('../../assets/cc_icon.png')}
                style={styles.logo}
                resizeMode="contain"
              />
            </View>
            <View>
              <Text style={styles.appName}>Campus Connect</Text>
              <Text style={styles.userRole}>Student</Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity 
              onPress={() => navigation.navigate('ChatList')}
              style={styles.iconButton}
            >
              <MaterialCommunityIcons name="chat-outline" size={24} color="#6b7280" />
              {chats.length > 0 && chats.some(chat => (chat.unreadCount || 0) > 0) && (
                <View style={styles.notificationBadge}>
                  <Text style={styles.notificationBadgeText}>
                    {chats.reduce((sum, c) => sum + (c.unreadCount || 0), 0) > 99 ? '99+' : chats.reduce((sum, c) => sum + (c.unreadCount || 0), 0)}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity 
              onPress={() => navigation.navigate('MyActivity')}
              style={styles.iconButton}
            >
              <MaterialCommunityIcons name="clipboard-text-outline" size={24} color="#6b7280" />
            </TouchableOpacity>
            <TouchableOpacity 
              onPress={() => navigation.navigate('Profile')}
              style={styles.iconButton}
            >
              <MaterialCommunityIcons name="account-circle-outline" size={24} color="#6b7280" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Tabs */}
        <View style={styles.tabs}>
          <TouchableOpacity
            onPress={() => setActiveTab('all')}
            style={[styles.tab, activeTab === 'all' && styles.activeTab]}
          >
            <Text style={[styles.tabText, activeTab === 'all' && styles.activeTabText]}>
              All Items
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setActiveTab('lost')}
            style={[styles.tab, activeTab === 'lost' && styles.activeTab]}
          >
            <Text style={[styles.tabText, activeTab === 'lost' && styles.activeTabText]}>
              Lost
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setActiveTab('found')}
            style={[styles.tab, activeTab === 'found' && styles.activeTab]}
          >
            <Text style={[styles.tabText, activeTab === 'found' && styles.activeTabText]}>
              Found
            </Text>
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <View style={styles.searchRow}>
          <View style={styles.searchBar}>
            <MaterialCommunityIcons name="magnify" size={20} color="#9ca3af" />
            <TextInput
              placeholder="Search items..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              style={styles.searchInput}
              placeholderTextColor="#9ca3af"
            />
          </View>
          <TouchableOpacity
            onPress={() => setShowFilters(!showFilters)}
            style={[styles.filterButton, showFilters && styles.filterButtonActive]}
          >
            <MaterialCommunityIcons 
              name="filter-variant" 
              size={20} 
              color={showFilters ? 'white' : '#6b7280'} 
            />
          </TouchableOpacity>
        </View>

        {/* Filter Panel */}
        {showFilters && (
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            style={styles.filterScroll}
          >
            <View style={styles.filterRow}>
              {categories.map((category) => (
                <TouchableOpacity
                  key={category}
                  onPress={() => setSelectedCategory(category)}
                  style={[styles.filterChip, selectedCategory === category && styles.filterChipActive]}
                >
                  <Text style={[styles.filterChipText, selectedCategory === category && styles.filterChipTextActive]}>
                    {category}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        )}
      </View>

      {/* Items List */}
      <FlatList
        data={filteredItems}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        // Performance optimizations
        removeClippedSubviews={true} // Unmount offscreen items
        maxToRenderPerBatch={10} // Render 10 items per batch
        updateCellsBatchingPeriod={50} // Update every 50ms
        initialNumToRender={5} // Render 5 items initially
        windowSize={5} // Keep 5 screens worth of items in memory
        // Lazy loading for images
        getItemLayout={(data, index) => ({
          length: 320, // Approximate item height (200px image + 120px content)
          offset: 332 * index, // 320 + 12 margin
          index,
        })}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="package-variant" size={64} color="#cbd5e1" />
            <Text style={styles.emptyTitle}>No items found</Text>
            <Text style={styles.emptySubtitle}>
              {searchQuery || selectedCategory !== 'All'
                ? 'Try adjusting your filters'
                : 'Be the first to report an item'}
            </Text>
          </View>
        }
      />

      {/* Translucent Overlay */}
      {showFabMenu && (
        <Animated.View 
          style={[
            styles.fabOverlay,
            {
              opacity: overlayOpacity,
            }
          ]}
        >
          <TouchableOpacity 
            style={styles.fabOverlayTouchable}
            activeOpacity={1}
            onPress={toggleFabMenu}
          />
        </Animated.View>
      )}

      {/* Floating Action Button */}
      <View style={styles.fabContainer}>
        {/* FAB Menu Items */}
        {showFabMenu && (
          <Animated.View 
            style={[
              styles.fabMenuContainer,
              {
                opacity: menuItemOpacity,
                transform: [{ translateY: menuItemTranslateY }],
              }
            ]}
          >
            <TouchableOpacity
              style={styles.fabMenuItem}
              activeOpacity={0.8}
              onPress={() => handleMenuItemPress('CreateFound')}
            >
              <View style={styles.fabMenuLabel}>
                <Text style={styles.fabMenuLabelText}>Report Found Item</Text>
              </View>
              <View style={[styles.fabMenuButton, styles.fabFoundButton]}>
                <MaterialCommunityIcons name="check-circle" size={24} color="white" />
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.fabMenuItem}
              activeOpacity={0.8}
              onPress={() => handleMenuItemPress('CreateLost')}
            >
              <View style={styles.fabMenuLabel}>
                <Text style={styles.fabMenuLabelText}>Report Lost Item</Text>
              </View>
              <View style={[styles.fabMenuButton, styles.fabLostButton]}>
                <MaterialCommunityIcons name="alert-circle" size={24} color="white" />
              </View>
            </TouchableOpacity>
          </Animated.View>
        )}

        {/* Main FAB */}
        <Animated.View style={{ transform: [{ rotate: rotation }] }}>
          <TouchableOpacity
            style={styles.fab}
            activeOpacity={0.8}
            onPress={toggleFabMenu}
          >
            <MaterialCommunityIcons 
              name="plus" 
              size={32} 
              color="white" 
            />
          </TouchableOpacity>
        </Animated.View>
      </View>
    </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoContainer: {
    width: 32,
    height: 32,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  logo: {
    width: 40,
    height: 40,
  },
  appName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e3a8a',
  },
  userRole: {
    fontSize: 12,
    color: '#64748b',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 0,
  },
  iconButton: {
    paddingLeft: 12,
    position: 'relative',
  },
  notificationBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#ef4444',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 5,
    borderWidth: 2,
    borderColor: 'white',
  },
  notificationBadgeText: {
    color: 'white',
    fontSize: 11,
    fontWeight: 'bold',
  },
  tabs: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 9999,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
  },
  activeTab: {
    backgroundColor: '#1e3a8a',
  },
  tabText: {
    textAlign: 'center',
    fontWeight: '600',
    color: '#6b7280',
  },
  activeTabText: {
    color: 'white',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    borderRadius: 9999,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    color: '#0f172a',
  },
  filterButton: {
    padding: 12,
    borderRadius: 9999,
    backgroundColor: '#f3f4f6',
  },
  filterButtonActive: {
    backgroundColor: '#1e3a8a',
  },
  filterScroll: {
    marginTop: 12,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 9999,
    backgroundColor: '#f3f4f6',
  },
  filterChipActive: {
    backgroundColor: '#1e3a8a',
  },
  filterChipText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6b7280',
  },
  filterChipTextActive: {
    color: 'white',
  },
  listContent: {
    padding: 24,
    paddingBottom: 100,
  },
  itemCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#f3f4f6',
    overflow: 'hidden',
  },
  imageContainer: {
    width: '100%',
    height: 200,
    backgroundColor: '#f3f4f6',
  },
  itemImage: {
    width: '100%',
    height: 200,
    backgroundColor: '#f3f4f6',
  },
  imagePlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemLabels: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    gap: 8,
    zIndex: 1,
  },
  myPostLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e3a8a',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9999,
    gap: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 3,
  },
  myPostText: {
    fontSize: 11,
    fontWeight: '600',
    color: 'white',
  },
  claimStatusLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9999,
    gap: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 3,
  },
  pendingLabel: {
    backgroundColor: '#f59e0b',
  },
  approvedLabel: {
    backgroundColor: '#10b981',
  },
  claimStatusText: {
    fontSize: 11,
    fontWeight: '600',
    color: 'white',
  },
  itemHeader: {
    padding: 16,
    paddingBottom: 8,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 9999,
    marginRight: 8,
  },
  badgeIcon: {
    marginRight: 4,
  },
  lostBadge: {
    backgroundColor: '#fee2e2',
  },
  foundBadge: {
    backgroundColor: '#dcfce7',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  lostBadgeText: {
    color: '#991b1b',
  },
  foundBadgeText: {
    color: '#15803d',
  },
  categoryBadge: {
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  categoryText: {
    fontSize: 12,
    color: '#6b7280',
  },
  itemTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0f172a',
    marginBottom: 4,
  },
  itemDescription: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 8,
  },
  privacyNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    gap: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginTop: 4,
    marginBottom: 8,
  },
  privacyNoticeText: {
    flex: 1,
    fontSize: 12,
    color: '#6b7280',
    lineHeight: 16,
  },
  itemFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationText: {
    fontSize: 12,
    color: '#6b7280',
    marginLeft: 4,
  },
  dateText: {
    fontSize: 12,
    color: '#9ca3af',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  emptyTitle: {
    color: '#6b7280',
    fontSize: 18,
    marginTop: 16,
    marginBottom: 8,
    fontWeight: '600',
  },
  emptySubtitle: {
    color: '#9ca3af',
    textAlign: 'center',
  },
  fabOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    zIndex: 998,
  },
  fabOverlayTouchable: {
    flex: 1,
  },
  fabContainer: {
    position: 'absolute',
    bottom: 32,
    right: 32,
    alignItems: 'flex-end',
    zIndex: 999,
  },
  fabMenuContainer: {
    alignItems: 'flex-end',
    marginBottom: 20,
  },
  fab: {
    width: 64,
    height: 64,
    backgroundColor: '#1e3a8a',
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1e3a8a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  fabMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 16,
  },
  fabMenuLabel: {
    backgroundColor: 'white',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 5,
  },
  fabMenuLabelText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0f172a',
  },
  fabMenuButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 6,
  },
  fabFoundButton: {
    backgroundColor: '#10b981',
  },
  fabLostButton: {
    backgroundColor: '#dc2626',
  },
});
