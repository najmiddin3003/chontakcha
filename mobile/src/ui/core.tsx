import { Image, type ImageProps } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { router, type Href } from 'expo-router'
import { memo, useMemo, type ReactNode } from 'react'
import { ActivityIndicator, Animated, Pressable, StyleSheet, Text, View, type PressableProps, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native'
import { SvgXml } from 'react-native-svg'
import { ICONS, type IconName } from '@shared/icons'
import { initials, money, ratingText } from '@shared/format'
import { src as abs } from '@/lib/api'
import { C, FONT, type Weight } from '@/lib/theme'
import { isCalm, useAnim } from './motion'

export type { IconName }
export type Tone = '' | 'tint' | 'green' | 'red' | 'amber'

export function Icon({ name, size = 20, color = C.ink, fill = 'none', width = 2.1 }: { name: IconName; size?: number; color?: string; fill?: string; width?: number }) {
  return <IconSvg name={name} size={size} color={color} fill={fill} width={width} />
}
const IconSvg = memo(function IconSvg({ name, size, color, fill, width }: { name: IconName; size: number; color: string; fill: string; width: number }) {
  const xml = useMemo(
    () => `<svg viewBox="0 0 24 24" fill="${fill}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`,
    [name, color, fill, width],
  )
  return (
    <View style={{ width: size, height: size, flexShrink: 0 }}>
      <SvgXml xml={xml} width={size} height={size} />
    </View>
  )
})

type TProps = TextProps & { s?: number; w?: Weight; c?: string; lh?: number; center?: boolean; strike?: boolean; upper?: boolean; ls?: number; grow?: boolean; mt?: number }
/** Matn: `s` — o‘lcham, `w` — qalinlik, `c` — rang. */
export function T({ s = 15, w = 500, c = C.ink, lh, center, strike, upper, ls, grow, mt, style, ...p }: TProps) {
  const st: TextStyle = {
    fontFamily: FONT[w],
    fontSize: s,
    lineHeight: lh ?? Math.round(s * (s >= 20 ? 1.25 : 1.45)),
    color: c,
    ...(center && { textAlign: 'center' }),
    ...(strike && { textDecorationLine: 'line-through' }),
    ...(upper && { textTransform: 'uppercase' }),
    ...(ls && { letterSpacing: ls }),
    ...(grow && { flex: 1, minWidth: 0 }),
    ...(mt !== undefined && { marginTop: mt }),
  }
  return <Text maxFontSizeMultiplier={1.3} {...p} style={[st, style]} />
}
export const H1 = (p: TProps) => <T s={24} w={800} ls={-0.5} accessibilityRole="header" {...p} />
export const H2 = (p: TProps) => <T s={20} w={800} ls={-0.3} accessibilityRole="header" {...p} />
export const H3 = (p: TProps) => <T s={17} w={700} lh={22} accessibilityRole="header" {...p} />
export const Muted = (p: TProps) => <T s={13} c={C.muted} {...p} />
export const Eyebrow = (p: TProps) => <T s={12} w={800} ls={1} upper c={C.muted} {...p} />

/** Brend gradienti (chapdan o‘ngga). */
export function Grad({ style, children, colors = [C.g1, C.g2] }: { style?: StyleProp<ViewStyle>; children?: ReactNode; colors?: [string, string] }) {
  return (
    <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={style}>
      {children}
    </LinearGradient>
  )
}

export const nav = (href: string) => () => router.push(href as Href)

const APressable = Animated.createAnimatedComponent(Pressable)
/** Bosilganda biroz kichrayib, qo‘yib yuborilganda prujinadek qaytadi. */
export function Press({ href, onPress, style, ...p }: Omit<PressableProps, 'style'> & { href?: string; style?: StyleProp<ViewStyle> }) {
  const v = useAnim()
  const go = (toValue: number) => Animated.spring(v, { toValue, speed: toValue ? 60 : 18, bounciness: toValue ? 0 : 9, useNativeDriver: true }).start()
  return (
    <APressable
      accessibilityRole={href ? 'link' : 'button'}
      onPress={href ? nav(href) : onPress}
      onPressIn={() => go(1)}
      onPressOut={() => go(0)}
      {...p}
      style={[style, { opacity: v.interpolate({ inputRange: [0, 1], outputRange: [1, 0.85], extrapolate: 'clamp' }) }, !isCalm() && { transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 0.965] }) }] }]}
    />
  )
}

