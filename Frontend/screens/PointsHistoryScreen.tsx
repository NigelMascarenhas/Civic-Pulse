import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import ConsistentHeader from '../components/ConsistentHeader';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

interface HistoryEntry {
  id: string;
  action: string;
  points: number;
  date: string;
  relatedItem?: {
    _id: string;
    title: string;
  } | null;
}

interface PointsHistoryScreenProps {
  navigation?: any;
}

const PointsHistoryScreen: React.FC<PointsHistoryScreenProps> = () => {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();
  const { t } = useLanguage();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [totalCount, setTotalCount] = useState(0);

  useFocusEffect(
    React.useCallback(() => {
      fetchHistory(1, true);
    }, []),
  );

  const fetchHistory = async (page: number = 1, reset: boolean = false) => {
    try {
      if (reset) {
        if (!refreshing) {
          setLoading(true);
        }
      } else {
        setLoadingMore(true);
      }
      setError('');

      const rewardService = require('../services/rewardService').default;
      const data = await rewardService.getHistory(page, 20);

      if (data.success && data.history) {
        const formattedHistory = data.history.map((entry: any) => ({
          id: entry.id,
          action: entry.action,
          points: entry.points,
          date: entry.date,
          relatedItem: entry.relatedItem,
        }));

        if (reset) {
          setHistory(formattedHistory);
        } else {
          setHistory(prevHistory => [...prevHistory, ...formattedHistory]);
        }

        setCurrentPage(data.currentPage);
        setHasMore(data.hasMore);
        setTotalCount(data.totalCount);
      }
    } catch (err: any) {
      console.error('Fetch history error:', err);
      setError(err.response?.data?.message || 'Failed to load points history');
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchHistory(1, true);
  };

  const loadMore = () => {
    if (!loadingMore && hasMore) {
      fetchHistory(currentPage + 1, false);
    }
  };

  const renderHistoryItem = (entry: HistoryEntry) => (
    <View
      key={entry.id}
      style={[styles.historyCard, { backgroundColor: colors.card }]}
    >
      <View style={styles.historyContent}>
        <Text style={[styles.historyAction, { color: colors.text }]}>
          {entry.action}
        </Text>
        {entry.relatedItem && (
          <Text
            style={[styles.historyRelated, { color: colors.secondary }]}
            numberOfLines={1}
          >
            {entry.relatedItem.title}
          </Text>
        )}
        <Text style={[styles.historyDate, { color: colors.secondary }]}>
          {entry.date}
        </Text>
      </View>
      <Text
        style={[
          styles.historyPoints,
          { color: entry.points > 0 ? '#28A745' : '#DC3545' },
        ]}
      >
        {entry.points > 0 ? '+' : ''}
        {entry.points} {t('pts')}
      </Text>
    </View>
  );

  if (loading && !refreshing) {
    return <LoadingSpinner message="Loading history..." />;
  }

  if (error && !refreshing) {
    return (
      <ErrorMessage message={error} onRetry={() => fetchHistory(1, true)} />
    );
  }

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ConsistentHeader
        title="Points History"
        variant="primary"
        showBackButton={true}
        onBackPress={() => navigation.goBack()}
      />

      <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
        <Text style={[styles.summaryText, { color: colors.text }]}>
          Total Transactions: {totalCount}
        </Text>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        onScroll={({ nativeEvent }) => {
          const { layoutMeasurement, contentOffset, contentSize } = nativeEvent;
          const paddingToBottom = 20;
          if (
            layoutMeasurement.height + contentOffset.y >=
            contentSize.height - paddingToBottom
          ) {
            loadMore();
          }
        }}
        scrollEventThrottle={400}
      >
        {history.length > 0 ? (
          <>
            {history.map(renderHistoryItem)}
            {loadingMore && (
              <View style={styles.loadingMoreContainer}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text
                  style={[styles.loadingMoreText, { color: colors.secondary }]}
                >
                  Loading more...
                </Text>
              </View>
            )}
            {!hasMore && history.length > 0 && (
              <View style={styles.endContainer}>
                <Text style={[styles.endText, { color: colors.secondary }]}>
                  You've reached the end
                </Text>
              </View>
            )}
          </>
        ) : (
          <View style={[styles.emptyCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.emptyText, { color: colors.secondary }]}>
              No points history yet. Start contributing!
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
    padding: 16,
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
  },
  historyCard: {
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
  historyContent: {
    flex: 1,
    marginRight: 12,
  },
  historyAction: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginBottom: 4,
  },
  historyRelated: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
    fontStyle: 'italic',
  },
  historyDate: {
    fontSize: 12,
    color: '#666',
  },
  historyPoints: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  loadingMoreContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingMoreText: {
    marginLeft: 10,
    fontSize: 14,
  },
  endContainer: {
    padding: 20,
    alignItems: 'center',
  },
  endText: {
    fontSize: 14,
    fontStyle: 'italic',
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

export default PointsHistoryScreen;
