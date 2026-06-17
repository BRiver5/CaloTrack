/**
 * Design tokens for CaloTrack.
 * Clean white background, soft light-green accent, rounded cards, soft shadows.
 */
export const colors = {
  background: "#FFFFFF",
  surface: "#FFFFFF",
  surfaceAlt: "#F4F6F2",
  card: "#FFFFFF",

  // Soft green accent family.
  primary: "#8BC34A",
  primaryLight: "#A4D65E",
  primaryDark: "#6FA836",
  primarySoft: "#E8F5DC",

  text: "#1A1A1A",
  textSecondary: "#6B7280",
  textTertiary: "#9CA3AF",

  border: "#ECECEC",
  track: "#EEF0EC",

  // Macro colors (pink = carbs, yellow = fat, blue = protein).
  carbs: "#F7A8C4",
  fat: "#F6CE5A",
  protein: "#7EC4F2",

  water: "#5BB8F5",
  heart: "#F26D6D",
  danger: "#E5484D",
  white: "#FFFFFF",
};

export const radius = {
  sm: 12,
  md: 16,
  lg: 20,
  xl: 28,
  pill: 999,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const shadow = {
  card: {
    shadowColor: "#1A1A1A",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 3,
  },
  floating: {
    shadowColor: "#1A1A1A",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 8,
  },
};

export const font = {
  // System rounded sans-serif fallbacks (Inter / SF Pro style).
  regular: "System",
  sizes: {
    caption: 12,
    body: 14,
    subtitle: 16,
    title: 20,
    heading: 28,
    display: 40,
  },
};