export function Pic({ uri, style, ...p }: Omit<ImageProps, 'source'> & { uri: string | null | undefined }) {
  return <Image source={uri ? abs(uri) : null} contentFit="cover" transition={120} recyclingKey={uri || ''} style={[{ backgroundColor: C.grey }, style]} {...p} />
}

type BtnKind = 'primary' | 'soft' | 'outline' | 'ghost' | 'danger' | 'white' | 'telegram' | 'glass'
const BTN: Record<BtnKind, { bg: string; fg: string; border?: string }> = {
  primary: { bg: 'transparent', fg: '#fff' },
  telegram: { bg: 'transparent', fg: '#fff' },
  soft: { bg: C.tint, fg: C.link },
  outline: { bg: '#fff', fg: C.ink, border: C.line3 },
  ghost: { bg: 'transparent', fg: C.link },
  danger: { bg: '#fff', fg: C.redText, border: '#f3caca' },
  white: { bg: '#fff', fg: C.deep },
  glass: { bg: 'rgba(255,255,255,0.2)', fg: '#fff', border: 'rgba(255,255,255,0.4)' },
}
export function Btn({ label, icon, iconEnd, kind = 'primary', sm, h, block, grow, busy, disabled, href, onPress, style, a11y }: { label?: string; icon?: IconName; iconEnd?: IconName; kind?: BtnKind; sm?: boolean; h?: number; block?: boolean; grow?: boolean | number; busy?: boolean; disabled?: boolean; href?: string; onPress?: () => void; style?: StyleProp<ViewStyle>; a11y?: string }) {
  const k = BTN[kind]
  const height = h ?? (sm ? 40 : 50)
  const r = sm ? 12 : 14
  const grad = kind === 'primary' || kind === 'telegram'
  const off = disabled || busy
  return (
    <Press
      href={href}
      onPress={onPress}
      disabled={off}
      accessibilityLabel={a11y || label}
      accessibilityState={{ disabled: Boolean(off), busy }}
      style={[
        { height, borderRadius: r, backgroundColor: k.bg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: label ? (sm ? 12 : 18) : 0 },
        !label && { width: height },
        k.border ? { borderWidth: 1, borderColor: k.border } : null,
        kind === 'primary' && !off ? { boxShadow: '0 6px 16px rgba(33, 12, 174, 0.22)' } : null,
        block ? { alignSelf: 'stretch' } : null,
        grow ? { flex: grow === true ? 1 : grow } : null,
        off ? { opacity: 0.5 } : null,
        style,
      ]}
    >
      {grad && <Grad colors={kind === 'telegram' ? ['#2aabee', '#229ed9'] : undefined} style={[StyleSheet.absoluteFill, { borderRadius: r }]} />}
      {busy ? <ActivityIndicator size="small" color={k.fg} /> : icon ? <Icon name={icon} size={sm ? 18 : 19} color={k.fg} /> : null}
      {label ? (
        <T s={sm ? 14 : 15.5} w={800} c={k.fg} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ flexShrink: 1 }}>
          {label}
        </T>
      ) : null}
      {iconEnd ? <Icon name={iconEnd} size={sm ? 16 : 18} color={k.fg} /> : null}
    </Press>
  )
}

