import React from 'react';
import { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Modal,
  TextInput,
  Alert,
  RefreshControl,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import ConsistentHeader from '../components/ConsistentHeader';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import { useTheme } from '../context/ThemeContext';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { radii, shadow } from '../theme/designTokens';

interface Post {
  id: string;
  title: string;
  description: string;
  upvotes: number;
  comments: number;
  author: {
    _id: string;
    fullName: string;
    email: string;
  };
  hasUserUpvoted?: boolean;
}

interface CommunityScreenProps {
  navigation?: any;
}

const CommunityScreen: React.FC<CommunityScreenProps> = ({ navigation }) => {
  const { colors } = useTheme();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newPostTitle, setNewPostTitle] = useState('');
  const [newPostDescription, setNewPostDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showCommentModal, setShowCommentModal] = useState(false);
  const [selectedPostId, setSelectedPostId] = useState('');
  const [commentContent, setCommentContent] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [comments, setComments] = useState<any[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);

  // Fetch posts when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      fetchPosts();
    }, []),
  );

  const fetchPosts = async () => {
    try {
      if (!refreshing) {
        setLoading(true);
      }
      setError('');

      const communityService = require('../services/communityService').default;
      const authService = require('../services/authService').default;

      const data = await communityService.getAllPosts(1, 50);
      const currentUser = await authService.getStoredUser();

      if (data.success && data.posts) {
        const formattedPosts = data.posts.map((post: any) => ({
          id: post._id,
          title: post.title,
          description: post.description,
          upvotes: post.upvotes?.length || 0,
          comments: post.comments?.length || 0,
          author: post.author,
          hasUserUpvoted: currentUser
            ? post.upvotes?.includes(currentUser._id)
            : false,
        }));
        setPosts(formattedPosts);
      }
    } catch (err: any) {
      console.error('Fetch posts error:', err);
      setError(err.response?.data?.message || 'Failed to load posts');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchPosts();
  };

  const handleUpvote = async (postId: string) => {
    try {
      const communityService = require('../services/communityService').default;
      const result = await communityService.upvotePost(postId);

      if (result.success) {
        // Update the post in the list
        setPosts(
          posts.map(post =>
            post.id === postId
              ? {
                  ...post,
                  upvotes: result.upvotes,
                  hasUserUpvoted: result.userVoted,
                }
              : post,
          ),
        );
      }
    } catch (err: any) {
      console.error('Upvote error:', err);
      Alert.alert('Error', err.response?.data?.message || 'Failed to upvote');
    }
  };

  const handleComment = async (postId: string) => {
    setSelectedPostId(postId);
    setCommentContent('');
    setShowCommentModal(true);

    // Fetch existing comments for this post
    try {
      setLoadingComments(true);
      const communityService = require('../services/communityService').default;
      const data = await communityService.getComments(postId);

      if (data.success && data.comments) {
        setComments(data.comments);
      }
    } catch (err: any) {
      console.error('Fetch comments error:', err);
      setComments([]);
    } finally {
      setLoadingComments(false);
    }
  };

  const handleCreatePost = () => {
    setShowCreateModal(true);
  };

  const handleSubmitPost = async () => {
    if (!newPostTitle.trim() || !newPostDescription.trim()) {
      Alert.alert('Error', 'Please fill in both title and description');
      return;
    }

    try {
      setSubmitting(true);
      const communityService = require('../services/communityService').default;

      const result = await communityService.createPost(
        newPostTitle.trim(),
        newPostDescription.trim(),
      );

      if (result.success) {
        Alert.alert('Success', 'Post created successfully!');
        setShowCreateModal(false);
        setNewPostTitle('');
        setNewPostDescription('');
        // Refresh posts to show the new one
        fetchPosts();
      }
    } catch (err: any) {
      console.error('Create post error:', err);
      Alert.alert(
        'Error',
        err.response?.data?.message || 'Failed to create post',
      );
    } finally {
      setSubmitting(false);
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
        selectedPostId,
        commentContent.trim(),
      );

      if (result.success && result.comment) {
        // Add the new comment to the list
        setComments([result.comment, ...comments]);

        // Update the comment count for this post
        setPosts(
          posts.map(post =>
            post.id === selectedPostId
              ? { ...post, comments: post.comments + 1 }
              : post,
          ),
        );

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

  const handlePostPress = (postId: string) => {
    navigation.navigate('PostDetails', { postId });
  };

  const renderPost = ({ item }: { item: Post }) => {
    const initial = (item.author?.fullName || '?').trim().charAt(0).toUpperCase();
    return (
      <TouchableOpacity
        style={[
          styles.postCard,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
          },
          shadow.soft,
        ]}
        onPress={() => handlePostPress(item.id)}
        activeOpacity={0.72}
      >
        <View style={styles.postTopRow}>
          <View
            style={[styles.avatar, { backgroundColor: colors.primary + '22' }]}
          >
            <Text style={[styles.avatarLetter, { color: colors.primary }]}>
              {initial}
            </Text>
          </View>
          <View style={styles.postMeta}>
            <Text style={[styles.authorName, { color: colors.secondary }]}>
              {item.author?.fullName || 'Unknown'}
            </Text>
            <Text style={[styles.postTitle, { color: colors.text }]}>
              {item.title}
            </Text>
          </View>
        </View>
        <Text
          style={[styles.postDescription, { color: colors.secondary }]}
          numberOfLines={3}
        >
          {item.description}
        </Text>
        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={[
              styles.pillBtn,
              {
                backgroundColor: item.hasUserUpvoted
                  ? colors.primary
                  : colors.inputBg,
                borderColor: item.hasUserUpvoted ? colors.primary : colors.border,
              },
            ]}
            onPress={e => {
              e.stopPropagation();
              handleUpvote(item.id);
            }}
          >
            <Ionicons
              name={item.hasUserUpvoted ? 'arrow-up' : 'arrow-up-outline'}
              size={16}
              color={item.hasUserUpvoted ? '#FFF' : colors.primary}
            />
            <Text
              style={[
                styles.pillBtnText,
                {
                  color: item.hasUserUpvoted ? '#FFF' : colors.text,
                },
              ]}
            >
              {item.upvotes}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.pillBtn,
              {
                backgroundColor: colors.inputBg,
                borderColor: colors.border,
                flex: 1,
                marginLeft: 10,
              },
            ]}
            onPress={e => {
              e.stopPropagation();
              handleComment(item.id);
            }}
          >
            <Ionicons
              name="chatbubble-outline"
              size={16}
              color={colors.primary}
            />
            <Text style={[styles.pillBtnText, { color: colors.text }]}>
              {item.comments} replies
            </Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading && !refreshing) {
    return <LoadingSpinner message="Loading posts..." />;
  }

  if (error && !refreshing) {
    return <ErrorMessage message={error} onRetry={fetchPosts} />;
  }

  return (
    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ConsistentHeader
        title="Community"
        subtitle="Discuss local civic topics"
        variant="primary"
      />

      <FlatList
        data={posts}
        renderItem={renderPost}
        keyExtractor={item => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContainer}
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
                styles.emptyRing,
                {
                  borderColor: colors.primary + '44',
                  backgroundColor: colors.card,
                },
              ]}
            >
              <Ionicons
                name="chatbubbles-outline"
                size={44}
                color={colors.primary}
              />
            </View>
            <Text style={[styles.emptyText, { color: colors.text }]}>
              No posts yet
            </Text>
            <Text style={[styles.emptySubtext, { color: colors.secondary }]}>
              Start the conversation — tap the button to create a post.
            </Text>
          </View>
        }
      />

      <TouchableOpacity
        style={[
          styles.fab,
          { backgroundColor: colors.primary, shadowColor: colors.primary },
          shadow.button,
        ]}
        onPress={handleCreatePost}
        activeOpacity={0.9}
      >
        <Ionicons name="add" size={32} color="#FFFFFF" />
      </TouchableOpacity>

      {/* Create Post Modal */}
      <Modal
        visible={showCreateModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowCreateModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Create New Post</Text>
              <TouchableOpacity onPress={() => setShowCreateModal(false)}>
                <Text style={styles.closeButton}>✕</Text>
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.titleInput}
              placeholder="Post Title"
              value={newPostTitle}
              onChangeText={setNewPostTitle}
              maxLength={100}
            />

            <TextInput
              style={styles.descriptionInput}
              placeholder="Post Description"
              value={newPostDescription}
              onChangeText={setNewPostDescription}
              multiline
              textAlignVertical="top"
              maxLength={500}
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setShowCreateModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.submitButton,
                  submitting && styles.submitButtonDisabled,
                ]}
                onPress={handleSubmitPost}
                disabled={submitting}
              >
                <Text style={styles.submitButtonText}>
                  {submitting ? 'Posting...' : 'Post'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Comment Modal */}
      <Modal
        visible={showCommentModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowCommentModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.commentModalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Comments</Text>
              <TouchableOpacity onPress={() => setShowCommentModal(false)}>
                <Text style={styles.closeButton}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* Comments List */}
            <ScrollView
              style={styles.commentsList}
              showsVerticalScrollIndicator={false}
            >
              {loadingComments ? (
                <Text style={styles.loadingText}>Loading comments...</Text>
              ) : comments.length === 0 ? (
                <Text style={styles.noCommentsText}>No comments yet</Text>
              ) : (
                comments.map((comment: any) => (
                  <View key={comment._id} style={styles.commentItem}>
                    <View style={styles.commentHeader}>
                      <Text style={styles.commentAuthor}>
                        {comment.author?.fullName || 'Unknown'}
                      </Text>
                      <Text style={styles.commentDate}>
                        {new Date(comment.createdAt).toLocaleDateString()}
                      </Text>
                    </View>
                    <Text style={styles.commentText}>{comment.content}</Text>
                  </View>
                ))
              )}
            </ScrollView>

            {/* Add Comment Section */}
            <View style={styles.addCommentSection}>
              <TextInput
                style={styles.commentInput}
                placeholder="Add a comment..."
                value={commentContent}
                onChangeText={setCommentContent}
                multiline
                textAlignVertical="top"
                maxLength={500}
              />

              <TouchableOpacity
                style={[
                  styles.addCommentButton,
                  submittingComment && styles.addCommentButtonDisabled,
                ]}
                onPress={handleSubmitComment}
                disabled={submittingComment}
              >
                <Text style={styles.addCommentButtonText}>
                  {submittingComment ? 'Posting...' : 'Post Comment'}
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
  listContainer: {
    paddingTop: 12,
    paddingBottom: 100,
    paddingHorizontal: 16,
  },
  postCard: {
    padding: 16,
    marginBottom: 14,
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  postTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarLetter: {
    fontSize: 18,
    fontWeight: '700',
  },
  postMeta: {
    flex: 1,
  },
  authorName: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
    letterSpacing: -0.1,
  },
  postTitle: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.3,
    lineHeight: 22,
  },
  postDescription: {
    fontSize: 14,
    marginBottom: 14,
    lineHeight: 20,
  },
  buttonRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: radii.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  pillBtnText: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
  },
  emptyWrap: {
    paddingVertical: 48,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  emptyRing: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.4,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    maxWidth: 280,
  },
  fab: {
    position: 'absolute',
    bottom: 96,
    right: 20,
    width: 58,
    height: 58,
    borderRadius: 29,
    justifyContent: 'center',
    alignItems: 'center',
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
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 16,
  },
  descriptionInput: {
    borderWidth: 1,
    borderColor: '#ddd',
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
    backgroundColor: '#007AFF',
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
  // Comment modal styles
  commentModalContent: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    width: '95%',
    height: '80%',
  },
  commentsList: {
    flex: 1,
    marginBottom: 20,
  },
  loadingText: {
    textAlign: 'center',
    color: '#666',
    fontSize: 16,
    marginTop: 20,
  },
  noCommentsText: {
    textAlign: 'center',
    color: '#999',
    fontSize: 14,
    marginTop: 20,
  },
  commentItem: {
    backgroundColor: '#f8f9fa',
    padding: 12,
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
    color: '#333',
  },
  commentDate: {
    fontSize: 12,
    color: '#666',
  },
  commentText: {
    fontSize: 14,
    color: '#555',
    lineHeight: 20,
  },
  addCommentSection: {
    borderTopWidth: 1,
    borderTopColor: '#eee',
    paddingTop: 16,
  },
  commentInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    height: 80,
    marginBottom: 12,
    textAlignVertical: 'top',
  },
  addCommentButton: {
    backgroundColor: '#007AFF',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  addCommentButtonDisabled: {
    backgroundColor: '#ccc',
  },
  addCommentButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default CommunityScreen;
