'use client';

import type React from 'react';
import { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Switch,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import ConsistentHeader from '../components/ConsistentHeader';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

interface SettingsScreenProps {
  navigation?: any;
}

const SettingsScreen: React.FC<SettingsScreenProps> = ({ navigation }) => {
  const nav = useNavigation<any>();
  const { isDark, toggleTheme, colors } = useTheme();
  const { t } = useLanguage();

  const handlePress = (option: string) => {
    console.log(`Pressed: ${option}`);
    if (option === 'Edit Profile') {
      nav.navigate('EditProfile');
    } else if (option === 'Change Password') {
      nav.navigate('ChangePassword');
    } else if (option === 'Language') {
      nav.navigate('Language');
    }
    // Navigation logic would go here
  };

  const handleGoBack = () => {
    nav.goBack();
  };

  const renderSectionHeader = (title: string) => (
    <Text style={styles.sectionHeader}>{title}</Text>
  );

  const renderSettingItem = (
    title: string,
    onPress: () => void,
    showArrow = true,
    rightComponent?: React.ReactNode,
  ) => (
    <TouchableOpacity
      style={[styles.settingItem, { borderBottomColor: colors.border }]}
      onPress={onPress}
    >
      <Text style={[styles.settingText, { color: colors.text }]}>{title}</Text>
      {rightComponent ||
        (showArrow && (
          <Text style={[styles.arrow, { color: colors.secondary }]}>›</Text>
        ))}
    </TouchableOpacity>
  );

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ConsistentHeader title={t('settings')} variant="primary" />

      <View
        style={[
          styles.backButtonContainer,
          { borderBottomColor: colors.border },
        ]}
      >
        <TouchableOpacity style={styles.backButton} onPress={handleGoBack}>
          <Text style={[styles.backButtonText, { color: colors.primary }]}>
            ← {t('back')}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Account Section */}
        {renderSectionHeader('Account')}
        <View style={[styles.section, { backgroundColor: colors.card }]}>
          {renderSettingItem(t('editProfile'), () =>
            handlePress('Edit Profile'),
          )}
          {renderSettingItem(t('changePassword'), () =>
            handlePress('Change Password'),
          )}
        </View>

        {/* Preferences Section */}
        {renderSectionHeader('Preferences')}
        <View style={[styles.section, { backgroundColor: colors.card }]}>
          {renderSettingItem(
            t('darkMode'),
            toggleTheme,
            false,
            <Switch
              value={isDark}
              onValueChange={toggleTheme}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#FFFFFF"
            />,
          )}
          {renderSettingItem(t('language'), () => handlePress('Language'))}
        </View>

        {/* App Section */}
        {renderSectionHeader('App')}
        <View style={[styles.section, { backgroundColor: colors.card }]}>
          {renderSettingItem('Privacy Policy', () =>
            handlePress('Privacy Policy'),
          )}
          {renderSettingItem('Terms of Service', () =>
            handlePress('Terms of Service'),
          )}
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
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '600',
    color: '#8E8E93',
    marginTop: 24,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  section: {
    backgroundColor: '#F2F2F7',
    borderRadius: 10,
    marginBottom: 16,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  settingText: {
    fontSize: 16,
    color: '#000000',
    flex: 1,
  },
  arrow: {
    fontSize: 20,
    color: '#C7C7CC',
    fontWeight: '300',
  },
});

export default SettingsScreen;