export function LinkBtn({ label, icon, iconEnd, onPress, href, c = C.link, busy, style }: { label?: string; icon?: IconName; iconEnd?: IconName; onPress?: () => void; href?: string; c?: string; busy?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <Press href={href} onPress={onPress} disabled={busy} hitSlop={10} accessibilityLabel={label} style={[{ flexDirection: 'row', alignItems: 'center', gap: 6 }, style]}>
      {busy ? <ActivityIndicator size="small" color={c} /> : icon ? <Icon name={icon} size={17} color={c} /> : null}
      {label ? (
        <T s={14} w={700} c={c}>
          {label}
        </T>
      ) : null}
      {iconEnd ? <Icon name={iconEnd} size={16} color={c} /> : null}
    </Press>
  )
}

const TAG = {
  '': [C.grey, C.ink2], green: [C.greenTint, C.green], solidgreen: [C.green, '#fff'], blue: [C.tint, C.link], red: [C.redTint, C.redText],
  amber: [C.amberTint, '#92400e'], dark: ['rgba(14,20,51,0.82)', '#fff'], white: ['#fff', C.ink],
} as const
export type TagTone = keyof typeof TAG
export function Tag({ label, tone = '', icon, dot, fg, small, style, strike }: { label: string; tone?: TagTone; icon?: IconName; dot?: boolean; fg?: string; small?: boolean; strike?: boolean; style?: StyleProp<ViewStyle> }) {
  const [bg, color] = TAG[tone]
  const c = fg || color
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 5, height: small ? 22 : 26, paddingHorizontal: small ? 7 : 9, borderRadius: 8, backgroundColor: bg, alignSelf: 'flex-start' }, style]}>
      {icon && <Icon name={icon} size={14} color={c} />}
      {dot !== undefined && <Dot on={dot} />}
      <T s={small ? 11 : 12.5} w={800} c={c} numberOfLines={1} strike={strike} lh={18}>
        {label}
      </T>
    </View>
  )
}
export const Dot = ({ on }: { on: boolean }) => <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: on ? C.greenDot : '#9aa3b5' }} />
export const OpenTag = ({ open, label, compact }: { open: boolean; label: string; compact?: boolean }) => <Tag tone={open ? 'green' : ''} dot={open} label={compact ? (open ? 'Ochiq' : 'Yopiq') : label} />

export function BadgeN({ n, style }: { n: number; style?: StyleProp<ViewStyle> }) {
  if (!n) return null
  return (
    <View style={[{ minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, backgroundColor: C.red, alignItems: 'center', justifyContent: 'center' }, style]}>
      <T s={11.5} w={800} c="#fff" lh={15}>
        {n > 99 ? '99+' : n}
      </T>
    </View>
  )
}

const AV = { sm: [36, 11, 13], md: [44, 14, 15], lg: [64, 18, 22], xl: [84, 22, 28] } as const
export function Avatar({ name, color, uri, size = 'md', person }: { name: string; color?: string | null; uri?: string | null; size?: keyof typeof AV; person?: boolean }) {
  const [d, r, f] = AV[size]
  const radius = person ? d / 2 : r
  const text = person ? (name || 'X').trim().slice(0, 1).toUpperCase() : initials(name)
  return (
    <View style={[{ width: d, height: d, borderRadius: radius, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: uri ? '#fff' : person ? C.tint2 : color || C.mid }, size === 'xl' && { borderWidth: 4, borderColor: '#fff' }]}>
      {uri ? (
        <Pic uri={uri} style={{ width: '100%', height: '100%' }} />
      ) : (
        <T s={f} w={800} c={person ? C.link : '#fff'}>
          {text}
        </T>
      )}
    </View>
  )
}

export const Star = ({ on = true, size = 15 }: { on?: boolean; size?: number }) => <Icon name="star" size={size} color={on ? C.amber : C.line3} fill={on ? C.amber : C.line3} width={0} />
export function Stars({ n, size = 15 }: { n: number; size?: number }) {
  const r = Math.round(Number(n) || 0)
  return (
    <View style={{ flexDirection: 'row', gap: 2 }} accessible accessibilityLabel={`${r} yulduz`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <Star key={i} on={i < r} size={size} />
      ))}
    </View>
  )
}
export function Rating({ value, count }: { value: number | null; count?: number }) {
  if (value == null) return <Muted>Hali baho yo‘q</Muted>
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <Star />
      <T s={13.5} w={800}>
        {ratingText(value)}
        {count ? <T s={13.5} w={600} c={C.muted}>{` (${count})`}</T> : null}
      </T>
    </View>
  )
}

