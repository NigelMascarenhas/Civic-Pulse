import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import ConsistentHeader from '../components/ConsistentHeader';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

interface Badge {
  _id: string;
  name: string;
  description: string;
  icon: string;
  criteria: {
    type: string;
    threshold: number;
  };
  earned: boolean;
}

interface BadgesScreenProps {
  navigation?: any;
}

const BadgesScreen: React.FC<BadgesScreenProps> = () => {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();
  const { t } = useLanguage();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [allBadges, setAllBadges] = useState<Badge[]>([]);
  const [userBadges, setUserBadges] = useState<Badge[]>([]);

  useFocusEffect(
    React.useCallback(() => {
      fetchBadgesData();
    }, []),
  );

  const fetchBadgesData = async () => {
    try {
      if (!refreshing) {
        setLoading(true);
      }
      setError('');

      const rewardService = require('../services/rewardService').default;

      // Fetch all available badges
      const allBadgesData = await rewardService.getBadges();

      if (allBadgesData.success && allBadgesData.badges) {
        setAllBadges(allBadgesData.badges);
      }

      // Fetch user's earned badges from balance endpoint
      const balanceData = await rewardService.getBalance();

      if (balanceData.success && balanceData.badges) {
        setUserBadges(balanceData.badges);
      }
    } catch (err: any) {
      console.error('Fetch badges error:', err);
      setError(err.response?.data?.message || 'Failed to load badges');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchBadgesData();
  };

  const getBadgeStatus = (badgeId: string) => {
    return userBadges.some(userBadge => userBadge._id === badgeId);
  };

  const renderBadge = (badge: Badge) => {
    const isEarned = getBadgeStatus(badge._id);

    return (
      <View
        key={badge._id}
        style={[
          styles.badgeCard,
          { backgroundColor: colors.card },
          !isEarned && styles.badgeCardDisabled,
        ]}
      >
        <View style={styles.badgeIconContainer}>
          <Text style={styles.badgeIcon}>{badge.icon}</Text>
          {isEarned && (
            <View style={styles.earnedIndicator}>
              <Text style={styles.earnedText}>✓</Text>
            </View>
          )}
        </View>

        <View style={styles.badgeContent}>
          <Text
            style={[
              styles.badgeName,
              { color: colors.text },
              !isEarned && styles.badgeNameDisabled,
            ]}
          >
            {badge.name}
          </Text>

          <Text
            style={[
              styles.badgeDescription,
              { color: colors.secondary },
              !isEarned && styles.badgeTextDisabled,
            ]}
          >
            {badge.description}
          </Text>

          <Text
            style={[
              styles.badgeCriteria,
              { color: colors.secondary },
              !isEarned && styles.badgeTextDisabled,
            ]}
          >
            {badge.criteria.type}: {badge.criteria.threshold}
          </Text>
        </View>
      </View>
    );
  };

  if (loading && !refreshing) {
    return <LoadingSpinner message="Loading badges..." />;
  }

  if (error && !refreshing) {
    return <ErrorMessage message={error} onRetry={fetchBadgesData} />;
  }

  const earnedCount = userBadges.length;
  const totalCount = allBadges.length;

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ConsistentHeader
        title="Badges"
        variant="primary"
        showBackButton={true}
        onBackPress={() => navigation.goBack()}
      />

      <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
        <Text style={[styles.summaryText, { color: colors.text }]}>
          {earnedCount} of {totalCount} badges earned
        </Text>
        <View style={styles.progressBar}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${
                  totalCount > 0 ? (earnedCount / totalCount) * 100 : 0
                }%`,
                backgroundColor: colors.primary,
              },
            ]}
          />
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {allBadges.length > 0 ? (
          <View style={styles.badgesGrid}>{allBadges.map(renderBadge)}</View>
        ) : (
          <View style={[styles.emptyCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.emptyText, { color: colors.secondary }]}>
              No badges available
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  summaryCard: {
    backgroundColor: '#fff',
    padding: 20,
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 8,
    borderRadius: 10,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
  },
  summaryText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
    marginBottom: 12,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  badgesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  badgeCard: {
    width: '48%',
    backgroundColor: '#fff',
    padding: 16,
    marginBottom: 16,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  badgeCardDisabled: {
    opacity: 0.6,
  },
  badgeIconContainer: {
    position: 'relative',
    alignItems: 'center',
    marginBottom: 12,
  },
  badgeIcon: {
    fontSize: 32,
  },
  earnedIndicator: {
    position: 'absolute',
    top: -5,
    right: -5,
    backgroundColor: '#28A745',
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  earnedText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  badgeContent: {
    alignItems: 'center',
  },
  badgeName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
    marginBottom: 6,
  },
  badgeNameDisabled: {
    color: '#999',
  },
  badgeDescription: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    marginBottom: 4,
    lineHeight: 16,
  },
  badgeTextDisabled: {
    color: '#999',
  },
  badgeCriteria: {
    fontSize: 11,
    color: '#888',
    textAlign: 'center',
    fontWeight: '500',
  },
  emptyCard: {
    padding: 40,
    borderRadius: 8,
    alignItems: 'center',
    marginVertical: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
    fontStyle: 'italic',
  },
});

export default BadgesScreen;
