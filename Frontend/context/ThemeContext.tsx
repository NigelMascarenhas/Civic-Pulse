import React, {
  createContext,
  useState,
  useContext,
  useEffect,
  ReactNode,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface ThemeColors {
  background: string;
  text: string;
  primary: string;
  secondary: string;
  border: string;
  card: string;
  placeholder: string;
  success: string;
  error: string;
  tabBar: string;
  inputBg: string;
}

interface ThemeContextType {
  isDark: boolean;
  toggleTheme: () => void;
  colors: ThemeColors;
}

/** Civic civic-tech palette: cool neutrals + deep teal accent */
const lightColors: ThemeColors = {
  background: '#F0F4F3',
  text: '#0F1C1E',
  primary: '#0F766E',
  secondary: '#5F7377',
  border: '#C5D5D3',
  card: '#FFFFFF',
  placeholder: '#7A8B8E',
  success: '#15803D',
  error: '#B91C1C',
  tabBar: '#FFFFFF',
  inputBg: '#FFFFFF',
};

const darkColors: ThemeColors = {
  background: '#0C1214',
  text: '#E8F1F0',
  primary: '#2DD4BF',
  secondary: '#8BA3A6',
  border: '#2A383A',
  card: '#141D1F',
  placeholder: '#6B7F82',
  success: '#4ADE80',
  error: '#F87171',
  tabBar: '#141D1F',
  inputBg: '#141D1F',
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    loadTheme();
  }, []);

  const loadTheme = async () => {
    try {
      const saved = await AsyncStorage.getItem('darkMode');
      if (saved !== null) {
        setIsDark(saved === 'true');
      }
    } catch (e) {
      console.error('Failed to load theme', e);
    }
  };

  const toggleTheme = async () => {
    const newValue = !isDark;
    setIsDark(newValue);
    try {
      await AsyncStorage.setItem('darkMode', String(newValue));
      // Also update backend
      const userService = require('../services/userService').default;
      await userService.updatePreferences(newValue, undefined, undefined);
    } catch (e) {
      console.error('Failed to save theme', e);
    }
  };

  const colors = isDark ? darkColors : lightColors;

  return (
    <ThemeContext.Provider value={{ isDark, toggleTheme, colors }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
};
