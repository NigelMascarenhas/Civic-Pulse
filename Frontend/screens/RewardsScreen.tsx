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
import { useFocusEffect } from '@react-navigation/native';
import ConsistentHeader from '../components/ConsistentHeader';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { radii, shadow } from '../theme/designTokens';

interface RewardsScreenProps {
  navigation?: any;
}

interface EarningMethod {
  id: string;
  description: string;
  points: string;
}

interface Badge {
  id: string;
  name: string;
  icon: string;
  earned: boolean;
}

interface LeaderboardEntry {
  id: string;
  name: string;
  points: number;
  rank: number;
}

interface PointsProgressEntry {
  id: string;
  action: string;
  points: number;
  date: string;
}

const RewardsScreen: React.FC<RewardsScreenProps> = ({ navigation }) => {
  const { colors } = useTheme();
  const { t } = useLanguage();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [userPoints, setUserPoints] = useState(0);
  const [userRank, setUserRank] = useState(0);
  const [badges, setBadges] = useState<Badge[]>([]);
  const [pointsProgress, setPointsProgress] = useState<PointsProgressEntry[]>(
    [],
  );
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [totalHistoryCount, setTotalHistoryCount] = useState(0);

  const earningMethods: EarningMethod[] = [
    { id: '1', description: 'Report an issue', points: '+1 point' },
    { id: '2', description: 'AI accepts as genuine', points: '+5 points' },
    {
      id: '3',
      description: 'Severity bonus (Low/Medium/High/Critical)',
      points: '+2 to +20 points',
    },
    { id: '4', description: 'Issue marked resolved', points: '+10 points' },
    { id: '5', description: 'Upvote/confirm issue exists', points: '+1 point' },
    { id: '6', description: 'Confirm issue is resolved', points: '+3 points' },
  ];

  useFocusEffect(
    React.useCallback(() => {
      fetchRewardsData();
    }, []),
  );

  const fetchRewardsData = async () => {
    try {
      if (!refreshing) {
        setLoading(true);
      }
      setError('');

      const rewardService = require('../services/rewardService').default;
      const authService = require('../services/authService').default;

      // Fetch balance data
      const balanceData = await rewardService.getBalance();

      if (balanceData.success) {
        setUserPoints(balanceData.points || 0);
        setUserRank(balanceData.rank || 0);

        // Format badges
        const formattedBadges =
          balanceData.badges?.map((badge: any) => ({
            id: badge._id,
            name: badge.name,
            icon: badge.icon,
            earned: true,
          })) || [];
        setBadges(formattedBadges);

        // Format points history - show only first 3 items as preview
        const allHistory = balanceData.pointsHistory || [];
        const formattedHistory = allHistory.slice(0, 3).map((entry: any) => ({
          id: entry.id,
          action: entry.action,
          points: entry.points,
          date: entry.date,
        }));
        setPointsProgress(formattedHistory);
        setTotalHistoryCount(allHistory.length);
      }

      // Fetch leaderboard
      const leaderboardData = await rewardService.getLeaderboard('monthly', 10);

      if (leaderboardData.success && leaderboardData.leaderboard) {
        const formattedLeaderboard = leaderboardData.leaderboard.map(
          (entry: any) => ({
            id: entry.id,
            name: entry.isCurrentUser ? 'You' : entry.name,
            points: entry.points,
            rank: entry.rank,
          }),
        );
        setLeaderboard(formattedLeaderboard);
      }
    } catch (err: any) {
      console.error('Fetch rewards data error:', err);
      setError(err.response?.data?.message || 'Failed to load rewards data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchRewardsData();
  };

  const handleEarnPointsPress = (method: any) => {
    console.log('Earning method selected:', method.description);
    // TODO: Navigate to relevant screen or show more info
  };

  const handleRedeemPress = () => {
    console.log('Redeem rewards pressed (disabled for now)');
    // TODO: Implement redeem rewards functionality
  };

  if (loading && !refreshing) {
    return <LoadingSpinner message="Loading rewards..." />;
  }

  if (error && !refreshing) {
    return <ErrorMessage message={error} onRetry={fetchRewardsData} />;
  }

  return (
    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ConsistentHeader
        title={t('rewards')}
        subtitle="Earn points for civic impact"
        variant="primary"
      />

      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Current Points Card */}
        <View
          style={[
            styles.pointsCard,
            {
              backgroundColor: colors.card,
              borderLeftColor: colors.primary,
              borderColor: colors.border,
            },
            shadow.soft,
          ]}
        >
          <Text style={[styles.pointsLabel, { color: colors.secondary }]}>
            {t('yourPointsBalance')}
          </Text>
          <Text style={[styles.pointsNumber, { color: colors.primary }]}>
            {userPoints}
          </Text>
          {userRank > 0 && (
            <Text style={[styles.rankText, { color: colors.secondary }]}>
              Rank #{userRank}
            </Text>
          )}
        </View>

        {/* How to Earn Points Section */}
        <View style={styles.sectionHeaderSimple}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t('howToEarnPoints')}
          </Text>
        </View>
        <View>
          {earningMethods.map(method => (
            <TouchableOpacity
              key={method.id}
              style={[styles.earningCard, { backgroundColor: colors.card }]}
              onPress={() => handleEarnPointsPress(method)}
            >
              <View style={styles.earningTextCol}>
                <Text style={[styles.earningDescription, { color: colors.text }]}>
                  {method.description}
                </Text>
              </View>
              <Text
                style={[styles.earningPoints, { color: colors.primary }]}
                numberOfLines={2}
              >
                {method.points}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Bonuses & Badges Section */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t('bonusesAndBadges')}
          </Text>
          <TouchableOpacity
            style={[styles.viewAllButton, { backgroundColor: colors.primary }]}
            onPress={() => navigation.navigate('Badges')}
          >
            <Text style={styles.viewAllButtonText}>View All</Text>
          </TouchableOpacity>
        </View>

        {/* Badges Section */}
        <View
          style={[styles.badgesContainer, { backgroundColor: colors.card }]}
        >
          <Text style={[styles.subsectionTitle, { color: colors.text }]}>
            {t('badgesEarned')}
          </Text>
          {badges.length > 0 ? (
            <View style={styles.badgesGrid}>
              {badges.map(badge => (
                <View
                  key={badge.id}
                  style={[
                    styles.badgeCard,
                    { backgroundColor: colors.inputBg },
                    !badge.earned && styles.badgeCardDisabled,
                  ]}
                >
                  <Text style={styles.badgeIcon}>{badge.icon}</Text>
                  <Text
                    style={[
                      styles.badgeName,
                      { color: colors.text },
                      !badge.earned && styles.badgeNameDisabled,
                    ]}
                  >
                    {badge.name}
                  </Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={[styles.emptyText, { color: colors.secondary }]}>
              No badges earned yet. Keep contributing!
            </Text>
          )}
        </View>

        {/* Monthly Leaderboard Section */}
        <View
          style={[
            styles.leaderboardContainer,
            { backgroundColor: colors.card },
          ]}
        >
          <Text style={[styles.subsectionTitle, { color: colors.text }]}>
            {t('monthlyLeaderboard')}
          </Text>
          {leaderboard.length > 0 ? (
            leaderboard.map(entry => (
              <View
                key={entry.id}
                style={[
                  styles.leaderboardCard,
                  entry.name === 'You' && styles.leaderboardCardHighlight,
                  { borderBottomColor: colors.border },
                ]}
              >
                <View style={styles.leaderboardRank}>
                  <Text
                    style={[
                      styles.leaderboardRankText,
                      { color: colors.secondary },
                    ]}
                  >
                    #{entry.rank}
                  </Text>
                </View>
                <Text style={[styles.leaderboardName, { color: colors.text }]}>
                  {entry.name}
                </Text>
                <Text
                  style={[styles.leaderboardPoints, { color: colors.primary }]}
                >
                  {entry.points} {t('pts')}
                </Text>
              </View>
            ))
          ) : (
            <Text style={[styles.emptyText, { color: colors.secondary }]}>
              No leaderboard data available
            </Text>
          )}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t('yourPointsProgress')}
          </Text>
          {totalHistoryCount > 3 && (
            <TouchableOpacity
              style={[
                styles.viewAllButton,
                { backgroundColor: colors.primary },
              ]}
              onPress={() => navigation.navigate('PointsHistory')}
            >
              <Text style={styles.viewAllButtonText}>
                View All ({totalHistoryCount})
              </Text>
            </TouchableOpacity>
          )}
        </View>
        <View style={styles.progressContainer}>
          {pointsProgress.length > 0 ? (
            pointsProgress.map(entry => (
              <View
                key={entry.id}
                style={[styles.progressCard, { backgroundColor: colors.card }]}
              >
                <View style={styles.progressContent}>
                  <Text style={[styles.progressAction, { color: colors.text }]}>
                    {entry.action}
                  </Text>
                  <Text
                    style={[styles.progressDate, { color: colors.secondary }]}
                  >
                    {entry.date}
                  </Text>
                </View>
                <Text style={styles.progressPoints}>
                  +{entry.points} {t('pts')}
                </Text>
              </View>
            ))
          ) : (
            <View style={[styles.emptyCard, { backgroundColor: colors.card }]}>
              <Text style={[styles.emptyText, { color: colors.secondary }]}>
                No points history yet. Start contributing!
              </Text>
            </View>
          )}
        </View>

        {/* Redeem Rewards Section */}
        <TouchableOpacity
          style={[styles.redeemButton, { backgroundColor: colors.border }]}
          onPress={handleRedeemPress}
          disabled
        >
          <Text style={[styles.redeemButtonText, { color: colors.secondary }]}>
            {t('redeemRewards')}
          </Text>
        </TouchableOpacity>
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
  header: {
    backgroundColor: '#007AFF',
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  pointsCard: {
    padding: 22,
    borderRadius: radii.lg,
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 8,
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderLeftWidth: 4,
  },
  pointsLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  pointsNumber: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  rankText: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 8,
  },
  sectionHeaderSimple: {
    marginHorizontal: 16,
    marginTop: 20,
    marginBottom: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 20,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  viewAllButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  viewAllButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  earningCard: {
    backgroundColor: '#fff',
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 6,
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    minHeight: 56,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  earningTextCol: {
    flex: 1,
    flexShrink: 1,
    paddingRight: 12,
  },
  earningDescription: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
  earningPoints: {
    fontSize: 13,
    fontWeight: '700',
    color: '#007AFF',
    flexShrink: 0,
    maxWidth: '34%',
    textAlign: 'right',
  },
  badgesContainer: {
    backgroundColor: '#fff',
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 6,
    borderRadius: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  subsectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  badgesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  badgeCard: {
    width: '48%',
    backgroundColor: '#F8F9FA',
    padding: 12,
    borderRadius: 6,
    alignItems: 'center',
    marginBottom: 8,
  },
  badgeCardDisabled: {
    opacity: 0.4,
  },
  badgeIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  badgeName: {
    fontSize: 12,
    fontWeight: '500',
    color: '#333',
    textAlign: 'center',
  },
  badgeNameDisabled: {
    color: '#999',
  },
  leaderboardContainer: {
    backgroundColor: '#fff',
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 6,
    borderRadius: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  leaderboardCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  leaderboardCardHighlight: {
    backgroundColor: '#E3F2FD',
    borderRadius: 4,
    paddingHorizontal: 8,
  },
  leaderboardRank: {
    width: 30,
    alignItems: 'center',
  },
  leaderboardRankText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  leaderboardName: {
    flex: 1,
    fontSize: 14,
    color: '#333',
    marginLeft: 12,
  },
  leaderboardPoints: {
    fontSize: 14,
    fontWeight: '600',
    color: '#007AFF',
  },
  redeemButton: {
    backgroundColor: '#E0E0E0',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    margin: 16,
    marginTop: 30,
  },
  redeemButtonText: {
    color: '#999',
    fontWeight: '600',
    fontSize: 16,
  },
  progressContainer: {
    marginHorizontal: 16,
    marginBottom: 10,
  },
  progressCard: {
    backgroundColor: '#fff',
    padding: 16,
    marginVertical: 4,
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  progressContent: {
    flex: 1,
  },
  progressAction: {
    fontSize: 14,
    color: '#333',
    marginBottom: 4,
  },
  progressDate: {
    fontSize: 12,
    color: '#666',
  },
  progressPoints: {
    fontSize: 14,
    fontWeight: '600',
    color: '#28A745',
  },
  emptyCard: {
    padding: 20,
    borderRadius: 8,
    alignItems: 'center',
    marginVertical: 4,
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

export default RewardsScreen;
