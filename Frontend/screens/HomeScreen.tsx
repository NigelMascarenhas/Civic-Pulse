import React from 'react';
import { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Image,
  TouchableOpacity,
  RefreshControl,
  Share,
  Alert,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import ConsistentHeader from '../components/ConsistentHeader';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { getUserId } from '../utils/auth';
import { resolveServerAssetUrl } from '../services/config';
import { radii, shadow } from '../theme/designTokens';

interface ReportedIssue {
  id: string;
  title: string;
  description: string;
  location: string;
  status: 'Pending' | 'In Progress' | 'Resolved';
  dateReported: string;
  imageUrl?: string;
  upvotes: number;
  downvotes: number;
  hasUserUpvoted: boolean;
}

type HomeScreenProps = {};

const HomeScreen: React.FC<HomeScreenProps> = () => {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();
  const { t } = useLanguage();
  const [reportedIssues, setReportedIssues] = useState<ReportedIssue[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  // Fetch reports when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      fetchReports();
    }, []),
  );

  const fetchReports = async () => {
    try {
      if (!refreshing) {
        setLoading(true);
      }
      setError('');
      const reportService = require('../services/reportService').default;
      const authService = require('../services/authService').default;

      const data = await reportService.getAllReports(1, 20, 'all');
      const currentUser = await authService.getStoredUser();
      const userId = getUserId(currentUser);

      if (data.success && data.reports) {
        const formattedReports = data.reports.map((report: any) => {
          // Convert relative image URLs to full URLs for React Native
          const imageUrl = resolveServerAssetUrl(report.imageUrl);

          return {
            id: report._id,
            title: report.title,
            description: report.description,
            location: report.location.address,
            status: report.status,
            dateReported: new Date(report.createdAt)
              .toISOString()
              .split('T')[0],
            imageUrl: imageUrl,
            upvotes: report.upvotes?.length || 0,
            downvotes: report.downvotes?.length || 0,
            hasUserUpvoted: userId ? report.upvotes?.includes(userId) : false,
          };
        });
        setReportedIssues(formattedReports);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load reports');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchReports();
  };

  const getStatusBadgeStyle = (status: ReportedIssue['status']) => {
    switch (status) {
      case 'Pending':
        return { backgroundColor: '#CA8A04' };
      case 'In Progress':
        return { backgroundColor: colors.primary };
      case 'Resolved':
        return { backgroundColor: colors.success };
      default:
        return { backgroundColor: '#CA8A04' };
    }
  };

  const handleCardPress = (issue: ReportedIssue) => {
    // Navigate to ReportDetailsScreen with reportId
    navigation.navigate('ReportDetails', { reportId: issue.id });
  };

  const handleUpvote = async (reportId: string, event: any) => {
    // Prevent card press when tapping upvote button
    event.stopPropagation();

    try {
      const reportService = require('../services/reportService').default;
      const result = await reportService.upvoteReport(reportId);

      if (result.success) {
        // Update the local state to reflect the change
        setReportedIssues(prevIssues =>
          prevIssues.map(issue =>
            issue.id === reportId
              ? {
                  ...issue,
                  upvotes: result.upvotes,
                  downvotes: result.downvotes,
                  hasUserUpvoted: result.userVoted,
                }
              : issue,
          ),
        );
      }
    } catch (err: any) {
      console.error('Upvote error:', err);
      // Optionally show an error message to the user
    }
  };

  const handleShare = async (issue: ReportedIssue, event: any) => {
    // Prevent card press when tapping share button
    event.stopPropagation();

    try {
      const shareMessage = `Check out this issue: ${issue.title}\n\n${issue.description}\n\nLocation: ${issue.location}\nStatus: ${issue.status}`;

      const result = await Share.share({
        message: shareMessage,
        title: issue.title,
      });

      if (result.action === Share.sharedAction) {
        if (result.activityType) {
          // Shared with activity type of result.activityType
          console.log('Shared with activity type:', result.activityType);
        } else {
          // Shared
          console.log('Report shared successfully');
        }
      } else if (result.action === Share.dismissedAction) {
        // Dismissed
        console.log('Share dismissed');
      }
    } catch (error: any) {
      Alert.alert('Error', 'Failed to share report');
      console.error('Share error:', error);
    }
  };

  const renderIssueCard = ({ item }: { item: ReportedIssue }) => (
    <TouchableOpacity
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
        shadow.soft,
      ]}
      onPress={() => handleCardPress(item)}
      activeOpacity={0.7}
    >
      <View style={styles.cardHeader}>
        <View style={styles.imagePlaceholder}>
          {item.imageUrl ? (
            <Image source={{ uri: item.imageUrl }} style={styles.cardImage} />
          ) : (
            <Text style={styles.placeholderText}>📷</Text>
          )}
        </View>
        <View style={styles.cardContent}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            {item.title}
          </Text>
          <Text
            style={[styles.cardDescription, { color: colors.secondary }]}
            numberOfLines={3}
          >
            {item.description}
          </Text>
        </View>
        <View style={[styles.statusBadge, getStatusBadgeStyle(item.status)]}>
          <Text style={styles.statusText}>{item.status}</Text>
        </View>
      </View>

        <View
          style={[styles.cardFooter, { borderTopColor: colors.border }]}
        >
        <Text style={[styles.cardLocation, { color: colors.secondary }]}>
          📍 {item.location}
        </Text>
        <Text style={[styles.cardDate, { color: colors.secondary }]}>
          {item.dateReported}
        </Text>
      </View>

      <View
        style={[styles.cardActions, { borderTopColor: colors.border }]}
      >
        <TouchableOpacity
          style={[
            styles.upvoteButton,
            {
              backgroundColor: item.hasUserUpvoted
                ? `${colors.primary}22`
                : colors.inputBg,
            },
          ]}
          onPress={e => handleUpvote(item.id, e)}
          activeOpacity={0.7}
        >
          <Ionicons
            name={item.hasUserUpvoted ? 'thumbs-up' : 'thumbs-up-outline'}
            size={18}
            color={item.hasUserUpvoted ? colors.primary : colors.secondary}
            style={{ marginRight: 6 }}
          />
          <Text
            style={[
              styles.upvoteCount,
              { color: item.hasUserUpvoted ? colors.primary : colors.secondary },
            ]}
          >
            {item.upvotes}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.shareButton, { backgroundColor: colors.inputBg }]}
          onPress={e => handleShare(item, e)}
          activeOpacity={0.7}
        >
          <Ionicons
            name="share-outline"
            size={18}
            color={colors.primary}
            style={{ marginRight: 6 }}
          />
          <Text style={[styles.shareText, { color: colors.primary }]}>
            Share
          </Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  if (loading && !refreshing) {
    return <LoadingSpinner message={t('loading')} />;
  }

  if (error && !refreshing) {
    return <ErrorMessage message={error} onRetry={fetchReports} />;
  }

  return (
    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ConsistentHeader
        title={t('reportedIssues')}
        subtitle="Issues reported in your city"
        variant="primary"
      />

      <FlatList
        data={reportedIssues}
        renderItem={renderIssueCard}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <View
              style={[
                styles.emptyIconRing,
                {
                  borderColor: colors.primary + '44',
                  backgroundColor: colors.card,
                },
              ]}
            >
              <Ionicons name="map-outline" size={48} color={colors.primary} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              {t('noReportsFound')}
            </Text>
            <Text style={[styles.emptyBody, { color: colors.secondary }]}>
              Be the first to document a civic issue. Pull down to refresh after
              others report.
            </Text>
            <TouchableOpacity
              style={[
                styles.emptyCta,
                { backgroundColor: colors.primary, shadowColor: colors.primary },
                shadow.button,
              ]}
              activeOpacity={0.85}
              onPress={() => navigation.navigate('Report')}
            >
              <Ionicons name="camera" size={20} color="#FFFFFF" />
              <Text style={styles.emptyCtaText}>Report an issue</Text>
            </TouchableOpacity>
          </View>
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  listContainer: {
    padding: 16,
    paddingBottom: 100, // Space for tab navigator
  },
  card: {
    borderRadius: radii.lg,
    padding: 16,
    marginBottom: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  imagePlaceholder: {
    width: 60,
    height: 60,
    borderRadius: radii.sm,
    backgroundColor: '#E5E5E5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  cardImage: {
    width: 60,
    height: 60,
    borderRadius: radii.sm,
  },
  placeholderText: {
    fontSize: 24,
    color: '#999999',
  },
  cardContent: {
    flex: 1,
    marginRight: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000000',
    marginBottom: 6,
  },
  cardDescription: {
    fontSize: 14,
    color: '#555555',
    lineHeight: 20,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  cardLocation: {
    fontSize: 12,
    color: '#777777',
    flex: 1,
  },
  cardDate: {
    fontSize: 12,
    color: '#999999',
    fontWeight: '500',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  statusText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  upvoteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  upvoteCount: {
    fontSize: 14,
    fontWeight: '600',
  },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.pill,
    marginLeft: 12,
  },
  shareText: {
    fontSize: 14,
    fontWeight: '600',
  },
  emptyWrap: {
    paddingHorizontal: 28,
    paddingTop: 48,
    paddingBottom: 32,
    alignItems: 'center',
  },
  emptyIconRing: {
    width: 112,
    height: 112,
    borderRadius: 56,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: -0.4,
    marginBottom: 10,
  },
  emptyBody: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 28,
    maxWidth: 300,
  },
  emptyCta: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: radii.pill,
  },
  emptyCtaText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    marginLeft: 10,
  },
});

export default HomeScreen;
