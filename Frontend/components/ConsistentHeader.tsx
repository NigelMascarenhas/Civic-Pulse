import type React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../context/ThemeContext';
import { space } from '../theme/designTokens';

interface ConsistentHeaderProps {
  title: string;
  subtitle?: string;
  variant?: 'default' | 'primary' | 'secondary';
  showBackButton?: boolean;
  onBackPress?: () => void;
}

const HEADER_RADIUS = 22;

const ConsistentHeader: React.FC<ConsistentHeaderProps> = ({
  title,
  subtitle,
  variant = 'default',
  showBackButton = false,
  onBackPress,
}) => {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const topPad = Math.max(insets.top, Platform.OS === 'ios' ? 8 : 12);
  const primaryCentered = !showBackButton;

  if (variant === 'primary') {
    return (
      <View
        style={[
          styles.primaryShell,
          {
            backgroundColor: colors.primary,
            paddingTop: topPad,
            borderBottomLeftRadius: HEADER_RADIUS,
            borderBottomRightRadius: HEADER_RADIUS,
          },
        ]}
      >
        {showBackButton && (
          <TouchableOpacity
            onPress={onBackPress}
            style={[styles.backPrimary, { top: topPad - 2 }]}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            activeOpacity={0.7}
          >
            <Ionicons name="chevron-back" size={28} color="#FFFFFF" />
          </TouchableOpacity>
        )}
        <View
          style={[
            styles.primaryTextBlock,
            primaryCentered && styles.primaryTextBlockCentered,
            showBackButton && styles.primaryTextBlockWithBack,
          ]}
        >
          <Text
            style={[
              styles.primaryTitle,
              primaryCentered && styles.primaryTitleCentered,
            ]}
            numberOfLines={2}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text
              style={[
                styles.primarySubtitle,
                primaryCentered && styles.primarySubtitleCentered,
              ]}
              numberOfLines={2}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
        <View style={styles.primaryBottomPad} />
      </View>
    );
  }

  const headerBg = variant === 'secondary' ? colors.card : colors.card;
  const titleColor = colors.text;
  const backColor = colors.primary;

  return (
    <View
      style={[
        styles.flatHeader,
        {
          backgroundColor: headerBg,
          borderBottomColor: colors.border,
          paddingTop: topPad,
        },
      ]}
    >
      {showBackButton && (
        <TouchableOpacity
          style={[styles.backFlat, { left: space.md }]}
          onPress={onBackPress}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={26} color={backColor} />
        </TouchableOpacity>
      )}
      <View style={styles.flatTitleWrap}>
        <Text
          style={[styles.flatTitle, { color: titleColor }]}
          numberOfLines={1}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text
            style={[styles.flatSubtitle, { color: colors.secondary }]}
            numberOfLines={1}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  primaryShell: {
    overflow: 'hidden',
    paddingHorizontal: space.lg,
    ...Platform.select({
      ios: {
        shadowColor: '#0A1F1C',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.18,
        shadowRadius: 12,
      },
      android: { elevation: 5 },
    }),
  },
  backPrimary: {
    position: 'absolute',
    left: space.sm,
    zIndex: 2,
    padding: space.sm,
  },
  primaryTextBlock: {
    zIndex: 1,
  },
  primaryTextBlockCentered: {
    alignItems: 'center',
  },
  primaryTextBlockWithBack: {
    paddingLeft: 28,
  },
  primaryTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.6,
    lineHeight: 30,
  },
  primaryTitleCentered: {
    textAlign: 'center',
    alignSelf: 'stretch',
  },
  primarySubtitle: {
    marginTop: 6,
    color: 'rgba(255,255,255,0.92)',
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 19,
    letterSpacing: -0.1,
  },
  primarySubtitleCentered: {
    textAlign: 'center',
    alignSelf: 'stretch',
  },
  primaryBottomPad: {
    height: space.lg,
  },
  flatHeader: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingBottom: space.md,
    paddingHorizontal: space.lg,
    minHeight: 52,
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#0D2137',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
      },
      android: { elevation: 2 },
    }),
  },
  backFlat: {
    position: 'absolute',
    top: '50%',
    marginTop: -14,
    zIndex: 1,
  },
  flatTitleWrap: {
    alignItems: 'center',
    paddingHorizontal: 44,
  },
  flatTitle: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  flatSubtitle: {
    marginTop: 2,
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'center',
  },
});

export default ConsistentHeader;