export function Price({ value, unit, s = 18, cheap, small = 12.5 }: { value: number; unit: string; s?: number; cheap?: boolean; small?: number }) {
  return (
    <T s={s} w={800} c={cheap ? C.green : C.ink} ls={-0.2} numberOfLines={1}>
      {money(value)}
      <T s={small} w={600} c={C.muted}>{` ${unit}`}</T>
    </T>
  )
}

const TILE: Record<Tone, [string, string]> = { '': [C.tint, C.link], tint: [C.tint, C.link], green: [C.greenTint, C.green], red: [C.redTint, C.redText], amber: [C.amberTint, C.amberText] }
export function Tile({ icon, tone = '', size = 40, r = 12 }: { icon: IconName; tone?: Tone; size?: number; r?: number }) {
  const [bg, fg] = TILE[tone]
  return (
    <View style={{ width: size, height: size, borderRadius: r, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon} size={size >= 70 ? 32 : size >= 48 ? 24 : size < 40 ? 18 : 20} color={fg} />
    </View>
  )
}

export function Card({ children, style, href, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; href?: string; onPress?: () => void }) {
  const st = [{ backgroundColor: '#fff', borderRadius: 18, borderWidth: 1, borderColor: C.line, padding: 16 }, style]
  return href || onPress ? (
    <Press href={href} onPress={onPress} style={st}>
      {children}
    </Press>
  ) : (
    <View style={st}>{children}</View>
  )
}

export const List = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[{ backgroundColor: '#fff', borderRadius: 18, borderWidth: 1, borderColor: C.line, overflow: 'hidden' }, style]}>{children}</View>

export function Row({ icon, tone, left, title, sub, end, href, onPress, danger, first, chevron = true }: { icon?: IconName; tone?: Tone; left?: ReactNode; title: ReactNode; sub?: ReactNode; end?: ReactNode; href?: string; onPress?: () => void; danger?: boolean; first?: boolean; chevron?: boolean }) {
  const inner = (
    <>
      {left ?? (icon ? <Tile icon={icon} tone={danger ? 'red' : tone} /> : null)}
      <View style={{ flex: 1, minWidth: 0 }}>
        <T s={15.5} w={700} c={danger ? C.redText : C.ink}>
          {title}
        </T>
        {sub ? <Muted mt={2}>{sub}</Muted> : null}
      </View>
      {end}
      {chevron && href ? <Icon name="chev" size={18} color={C.muted} /> : null}
    </>
  )
  const st: ViewStyle = { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 11, minHeight: 60, borderTopWidth: first ? 0 : 1, borderTopColor: C.line2 }
  return href || onPress ? (
    <Press href={href} onPress={onPress} style={st}>
      {inner}
    </Press>
  ) : (
    <View style={st}>{inner}</View>
  )
}
export const ListTitle = ({ children }: { children: ReactNode }) => (
  <Eyebrow style={{ marginTop: 22, marginBottom: 10, marginHorizontal: 4 }}>{children}</Eyebrow>
)

const NOTE = { '': [C.grey, C.ink2, C.mid], tint: [C.tint, C.ink2, C.mid], green: [C.greenTint, '#14532d', C.green], amber: [C.amberTint, '#7c4a03', C.amberText], red: [C.redTint, C.redText, C.redText] } as const
export function Note({ icon = 'info', tone = '', children, style, end }: { icon?: IconName; tone?: Tone; children: ReactNode; style?: StyleProp<ViewStyle>; end?: ReactNode }) {
  const [bg, fg, ic] = NOTE[tone]
  return (
    <View style={[{ flexDirection: 'row', gap: 10, backgroundColor: bg, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 14 }, style]}>
      <Icon name={icon} size={18} color={ic} />
      <View style={{ flex: 1 }}>
        {typeof children === 'string' ? (
          <T s={13.5} c={fg}>
            {children}
          </T>
        ) : (
          children
        )}
      </View>
      {end}
    </View>
  )
}

