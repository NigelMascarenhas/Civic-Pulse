'use client';

import type React from 'react';
import { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Animated,
  Dimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { radii, typeScale, shadow } from '../theme/designTokens';

type LoginScreenNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'Login'
>;

interface LoginScreenProps {
  onNavigateToSignup?: () => void;
  onForgotPassword?: () => void;
}

const { width, height } = Dimensions.get('window');

const LoginScreen: React.FC<LoginScreenProps> = ({
  onNavigateToSignup,
  onForgotPassword,
}) => {
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const navigation = useNavigation<LoginScreenNavigationProp>();
  const { colors } = useTheme();
  const { t } = useLanguage();

  // Animation values
  const successScaleAnim = useRef(new Animated.Value(1)).current;
  const successOpacityAnim = useRef(new Animated.Value(0)).current;
  const confettiAnim = useRef(new Animated.Value(0)).current;
  const buttonScaleAnim = useRef(new Animated.Value(1)).current;
  const formSlideAnim = useRef(new Animated.Value(0)).current;
  const checkmarkAnim = useRef(new Animated.Value(0)).current;

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert(t('error'), 'Please fill in all fields');
      return;
    }

    setIsLoggingIn(true);

    try {
      const authService = require('../services/authService').default;
      const data = await authService.login(
        email.trim().toLowerCase(),
        password,
      );

      if (data.success) {
        // Success - play animation then navigate
        playSuccessAnimation();
      }
    } catch (error: any) {
      setIsLoggingIn(false);
      const errorMessage =
        error.response?.data?.message || 'Login failed. Please try again.';
      Alert.alert('Login Failed', errorMessage);
    }
  };

  const playSuccessAnimation = () => {
    // Start success animation sequence
    Animated.parallel([
      // Scale up the form
      Animated.spring(successScaleAnim, {
        toValue: 1.05,
        tension: 100,
        friction: 8,
        useNativeDriver: true,
      }),
      // Fade in success overlay
      Animated.timing(successOpacityAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      // Slide form up
      Animated.timing(formSlideAnim, {
        toValue: -50,
        duration: 500,
        useNativeDriver: true,
      }),
      // Start confetti
      Animated.timing(confettiAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      // Show checkmark
      Animated.timing(checkmarkAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }).start(async () => {
        // Navigate after verifying we have a token stored
        try {
          const state =
            await require('../services/authService').default.getAuthState();
          setTimeout(() => {
            if (state?.token) {
              navigation.navigate('MainApp');
            } else {
              navigation.navigate('Login');
            }
          }, 500);
        } catch (_) {
          setTimeout(() => navigation.navigate('MainApp'), 500);
        }
      });
    });
  };

  const handleSignupNavigation = () => {
    onNavigateToSignup?.();
    navigation.navigate('Signup');
  };

  const handleForgotPassword = () => {
    if (onForgotPassword) {
      onForgotPassword();
    } else {
      navigation.navigate('ForgotPassword');
    }
  };

  const handleButtonPress = () => {
    Animated.sequence([
      Animated.timing(buttonScaleAnim, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(buttonScaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();
  };

  // Confetti particles
  const renderConfetti = () => {
    const particles = [];
    for (let i = 0; i < 20; i++) {
      const delay = Math.random() * 1000;
      const startX = Math.random() * width;
      const startY = -20;
      const endX = startX + (Math.random() - 0.5) * 200;
      const endY = height + 20;
      const color = [
        '#FF6B6B',
        '#4ECDC4',
        '#45B7D1',
        '#96CEB4',
        '#FFEAA7',
        '#DDA0DD',
      ][Math.floor(Math.random() * 6)];

      particles.push(
        <Animated.View
          key={i}
          style={[
            styles.confettiParticle,
            {
              backgroundColor: color,
              left: startX,
              top: startY,
              transform: [
                {
                  translateY: confettiAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [startY, endY],
                  }),
                },
                {
                  translateX: confettiAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, endX - startX],
                  }),
                },
                {
                  rotate: confettiAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0deg', '360deg'],
                  }),
                },
              ],
              opacity: confettiAnim.interpolate({
                inputRange: [0, 0.8, 1],
                outputRange: [0, 1, 0],
              }),
            },
          ]}
        />,
      );
    }
    return particles;
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Success overlay */}
      <Animated.View
        style={[
          styles.successOverlay,
          {
            opacity: successOpacityAnim,
            zIndex: successOpacityAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [-1, 10],
            }),
          },
        ]}
      >
        <View style={styles.successContent}>
          <Animated.View
            style={[
              styles.checkmarkContainer,
              {
                transform: [
                  {
                    scale: checkmarkAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, 1],
                    }),
                  },
                ],
              },
            ]}
          >
            <Text style={styles.checkmark}>✅</Text>
          </Animated.View>
          <Text style={styles.successText}>Login Successful!</Text>
          <Text style={styles.successSubtext}>Welcome to CivicPulse</Text>
        </View>
      </Animated.View>

      {/* Confetti */}
      {renderConfetti()}

      {/* Main form */}
      <Animated.View
        style={[
          styles.content,
          {
            transform: [
              { scale: successScaleAnim },
              { translateY: formSlideAnim },
            ],
          },
        ]}
      >
        {/* App Name */}
        <Text
          style={[styles.appName, typeScale.hero, { color: colors.text }]}
        >
          CivicPulse
        </Text>

        {/* Subheading */}
        <Text style={[styles.subheading, { color: colors.secondary }]}>
          {t('login')} to continue
        </Text>

        {/* Email Input */}
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: colors.inputBg,
              borderColor: colors.border,
              color: colors.text,
            },
          ]}
          placeholder={t('email')}
          placeholderTextColor={colors.placeholder}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          editable={!isLoggingIn}
        />

        {/* Password Input */}
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: colors.inputBg,
              borderColor: colors.border,
              color: colors.text,
            },
          ]}
          placeholder={t('password')}
          placeholderTextColor={colors.placeholder}
          value={password}
          onChangeText={setPassword}
          secureTextEntry={true}
          autoCapitalize="none"
          autoCorrect={false}
          editable={!isLoggingIn}
        />

        {/* Login Button */}
        <Animated.View style={{ transform: [{ scale: buttonScaleAnim }] }}>
          <TouchableOpacity
            style={[
              styles.loginButton,
              { backgroundColor: colors.primary, shadowColor: colors.primary },
              shadow.button,
              isLoggingIn && styles.loginButtonDisabled,
            ]}
            onPress={handleLogin}
            disabled={isLoggingIn}
          >
            <Text style={styles.loginButtonText}>
              {isLoggingIn ? t('loading') : t('login')}
            </Text>
          </TouchableOpacity>
        </Animated.View>

        {/* Signup Navigation */}
        <TouchableOpacity
          onPress={handleSignupNavigation}
          disabled={isLoggingIn}
        >
          <Text style={[styles.signupText, { color: colors.secondary }]}>
            {t('dontHaveAccount')}{' '}
            <Text style={[styles.signupLink, { color: colors.primary }]}>
              {t('signup')}
            </Text>
          </Text>
        </TouchableOpacity>
      </Animated.View>

      {/* Forgot Password */}
      <TouchableOpacity
        style={styles.forgotPasswordContainer}
        onPress={handleForgotPassword}
        disabled={isLoggingIn}
      >
        <Text style={[styles.forgotPasswordText, { color: colors.secondary }]}>
          {t('forgotPassword')}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  appName: {
    textAlign: 'center',
    marginBottom: 10,
    marginTop: -50,
  },
  subheading: {
    fontSize: 16,
    color: '#8E8E93',
    textAlign: 'center',
    marginBottom: 40,
  },
  input: {
    width: '90%',
    borderWidth: 1,
    borderRadius: radii.md,
    padding: 15,
    fontSize: 16,
    marginVertical: 8,
  },
  loginButton: {
    width: '90%',
    borderRadius: radii.md,
    padding: 15,
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 20,
  },
  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  signupText: {
    fontSize: 16,
    color: '#8E8E93',
    textAlign: 'center',
  },
  signupLink: {
    color: '#007AFF',
    fontWeight: '500',
  },
  forgotPasswordContainer: {
    alignItems: 'center',
    paddingBottom: 40,
  },
  forgotPasswordText: {
    fontSize: 14,
    color: '#8E8E93',
    textAlign: 'center',
  },
  successOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: -1,
  },
  successContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 30,
    alignItems: 'center',
    width: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  checkmarkContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#4CAF50',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  checkmark: {
    fontSize: 40,
    color: '#FFFFFF',
  },
  successText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#000000',
    marginBottom: 5,
  },
  successSubtext: {
    fontSize: 16,
    color: '#8E8E93',
    textAlign: 'center',
  },
  confettiParticle: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 5,
    transformOrigin: '50% 50%',
  },
  loginButtonDisabled: {
    opacity: 0.7,
  },
});

export default LoginScreen;
