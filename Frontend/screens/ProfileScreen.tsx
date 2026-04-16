import type React from 'react';
import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ConsistentHeader from '../components/ConsistentHeader';
import { useTheme } from '../context/ThemeContext';
import { radii, shadow } from '../theme/designTokens';
import { userService } from '../services/userService';
import { rewardService } from '../services/rewardService';

interface ProfileScreenProps {
  onNavigate?: (screen: string) => void;
}

interface UserProfile {
  _id: string;
  fullName: string;
  email: string;
  phone?: string;
  avatar?: string;
  points: number;
  stats: {
    reportsSubmitted: number;
    votesCast: number;
    commentsPosted: number;
    reportsResolved: number;
  };
  badges: any[];
}

const ProfileScreen: React.FC<ProfileScreenProps> = ({ onNavigate }) => {
  const { colors } = useTheme();
  const navigation = useNavigation<any>();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [badgeCount, setBadgeCount] = useState(0);

  useEffect(() => {
    loadProfileData();
  }, []);

  // Reload data when screen comes into focus (e.g., after editing profile)
  useFocusEffect(
    useCallback(() => {
      loadProfileData();
    }, []),
  );

  const loadProfileData = async () => {
    try {
      setLoading(true);

      // Check if token exists
      const token = await AsyncStorage.getItem('authToken');
      console.log('Token exists:', !!token);

      if (!token) {
        console.log('No token found, trying to load from storage');
        // No token, try to load from storage
        const storedUser = await AsyncStorage.getItem('user');
        if (storedUser) {
          const userData = JSON.parse(storedUser);
          setProfile(userData);
          console.log('Loaded profile from storage:', userData.fullName);
        } else {
          console.log('No stored user data found');
        }
        setLoading(false);
        return;
      }

      // Fetch user profile
      console.log('Fetching profile from API...');
      const profileResponse = await userService.getProfile();
      console.log('Profile response:', profileResponse);

      if (profileResponse.success && profileResponse.user) {
        setProfile(profileResponse.user);
        console.log('Profile loaded:', profileResponse.user.fullName);

        // Count earned badges
        const earnedBadges =
          profileResponse.user.badges?.filter((b: any) => b.earned) || [];
        setBadgeCount(earnedBadges.length);

        // Update AsyncStorage with fresh data
        await AsyncStorage.setItem(
          'user',
          JSON.stringify(profileResponse.user),
        );
      } else {
        console.log('Profile response not successful');
      }
    } catch (error: any) {
      console.error('Error loading profile:', error);
      console.error('Error details:', error.response?.data || error.message);

      // Try to load from AsyncStorage as fallback
      try {
        const storedUser = await AsyncStorage.getItem('user');
        if (storedUser) {
          const userData = JSON.parse(storedUser);
          setProfile(userData);
          console.log('Loaded profile from storage after error');
        } else {
          console.log('No stored user data available');
        }
      } catch (storageError) {
        console.error('Error loading from storage:', storageError);
      }
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadProfileData();
    setRefreshing(false);
  };

  const handleMenuPress = (item: string) => {
    console.log(`Pressed: ${item}`);
    if (item === 'My Reports') {
      navigation.navigate('MyReports');
    } else if (item === 'Settings') {
      navigation.navigate('Settings');
    } else if (item === 'Help & Support') {
      navigation.navigate('HelpSupport');
    } else if (item === 'Logout') {
      // Clear stored data and navigate to Login
      AsyncStorage.removeItem('token');
      AsyncStorage.removeItem('user');
      navigation.navigate('Login');
    } else if (onNavigate) {
      onNavigate(item);
    }
  };

  const menuItems = [
    'My Reports',
    'Notifications',
    'Settings',
    'Help & Support',
    'Logout',
  ];

  if (loading && !profile) {
    return (
      <SafeAreaView
        edges={['bottom', 'left', 'right']}
        style={[styles.container, { backgroundColor: colors.background }]}
      >
        <ConsistentHeader
        title="Profile"
        subtitle="Your civic identity"
        variant="primary"
      />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.secondary }]}>
            Loading profile...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // If not loading but still no profile, show error state
  if (!loading && !profile) {
    return (
      <SafeAreaView
        edges={['bottom', 'left', 'right']}
        style={[styles.container, { backgroundColor: colors.background }]}
      >
        <ConsistentHeader
        title="Profile"
        subtitle="Your civic identity"
        variant="primary"
      />
        <View style={styles.loadingContainer}>
          <Text style={[styles.errorTitle, { color: colors.text }]}>
            Unable to Load Profile
          </Text>
          <Text style={[styles.errorText, { color: colors.secondary }]}>
            Please check your connection and try again
          </Text>
          <TouchableOpacity
            style={[styles.retryButton, { backgroundColor: colors.primary }]}
            onPress={loadProfileData}
          >
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.loginButton, { borderColor: colors.primary }]}
            onPress={() => navigation.navigate('Login')}
          >
            <Text style={[styles.loginButtonText, { color: colors.primary }]}>
              Go to Login
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ConsistentHeader
        title="Profile"
        subtitle="Your civic identity"
        variant="primary"
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.contentContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Profile Section */}
        <View style={styles.profileSection}>
          {profile?.avatar ? (
            <Image source={{ uri: profile.avatar }} style={styles.avatar} />
          ) : (
            <View
              style={[styles.avatar, { backgroundColor: colors.inputBg }]}
            >
              <Text style={[styles.avatarText, { color: colors.secondary }]}>
                {profile?.fullName?.charAt(0).toUpperCase() || '👤'}
              </Text>
            </View>
          )}
          <Text style={[styles.username, { color: colors.text }]}>
            {profile?.fullName || 'User'}
          </Text>
          <Text style={[styles.userEmail, { color: colors.secondary }]}>
            {profile?.email || 'No email'}
          </Text>

          <TouchableOpacity
            style={[styles.editButton, { backgroundColor: colors.inputBg }]}
            onPress={() => navigation.navigate('EditProfile')}
          >
            <Text style={[styles.editButtonText, { color: colors.primary }]}>
              Edit Profile
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.statsSection}>
          <View style={styles.statBox}>
            <Text style={[styles.statNumber, { color: colors.primary }]}>
              {profile?.stats?.reportsSubmitted || 0}
            </Text>
            <Text style={[styles.statLabel, { color: colors.secondary }]}>
              Reports Submitted
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statNumber, { color: colors.primary }]}>
              {profile?.stats?.votesCast || 0}
            </Text>
            <Text style={[styles.statLabel, { color: colors.secondary }]}>
              Votes Cast
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statNumber, { color: colors.primary }]}>
              {badgeCount}
            </Text>
            <Text style={[styles.statLabel, { color: colors.secondary }]}>
              Badges Earned
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.pointsSection,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
            },
            shadow.soft,
          ]}
        >
          <Text style={[styles.pointsLabel, { color: colors.secondary }]}>
            Total Points
          </Text>
          <Text style={[styles.pointsValue, { color: colors.primary }]}>
            {profile?.points || 0} pts
          </Text>
        </View>

        <View style={styles.menuSection}>
          {menuItems.map((item, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.menuItem,
                { borderBottomColor: colors.border },
                index === menuItems.length - 1 && styles.lastMenuItem,
              ]}
              onPress={() => handleMenuPress(item)}
            >
              <Text
                style={[
                  styles.menuText,
                  { color: colors.text },
                  item === 'Logout' && { color: colors.error },
                ]}
              >
                {item}
              </Text>
              <Text style={[styles.arrow, { color: colors.secondary }]}>
                {'>'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 24,
    paddingHorizontal: 40,
  },
  retryButton: {
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: radii.md,
    marginBottom: 12,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  loginButton: {
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  loginButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    paddingBottom: 20, // Reduced padding since we have tab navigator
  },
  profileSection: {
    alignItems: 'center',
    paddingVertical: 30,
    paddingHorizontal: 20,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 40,
    fontWeight: 'bold',
  },
  username: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 10,
    textAlign: 'center',
  },
  userEmail: {
    fontSize: 14,
    marginTop: 5,
    textAlign: 'center',
  },
  editButton: {
    marginTop: 12,
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: radii.pill,
  },
  editButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  statsSection: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 20,
    paddingVertical: 20,
    marginBottom: 10,
  },
  statBox: {
    alignItems: 'center',
    flex: 1,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  statLabel: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 16,
  },
  pointsSection: {
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 16,
    borderRadius: radii.lg,
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  pointsLabel: {
    fontSize: 14,
    marginBottom: 4,
  },
  pointsValue: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  menuSection: {
    paddingHorizontal: 20,
  },
  menuItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 0,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  lastMenuItem: {
    borderBottomWidth: 0,
  },
  menuText: {
    fontSize: 16,
  },
  arrow: {
    fontSize: 16,
  },
});

export default ProfileScreen;
