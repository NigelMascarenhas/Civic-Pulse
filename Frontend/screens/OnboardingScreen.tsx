import type React from "react"
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Animated, StatusBar } from "react-native"
import { useNavigation } from '@react-navigation/native';
import { useRef, useEffect } from 'react';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/AppNavigator';

type OnboardingScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Onboarding'>;

interface OnboardingScreenProps {
  onGetStarted?: () => void
  onSkip?: () => void
}

const { width, height } = Dimensions.get("window")

const OnboardingScreen: React.FC<OnboardingScreenProps> = ({ onGetStarted, onSkip }) => {
  const navigation = useNavigation<OnboardingScreenNavigationProp>();

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(100)).current;
  const scaleAnim = useRef(new Animated.Value(0.5)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;
  const buttonScaleAnim = useRef(new Animated.Value(1)).current;
  const iconBounceAnim = useRef(new Animated.Value(1)).current;
  const particleAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Start entrance animations
    const startAnimations = () => {
      // Staggered entrance animations
      Animated.stagger(200, [
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.spring(slideAnim, {
          toValue: 0,
          tension: 50,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 40,
          friction: 7,
          useNativeDriver: true,
        })
      ]).start();

      // Continuous floating animation
      Animated.loop(
        Animated.sequence([
          Animated.timing(floatAnim, {
            toValue: 1,
            duration: 3000,
            useNativeDriver: true,
          }),
          Animated.timing(floatAnim, {
            toValue: 0,
            duration: 3000,
            useNativeDriver: true,
          })
        ])
      ).start();

      // Icon bounce animation
      Animated.loop(
        Animated.sequence([
          Animated.timing(iconBounceAnim, {
            toValue: 1.1,
            duration: 1500,
            useNativeDriver: true,
          }),
          Animated.timing(iconBounceAnim, {
            toValue: 1,
            duration: 1500,
            useNativeDriver: true,
          })
        ])
      ).start();

      // Particle animation
      Animated.loop(
        Animated.timing(particleAnim, {
          toValue: 1,
          duration: 4000,
          useNativeDriver: true,
        })
      ).start();
    };

    startAnimations();
  }, [fadeAnim, slideAnim, scaleAnim, floatAnim, iconBounceAnim, particleAnim]);

  const handleGetStarted = () => {
    // Animate button press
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
      })
    ]).start(() => {
      // Navigate to LoginScreen with cool transition
      onGetStarted?.();
      navigation.navigate('Login');
    });
  }

  const handleSkip = () => {
    // Animate button press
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
      })
    ]).start(() => {
      // Navigate to LoginScreen
      onSkip?.();
      navigation.navigate('Login');
    });
  }

  // Interpolate values
  const floatValue = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -15],
  });

  const particleValue = particleAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 360],
  });

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#007AFF" />
      
      {/* Animated background gradient */}
      <View style={styles.backgroundGradient} />
      
      {/* Floating particles */}
      <Animated.View 
        style={[
          styles.particle,
          styles.particle1,
          {
            transform: [
              { translateY: floatValue },
              { rotate: particleValue.interpolate({ inputRange: [0, 360], outputRange: ['0deg', '360deg'] }) }
            ]
          }
        ]} 
      />
      <Animated.View 
        style={[
          styles.particle,
          styles.particle2,
          {
            transform: [
              { translateY: floatValue.interpolate({ inputRange: [0, 1], outputRange: [0, -20] }) },
              { rotate: particleValue.interpolate({ inputRange: [0, 360], outputRange: ['360deg', '0deg'] }) }
            ]
          }
        ]} 
      />
      <Animated.View 
        style={[
          styles.particle,
          styles.particle3,
          {
            transform: [
              { translateY: floatValue.interpolate({ inputRange: [0, 1], outputRange: [0, -25] }) },
              { rotate: particleValue.interpolate({ inputRange: [0, 360], outputRange: ['0deg', '720deg'] }) }
            ]
          }
        ]} 
      />

      {/* Header with slide-in animation */}
      <Animated.Text 
        style={[
          styles.headerText,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}
      >
        Welcome to CivicPulse
      </Animated.Text>

      {/* Image Placeholder with scale and float animation */}
      <Animated.View 
        style={[
          styles.imagePlaceholder,
          {
            transform: [
              { scale: scaleAnim },
              { translateY: floatValue.interpolate({ inputRange: [0, 1], outputRange: [0, -10] }) }
            ]
          }
        ]}
      >
        <Animated.View 
          style={[
            styles.cityIcon,
            {
              transform: [
                { scale: iconBounceAnim },
                { rotate: rotateAnim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }
              ]
            }
          ]}
        >
          <Text style={styles.iconText}>🏛️</Text>
        </Animated.View>
        
        {/* Glowing effect around icon */}
        <View style={styles.iconGlow} />
      </Animated.View>

      {/* Description Lines with staggered fade-in */}
      <Animated.View 
        style={[
          styles.descriptionContainer,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}
      >
        <Animated.Text 
          style={[
            styles.descriptionText,
            { opacity: fadeAnim }
          ]}
        >
          Report civic issues instantly
        </Animated.Text>
        <Animated.Text 
          style={[
            styles.descriptionText,
            { opacity: fadeAnim }
          ]}
        >
          Connect with your community
        </Animated.Text>
        <Animated.Text 
          style={[
            styles.descriptionText,
            { opacity: fadeAnim }
          ]}
        >
          Drive change with transparency
        </Animated.Text>
      </Animated.View>

      {/* Buttons with scale animation */}
      <Animated.View 
        style={[
          styles.buttonContainer,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}
      >
        <Animated.View style={{ transform: [{ scale: buttonScaleAnim }] }}>
          <TouchableOpacity style={styles.primaryButton} onPress={handleGetStarted}>
            <Text style={styles.primaryButtonText}>Get Started</Text>
            <View style={styles.buttonGlow} />
          </TouchableOpacity>
        </Animated.View>

        <Animated.View style={{ transform: [{ scale: buttonScaleAnim }] }}>
          <TouchableOpacity style={styles.secondaryButton} onPress={handleSkip}>
            <Text style={styles.secondaryButtonText}>Skip</Text>
          </TouchableOpacity>
        </Animated.View>
      </Animated.View>

      {/* Bottom wave effect */}
      <Animated.View 
        style={[
          styles.bottomWave,
          {
            transform: [{ translateY: floatValue.interpolate({ inputRange: [0, 1], outputRange: [0, 5] }) }]
          }
        ]}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#007AFF",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 60,
    overflow: "hidden",
  },
  backgroundGradient: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#007AFF",
  },
  particle: {
    position: "absolute",
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "rgba(255, 255, 255, 0.3)",
  },
  particle1: {
    top: height * 0.15,
    left: width * 0.1,
  },
  particle2: {
    top: height * 0.25,
    right: width * 0.15,
  },
  particle3: {
    top: height * 0.35,
    left: width * 0.2,
  },
  headerText: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#FFFFFF",
    textAlign: "center",
    marginTop: 20,
    textShadowColor: "rgba(0, 0, 0, 0.3)",
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
  },
  imagePlaceholder: {
    width: width * 0.7,
    height: width * 0.7,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    marginVertical: 40,
    borderWidth: 2,
    borderColor: "rgba(255, 255, 255, 0.2)",
    position: "relative",
  },
  cityIcon: {
    width: 140,
    height: 140,
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    borderRadius: 70,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  iconText: {
    fontSize: 60,
    color: "#007AFF",
  },
  iconGlow: {
    position: "absolute",
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    shadowColor: "#FFFFFF",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
  },
  descriptionContainer: {
    alignItems: "center",
    marginBottom: 40,
  },
  descriptionText: {
    fontSize: 18,
    color: "rgba(255, 255, 255, 0.9)",
    textAlign: "center",
    marginBottom: 12,
    lineHeight: 24,
    textShadowColor: "rgba(0, 0, 0, 0.2)",
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
    fontWeight: "500",
  },
  buttonContainer: {
    width: "100%",
    gap: 20,
  },
  primaryButton: {
    backgroundColor: "#FFFFFF",
    paddingVertical: 18,
    paddingHorizontal: 40,
    borderRadius: 16,
    alignItems: "center",
    position: "relative",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  primaryButtonText: {
    color: "#007AFF",
    fontSize: 18,
    fontWeight: "700",
  },
  buttonGlow: {
    position: "absolute",
    top: -2,
    left: -2,
    right: -2,
    bottom: -2,
    borderRadius: 18,
    backgroundColor: "rgba(255, 255, 255, 0.3)",
    zIndex: -1,
  },
  secondaryButton: {
    backgroundColor: "transparent",
    paddingVertical: 18,
    paddingHorizontal: 40,
    borderRadius: 16,
    alignItems: "center",
    borderWidth: 2,
    borderColor: "rgba(255, 255, 255, 0.3)",
  },
  secondaryButtonText: {
    color: "rgba(255, 255, 255, 0.8)",
    fontSize: 18,
    fontWeight: "600",
  },
  bottomWave: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 80,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
  },
})

export default OnboardingScreen
