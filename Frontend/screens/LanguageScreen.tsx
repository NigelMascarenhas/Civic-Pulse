import type React from 'react';
import { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ConsistentHeader from '../components/ConsistentHeader';
import { useNavigation } from '@react-navigation/native';

const LANGS = [
  { code: 'en', name: 'English' },
  { code: 'hi', name: 'Hindi' },
  { code: 'mr', name: 'Marathi' },
  { code: 'bn', name: 'Bengali' },
  { code: 'ta', name: 'Tamil' },
];

const LanguageScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { language, setLanguage, t } =
    require('../context/LanguageContext').useLanguage();
  const { colors } = require('../context/ThemeContext').useTheme();
  const [selected, setSelected] = useState<string>(language);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    try {
      setSaving(true);
      await setLanguage(selected);
      setSaving(false);
      Alert.alert(t('success'), 'Language updated');
    } catch (e: any) {
      setSaving(false);
      Alert.alert(t('error'), 'Could not update language');
    }
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ConsistentHeader title={t('language')} variant="primary" />

      <View
        style={[
          styles.backButtonContainer,
          { borderBottomColor: colors.border },
        ]}
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={[styles.backButtonText, { color: colors.primary }]}>
            ← {t('back')}
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={LANGS}
        keyExtractor={item => item.code}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[
              styles.item,
              { backgroundColor: colors.inputBg, borderColor: colors.border },
              selected === item.code && { borderColor: colors.primary },
            ]}
            onPress={() => setSelected(item.code)}
          >
            <Text style={[styles.itemText, { color: colors.text }]}>
              {item.name}
            </Text>
            <Text style={[styles.check, { color: colors.primary }]}>
              {selected === item.code ? '✓' : ''}
            </Text>
          </TouchableOpacity>
        )}
      />
      <TouchableOpacity
        style={[
          styles.save,
          { backgroundColor: colors.primary },
          saving && styles.saveDisabled,
        ]}
        onPress={save}
        disabled={saving}
      >
        <Text style={styles.saveText}>{saving ? 'Saving...' : t('save')}</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  backButtonContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  backButton: {
    padding: 8,
    alignSelf: 'flex-start',
  },
  backButtonText: {
    fontSize: 16,
    color: '#007AFF',
  },
  list: { padding: 16 },
  item: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderRadius: 8,
    marginBottom: 12,
    backgroundColor: '#F8F9FA',
  },
  itemSelected: { borderColor: '#007AFF' },
  itemText: { fontSize: 16, color: '#000000' },
  check: { fontSize: 18, color: '#007AFF' },
  save: {
    backgroundColor: '#007AFF',
    borderRadius: 8,
    padding: 15,
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 20,
  },
  saveDisabled: { opacity: 0.7 },
  saveText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
});

export default LanguageScreen;
