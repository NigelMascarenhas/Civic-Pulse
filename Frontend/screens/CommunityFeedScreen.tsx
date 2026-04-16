import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Image,
  RefreshControl,
  Alert,
  Modal,
  TextInput,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import { useTheme } from '../context/ThemeContext';
import { getUserId } from '../utils/auth';
import { resolveServerAssetUrl } from '../services/config';

interface Report {
  id: string;
  title: string;
  description: string;
  username: string;
  userId: string;
  time: string;
  imageUrl?: string;
  upvotes: number;
  downvotes: number;
  hasUserUpvoted: boolean;
  status: string;
}

type CommunityFeedScreenProps = {};

const CommunityFeedScreen: React.FC<CommunityFeedScreenProps> = () => {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [editingReport, setEditingReport] = useState<Report | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [submittingEdit, setSubmittingEdit] = useState(false);
  const [deletingReportId, setDeletingReportId] = useState<string | null>(null);

  // Fetch reports when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      fetchReports();
      // eslint-disable-next-line react-hooks/exhaustive-deps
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
      setCurrentUserId(userId || null);

      if (data.success && data.reports) {
        const formattedReports = data.reports.map((report: any) => {
          const imageUrl = resolveServerAssetUrl(report.imageUrl);

          // Format time ago
          const timeAgo = getTimeAgo(new Date(report.createdAt));

          return {
            id: report._id,
            title: report.title,
            description: report.description,
            username: report.reportedBy?.fullName || 'Anonymous',
            userId: report.reportedBy?._id || '',
            time: timeAgo,
            imageUrl: imageUrl,
            upvotes: report.upvotes?.length || 0,
            downvotes: report.downvotes?.length || 0,
            hasUserUpvoted: userId ? report.upvotes?.includes(userId) : false,
            status: report.status,
          };
        });
        setReports(formattedReports);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load community feed');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchReports();
  };

  const getTimeAgo = (date: Date): string => {
    const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);

    let interval = seconds / 31536000;
    if (interval > 1)
      return (
        Math.floor(interval) +
        ' year' +
        (Math.floor(interval) > 1 ? 's' : '') +
        ' ago'
      );

    interval = seconds / 2592000;
    if (interval > 1)
      return (
        Math.floor(interval) +
        ' month' +
        (Math.floor(interval) > 1 ? 's' : '') +
        ' ago'
      );

    interval = seconds / 86400;
    if (interval > 1)
      return (
        Math.floor(interval) +
        ' day' +
        (Math.floor(interval) > 1 ? 's' : '') +
        ' ago'
      );

    interval = seconds / 3600;
    if (interval > 1)
      return (
        Math.floor(interval) +
        ' hour' +
        (Math.floor(interval) > 1 ? 's' : '') +
        ' ago'
      );

    interval = seconds / 60;
    if (interval > 1)
      return (
        Math.floor(interval) +
        ' minute' +
        (Math.floor(interval) > 1 ? 's' : '') +
        ' ago'
      );

    return 'Just now';
  };

  const handleUpvote = async (reportId: string) => {
    try {
      const reportService = require('../services/reportService').default;
      const result = await reportService.upvoteReport(reportId);

      if (result.success) {
        setReports(prevReports =>
          prevReports.map(report =>
            report.id === reportId
              ? {
                  ...report,
                  upvotes: result.upvotes,
                  downvotes: result.downvotes,
                  hasUserUpvoted: result.userVoted,
                }
              : report,
          ),
        );
      }
    } catch (err: any) {
      console.error('Upvote error:', err);
    }
  };

  const handleComment = (reportId: string) => {
    navigation.navigate('ReportDetails', { reportId });
  };

  const handleShare = (reportId: string) => {
    console.log('Share pressed for report:', reportId);
  };

  const handleEdit = (report: Report) => {
    setEditingReport(report);
    setEditTitle(report.title);
    setEditDescription(report.description);
  };

  const handleSubmitEdit = async () => {
    if (!editTitle.trim() || !editDescription.trim()) {
      Alert.alert('Error', 'Please fill in both title and description');
      return;
    }

    if (!editingReport) return;

    try {
      setSubmittingEdit(true);
      const reportService = require('../services/reportService').default;

      const result = await reportService.updateReport(editingReport.id, {
        title: editTitle.trim(),
        description: editDescription.trim(),
      });

      if (result.success) {
        // Update the report in the list
        setReports(prevReports =>
          prevReports.map(report =>
            report.id === editingReport.id
              ? {
                  ...report,
                  title: editTitle.trim(),
                  description: editDescription.trim(),
                }
              : report,
          ),
        );

        setEditingReport(null);
        Alert.alert('Success', 'Report updated successfully!');
      }
    } catch (err: any) {
      console.error('Update report error:', err);
      Alert.alert(
        'Error',
        err.response?.data?.message || 'Failed to update report',
      );
    } finally {
      setSubmittingEdit(false);
    }
  };

  const handleDelete = (reportId: string) => {
    Alert.alert(
      'Delete Report',
      'Are you sure you want to delete this report? This action cannot be undone.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => confirmDelete(reportId),
        },
      ],
    );
  };

  const confirmDelete = async (reportId: string) => {
    try {
      setDeletingReportId(reportId);
      const reportService = require('../services/reportService').default;

      const result = await reportService.deleteReport(reportId);

      if (result.success) {
        // Remove the report from the list
        setReports(prevReports =>
          prevReports.filter(report => report.id !== reportId),
        );
        Alert.alert('Success', 'Report deleted successfully!');
      }
    } catch (err: any) {
      console.error('Delete report error:', err);
      Alert.alert(
        'Error',
        err.response?.data?.message || 'Failed to delete report',
      );
    } finally {
      setDeletingReportId(null);
    }
  };

  const renderReport = ({ item }: { item: Report }) => (
    <TouchableOpacity
      style={[styles.postCard, { backgroundColor: colors.card }]}
      onPress={() =>
        navigation.navigate('ReportDetails', { reportId: item.id })
      }
      activeOpacity={0.9}
    >
      <View style={styles.postHeader}>
        <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
          <Text style={styles.avatarText}>
            {item.username.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.userInfo}>
          <Text style={[styles.username, { color: colors.text }]}>
            {item.username}
          </Text>
          <Text style={[styles.postTime, { color: colors.secondary }]}>
            {item.time}
          </Text>
        </View>
        <View style={styles.headerRight}>
          <View
            style={[styles.statusBadgeSmall, getStatusBadgeStyle(item.status)]}
          >
            <Text style={styles.statusBadgeText}>{item.status}</Text>
          </View>
          {currentUserId && item.userId === currentUserId && (
            <View style={styles.actionButtonsContainer}>
              <TouchableOpacity
                style={[styles.editButton, { backgroundColor: colors.primary }]}
                onPress={e => {
                  e.stopPropagation();
                  handleEdit(item);
                }}
              >
                <Text style={styles.editButtonText}>✏️</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.deleteButton}
                onPress={e => {
                  e.stopPropagation();
                  handleDelete(item.id);
                }}
                disabled={deletingReportId === item.id}
              >
                <Text style={styles.deleteButtonText}>
                  {deletingReportId === item.id ? '...' : '🗑️'}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>

      <Text style={[styles.postTitle, { color: colors.text }]}>
        {item.title}
      </Text>
      <Text
        style={[styles.postContent, { color: colors.text }]}
        numberOfLines={3}
      >
        {item.description}
      </Text>

      {item.imageUrl && (
        <Image source={{ uri: item.imageUrl }} style={styles.postImage} />
      )}

      <View style={[styles.actionButtons, { borderTopColor: colors.border }]}>
        <TouchableOpacity
          style={[
            styles.actionButton,
            item.hasUserUpvoted && styles.actionButtonActive,
          ]}
          onPress={() => handleUpvote(item.id)}
        >
          <Text style={styles.actionButtonIcon}>
            {item.hasUserUpvoted ? '👍' : '👍🏻'}
          </Text>
          <Text
            style={[
              styles.actionButtonText,
              { color: colors.primary },
              item.hasUserUpvoted && styles.actionButtonTextActive,
            ]}
          >
            {item.upvotes > 0 ? item.upvotes : 'Upvote'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => handleComment(item.id)}
        >
          <Text style={styles.actionButtonIcon}>💬</Text>
          <Text style={[styles.actionButtonText, { color: colors.primary }]}>
            Comment
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => handleShare(item.id)}
        >
          <Text style={styles.actionButtonIcon}>📤</Text>
          <Text style={[styles.actionButtonText, { color: colors.primary }]}>
            Share
          </Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  const getStatusBadgeStyle = (status: string) => {
    switch (status) {
      case 'Resolved':
        return { backgroundColor: '#4CAF50' };
      case 'In Progress':
        return { backgroundColor: '#FF9800' };
      case 'Pending':
        return { backgroundColor: '#F44336' };
      default:
        return { backgroundColor: '#757575' };
    }
  };

  if (loading && !refreshing) {
    return <LoadingSpinner message="Loading community feed..." />;
  }

  if (error && !refreshing) {
    return <ErrorMessage message={error} onRetry={fetchReports} />;
  }

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          Community Feed
        </Text>
      </View>

      <FlatList
        data={reports}
        renderItem={renderReport}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={[styles.emptyStateText, { color: colors.text }]}>
              No reports in the community feed yet
            </Text>
            <Text
              style={[styles.emptyStateSubtext, { color: colors.secondary }]}
            >
              Be the first to report an issue!
            </Text>
          </View>
        }
      />

      {/* Edit Report Modal */}
      <Modal
        visible={editingReport !== null}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setEditingReport(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: colors.text }]}>
                  Edit Report
                </Text>
                <TouchableOpacity onPress={() => setEditingReport(null)}>
                  <Text
                    style={[styles.closeButton, { color: colors.secondary }]}
                  >
                    ✕
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={[styles.inputLabel, { color: colors.text }]}>
                Title
              </Text>
              <TextInput
                style={[
                  styles.titleInput,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
                placeholder="Report Title"
                placeholderTextColor={colors.placeholder}
                value={editTitle}
                onChangeText={setEditTitle}
                maxLength={100}
              />

              <Text style={[styles.inputLabel, { color: colors.text }]}>
                Description
              </Text>
              <TextInput
                style={[
                  styles.descriptionInput,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
                placeholder="Report Description"
                placeholderTextColor={colors.placeholder}
                value={editDescription}
                onChangeText={setEditDescription}
                multiline
                textAlignVertical="top"
                maxLength={500}
              />

              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[
                    styles.cancelButton,
                    { backgroundColor: colors.border },
                  ]}
                  onPress={() => setEditingReport(null)}
                >
                  <Text
                    style={[styles.cancelButtonText, { color: colors.text }]}
                  >
                    Cancel
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.submitButton,
                    { backgroundColor: colors.primary },
                    submittingEdit && styles.submitButtonDisabled,
                  ]}
                  onPress={handleSubmitEdit}
                  disabled={submittingEdit}
                >
                  <Text style={styles.submitButtonText}>
                    {submittingEdit ? 'Updating...' : 'Update'}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#000000',
  },
  scrollContent: {
    paddingBottom: 100, // Space for tab navigator
  },
  postCard: {
    backgroundColor: '#F9F9F9',
    borderRadius: 12,
    padding: 16,
    margin: 12,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#007AFF',
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  userInfo: {
    flex: 1,
  },
  username: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#000000',
  },
  postTime: {
    fontSize: 12,
    color: '#777777',
    marginTop: 2,
  },
  statusBadgeSmall: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  postTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000000',
    marginBottom: 8,
  },
  postContent: {
    fontSize: 14,
    color: '#333333',
    lineHeight: 20,
    marginBottom: 12,
  },
  postImage: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginBottom: 12,
    resizeMode: 'cover',
  },
  actionButtons: {
    flexDirection: 'row',
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  actionButtonActive: {
    backgroundColor: '#E3F2FD',
    borderRadius: 8,
  },
  actionButtonIcon: {
    fontSize: 16,
    marginRight: 4,
  },
  actionButtonText: {
    fontSize: 13,
    color: '#007AFF',
    fontWeight: '500',
  },
  actionButtonTextActive: {
    fontWeight: 'bold',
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
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionButtonsContainer: {
    flexDirection: 'row',
    marginLeft: 8,
  },
  editButton: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginRight: 4,
  },
  editButtonText: {
    fontSize: 14,
  },
  deleteButton: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#FF3B30',
  },
  deleteButtonText: {
    fontSize: 14,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    width: '90%',
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000',
  },
  closeButton: {
    fontSize: 24,
    color: '#666',
    fontWeight: 'bold',
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    color: '#000',
  },
  titleInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 16,
  },
  descriptionInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    height: 120,
    marginBottom: 20,
    textAlignVertical: 'top',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  cancelButton: {
    flex: 0.48,
    backgroundColor: '#f2f2f2',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
  },
  submitButton: {
    flex: 0.48,
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  submitButtonDisabled: {
    backgroundColor: '#ccc',
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default CommunityFeedScreen;
