export interface WordPair {
  id: string;
  word: string;
  translation: string;
  active: boolean;
  category?: string; // category name (e.g., 'روزمره', 'افعال', etc.)
}

export type CylinderTheme = 'classic' | 'neon' | 'sunset' | 'gold' | 'ocean' | 'custom';

export interface AppSettings {
  displaySpeedMs: number; // Interval for auto-play or transition speed
  spinDurationMs: number; // Total duration of casino-style spin
  fontSize: number;       // In pixels
  fontFamily: string;     // Font family name
  soundEnabled: boolean;
  cylinderTheme: CylinderTheme;
  customColor1: string;   // For Cylinder 1 (e.g. hex or tailwind-like)
  customColor2: string;   // For Cylinder 2
  autoPlay: boolean;      // Continuous auto-running mode
  autoPronounce?: boolean; // Automatically speak word on change
  autoPronounceDe?: boolean; // Auto pronounce German
  autoPronounceFa?: boolean; // Auto pronounce Persian
}

export interface SpinResult {
  wordPair: WordPair;
  timestamp: number;
}
