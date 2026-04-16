import React from 'react';
import { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoute, RouteProp, useNavigation } from '@react-navigation/native';
import type { RootStackParamList } from '../navigation/AppNavigator';
import ConsistentHeader from '../components/ConsistentHeader';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import { useTheme } from '../context/ThemeContext';
import { getUserId } from '../utils/auth';
import { resolveServerAssetUrl } from '../services/config';

type ReportDetailsRouteProp = RouteProp<RootStackParamList, 'ReportDetails'>;

interface Report {
  _id: string;
  title: string;
  description: string;
  imageUrl: string;
  imagePublicId: string;
  severity: string;
  status: string;
  category: string;
  location: {
    address: string;
    coordinates: {
      type: string;
      coordinates: number[];
    };
  };
  reportedBy: {
    _id: string;
    fullName: string;
    email: string;
  };
  upvotes: string[];
  downvotes: string[];
  aiVerificationStatus: string;
  statusHistory: Array<{
    status: string;
    comment: string;
    updatedBy: {
      _id: string;
      fullName: string;
      role: string;
    };
    updatedAt: string;
    _id: string;
  }>;
  viewCount: number;
  createdAt: string;
  updatedAt: string;
}

interface ReportDetailsScreenProps {
  navigation?: any;
  route?: ReportDetailsRouteProp;
}

