import React from 'react';
import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
  TextInput,
  RefreshControl,
  Image,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoute, useNavigation } from '@react-navigation/native';
import ConsistentHeader from '../components/ConsistentHeader';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import { useTheme } from '../context/ThemeContext';
import { getUserId } from '../utils/auth';

interface Post {
  _id: string;
  title: string;
  description: string;
  author: {
    _id: string;
    fullName: string;
    email: string;
  };
  upvotes: string[];
  downvotes: string[];
  comments: Array<{
    _id: string;
    content: string;
    author: {
      _id: string;
      fullName: string;
    };
    createdAt: string;
    likes: string[];
    isAuthorityResponse: boolean;
  }>;
  tags: string[];
  viewCount: number;
  createdAt: string;
  updatedAt: string;
}

interface PostDetailsScreenProps {
  route?: {
    params: {
      postId: string;
    };
  };
}

const PostDetailsScreen: React.FC<PostDetailsScreenProps> = ({ route }) => {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [commentContent, setCommentContent] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [hasUserUpvoted, setHasUserUpvoted] = useState(false);
  const [upvotesCount, setUpvotesCount] = useState(0);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editTags, setEditTags] = useState('');
  const [submittingEdit, setSubmittingEdit] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const postId = route?.params?.postId;

  useEffect(() => {
    if (postId) {
      fetchPost();
    }
  }, [postId]);

  const fetchPost = async () => {
    try {
      if (!refreshing) {
        setLoading(true);
      }
      setError('');

      const communityService = require('../services/communityService').default;
      const authService = require('../services/authService').default;

      const data = await communityService.getPostById(postId);
      const user = await authService.getStoredUser();

      if (data.success && data.post) {
        const currentUserId = getUserId(user);
        setPost(data.post);
        setCurrentUser(user);
        setUpvotesCount(data.post.upvotes?.length || 0);
        setHasUserUpvoted(
          Boolean(currentUserId && data.post.upvotes?.includes(currentUserId)),
        );
      }
    } catch (err: any) {
      console.error('Fetch post error:', err);
      setError(err.response?.data?.message || 'Failed to load post');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchPost();
  };

  const handleUpvote = async () => {
    try {
      const communityService = require('../services/communityService').default;
      const result = await communityService.upvotePost(postId);

      if (result.success) {
        setUpvotesCount(result.upvotes);
        setHasUserUpvoted(result.userVoted);
      }
    } catch (err: any) {
      console.error('Upvote error:', err);
      Alert.alert('Error', err.response?.data?.message || 'Failed to upvote');
    }
  };

  const handleSubmitComment = async () => {
    if (!commentContent.trim()) {
      Alert.alert('Error', 'Please enter a comment');
      return;
    }

    try {
      setSubmittingComment(true);
      const communityService = require('../services/communityService').default;

      const result = await communityService.addComment(
        postId,
        commentContent.trim(),
      );

      if (result.success && result.comment && post) {
        // Add the new comment to the post
        setPost({
          ...post,
          comments: [result.comment, ...post.comments],
        });

        setCommentContent('');
        Alert.alert('Success', 'Comment added successfully!');
      }
    } catch (err: any) {
      console.error('Add comment error:', err);
      Alert.alert(
        'Error',
        err.response?.data?.message || 'Failed to add comment',
      );
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleEditPost = () => {
    if (post) {
      setEditTitle(post.title);
      setEditDescription(post.description);
      setEditTags(post.tags?.join(', ') || '');
      setShowEditModal(true);
    }
  };

  const handleSubmitEdit = async () => {
    if (!editTitle.trim() || !editDescription.trim()) {
      Alert.alert('Error', 'Please fill in both title and description');
      return;
    }

    try {
      setSubmittingEdit(true);
      const communityService = require('../services/communityService').default;

      const tagsArray = editTags
        .split(',')
        .map((tag: string) => tag.trim())
        .filter((tag: string) => tag.length > 0);

      const result = await communityService.updatePost(postId, {
        title: editTitle.trim(),
        description: editDescription.trim(),
        tags: tagsArray,
      });

      if (result.success && result.post && post) {
        // Update the post with new data
        setPost({
          ...post,
          title: result.post.title,
          description: result.post.description,
          tags: result.post.tags,
          updatedAt: result.post.updatedAt,
        });

        setShowEditModal(false);
        Alert.alert('Success', 'Post updated successfully!');
      }
    } catch (err: any) {
      console.error('Update post error:', err);
      Alert.alert(
        'Error',
        err.response?.data?.message || 'Failed to update post',
      );
    } finally {
      setSubmittingEdit(false);
    }
  };

  const handleDeletePost = () => {
    setShowDeleteConfirm(true);
  };

  const confirmDeletePost = async () => {
    try {
      setDeleting(true);
      const communityService = require('../services/communityService').default;

      const result = await communityService.deletePost(postId);

      if (result.success) {
        Alert.alert(
          'Post Deleted',
          'Your post has been deleted successfully.',
          [
            {
              text: 'OK',
              onPress: () => navigation.goBack(),
            },
          ],
        );
      }
    } catch (err: any) {
      console.error('Delete post error:', err);
      Alert.alert(
        'Error',
        err.response?.data?.message || 'Failed to delete post',
      );
    } finally {
      setDeleting(false);
      setShowDeleteConfirm(false);
    }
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

  const renderComment = (comment: any) => (
    <View
      key={comment._id}
      style={[styles.commentItem, { backgroundColor: colors.card }]}
    >
      <View style={styles.commentHeader}>
        <Text style={[styles.commentAuthor, { color: colors.text }]}>
          {comment.author?.fullName || 'Unknown'}
        </Text>
        <Text style={[styles.commentDate, { color: colors.secondary }]}>
          {formatDate(comment.createdAt)}
        </Text>
      </View>
      <Text style={[styles.commentText, { color: colors.text }]}>
        {comment.content}
      </Text>
      {comment.isAuthorityResponse && (
        <View style={styles.authorityBadge}>
          <Text style={styles.authorityText}>Authority Response</Text>
        </View>
      )}
    </View>
  );

  if (loading && !refreshing) {
    return <LoadingSpinner message="Loading post..." />;
  }

  if (error && !refreshing) {
    return <ErrorMessage message={error} onRetry={fetchPost} />;
  }

  if (!post) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.background }]}
      >
        <ConsistentHeader
          title="Post Details"
          variant="primary"
          showBackButton={true}
          onBackPress={() => navigation.goBack()}
        />
        <View style={styles.errorContainer}>
          <Text style={[styles.errorText, { color: colors.text }]}>
            Post not found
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
        title="Post Details"
        variant="primary"
        showBackButton={true}
        onBackPress={() => navigation.goBack()}
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Post Content */}
        <View style={[styles.postCard, { backgroundColor: colors.card }]}>
          <View style={styles.postHeader}>
            <View style={styles.postTitleContainer}>
              <Text style={[styles.postTitle, { color: colors.text }]}>
                {post.title}
              </Text>
              {currentUser && post.author?._id === currentUser._id && (
                <View style={styles.actionButtonsContainer}>
                  <TouchableOpacity
                    style={[
                      styles.editButton,
                      { backgroundColor: colors.primary },
                    ]}
                    onPress={handleEditPost}
                  >
                    <Text style={styles.editButtonText}>Edit</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={handleDeletePost}
                  >
                    <Text style={styles.deleteButtonText}>Delete</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
            <View style={styles.postMeta}>
              <Text style={[styles.postAuthor, { color: colors.secondary }]}>
                by {post.author?.fullName || 'Unknown'}
              </Text>
              <Text style={[styles.postDate, { color: colors.secondary }]}>
                {formatDate(post.createdAt)}
                {post.updatedAt !== post.createdAt && (
                  <Text
                    style={[styles.updatedText, { color: colors.secondary }]}
                  >
                    {' '}
                    (updated)
                  </Text>
                )}
              </Text>
            </View>
          </View>

          <Text style={[styles.postDescription, { color: colors.text }]}>
            {post.description}
          </Text>

          <View style={styles.postStats}>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: colors.text }]}>
                {upvotesCount}
              </Text>
              <Text style={[styles.statLabel, { color: colors.secondary }]}>
                upvotes
              </Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: colors.text }]}>
                {post.comments?.length || 0}
              </Text>
              <Text style={[styles.statLabel, { color: colors.secondary }]}>
                comments
              </Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: colors.text }]}>
                {post.viewCount || 0}
              </Text>
              <Text style={[styles.statLabel, { color: colors.secondary }]}>
                views
              </Text>
            </View>
          </View>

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
              {hasUserUpvoted ? '✓ ' : ''}Upvote ({upvotesCount})
            </Text>
          </TouchableOpacity>
        </View>

        {/* Comments Section */}
        <View
          style={[styles.commentsSection, { backgroundColor: colors.card }]}
        >
          <Text style={[styles.commentsTitle, { color: colors.text }]}>
            Comments ({post.comments?.length || 0})
          </Text>

          {/* Add Comment */}
          <View style={styles.addCommentSection}>
            <TextInput
              style={[
                styles.commentInput,
                {
                  backgroundColor: colors.inputBg,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
              placeholder="Add a comment..."
              placeholderTextColor={colors.placeholder}
              value={commentContent}
              onChangeText={setCommentContent}
              multiline
              textAlignVertical="top"
              maxLength={500}
            />

            <TouchableOpacity
              style={[
                styles.submitCommentButton,
                { backgroundColor: colors.primary },
                submittingComment && styles.submitCommentButtonDisabled,
              ]}
              onPress={handleSubmitComment}
              disabled={submittingComment}
            >
              <Text style={styles.submitCommentButtonText}>
                {submittingComment ? 'Posting...' : 'Post Comment'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Comments List */}
          {post.comments && post.comments.length > 0 ? (
            post.comments.map(renderComment)
          ) : (
            <View style={styles.noCommentsContainer}>
              <Text
                style={[styles.noCommentsText, { color: colors.secondary }]}
              >
                No comments yet. Be the first to comment!
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Edit Post Modal */}
      <Modal
        visible={showEditModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowEditModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Post</Text>
              <TouchableOpacity onPress={() => setShowEditModal(false)}>
                <Text style={styles.closeButton}>✕</Text>
              </TouchableOpacity>
            </View>

            <TextInput
              style={[
                styles.titleInput,
                {
                  backgroundColor: colors.inputBg,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
              placeholder="Post Title"
              placeholderTextColor={colors.placeholder}
              value={editTitle}
              onChangeText={setEditTitle}
              maxLength={100}
            />

            <TextInput
              style={[
                styles.descriptionInput,
                {
                  backgroundColor: colors.inputBg,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
              placeholder="Post Description"
              placeholderTextColor={colors.placeholder}
              value={editDescription}
              onChangeText={setEditDescription}
              multiline
              textAlignVertical="top"
              maxLength={500}
            />

            <TextInput
              style={[
                styles.tagsInput,
                {
                  backgroundColor: colors.inputBg,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
              placeholder="Tags (comma separated)"
              placeholderTextColor={colors.placeholder}
              value={editTags}
              onChangeText={setEditTags}
              maxLength={200}
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setShowEditModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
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
                  {submittingEdit ? 'Updating...' : 'Update Post'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        visible={showDeleteConfirm}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowDeleteConfirm(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.deleteModalContent}>
            <View style={styles.deleteModalHeader}>
              <Text style={styles.deleteModalTitle}>Delete Post</Text>
            </View>

            <Text style={styles.deleteModalMessage}>
              Are you sure you want to delete this post? This action cannot be
              undone and will also delete all comments.
            </Text>

            <View style={styles.deleteModalButtons}>
              <TouchableOpacity
                style={styles.cancelDeleteButton}
                onPress={() => setShowDeleteConfirm(false)}
              >
                <Text style={styles.cancelDeleteButtonText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.confirmDeleteButton,
                  deleting && styles.confirmDeleteButtonDisabled,
                ]}
                onPress={confirmDeletePost}
                disabled={deleting}
              >
                <Text style={styles.confirmDeleteButtonText}>
                  {deleting ? 'Deleting...' : 'Delete'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
    paddingBottom: 20,
  },
  postCard: {
    margin: 16,
    padding: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  postHeader: {
    marginBottom: 16,
  },
  postTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  postMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  postAuthor: {
    fontSize: 14,
    fontWeight: '500',
  },
  postDate: {
    fontSize: 12,
  },
  postDescription: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 20,
  },
  postStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    marginBottom: 20,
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
  upvoteButton: {
    backgroundColor: '#28a745',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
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
  commentsSection: {
    margin: 16,
    marginTop: 0,
    padding: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  commentsTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  addCommentSection: {
    marginBottom: 20,
  },
  commentInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    height: 80,
    textAlignVertical: 'top',
    marginBottom: 12,
  },
  submitCommentButton: {
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  submitCommentButtonDisabled: {
    backgroundColor: '#ccc',
  },
  submitCommentButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  commentItem: {
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#007AFF',
  },
  commentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  commentAuthor: {
    fontSize: 14,
    fontWeight: '600',
  },
  commentDate: {
    fontSize: 12,
  },
  commentText: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
  },
  authorityBadge: {
    backgroundColor: '#FFD700',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  authorityText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#333',
  },
  noCommentsContainer: {
    padding: 20,
    alignItems: 'center',
  },
  noCommentsText: {
    fontSize: 14,
    fontStyle: 'italic',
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
  // Edit functionality styles
  postTitleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  actionButtonsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 12,
  },
  editButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    marginRight: 8,
  },
  editButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  deleteButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#FF3B30',
  },
  deleteButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  updatedText: {
    fontSize: 10,
    fontStyle: 'italic',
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
    marginBottom: 16,
    textAlignVertical: 'top',
  },
  tagsInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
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
  // Delete modal styles
  deleteModalContent: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    width: '85%',
    maxWidth: 400,
  },
  deleteModalHeader: {
    marginBottom: 16,
  },
  deleteModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FF3B30',
    textAlign: 'center',
  },
  deleteModalMessage: {
    fontSize: 16,
    color: '#333',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  deleteModalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cancelDeleteButton: {
    flex: 0.48,
    backgroundColor: '#f2f2f2',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelDeleteButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
  },
  confirmDeleteButton: {
    flex: 0.48,
    backgroundColor: '#FF3B30',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  confirmDeleteButtonDisabled: {
    backgroundColor: '#ccc',
  },
  confirmDeleteButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default PostDetailsScreen;
