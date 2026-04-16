import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoute, RouteProp, useNavigation } from '@react-navigation/native';
import type { RootStackParamList } from '../navigation/AppNavigator';
import ConsistentHeader from '../components/ConsistentHeader';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import { useTheme } from '../context/ThemeContext';

type TrackStatusRouteProp = RouteProp<RootStackParamList, 'TrackStatus'>;

interface TrackStatusScreenProps {
  navigation?: any;
}

interface StatusStep {
  id: number;
  title: string;
  completed: boolean;
  current: boolean;
  date?: string;
  comment?: string;
}

interface Report {
  _id: string;
  title: string;
  status: string;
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
  createdAt: string;
  updatedAt: string;
}

const TrackStatusScreen: React.FC<TrackStatusScreenProps> = () => {
  const route = useRoute<TrackStatusRouteProp>();
  const nav = useNavigation();
  const { colors } = useTheme();

  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const reportId = route.params?.reportId;

  useEffect(() => {
    if (reportId) {
      fetchReportStatus();
    }
  }, [reportId]);

  const fetchReportStatus = async () => {
    try {
      if (!refreshing) {
        setLoading(true);
      }
      setError('');

      const reportService = require('../services/reportService').default;
      const data = await reportService.getReportById(reportId);

      if (data.success && data.report) {
        setReport(data.report);
      }
    } catch (err: any) {
      console.error('Fetch report status error:', err);
      setError(err.response?.data?.message || 'Failed to load report status');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchReportStatus();
  };

  const getStatusSteps = (): StatusStep[] => {
    if (!report) return [];

    const allStatuses = ['Pending', 'Verified', 'In Progress', 'Resolved'];
    const statusHistory = report.statusHistory || [];
    const currentStatus = report.status;

    return allStatuses.map((statusName, index) => {
      const historyItem = statusHistory.find(h => h.status === statusName);
      const isCompleted = historyItem !== undefined;
      const isCurrent = statusName === currentStatus;

      return {
        id: index + 1,
        title: statusName === 'Verified' ? 'Verified by Authority' : statusName,
        completed: isCompleted && !isCurrent,
        current: isCurrent,
        date: historyItem?.updatedAt,
        comment: historyItem?.comment,
      };
    });
  };

  const statusSteps = getStatusSteps();

  const handleGoBack = () => {
    nav.goBack();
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

  const renderStatusStep = (step: StatusStep, index: number) => {
    const isLast = index === statusSteps.length - 1;
    return (
      <View key={step.id} style={styles.stepContainer}>
        <View style={styles.stepIndicatorContainer}>
          <View
            style={[
              styles.stepIndicator,
              step.completed && styles.stepCompleted,
              step.current && styles.stepCurrent,
            ]}
          >
            {step.completed ? (
              <Text style={styles.stepCheckmark}>✓</Text>
            ) : (
              <Text
                style={[
                  styles.stepNumber,
                  step.current && styles.stepNumberCurrent,
                ]}
              >
                {step.id}
              </Text>
            )}
          </View>
          {!isLast && (
            <View
              style={[
                styles.stepConnector,
                step.completed && styles.stepConnectorCompleted,
              ]}
            />
          )}
        </View>
        <View style={styles.stepContent}>
          <Text
            style={[
              styles.stepTitle,
              step.current && styles.stepTitleCurrent,
              step.completed && styles.stepTitleCompleted,
            ]}
          >
            {step.title}
          </Text>
          {step.date && (
            <Text style={[styles.stepDate, { color: colors.secondary }]}>
              {formatDate(step.date)}
            </Text>
          )}
          {step.comment && (
            <Text style={[styles.stepComment, { color: colors.text }]}>
              {step.comment}
            </Text>
          )}
        </View>
      </View>
    );
  };

  if (loading && !refreshing) {
    return <LoadingSpinner message="Loading report status..." />;
  }

  if (error && !refreshing) {
    return <ErrorMessage message={error} onRetry={fetchReportStatus} />;
  }

  if (!report) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.background }]}
      >
        <ConsistentHeader
          title="Track Status"
          variant="primary"
          showBackButton={true}
          onBackPress={handleGoBack}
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
        title="Track Status"
        variant="primary"
        showBackButton={true}
        onBackPress={handleGoBack}
      />

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Report Title */}
        <View style={styles.titleContainer}>
          <Text style={[styles.reportTitle, { color: colors.text }]}>
            {report.title}
          </Text>
        </View>

        {/* Timeline */}
        <View style={styles.timelineContainer}>
          {statusSteps.map((step, index) => renderStatusStep(step, index))}
        </View>

        {/* Additional Info */}
        <View style={[styles.infoContainer, { backgroundColor: colors.card }]}>
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: colors.text }]}>
              Date Reported:
            </Text>
            <Text style={[styles.infoValue, { color: colors.text }]}>
              {formatDate(report.createdAt)}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: colors.text }]}>
              Last Updated:
            </Text>
            <Text style={[styles.infoValue, { color: colors.text }]}>
              {formatDate(report.updatedAt)}
            </Text>
          </View>
        </View>

        {/* Go Back Button */}
        <TouchableOpacity
          style={[styles.backButton, { backgroundColor: colors.primary }]}
          onPress={handleGoBack}
        >
          <Text style={styles.backButtonText}>Go Back to Report Details</Text>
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
    paddingHorizontal: 20,
  },
  titleContainer: {
    paddingVertical: 16,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
    marginBottom: 10,
  },
  reportTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  timelineContainer: {
    marginVertical: 30,
    paddingHorizontal: 10,
  },
  stepContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  stepIndicatorContainer: {
    alignItems: 'center',
    marginRight: 15,
  },
  stepIndicator: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E5E5E5',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E5E5E5',
  },
  stepCompleted: {
    backgroundColor: '#4CAF50',
    borderColor: '#4CAF50',
  },
  stepCurrent: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  stepCheckmark: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  stepNumber: {
    color: '#999',
    fontSize: 16,
    fontWeight: 'bold',
  },
  stepNumberCurrent: {
    color: '#fff',
  },
  stepConnector: {
    width: 2,
    height: 40,
    backgroundColor: '#E5E5E5',
    marginTop: 5,
  },
  stepConnectorCompleted: {
    backgroundColor: '#4CAF50',
  },
  stepContent: {
    flex: 1,
    paddingTop: 8,
  },
  stepTitle: {
    fontSize: 16,
    color: '#999',
    marginBottom: 4,
  },
  stepTitleCurrent: {
    color: '#007AFF',
    fontWeight: '600',
  },
  stepTitleCompleted: {
    color: '#4CAF50',
    fontWeight: '500',
  },
  stepDate: {
    fontSize: 12,
    marginBottom: 4,
  },
  stepComment: {
    fontSize: 14,
    marginTop: 4,
    fontStyle: 'italic',
  },
  infoContainer: {
    backgroundColor: '#F8F8F8',
    borderRadius: 8,
    padding: 20,
    marginVertical: 20,
    marginHorizontal: 10,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  infoLabel: {
    fontSize: 16,
    color: '#666',
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 14,
    color: '#333',
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
  backButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 8,
    alignItems: 'center',
    marginVertical: 30,
    marginHorizontal: 10,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 16,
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

export default TrackStatusScreen;
