import type React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import ConsistentHeader from '../components/ConsistentHeader';

interface HelpSupportScreenProps {
  navigation?: any;
}

const HelpSupportScreen: React.FC<HelpSupportScreenProps> = ({
  navigation,
}) => {
  const nav = useNavigation<any>();

  const handleMenuPress = (option: string) => {
    console.log(`Pressed: ${option}`);
    // Navigation logic will be implemented later
  };

  const handleGoBack = () => {
    nav.goBack();
  };

  const renderMenuItem = (title: string, onPress: () => void) => (
    <TouchableOpacity style={styles.menuItem} onPress={onPress}>
      <Text style={styles.menuItemText}>{title}</Text>
      <Text style={styles.arrow}>›</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ConsistentHeader title="Help & Support" variant="primary" />

      <View style={styles.backButtonContainer}>
        <TouchableOpacity style={styles.backButton} onPress={handleGoBack}>
          <Text style={styles.backButtonText}>← Back</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.description}>
          Need assistance? We're here to help.
        </Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Support Options</Text>
          <View style={styles.menuGroup}>
            {renderMenuItem('FAQs', () => handleMenuPress('FAQs'))}
            {renderMenuItem('Contact Support', () =>
              handleMenuPress('Contact Support'),
            )}
            {renderMenuItem('Report a Problem', () =>
              handleMenuPress('Report a Problem'),
            )}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Community</Text>
          <View style={styles.menuGroup}>
            {renderMenuItem('User Guides', () =>
              handleMenuPress('User Guides'),
            )}
            {renderMenuItem('Join our Forum', () =>
              handleMenuPress('Join our Forum'),
            )}
          </View>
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
  backButtonContainer: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E7',
  },
  backButton: {
    padding: 8,
    alignSelf: 'flex-start',
  },
  backButtonText: {
    fontSize: 16,
    color: '#007AFF',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  description: {
    fontSize: 16,
    color: '#666666',
    marginTop: 20,
    marginBottom: 30,
    textAlign: 'center',
    lineHeight: 22,
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000000',
    marginBottom: 12,
  },
  menuGroup: {
    backgroundColor: '#F8F8F8',
    borderRadius: 12,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  menuItemText: {
    fontSize: 16,
    color: '#000000',
    flex: 1,
  },
  arrow: {
    fontSize: 18,
    color: '#C7C7CC',
    fontWeight: '300',
  },
});

export default HelpSupportScreen;
