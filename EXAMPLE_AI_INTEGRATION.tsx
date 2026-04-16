/**
 * Example: How to Use AI Service in React Native
 * 
 * This file demonstrates various ways to integrate the AI service
 * into your React Native screens.
 */

import React, { useState, useEffect } from 'react';
import { View, Text, Image, Button, Alert, ActivityIndicator } from 'react-native';
import aiService from './services/aiService';

// ============================================
// Example 1: Check AI Health on App Startup
// ============================================

export const AppHealthCheck = () => {
  const [aiStatus, setAiStatus] = useState<string>('checking');

  useEffect(() => {
    checkAIHealth();
  }, []);

  const checkAIHealth = async () => {
    const health = await aiService.checkHealth();
    
    if (health.success) {
      setAiStatus('✅ AI Service Ready');
      console.log('AI Models Loaded:', health.aiService?.models_loaded);
    } else {
      setAiStatus('⚠️ AI Service Unavailable');
      console.log('Running without AI features');
    }
  };

  return (
    <View>
      <Text>{aiStatus}</Text>
    </View>
  );
};

// ============================================
// Example 2: Image Classification in Report Screen
// ============================================

export const ReportScreenWithAI = () => {
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [classification, setClassification] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const handleImageSelect = async (uri: string) => {
    setImageUri(uri);
    
    // Automatically classify image
    setLoading(true);
    const result = await aiService.classifyImage(uri);
    setLoading(false);

    if (result && result.success) {
      setClassification(result);
      
      Alert.alert(
        '🤖 AI Detected',
        `Category: ${result.category}\n` +
        `Confidence: ${(result.categoryConfidence * 100).toFixed(1)}%\n` +
        `Severity: ${result.severity}\n\n` +
        `Suggested: "${result.suggestedTitle}"`,
        [
          { text: 'Use AI Suggestion', onPress: () => useAISuggestion(result) },
          { text: 'Edit Manually', style: 'cancel' },
        ]
      );
    } else {
      console.log('AI classification unavailable, using manual entry');
    }
  };

  const useAISuggestion = (result: any) => {
    // Auto-fill form with AI suggestions
    console.log('Using AI suggestion:', result);
    // formik.setFieldValue('category', result.category);
    // formik.setFieldValue('severity', result.severity);
    // formik.setFieldValue('title', result.suggestedTitle);
    // formik.setFieldValue('description', result.suggestedDescription);
  };

  return (
    <View>
      {imageUri && <Image source={{ uri: imageUri }} style={{ width: 200, height: 200 }} />}
      
      {loading && (
        <View>
          <ActivityIndicator size="large" />
          <Text>🤖 AI is analyzing image...</Text>
        </View>
      )}

      {classification && (
        <View>
          <Text>Category: {classification.category}</Text>
          <Text>Confidence: {(classification.categoryConfidence * 100).toFixed(1)}%</Text>
          <Text>Severity: {classification.severity}</Text>
          <Text>Suggested: {classification.suggestedTitle}</Text>
        </View>
      )}

      <Button title="Select Image" onPress={() => handleImageSelect('file://path/to/image.jpg')} />
    </View>
  );
};

// ============================================
// Example 3: Duplicate Detection Before Submit
// ============================================

export const DuplicateCheckExample = () => {
  const [checkingDuplicate, setCheckingDuplicate] = useState(false);

  const checkForDuplicates = async (
    title: string,
    description: string,
    imageUri: string
  ) => {
    setCheckingDuplicate(true);

    // In real app, fetch existing reports from backend
    const existingReports = await fetchNearbyReports();

    for (const existingReport of existingReports) {
      const duplicateCheck = await aiService.checkDuplicate(
        {
          title,
          description,
          imageUri,
        },
        {
          title: existingReport.title,
          description: existingReport.description,
          imageUri: existingReport.imageUrl,
        }
      );

      if (duplicateCheck && duplicateCheck.isDuplicate) {
        Alert.alert(
          '⚠️ Possible Duplicate',
          `This report seems similar to an existing one!\n\n` +
          `Confidence: ${(duplicateCheck.confidence * 100).toFixed(1)}%\n` +
          `Text Similarity: ${(duplicateCheck.textSimilarity * 100).toFixed(1)}%\n` +
          `Image Similarity: ${(duplicateCheck.imageSimilarity * 100).toFixed(1)}%\n\n` +
          `Existing report: "${existingReport.title}"`,
          [
            { text: 'View Existing', onPress: () => navigateToReport(existingReport.id) },
            { text: 'Submit Anyway', style: 'destructive' },
            { text: 'Cancel', style: 'cancel' },
          ]
        );

        setCheckingDuplicate(false);
        return true; // Duplicate found
      }
    }

    setCheckingDuplicate(false);
    return false; // No duplicates
  };

  const fetchNearbyReports = async () => {
    // Fetch reports from your API
    return [];
  };

  const navigateToReport = (id: string) => {
    console.log('Navigate to:', id);
  };

  return (
    <View>
      {checkingDuplicate && (
        <View>
          <ActivityIndicator />
          <Text>🔍 Checking for duplicates...</Text>
        </View>
      )}
    </View>
  );
};

