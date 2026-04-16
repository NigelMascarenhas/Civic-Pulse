'use client';

import type React from 'react';
import { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  Image,
  PermissionsAndroid,
  Platform,
  Animated,
} from 'react-native';
import Geolocation from '@react-native-community/geolocation';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  launchCamera,
  ImagePickerResponse,
  CameraOptions,
} from 'react-native-image-picker';
import ConsistentHeader from '../components/ConsistentHeader';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import mapService from '../services/mapService';
import aiService from '../services/aiService';
import { resolveServerAssetUrl } from '../services/config';
import { radii, shadow } from '../theme/designTokens';

interface ReportIssueScreenProps {
  navigation?: any;
}

const ReportIssueScreen: React.FC<ReportIssueScreenProps> = ({
  navigation,
}) => {
  const { colors } = useTheme();
  const { t } = useLanguage();
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [coordinates, setCoordinates] = useState({ lat: 0, lng: 0 });
  const [severity, setSeverity] = useState<
    'Low' | 'Medium' | 'High' | 'Critical'
  >('Low');
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [aiClassification, setAiClassification] = useState<any>(null);
  const [authenticityResult, setAuthenticityResult] = useState<any>(null);
  const [classifying, setClassifying] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Infrastructure');
  const [categories, setCategories] = useState<string[]>([
    'Infrastructure',
    'Streetlight',
    'Garbage',
    'Drainage',
    'Electricity',
    'Water',
    'Parks',
    'Trees',
    'Buildings',
    'Traffic',
  ]);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    // Request camera permissions and launch camera immediately
    if (Platform.OS === 'android') {
      requestCameraPermission();
    } else {
      // On iOS, launch camera directly
      launchCameraFullScreen();
    }

    // Fetch real GPS location
    fetchRealLocation();

    // Load AI categories
    loadAICategories();
  }, []);

  const fetchRealLocation = async () => {
    // Request location permission on Android
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: 'Location Permission',
            message:
              'CivicPulse needs access to your location to tag reports with accurate coordinates.',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          },
        );

        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          console.log('Location permission denied');
          setLocation('Location not available');
          return;
        }
      } catch (err) {
        console.warn('Location permission error:', err);
        setLocation('Location not available');
        return;
      }
    }

    // Get current position using Geolocation API
    Geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        console.log('✅ Real GPS Location captured:', { latitude, longitude });
        setCoordinates({ lat: latitude, lng: longitude });

        // Perform reverse geocoding to get address
        try {
          const address = await reverseGeocode(latitude, longitude);
          setLocation(address);
          console.log('📍 Address:', address);
        } catch (error) {
          console.error('Reverse geocoding failed:', error);
          setLocation(t('capturedAutomatically'));
        }
      },
      (error) => {
        console.error('Geolocation error:', error);
        setLocation('Location not available');
        Alert.alert(
          'Location Error',
          'Unable to fetch your location. Please ensure location services are enabled.',
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 10000,
      },
    );
  };

  const reverseGeocode = async (latitude: number, longitude: number): Promise<string> => {
    try {
      // Using OpenStreetMap Nominatim API (free, no API key needed)
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`,
        {
          headers: {
            'User-Agent': 'CivicPulse/1.0',
          },
        }
      );

      if (!response.ok) {
        throw new Error('Geocoding failed');
      }

      const data = await response.json();

      // Extract meaningful address components
      const address = data.address || {};
      const parts: string[] = [];

      // Add road/street
      if (address.road) parts.push(address.road);

      // Add suburb/neighbourhood/area
      if (address.suburb) parts.push(address.suburb);
      else if (address.neighbourhood) parts.push(address.neighbourhood);
      else if (address.hamlet) parts.push(address.hamlet);

      // Add city/town/village
      if (address.city) parts.push(address.city);
      else if (address.town) parts.push(address.town);
      else if (address.village) parts.push(address.village);

      // Add state
      if (address.state) parts.push(address.state);

      // Return formatted address
      const formattedAddress = parts.length > 0
        ? parts.join(', ')
        : data.display_name || t('capturedAutomatically');

      return formattedAddress;
    } catch (error) {
      console.error('Reverse geocoding error:', error);
      throw error;
    }
  };

  const loadAICategories = async () => {
    setLoadingCategories(true);
    try {
      const aiService = require('../services/aiService').default;
      const aiCategories = await aiService.getCategories();

      if (aiCategories && aiCategories.length > 0) {
        setCategories(aiCategories);
        console.log('✅ Loaded AI categories:', aiCategories);
      }
    } catch (error) {
      console.error('Failed to load AI categories:', error);
      // Keep default categories
    } finally {
      setLoadingCategories(false);
    }
  };

  // Animate form appearance when ready
  useEffect(() => {
    if (isCameraReady && !isInitializing) {
      setShowForm(true);
      // Smooth fade in and scale up animation
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 50,
          friction: 8,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isCameraReady, isInitializing, fadeAnim, scaleAnim]);

  const requestCameraPermission = async () => {
    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.CAMERA,
        {
          title: 'Camera Permission',
          message:
            'CivicPulse needs access to your camera to take photos of issues.',
          buttonNeutral: 'Ask Me Later',
          buttonNegative: 'Cancel',
          buttonPositive: 'OK',
        },
      );
      if (granted === PermissionsAndroid.RESULTS.GRANTED) {
        console.log('Camera permission granted');
        launchCameraFullScreen();
      } else {
        console.log('Camera permission denied');
        Alert.alert(
          'Permission Required',
          'Camera access is needed to report issues. Please grant camera permission in settings.',
        );
        // If permission denied, show form interface
        setIsCameraReady(true);
        setIsInitializing(false);
      }
    } catch (err) {
      console.warn(err);
      // If error occurs, show form interface
      setIsCameraReady(true);
      setIsInitializing(false);
    }
  };

  const launchCameraFullScreen = () => {
    const options: CameraOptions = {
      mediaType: 'photo',
      quality: 0.8,
      saveToPhotos: false,
      includeBase64: false,
      presentationStyle: 'fullScreen',
      cameraType: 'back',
    };

    launchCamera(options, (response: ImagePickerResponse) => {
      if (response.didCancel) {
        console.log('User cancelled camera');
        // If user cancels camera, show the form interface
        setIsCameraReady(true);
        setIsInitializing(false);
      } else if (response.errorCode) {
        Alert.alert('Error', 'Failed to open camera');
        console.log('Camera error:', response.errorMessage);
        // If camera fails, show the form interface
        setIsCameraReady(true);
        setIsInitializing(false);
      } else if (response.assets && response.assets[0]) {
        const imageUri = response.assets[0].uri;
        if (imageUri) {
          setCapturedImage(imageUri);
          setIsCameraReady(true);
          setIsInitializing(false);
          // Don't show alert here to avoid interrupting the flow

          // 🤖 Run AI classification automatically
          runAIClassification(imageUri);
        }
      } else {
        // Fallback: if no image but no error, show form
        setIsCameraReady(true);
        setIsInitializing(false);
      }
    });
  };

  const handleRetakePhoto = () => {
    setCapturedImage(null);
    setAiClassification(null);
    setTitle('');
    setDescription('');
    setCategory('Infrastructure');
    setSeverity('Low');
    // Don't reset isCameraReady here, just launch camera again
    launchCameraFullScreen();
  };

  const runAIClassification = async (imageUri: string) => {
    setClassifying(true);
    try {
      // Import the new AI service
      const aiService = require('../services/aiService').default;

      console.log('🤖 Running AI classification...');

      // Use the new aiService (connects directly to ML service via backend)
      const classification = await aiService.classifyImage(imageUri);

      if (classification && classification.success) {
        setAiClassification(classification);

        // Auto-fill form fields with AI suggestions
        setTitle(classification.suggestedTitle || '');
        setDescription(classification.suggestedDescription || '');
        setCategory(classification.category || 'Infrastructure');
        setSeverity(classification.severity || 'Medium');

        console.log('✅ AI Classification complete:', {
          category: classification.category,
          subcategory: classification.subcategory,
          confidence: `${(classification.categoryConfidence * 100).toFixed(
            1,
          )}%`,
          severity: classification.severity,
          model: classification.aiModel,
        });

        Alert.alert(
          '🤖 AI Analysis Complete',
          `Detected: ${classification.category}\n` +
          `Type: ${classification.subcategory}\n` +
          `Confidence: ${(classification.categoryConfidence * 100).toFixed(
            0,
          )}%\n` +
          `Severity: ${classification.severity}\n\n` +
          `Form fields have been auto-filled. Please review and edit if needed.`,
          [
            {
              text: 'Edit Manually',
              style: 'cancel',
              onPress: () => console.log('User chose to edit manually'),
            },
            {
              text: 'Use AI Suggestion',
              onPress: () => console.log('User accepted AI suggestion'),
            },
          ],
        );
      } else {
        console.log('⚠️  AI classification unavailable, using manual entry');
      }

      // 🔍 Check image authenticity (AI-generated detection)
      console.log('🔍 Checking image authenticity...');
      const authenticity = await aiService.checkAuthenticity(imageUri);

      if (authenticity && authenticity.success) {
        setAuthenticityResult(authenticity);

        console.log('✅ Authenticity check complete:', {
          is_authentic: authenticity.is_authentic,
          confidence: `${(authenticity.confidence * 100).toFixed(1)}%`,
        });

        // Show warning if suspicious (confidence > 60%)
        if (!authenticity.is_authentic && authenticity.confidence > 0.6) {
          Alert.alert(
            '⚠️ Suspicious Image Detected',
            `This image may be AI-generated or manipulated.\\n\\n` +
            `Confidence: ${(authenticity.confidence * 100).toFixed(0)}%\\n` +
            `Fake Probability: ${(authenticity.fake_probability * 100).toFixed(0)}%\\n` +
            `Flags: ${authenticity.flags.join(', ')}\\n\\n` +
            `You can still submit, but it will be flagged for review.`,
            [
              {
                text: 'Cancel Report',
                style: 'destructive',
                onPress: () => handleRetakePhoto(),
              },
              {
                text: 'Continue Anyway',
                style: 'default',
              },
            ],
          );
        }
      }
    } catch (error: any) {
      console.error('AI classification error:', error);
      // Don't show error to user, just continue without AI
      console.log('⚠️  AI classification failed, continuing without auto-fill');
    } finally {
      setClassifying(false);
    }
  };

  const handleAIRewrite = async () => {
    if (!description.trim()) {
      Alert.alert('Error', 'Please enter a description first');
      return;
    }

    if (!capturedImage) {
      Alert.alert(
        'Error',
        'Please capture an image first for vision-based enhancement',
      );
      return;
    }

    // Show loading
    setClassifying(true);

    try {
      const aiService = require('../services/aiService').default;

      console.log(
        '👁️ LLaVA AI is analyzing the image to enhance description...',
      );

      const result = await aiService.enhanceWithVision(
        capturedImage,
        description,
        category,
      );

      if (result && result.success) {
        setDescription(result.enhanced);

        Alert.alert(
          '👁️ Pure AI Enhancement Complete',
          `🤖 What AI Sees:\n"${result.vision_sees}"\n\n` +
          `✨ Enhancement Method:\n${result.method}\n\n` +
          `Model: ${result.model}\n` +
          `100% AI Generated: ${result.ai_powered ? 'Yes' : 'No'}`,
          [
            {
              text: 'See Comparison',
              style: 'cancel',
              onPress: () => {
                Alert.alert(
                  'Original vs Enhanced',
                  `📝 Original:\n"${result.original}"\n\n` +
                  `✨ AI Enhanced:\n"${result.enhanced}"`,
                  [
                    {
                      text: 'Keep Original',
                      onPress: () => setDescription(result.original),
                    },
                    { text: 'Keep Enhanced' },
                  ],
                );
              },
            },
            {
              text: 'Keep Enhancement',
              onPress: () =>
                console.log('User kept vision-enhanced description'),
            },
          ],
        );
      } else {
        Alert.alert(
          'Enhancement Unavailable',
          'Vision AI enhancement is currently unavailable. Please try again later or continue with your description.',
        );
      }
    } catch (error) {
      console.error('Vision enhancement error:', error);
      Alert.alert(
        'Enhancement Failed',
        'Failed to enhance description with vision AI. Your original description has been kept.',
      );
    } finally {
      setClassifying(false);
    }
  };

  const submitReportToApi = async (opts?: {
    allowDuplicateOverride?: boolean;
  }) => {
    const reportService = require('../services/reportService').default;
    const authService = require('../services/authService').default;

    const user = await authService.getStoredUser();
    if (!user) {
      Alert.alert('Error', 'Please login to submit a report');
      return;
    }

    const formData = new FormData();
    formData.append('image', {
      uri: capturedImage!,
      type: 'image/jpeg',
      name: 'report.jpg',
    } as any);
    formData.append('title', title || description.substring(0, 100));
    formData.append('description', description);
    formData.append('location', location || 'Captured automatically');
    formData.append(
      'coordinates',
      JSON.stringify({ lat: coordinates.lat, lng: coordinates.lng }),
    );
    formData.append('severity', severity);
    formData.append('category', category);
    if (opts?.allowDuplicateOverride) {
      formData.append('allowDuplicateOverride', 'true');
    }

    try {
      const result = await reportService.createReport(formData);

      if (result.success) {
        Alert.alert('Success!', 'Your report has been submitted successfully', [
          { text: 'OK', onPress: () => navigation?.navigate('Home') },
        ]);
      }
    } catch (error: any) {
      const data = error.response?.data;
      if (
        error.response?.status === 409 &&
        data?.code === 'POSSIBLE_DUPLICATE'
      ) {
        Alert.alert(
          'Possible duplicate',
          `The server detected a similar report nearby (${((data.confidence ?? 0) * 100).toFixed(0)}% match).`,
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'View report',
              onPress: () =>
                navigation?.navigate('ReportDetails', {
                  reportId: data.duplicateReportId,
                }),
            },
            {
              text: 'Submit anyway',
              style: 'destructive',
              onPress: async () => {
                try {
                  setSubmitting(true);
                  await submitReportToApi({ allowDuplicateOverride: true });
                } catch (e: any) {
                  const errorMessage =
                    e.response?.data?.message ||
                    e.message ||
                    'Failed to submit report';
                  Alert.alert('Submission Failed', errorMessage);
                } finally {
                  setSubmitting(false);
                }
              },
            },
          ],
        );
        return;
      }
      throw error;
    }
  };

  const findNearbyDuplicate = async (): Promise<{
    reportId: string;
    reportTitle: string;
    confidence: number;
  } | null> => {
    const hasCoords =
      Math.abs(coordinates.lat) > 0.0001 ||
      Math.abs(coordinates.lng) > 0.0001;
    if (!hasCoords) {
      return null;
    }

    const nearbyRadiusM = 400;
    const maxCompare = 5;
    const reports = await mapService.getNearbyReports(
      coordinates.lat,
      coordinates.lng,
      nearbyRadiusM,
    );
    if (!reports?.length) {
      return null;
    }

    const draftTitle = title || description.substring(0, 100);
    for (const r of reports.slice(0, maxCompare)) {
      if (!r.imageUrl) {
        continue;
      }
      const existingUri = resolveServerAssetUrl(r.imageUrl);
      if (!existingUri) {
        continue;
      }

      const dup = await aiService.checkDuplicate(
        {
          title: draftTitle,
          description,
          imageUri: capturedImage!,
        },
        {
          title: r.title || '',
          description: r.description || '',
          imageUri: existingUri,
        },
      );

      const threshold = dup?.threshold ?? 0.75;
      if (dup?.isDuplicate && (dup.confidence ?? 0) >= threshold) {
        return {
          reportId: r._id,
          reportTitle: r.title || 'Existing report',
          confidence: dup.confidence,
        };
      }
    }
    return null;
  };

  const handleSubmit = async () => {
    if (!capturedImage || !description.trim()) {
      Alert.alert('Error', 'Please capture an image and add a description');
      return;
    }

    if (submitting) {
      return;
    }

    setSubmitting(true);
    try {
      const authService = require('../services/authService').default;
      const user = await authService.getStoredUser();
      if (!user) {
        Alert.alert('Error', 'Please login to submit a report');
        return;
      }

      let duplicate: Awaited<ReturnType<typeof findNearbyDuplicate>> = null;
      try {
        duplicate = await findNearbyDuplicate();
      } catch (e) {
        console.warn('Duplicate check skipped:', e);
      }

      if (duplicate) {
        setSubmitting(false);
        Alert.alert(
          'Possible duplicate',
          `This looks similar to an existing report nearby (${(duplicate.confidence * 100).toFixed(0)}% match).\n\n"${duplicate.reportTitle}"`,
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'View report',
              onPress: () =>
                navigation?.navigate('ReportDetails', {
                  reportId: duplicate!.reportId,
                }),
            },
            {
              text: 'Submit anyway',
              style: 'destructive',
              onPress: async () => {
                setSubmitting(true);
                try {
                  await submitReportToApi({ allowDuplicateOverride: true });
                } catch (error: any) {
                  const errorMessage =
                    error.response?.data?.message ||
                    error.message ||
                    'Failed to submit report';
                  Alert.alert('Submission Failed', errorMessage);
                } finally {
                  setSubmitting(false);
                }
              },
            },
          ],
        );
        return;
      }

      await submitReportToApi();
    } catch (error: any) {
      console.error('Report submission error:', error);
      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        'Failed to submit report';
      Alert.alert('Submission Failed', errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  const renderCategorySelector = () => {
    return (
      <View style={styles.categoryContainer}>
        <View style={styles.categoryHeader}>
          <Text style={[styles.categoryLabel, { color: colors.text }]}>
            📁 Category
          </Text>
          {loadingCategories && (
            <Text
              style={[styles.categoryLoadingText, { color: colors.secondary }]}
            >
              Loading AI categories...
            </Text>
          )}
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.categoryScroll}
        >
          {categories.map(cat => (
            <TouchableOpacity
              key={cat}
              style={[
                styles.categoryChip,
                {
                  backgroundColor:
                    category === cat ? colors.primary : colors.inputBg,
                  borderColor:
                    category === cat ? colors.primary : colors.border,
                },
              ]}
              onPress={() => setCategory(cat)}
            >
              <Text
                style={[
                  styles.categoryChipText,
                  {
                    color: category === cat ? '#FFFFFF' : colors.text,
                    fontWeight: category === cat ? '600' : '400',
                  },
                ]}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    );
  };

  const renderSeveritySelector = () => {
    const severityLevels: Array<{
      level: 'Low' | 'Medium' | 'High' | 'Critical';
      color: string;
      label: string;
    }> = [
        { level: 'Low', color: '#34C759', label: t('low') },
        { level: 'Medium', color: '#FFCC00', label: t('medium') },
        { level: 'High', color: '#FF9500', label: t('high') },
        { level: 'Critical', color: '#FF3B30', label: t('critical') },
      ];

    return (
      <View style={styles.severityContainer}>
        <Text style={[styles.severityLabel, { color: colors.text }]}>
          {t('issueSeverity')}
        </Text>
        <View style={styles.severitySelector}>
          {severityLevels.map(item => (
            <TouchableOpacity
              key={item.level}
              style={[
                styles.severityChip,
                {
                  backgroundColor:
                    severity === item.level ? item.color : colors.card,
                },
                { borderColor: item.color },
              ]}
              onPress={() => setSeverity(item.level)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.severityText,
                  { color: severity === item.level ? '#FFFFFF' : item.color },
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  };

  // Show loading state while camera is launching
  if (isInitializing) {
    return (
      <View style={styles.cameraLoadingContainer}>
        <Text style={styles.cameraLoadingText}>Opening camera...</Text>
        <Text style={styles.cameraLoadingSubtext}>
          Please wait while we launch your camera
        </Text>
      </View>
    );
  }

  // Show form with smooth animation
  if (showForm) {
    return (
      <SafeAreaView
        edges={['bottom', 'left', 'right']}
        style={[styles.container, { backgroundColor: colors.background }]}
      >
        <ConsistentHeader
          title={t('snapReport')}
          subtitle="Photo, location, and details"
          variant="primary"
        />

        <Animated.View
          style={{
            flex: 1,
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
          }}
        >
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={[styles.card, { backgroundColor: colors.card }]}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                {t('photoEvidence')}
              </Text>
              {capturedImage ? (
                <View style={styles.imageContainer}>
                  <Image
                    source={{ uri: capturedImage }}
                    style={styles.capturedImage}
                  />
                  <TouchableOpacity
                    style={[
                      styles.retakeButton,
                      { backgroundColor: colors.primary },
                    ]}
                    onPress={handleRetakePhoto}
                  >
                    <Text style={styles.retakeButtonText}>
                      📷 {t('retakePhoto')}
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity
                  style={[
                    styles.cameraPlaceholder,
                    {
                      backgroundColor: colors.inputBg,
                      borderColor: colors.border,
                    },
                  ]}
                  onPress={launchCameraFullScreen}
                >
                  <Text style={styles.cameraIcon}>📷</Text>
                  <Text
                    style={[styles.cameraText, { color: colors.secondary }]}
                  >
                    {t('tapToOpenCamera')}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            <View style={[styles.card, { backgroundColor: colors.card }]}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                {t('location')}
              </Text>
              <View
                style={[
                  styles.locationInfo,
                  { backgroundColor: colors.inputBg },
                ]}
              >
                <Text style={styles.locationStatus}>{location}</Text>
                {coordinates.lat !== 0 && (
                  <Text
                    style={[
                      styles.coordinatesText,
                      { color: colors.secondary },
                    ]}
                  >
                    Lat: {coordinates.lat.toFixed(4)}, Lng:{' '}
                    {coordinates.lng.toFixed(4)}
                  </Text>
                )}
              </View>
            </View>

            {/* AI Classification Display */}
            {classifying && (
              <View
                style={[
                  styles.card,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.primary,
                    borderWidth: 1,
                  },
                ]}
              >
                <Text style={[styles.aiLoadingText, { color: colors.primary }]}>
                  🤖 AI Analyzing Image...
                </Text>
              </View>
            )}

            {aiClassification && aiClassification.success && (
              <View
                style={[
                  styles.card,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.primary,
                    borderWidth: 2,
                  },
                ]}
              >
                <View style={styles.aiHeader}>
                  <Text style={[styles.cardTitle, { color: colors.primary }]}>
                    🤖 AI Analysis Complete
                  </Text>
                </View>
                <View style={styles.aiResults}>
                  <View style={styles.aiResultRow}>
                    <Text style={[styles.aiLabel, { color: colors.text }]}>
                      Category:
                    </Text>
                    <Text style={[styles.aiValue, { color: colors.primary }]}>
                      {aiClassification.category} (
                      {(aiClassification.categoryConfidence * 100).toFixed(0)}%)
                    </Text>
                  </View>
                  <View style={styles.aiResultRow}>
                    <Text style={[styles.aiLabel, { color: colors.text }]}>
                      Severity:
                    </Text>
                    <Text style={[styles.aiValue, { color: colors.primary }]}>
                      {aiClassification.severity} (
                      {(aiClassification.severityConfidence * 100).toFixed(0)}%)
                    </Text>
                  </View>
                  <Text style={[styles.aiNote, { color: colors.secondary }]}>
                    ✨ Form auto-filled. Review and edit if needed.
                  </Text>
                </View>
              </View>
            )}

            {/* Title Input */}
            <View style={[styles.card, { backgroundColor: colors.card }]}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                {t('title')}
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
                placeholder="Brief title for the issue"
                placeholderTextColor={colors.placeholder}
                value={title}
                onChangeText={setTitle}
                maxLength={100}
              />
            </View>

            <View style={[styles.card, { backgroundColor: colors.card }]}>
              <View style={styles.descriptionHeader}>
                <Text style={[styles.cardTitle, { color: colors.text }]}>
                  {t('description')}
                </Text>
                <TouchableOpacity
                  style={[styles.aiButton, { backgroundColor: colors.primary }]}
                  onPress={handleAIRewrite}
                >
                  <Text style={styles.aiButtonText}>
                    ✨ {t('improveWithAI')}
                  </Text>
                </TouchableOpacity>
              </View>
              <TextInput
                style={[
                  styles.descriptionInput,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
                placeholder={t('describeIssue')}
                placeholderTextColor={colors.placeholder}
                value={description}
                onChangeText={setDescription}
                multiline={true}
                textAlignVertical="top"
              />
            </View>

            {/* Category Selector */}
            <View style={[styles.card, { backgroundColor: colors.card }]}>
              {renderCategorySelector()}
            </View>

            {/* Severity Selector */}
            <View style={[styles.card, { backgroundColor: colors.card }]}>
              {renderSeveritySelector()}
            </View>

            <TouchableOpacity
              style={[
                styles.submitButton,
                {
                  backgroundColor: colors.primary,
                  shadowColor: colors.primary,
                },
                shadow.button,
                submitting && styles.submitButtonDisabled,
              ]}
              onPress={handleSubmit}
              activeOpacity={0.8}
              disabled={submitting}
            >
              <Text style={styles.submitButtonText}>
                {submitting ? 'Please wait…' : t('reportIssue')}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </Animated.View>
      </SafeAreaView>
    );
  }

  // Fallback: should not reach here
  return null;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  cameraLoadingContainer: {
    flex: 1,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cameraLoadingText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  cameraLoadingSubtext: {
    fontSize: 16,
    color: '#CCCCCC',
    textAlign: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  header: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000000',
  },
  card: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginBottom: 16,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000000',
    marginBottom: 12,
  },
  imageContainer: {
    alignItems: 'center',
  },
  capturedImage: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginBottom: 12,
  },
  retakeButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: radii.md,
  },
  retakeButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  cameraPlaceholder: {
    height: 200,
    backgroundColor: '#F2F2F7',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E5E5EA',
    borderStyle: 'dashed',
  },
  cameraIcon: {
    fontSize: 48,
    marginBottom: 8,
  },
  cameraText: {
    fontSize: 16,
    color: '#8E8E93',
  },
  locationInfo: {
    backgroundColor: '#F2F2F7',
    padding: 12,
    borderRadius: 8,
  },
  locationStatus: {
    fontSize: 16,
    color: '#34C759',
    fontWeight: '500',
    marginBottom: 4,
  },
  coordinatesText: {
    fontSize: 14,
    color: '#8E8E93',
  },
  descriptionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  aiButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.sm,
  },
  aiButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '500',
  },
  descriptionInput: {
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderRadius: 8,
    padding: 12,
    height: 100,
    fontSize: 16,
    color: '#000000',
    textAlignVertical: 'top',
  },
  categoryContainer: {
    marginTop: -4,
  },
  categoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  categoryLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000000',
  },
  categoryLoadingText: {
    fontSize: 12,
    color: '#8E8E93',
    fontStyle: 'italic',
  },
  categoryScroll: {
    flexDirection: 'row',
  },
  categoryChip: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1.5,
    marginRight: 8,
    minWidth: 80,
    alignItems: 'center',
  },
  categoryChipText: {
    fontSize: 14,
    fontWeight: '500',
  },
  severityContainer: {
    marginTop: -4,
  },
  severityLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000000',
    marginBottom: 12,
  },
  severitySelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  severityChip: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 8,
    borderWidth: 2,
    marginHorizontal: 2,
    alignItems: 'center',
  },
  severityText: {
    fontSize: 12,
    fontWeight: '600',
  },
  submitButton: {
    marginHorizontal: 20,
    paddingVertical: 16,
    borderRadius: radii.lg,
    marginTop: 8,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  // AI Classification styles
  aiLoadingText: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  aiHeader: {
    marginBottom: 12,
  },
  aiResults: {
    gap: 8,
  },
  aiResultRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  aiLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#000',
  },
  aiValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  aiNote: {
    fontSize: 12,
    fontStyle: 'italic',
    color: '#666',
    marginTop: 8,
    textAlign: 'center',
  },
  titleInput: {
    borderWidth: 1,
    borderColor: '#E5E5E5',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#F8F9FA',
    color: '#000',
  },
});

export default ReportIssueScreen;