const ReportDetailsScreen: React.FC<ReportDetailsScreenProps> = () => {
  const route = useRoute<ReportDetailsRouteProp>();
  const navigation = useNavigation<any>();
  const { colors } = useTheme();

  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [hasUserUpvoted, setHasUserUpvoted] = useState(false);
  const [upvotesCount, setUpvotesCount] = useState(0);

  // Get reportId from route params - can be from issue object or direct reportId
  const reportId =
    (route.params as any)?.issue?.id || (route.params as any)?.reportId;

  useEffect(() => {
    if (reportId) {
      fetchReport();
    }
  }, [reportId]);

  const fetchReport = async () => {
    try {
      if (!refreshing) {
        setLoading(true);
      }
      setError('');

      const reportService = require('../services/reportService').default;
      const authService = require('../services/authService').default;

      const data = await reportService.getReportById(reportId);
      const currentUser = await authService.getStoredUser();

      if (data.success && data.report) {
        // Convert relative image URL to full URL
        const imageUrl = resolveServerAssetUrl(data.report.imageUrl);
        const currentUserId = getUserId(currentUser);

        setReport({ ...data.report, imageUrl });
        setUpvotesCount(data.report.upvotes?.length || 0);
        setHasUserUpvoted(
          Boolean(currentUserId && data.report.upvotes?.includes(currentUserId)),
        );
      }
    } catch (err: any) {
      console.error('Fetch report error:', err);
      setError(err.response?.data?.message || 'Failed to load report');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchReport();
  };

  const handleUpvote = async () => {
    try {
      const reportService = require('../services/reportService').default;
      const result = await reportService.upvoteReport(reportId);

      if (result.success) {
        setUpvotesCount(result.upvotes);
        setHasUserUpvoted(result.userVoted);
      }
    } catch (err: any) {
      console.error('Upvote error:', err);
      Alert.alert('Error', err.response?.data?.message || 'Failed to upvote');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Pending':
        return '#FF9500';
      case 'In Progress':
        return '#007AFF';
      case 'Resolved':
        return '#34C759';
      default:
        return '#8E8E93';
    }
  };

  const handleTrackStatus = () => {
    navigation?.navigate('TrackStatus', { reportId });
  };

  const handleShareReport = () => {
    console.log('Share Report pressed');
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading && !refreshing) {
    return <LoadingSpinner message="Loading report..." />;
  }

  if (error && !refreshing) {
    return <ErrorMessage message={error} onRetry={fetchReport} />;
  }

  if (!report) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.background }]}
      >
        <ConsistentHeader
          title="Report Details"
          variant="primary"
          showBackButton={true}
          onBackPress={() => navigation.goBack()}
        />
        <View style={styles.errorContainer}>
          <Text style={[styles.errorText, { color: colors.text }]}>
            Report not found
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ConsistentHeader
        title="Report Details"
        variant="primary"
        showBackButton={true}
        onBackPress={() => navigation.goBack()}
      />

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Issue Title */}
        <View
          style={[styles.titleContainer, { borderBottomColor: colors.border }]}
        >
          <Text style={[styles.issueTitle, { color: colors.text }]}>
            {report.title}
          </Text>
        </View>

        {/* Image Preview */}
        <View style={styles.imageContainer}>
          {report.imageUrl ? (
            <Image source={{ uri: report.imageUrl }} style={styles.image} />
          ) : (
            <View
              style={[
                styles.imagePlaceholder,
                { backgroundColor: colors.inputBg },
              ]}
            >
              <Text style={styles.imagePlaceholderText}>📷</Text>
              <Text
                style={[
                  styles.imagePlaceholderSubtext,
                  { color: colors.secondary },
                ]}
              >
                No image available
              </Text>
            </View>
          )}
        </View>

        {/* Details Section */}
        <View style={styles.detailsContainer}>
          {/* Status and Severity */}
          <View style={styles.statusContainer}>
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: getStatusColor(report.status) },
              ]}
            >
              <Text style={styles.statusText}>{report.status}</Text>
            </View>
            <View style={styles.severityBadge}>
              <Text style={styles.severityText}>
                {report.severity} Severity
              </Text>
            </View>
          </View>

          {/* Reported By */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Reported By
            </Text>
            <Text style={[styles.sectionContent, { color: colors.text }]}>
              {report.reportedBy?.fullName || 'Unknown'}
            </Text>
          </View>

          {/* Description */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Description
            </Text>
            <Text style={[styles.sectionContent, { color: colors.text }]}>
              {report.description}
            </Text>
          </View>

          {/* Location */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Location
            </Text>
            <Text style={[styles.sectionContent, { color: colors.text }]}>
              {report.location.address}
            </Text>
            {report.location.coordinates && (
              <Text style={[styles.coordinates, { color: colors.secondary }]}>
                Lat: {report.location.coordinates.coordinates[1].toFixed(4)},
                Lng: {report.location.coordinates.coordinates[0].toFixed(4)}
              </Text>
            )}
          </View>

          {/* Category */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Category
            </Text>
            <Text style={[styles.sectionContent, { color: colors.text }]}>
              {report.category}
            </Text>
          </View>

          {/* Date Reported */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Date Reported
            </Text>
            <Text style={[styles.sectionContent, { color: colors.text }]}>
              {formatDate(report.createdAt)}
            </Text>
          </View>

          {/* Upvotes Section */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Community Support
            </Text>
            <TouchableOpacity
              style={[
                styles.upvoteButton,
                hasUserUpvoted && styles.upvoteButtonActive,
              ]}
              onPress={handleUpvote}
            >
              <Text
                style={[
                  styles.upvoteButtonText,
                  hasUserUpvoted && styles.upvoteButtonTextActive,
                ]}
              >
                {hasUserUpvoted ? '✓ ' : ''}Upvote this issue ({upvotesCount})
              </Text>
            </TouchableOpacity>
          </View>

          {/* Status History */}
          {report.statusHistory && report.statusHistory.length > 0 && (
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Status History
              </Text>
              {report.statusHistory.map(history => (
                <View
                  key={history._id}
                  style={[styles.historyItem, { backgroundColor: colors.card }]}
                >
                  <View style={styles.historyHeader}>
                    <View
                      style={[
                        styles.historyStatusBadge,
                        { backgroundColor: getStatusColor(history.status) },
                      ]}
                    >
                      <Text style={styles.historyStatusText}>
                        {history.status}
                      </Text>
                    </View>
                    <Text
                      style={[styles.historyDate, { color: colors.secondary }]}
                    >
                      {formatDate(history.updatedAt)}
                    </Text>
                  </View>
                  <Text style={[styles.historyComment, { color: colors.text }]}>
                    {history.comment}
                  </Text>
                  <Text
                    style={[styles.historyUser, { color: colors.secondary }]}
                  >
                    by {history.updatedBy?.fullName} ({history.updatedBy?.role})
                  </Text>
                </View>
              ))}
            </View>
          )}

          {/* Stats */}
          <View
            style={[styles.statsContainer, { backgroundColor: colors.card }]}
          >
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: colors.text }]}>
                {upvotesCount}
              </Text>
              <Text style={[styles.statLabel, { color: colors.secondary }]}>
                Upvotes
              </Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: colors.text }]}>
                {report.viewCount}
              </Text>
              <Text style={[styles.statLabel, { color: colors.secondary }]}>
                Views
              </Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: colors.text }]}>
                {report.aiVerificationStatus === 'verified' ? '✓' : '⏳'}
              </Text>
              <Text style={[styles.statLabel, { color: colors.secondary }]}>
                AI Status
              </Text>
            </View>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.primaryButton, { backgroundColor: colors.primary }]}
            onPress={handleTrackStatus}
          >
            <Text style={styles.primaryButtonText}>Track Status</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.secondaryButton, { borderColor: colors.border }]}
            onPress={handleShareReport}
          >
            <Text
              style={[styles.secondaryButtonText, { color: colors.primary }]}
            >
              Share Report
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  titleContainer: {
    padding: 20,
    borderBottomWidth: 1,
  },
  issueTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  scrollView: {
    flex: 1,
  },
  imageContainer: {
    margin: 20,
    borderRadius: 12,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: 200,
    resizeMode: 'cover',
  },
  imagePlaceholder: {
    width: '100%',
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
  },
  imagePlaceholderText: {
    fontSize: 40,
    marginBottom: 8,
  },
  imagePlaceholderSubtext: {
    fontSize: 16,
  },
  detailsContainer: {
    paddingHorizontal: 20,
  },
  statusContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  severityBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#FFD700',
  },
  severityText: {
    color: '#333',
    fontSize: 14,
    fontWeight: '600',
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  sectionContent: {
    fontSize: 16,
    lineHeight: 22,
  },
  coordinates: {
    fontSize: 12,
    marginTop: 4,
  },
  upvoteButton: {
    backgroundColor: '#28a745',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  upvoteButtonActive: {
    backgroundColor: '#1e7e34',
  },
  upvoteButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  upvoteButtonTextActive: {
    fontWeight: 'bold',
  },
  historyItem: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#007AFF',
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  historyStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  historyStatusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  historyDate: {
    fontSize: 12,
  },
  historyComment: {
    fontSize: 14,
    marginBottom: 4,
  },
  historyUser: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 16,
    borderRadius: 12,
    marginTop: 10,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  buttonContainer: {
    padding: 20,
    paddingBottom: 40,
    gap: 12,
  },
  primaryButton: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  secondaryButton: {
    backgroundColor: '#F2F2F7',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
  },
  secondaryButtonText: {
    fontSize: 18,
    fontWeight: '600',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 18,
    textAlign: 'center',
  },
});

export default ReportDetailsScreen;