// ============================================
// Example 4: Get AI Statistics
// ============================================

export const AIStatsScreen = () => {
  const [stats, setStats] = useState<any>(null);
  const [categories, setCategories] = useState<string[]>([]);

  useEffect(() => {
    loadAIInfo();
  }, []);

  const loadAIInfo = async () => {
    // Get statistics
    const aiStats = await aiService.getStats();
    if (aiStats) {
      setStats(aiStats.stats);
    }

    // Get categories
    const cats = await aiService.getCategories();
    setCategories(cats);
  };

  return (
    <View>
      <Text style={{ fontSize: 20, fontWeight: 'bold' }}>🤖 AI Service Info</Text>

      {stats && (
        <View>
          <Text>Service: {stats.service}</Text>
          <Text>Categories: {stats.totalCategories}</Text>
          <Text>Classifier: {stats.modelParameters.classifier}</Text>
          
          <Text style={{ marginTop: 10 }}>Capabilities:</Text>
          <Text>✅ Zero-Shot Learning: {stats.capabilities.zeroShot ? 'Yes' : 'No'}</Text>
          <Text>✅ Multimodal: {stats.capabilities.multimodal ? 'Yes' : 'No'}</Text>
          <Text>✅ No Training Data Needed: {stats.capabilities.noTrainingDataNeeded ? 'Yes' : 'No'}</Text>
        </View>
      )}

      <Text style={{ marginTop: 20 }}>Supported Categories:</Text>
      {categories.map((cat, idx) => (
        <Text key={idx}>• {cat}</Text>
      ))}
    </View>
  );
};

// ============================================
// Example 5: Smart Form Auto-Fill
// ============================================

export const SmartReportForm = () => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    severity: '',
    imageUri: null as string | null,
  });

  const handleImageChange = async (uri: string) => {
    setFormData({ ...formData, imageUri: uri });

    // Check if AI is available
    const isAvailable = await aiService.isAvailable();
    
    if (!isAvailable) {
      Alert.alert('ℹ️', 'AI service is unavailable. Please fill form manually.');
      return;
    }

    // Classify image
    const classification = await aiService.classifyImage(uri);

    if (classification) {
      // Auto-fill form with AI suggestions
      setFormData({
        ...formData,
        imageUri: uri,
        category: classification.category,
        severity: classification.severity,
        title: classification.suggestedTitle,
        description: classification.suggestedDescription,
      });

      Alert.alert(
        '✨ Form Auto-Filled',
        `AI has filled the form based on image analysis.\n` +
        `Feel free to edit any fields!`,
        [{ text: 'OK' }]
      );
    }
  };

  return (
    <View>
      <Text>Title: {formData.title}</Text>
      <Text>Description: {formData.description}</Text>
      <Text>Category: {formData.category}</Text>
      <Text>Severity: {formData.severity}</Text>
    </View>
  );
};

// ============================================
// Example 6: Conditional AI Features
// ============================================

export const ConditionalAIFeatures = () => {
  const [aiEnabled, setAiEnabled] = useState(false);

  useEffect(() => {
    // Check on mount
    checkAI();
  }, []);

  const checkAI = async () => {
    const available = await aiService.isAvailable();
    setAiEnabled(available);
  };

  return (
    <View>
      {aiEnabled ? (
        <View>
          <Text>🤖 AI Features Enabled</Text>
          <Button title="Auto-Classify Image" onPress={() => {/* ... */}} />
          <Button title="Check Duplicates" onPress={() => {/* ... */}} />
          <Button title="Get Smart Suggestions" onPress={() => {/* ... */}} />
        </View>
      ) : (
        <View>
          <Text>📝 Manual Entry Mode</Text>
          <Text>AI features are unavailable. Please fill form manually.</Text>
        </View>
      )}
    </View>
  );
};

// ============================================
// Example 7: Real-World Integration in ReportIssueScreen
// ============================================

/*
// In your actual ReportIssueScreen.tsx:

import aiService from '../services/aiService';

const ReportIssueScreen = () => {
  // ... existing code ...

  const handleImagePick = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 1,
    });

    if (!result.canceled) {
      const uri = result.assets[0].uri;
      setImage(uri);

      // 🤖 NEW: AI Classification
      setLoading(true);
      const classification = await aiService.classifyImage(uri);
      setLoading(false);

      if (classification) {
        // Auto-fill form
        formik.setFieldValue('category', classification.category);
        formik.setFieldValue('severity', classification.severity);
        formik.setFieldValue('title', classification.suggestedTitle);
        formik.setFieldValue('description', classification.suggestedDescription);

        // Show notification
        Alert.alert(
          '🤖 AI Analysis Complete',
          `Detected: ${classification.category}\n` +
          `Confidence: ${(classification.categoryConfidence * 100).toFixed(0)}%`,
          [{ text: 'OK' }]
        );
      }
    }
  };

  // ... rest of component ...
};
*/

export default {
  AppHealthCheck,
  ReportScreenWithAI,
  DuplicateCheckExample,
  AIStatsScreen,
  SmartReportForm,
  ConditionalAIFeatures,
};


