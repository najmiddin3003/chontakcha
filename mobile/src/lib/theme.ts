import { Platform } from 'react-native'

/** Saytdagi dizayn tizimining (globals.css) aynan o‘zi. */
export const C = {
  g1: '#4dc9e6', g2: '#210cae',
  ink: '#0e1433', ink2: '#3c4560', muted: '#5a6378', ph: '#6b7489',
  line: '#e6ebf2', line2: '#edf1f6', line3: '#dce3ee',
  bg: '#f3f6ff', tint: '#eff4ff', tint2: '#dce7fe',
  mid: '#376aca', link: '#304ec2', deep: '#210cae',
  green: '#15803d', greenDot: '#22c55e', greenTint: '#eafbf0',
  red: '#dc2626', redText: '#b91c1c', redTint: '#fef2f2',
  grey: '#eef1f6', amber: '#f59e0b', amberTint: '#fff7e6', amberText: '#b45309',
  navy: '#10173d', white: '#ffffff',
} as const

export const FONT = { 500: 'Manrope_500Medium', 600: 'Manrope_600SemiBold', 700: 'Manrope_700Bold', 800: 'Manrope_800ExtraBold' } as const
export type Weight = keyof typeof FONT

export const NAV_H = 66
/** Planshetda ham sayt kabi: matnli sahifalar shu kenglikdan oshmaydi. */
export const MAX_W = 760

export const shadow = { boxShadow: '0 2px 8px rgba(14, 20, 51, 0.12)' } as const
export const shadowLg = { boxShadow: '0 10px 40px rgba(14, 20, 51, 0.16)' } as const
export const isWeb = Platform.OS === 'web'
export const isIOS = Platform.OS === 'ios'