export function Empty({ icon, title, text, action }: { icon: IconName; title: string; text?: string; action?: ReactNode }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 40, paddingHorizontal: 16 }}>
      <Tile icon={icon} size={72} r={22} />
      <T s={18} w={700} center mt={16}>
        {title}
      </T>
      {text ? (
        <T s={14.5} c={C.muted} center mt={6} style={{ maxWidth: 320 }}>
          {text}
        </T>
      ) : null}
      {action ? <View style={{ marginTop: 18 }}>{action}</View> : null}
    </View>
  )
}

export function SecHead({ title, sub, href, more = 'Barchasi', style }: { title: string; sub?: string; href?: string; more?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, marginBottom: 14 }, style]}>
      <View style={{ flex: 1 }}>
        <H2>{title}</H2>
        {sub ? <Muted s={13.5} mt={3}>{sub}</Muted> : null}
      </View>
      {href ? (
        <Press href={href} hitSlop={10} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
          <T s={14} w={700} c={C.link}>
            {more}
          </T>
          <Icon name="chev" size={16} color={C.link} />
        </Press>
      ) : null}
    </View>
  )
}

export function KV({ k, v, last }: { k: string; v: string; last?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 12, borderBottomWidth: last ? 0 : 1, borderBottomColor: C.line2 }}>
      <T s={14.5} c={C.muted}>
        {k}
      </T>
      <T s={14.5} w={700} style={{ flexShrink: 1, textAlign: 'right' }}>
        {v}
      </T>
    </View>
  )
}

export function Checklist({ items }: { items: (string | [string, boolean])[] }) {
  return (
    <View style={{ gap: 10, marginTop: 10 }}>
      {items.map((x) => {
        const [t, ok] = typeof x === 'string' ? [x, true] : x
        return (
          <View key={t} style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: ok ? C.greenTint : C.grey, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="check" size={14} color={ok ? C.green : C.muted} />
            </View>
            <T s={14} w={600} c={C.ink2} grow>
              {t}
            </T>
          </View>
        )
      })}
    </View>
  )
}

export function Chip({ label, on, sm, soft, icon, onPress, href, iconEnd }: { label: string; on?: boolean; sm?: boolean; soft?: boolean; icon?: IconName; iconEnd?: IconName; onPress?: () => void; href?: string }) {
  const r = sm ? 10 : 12
  const fg = on ? '#fff' : soft ? C.link : C.ink
  return (
    <Press href={href} onPress={onPress} accessibilityLabel={label} accessibilityState={{ selected: on }} hitSlop={sm ? 5 : 2} style={{ height: sm ? 34 : 40, paddingHorizontal: sm ? 12 : 14, borderRadius: r, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: soft ? C.tint : '#fff', borderWidth: on ? 0 : 1, borderColor: soft ? C.tint : C.line3 }}>
      {on && <Grad style={[StyleSheet.absoluteFill, { borderRadius: r }]} />}
      {icon && <Icon name={icon} size={16} color={fg} />}
      <T s={sm ? 13 : 14} w={700} c={fg}>
        {label}
      </T>
      {iconEnd && <Icon name={iconEnd} size={14} color={fg} />}
    </Press>
  )
}

export const Spin = ({ c = C.mid, size = 'small' }: { c?: string; size?: 'small' | 'large' }) => <ActivityIndicator color={c} size={size} />
export const HRow = ({ children, style, gap = 8, wrap, between }: { children: ReactNode; style?: StyleProp<ViewStyle>; gap?: number; wrap?: boolean; between?: boolean }) => (
  <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, wrap && { flexWrap: 'wrap' }, between && { justifyContent: 'space-between' }, style]}>{children}</View>
)
