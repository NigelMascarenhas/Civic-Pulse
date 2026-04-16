import React from 'react';
import { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import ConsistentHeader from '../components/ConsistentHeader';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import { getUserId } from '../utils/auth';
import { resolveServerAssetUrl } from '../services/config';

interface Report {
  id: string;
  title: string;
  date: string;
  status: 'Resolved' | 'Pending' | 'In Progress';
  hasThumbnail: boolean;
}

interface MyReportsScreenProps {
  onReportPress?: (reportId: string) => void;
}

const MyReportsScreen: React.FC<MyReportsScreenProps> = ({ onReportPress }) => {
  const navigation = useNavigation<any>();
  const [myReports, setMyReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  // Fetch reports when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      fetchUserReports();
    }, []),
  );

  const fetchUserReports = async () => {
    try {
      setLoading(true);
      setError('');

      const authService = require('../services/authService').default;
      const reportService = require('../services/reportService').default;

      // Get current user
      const user = await authService.getStoredUser();
      const userId = getUserId(user);
      if (!userId) {
        setError('Please login to view your reports');
        setLoading(false);
        return;
      }

      // Fetch user's reports
      const data = await reportService.getUserReports(userId);

      if (data.success && data.userReports) {
        const formattedReports = data.userReports.map((report: any) => {
          // Convert relative image URLs to full URLs for React Native
          const imageUrl = resolveServerAssetUrl(report.imageUrl);

          return {
            id: report._id,
            title: report.title,
            date: new Date(report.createdAt).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            }),
            status: report.status,
            hasThumbnail: !!report.imageUrl,
          };
        });
        setMyReports(formattedReports);
      }
    } catch (err: any) {
      console.error('Fetch user reports error:', err);
      setError(err.response?.data?.message || 'Failed to load your reports');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchUserReports();
  };

  const getStatusColor = (status: Report['status']) => {
    switch (status) {
      case 'Resolved':
        return '#4CAF50';
      case 'In Progress':
        return '#FF9800';
      case 'Pending':
        return '#F44336';
      default:
        return '#757575';
    }
  };

  const handleReportPress = (reportId: string) => {
    if (onReportPress) {
      onReportPress(reportId);
    }
    // Navigate to report details
    navigation.navigate('ReportDetails', { reportId: reportId });
  };

  const handleGoBack = () => {
    navigation.goBack();
  };

  const renderReportCard = (report: Report) => (
    <TouchableOpacity
      key={report.id}
      style={styles.reportCard}
      onPress={() => handleReportPress(report.id)}
      activeOpacity={0.7}
    >
      <View style={styles.cardContent}>
        <View style={styles.reportInfo}>
          <Text style={styles.reportTitle}>{report.title}</Text>
          <Text style={styles.reportDate}>{report.date}</Text>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: getStatusColor(report.status) },
            ]}
          >
            <Text style={styles.statusText}>{report.status}</Text>
          </View>
        </View>
        {report.hasThumbnail && (
          <View style={styles.thumbnail}>
            <Text style={styles.thumbnailIcon}>📷</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );

  if (loading && !refreshing) {
    return <LoadingSpinner message="Loading your reports..." />;
  }

  if (error && !refreshing) {
    return <ErrorMessage message={error} onRetry={fetchUserReports} />;
  }

  return (
    <SafeAreaView style={styles.container}>
      <ConsistentHeader title="My Reports" variant="primary" />

      <View style={styles.backButtonContainer}>
        <TouchableOpacity style={styles.backButton} onPress={handleGoBack}>
          <Text style={styles.backButtonText}>← Back</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {myReports.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No reports yet</Text>
            <Text style={styles.emptyStateSubtext}>
              Your submitted reports will appear here
            </Text>
          </View>
        ) : (
          <View style={styles.reportsList}>
            {myReports.map(renderReportCard)}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  backButtonContainer: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  backButton: {
    padding: 8,
    alignSelf: 'flex-start',
  },
  backButtonText: {
    fontSize: 16,
    color: '#007AFF',
  },
  scrollView: {
    flex: 1,
  },
  reportsList: {
    padding: 16,
  },
  reportCard: {
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  cardContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  reportInfo: {
    flex: 1,
    marginRight: 12,
  },
  reportTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000000',
    marginBottom: 4,
  },
  reportDate: {
    fontSize: 12,
    color: '#6C757D',
    marginBottom: 8,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  thumbnail: {
    width: 40,
    height: 40,
    backgroundColor: '#E9ECEF',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  thumbnailIcon: {
    fontSize: 16,
  },
  emptyState: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 8,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#999999',
    textAlign: 'center',
  },
});

export default MyReportsScreen;
