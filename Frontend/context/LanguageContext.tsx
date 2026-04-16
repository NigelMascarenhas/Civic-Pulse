import React, {
  createContext,
  useState,
  useContext,
  useEffect,
  ReactNode,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface Translations {
  [key: string]: {
    [key: string]: string;
  };
}

const translations: Translations = {
  en: {
    // Auth
    login: 'Login',
    signup: 'Sign Up',
    email: 'Email',
    password: 'Password',
    confirmPassword: 'Confirm Password',
    fullName: 'Full Name',
    forgotPassword: 'Forgot Password?',
    dontHaveAccount: "Don't have an account?",
    alreadyHaveAccount: 'Already have an account?',

    // Home
    home: 'Home',
    reportedIssues: 'Reported Issues',
    myReports: 'My Reports',
    community: 'Community',
    rewards: 'Rewards',
    profile: 'Profile',

    // Settings
    settings: 'Settings',
    editProfile: 'Edit Profile',
    changePassword: 'Change Password',
    darkMode: 'Dark Mode',
    language: 'Language',
    logout: 'Logout',

    // Report
    reportIssue: 'Report Issue',
    title: 'Title',
    description: 'Description',
    location: 'Location',
    severity: 'Severity',
    submit: 'Submit',
    snapReport: 'Snap & Report',
    photoEvidence: 'Photo Evidence',
    retakePhoto: 'Retake Photo',
    tapToOpenCamera: 'Tap to open camera',
    capturedAutomatically: 'Captured automatically',
    describeIssue: 'Describe the issue in detail...',
    improveWithAI: 'Improve with AI',
    issueSeverity: 'Issue Severity',
    low: 'Low',
    medium: 'Medium',
    high: 'High',
    critical: 'Critical',

    // Common
    back: 'Back',
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    edit: 'Edit',
    loading: 'Loading...',
    error: 'Error',
    success: 'Success',

    // Report Details
    status: 'Status',
    upvote: 'Upvote',
    comment: 'Comment',
    share: 'Share',

    // Tab Navigation
    feed: 'Feed',

    // Home Screen
    reportedIssuesNearYou: 'Reported Issues Near You',
    viewDetails: 'View Details',
    noReportsFound: 'No reports found',

    // Profile
    myAccount: 'My Account',
    stats: 'Stats',
    reportsSubmitted: 'Reports Submitted',
    votesCast: 'Votes Cast',
    commentsPosted: 'Comments Posted',

    // Rewards
    yourPointsBalance: 'Your Points Balance',
    howToEarnPoints: 'How to Earn Points',
    bonusesAndBadges: 'Bonuses & Badges',
    badgesEarned: 'Badges Earned',
    monthlyLeaderboard: 'Monthly Leaderboard',
    yourPointsProgress: 'Your Points Progress',
    redeemRewards: 'Redeem Rewards',
    points: 'points',
    pts: 'pts',
  },
  hi: {
    // Auth
    login: 'लॉगिन',
    signup: 'साइन अप करें',
    email: 'ईमेल',
    password: 'पासवर्ड',
    confirmPassword: 'पासवर्ड की पुष्टि करें',
    fullName: 'पूरा नाम',
    forgotPassword: 'पासवर्ड भूल गए?',
    dontHaveAccount: 'खाता नहीं है?',
    alreadyHaveAccount: 'पहले से खाता है?',

    // Home
    home: 'होम',
    reportedIssues: 'रिपोर्ट की गई समस्याएं',
    myReports: 'मेरी रिपोर्ट',
    community: 'समुदाय',
    rewards: 'पुरस्कार',
    profile: 'प्रोफ़ाइल',

    // Settings
    settings: 'सेटिंग्स',
    editProfile: 'प्रोफ़ाइल संपादित करें',
    changePassword: 'पासवर्ड बदलें',
    darkMode: 'डार्क मोड',
    language: 'भाषा',
    logout: 'लॉग आउट',

    // Report
    reportIssue: 'समस्या रिपोर्ट करें',
    title: 'शीर्षक',
    description: 'विवरण',
    location: 'स्थान',
    severity: 'गंभीरता',
    submit: 'जमा करें',
    snapReport: 'स्नैप और रिपोर्ट',
    photoEvidence: 'फोटो साक्ष्य',
    retakePhoto: 'फिर से फोटो लें',
    tapToOpenCamera: 'कैमरा खोलने के लिए टैप करें',
    capturedAutomatically: 'स्वचालित रूप से कैप्चर किया गया',
    describeIssue: 'समस्या का विस्तार से वर्णन करें...',
    improveWithAI: 'AI से सुधारें',
    issueSeverity: 'समस्या की गंभीरता',
    low: 'कम',
    medium: 'मध्यम',
    high: 'उच्च',
    critical: 'गंभीर',

    // Common
    back: 'वापस',
    save: 'सहेजें',
    cancel: 'रद्द करें',
    delete: 'हटाएं',
    edit: 'संपादित करें',
    loading: 'लोड हो रहा है...',
    error: 'त्रुटि',
    success: 'सफलता',

    // Report Details
    status: 'स्थिति',
    upvote: 'अपवोट',
    comment: 'टिप्पणी',
    share: 'साझा करें',

    // Tab Navigation
    feed: 'फ़ीड',

    // Home Screen
    reportedIssuesNearYou: 'आपके पास रिपोर्ट की गई समस्याएं',
    viewDetails: 'विवरण देखें',
    noReportsFound: 'कोई रिपोर्ट नहीं मिली',

    // Profile
    myAccount: 'मेरा खाता',
    stats: 'आंकड़े',
    reportsSubmitted: 'सबमिट की गई रिपोर्ट',
    votesCast: 'दिए गए वोट',
    commentsPosted: 'पोस्ट की गई टिप्पणियां',

    // Rewards
    yourPointsBalance: 'आपका अंक शेष',
    howToEarnPoints: 'अंक कैसे कमाएं',
    bonusesAndBadges: 'बोनस और बैज',
    badgesEarned: 'अर्जित बैज',
    monthlyLeaderboard: 'मासिक लीडरबोर्ड',
    yourPointsProgress: 'आपकी अंक प्रगति',
    redeemRewards: 'पुरस्कार रिडीम करें',
    points: 'अंक',
    pts: 'अंक',
  },
  mr: {
    // Auth
    login: 'लॉगिन',
    signup: 'साइन अप करा',
    email: 'ईमेल',
    password: 'पासवर्ड',
    confirmPassword: 'पासवर्ड पुष्टी करा',
    fullName: 'पूर्ण नाव',
    forgotPassword: 'पासवर्ड विसरलात?',
    dontHaveAccount: 'खाते नाही?',
    alreadyHaveAccount: 'आधीच खाते आहे?',

    // Home
    home: 'होम',
    reportedIssues: 'नोंदवलेल्या समस्या',
    myReports: 'माझे अहवाल',
    community: 'समुदाय',
    rewards: 'बक्षिसे',
    profile: 'प्रोफाइल',

    // Settings
    settings: 'सेटिंग्ज',
    editProfile: 'प्रोफाइल संपादित करा',
    changePassword: 'पासवर्ड बदला',
    darkMode: 'डार्क मोड',
    language: 'भाषा',
    logout: 'लॉग आउट',

    // Report
    reportIssue: 'समस्या नोंदवा',
    title: 'शीर्षक',
    description: 'वर्णन',
    location: 'स्थान',
    severity: 'तीव्रता',
    submit: 'सबमिट करा',
    snapReport: 'स्नॅप आणि रिपोर्ट',
    photoEvidence: 'फोटो पुरावा',
    retakePhoto: 'पुन्हा फोटो काढा',
    tapToOpenCamera: 'कॅमेरा उघडण्यासाठी टॅप करा',
    capturedAutomatically: 'आपोआप कॅप्चर केले',
    describeIssue: 'समस्येचे तपशीलवार वर्णन करा...',
    improveWithAI: 'AI सह सुधारा',
    issueSeverity: 'समस्येची तीव्रता',
    low: 'कमी',
    medium: 'मध्यम',
    high: 'जास्त',
    critical: 'गंभीर',

    // Common
    back: 'परत',
    save: 'जतन करा',
    cancel: 'रद्द करा',
    delete: 'हटवा',
    edit: 'संपादित करा',
    loading: 'लोड होत आहे...',
    error: 'त्रुटी',
    success: 'यश',

    // Report Details
    status: 'स्थिती',
    upvote: 'अपवोट',
    comment: 'टिप्पणी',
    share: 'शेअर',

    // Tab Navigation
    feed: 'फीड',

    // Home Screen
    reportedIssuesNearYou: 'तुमच्या जवळच्या नोंदवलेल्या समस्या',
    viewDetails: 'तपशील पहा',
    noReportsFound: 'कोणतेही अहवाल सापडले नाहीत',

    // Profile
    myAccount: 'माझे खाते',
    stats: 'आकडेवारी',
    reportsSubmitted: 'सबमिट केलेले अहवाल',
    votesCast: 'दिलेली मते',
    commentsPosted: 'पोस्ट केलेल्या टिप्पण्या',

    // Rewards
    yourPointsBalance: 'तुमचा गुण शिल्लक',
    howToEarnPoints: 'गुण कसे मिळवावे',
    bonusesAndBadges: 'बोनस आणि बॅज',
    badgesEarned: 'मिळवलेले बॅज',
    monthlyLeaderboard: 'मासिक लीडरबोर्ड',
    yourPointsProgress: 'तुमची गुण प्रगती',
    redeemRewards: 'बक्षिसे रिडीम करा',
    points: 'गुण',
    pts: 'गुण',
  },
};

interface LanguageContextType {
  language: string;
  setLanguage: (lang: string) => Promise<void>;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(
  undefined,
);

export const LanguageProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [language, setLanguageState] = useState('en');

  useEffect(() => {
    loadLanguage();
  }, []);

  const loadLanguage = async () => {
    try {
      const saved = await AsyncStorage.getItem('language');
      if (saved && translations[saved]) {
        setLanguageState(saved);
      }
    } catch (e) {
      console.error('Failed to load language', e);
    }
  };

  const setLanguage = async (lang: string) => {
    setLanguageState(lang);
    try {
      await AsyncStorage.setItem('language', lang);
      // Also update backend
      const userService = require('../services/userService').default;
      await userService.updatePreferences(undefined, lang, undefined);
    } catch (e) {
      console.error('Failed to save language', e);
    }
  };

  const t = (key: string): string => {
    return translations[language]?.[key] || translations['en']?.[key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return context;
};
