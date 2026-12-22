import { StatusBar } from 'expo-status-bar'
import { router, useFocusEffect, usePathname, type Href } from 'expo-router'
import { useCallback, useState, type ReactNode } from 'react'
import { KeyboardAvoidingView, RefreshControl, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { back } from '@/lib/actions'
import { onStale, useApi, type Query } from '@/lib/api'
import { useStore } from '@/lib/store'
import { C, MAX_W, NAV_H, shadow } from '@/lib/theme'
import { BadgeN, Btn, Empty, Grad, H1, Icon, Muted, Press, Spin, T, type IconName } from './core'
import { kbProps, useBottomInset } from './form'

export type NavKind = 'buyer' | 'seller' | null

export function CBtn({ icon, onPress, href, label, white, round, children }: { icon: IconName; onPress?: () => void; href?: string; label: string; white?: boolean; round?: boolean; children?: ReactNode }) {
  return (
    <Press href={href} onPress={onPress} accessibilityLabel={label} style={[{ width: 44, height: 44, borderRadius: round ? 22 : 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1 }, white ? { backgroundColor: '#fff', borderColor: '#fff', ...shadow } : { backgroundColor: 'rgba(255,255,255,0.18)', borderColor: 'rgba(255,255,255,0.35)' }]}>
      <Icon name={icon} size={22} color={white ? C.ink : '#fff'} />
      {children}
    </Press>
  )
}

export function TopBack({ fallback = '/', children, close }: { fallback?: string; children?: ReactNode; close?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 }}>
      <CBtn white round icon={close ? 'x' : 'back'} label="Orqaga" onPress={() => back(fallback)} />
      <View style={{ flex: 1 }} />
      {children}
    </View>
  )
}

type Props = {
  children?: ReactNode
  top?: ReactNode
  nav?: NavKind
  /** Pastga yopishib turadigan tugmalar qatori (saytdagi actionbar). */
  bar?: ReactNode
  /** Aylantirilmaydigan ekran (xarita, chat): ichini o‘zi joylashtiradi. */
  fixed?: boolean
  title?: string
  sub?: string
  titleEnd?: ReactNode
  query?: Pick<Query<unknown>, 'reload'>
  over?: ReactNode
  pad?: boolean
  style?: StyleProp<ViewStyle>
}

/** Har bir ekranning asosi: gradient tepa, yumaloq oq panel, pastki menyu. */
export function Screen({ children, top, nav = 'buyer', bar, fixed, title, sub, titleEnd, query, over, pad = true, style }: Props) {
  const ins = useSafeAreaInsets()
  const bottom = useBottomInset()
  const [busy, setBusy] = useState(false)
  const refresh = query
    ? async () => {
        setBusy(true)
        await query.reload()
        setBusy(false)
      }
    : undefined
  const head = title ? (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 }}>
      <View style={{ flex: 1 }}>
        <H1>{title}</H1>
        {sub ? <Muted s={14} mt={4}>{sub}</Muted> : null}
      </View>
      {titleEnd}
    </View>
  ) : null
  return (
    <Grad style={{ flex: 1 }}>
      <StatusBar style="light" />
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }} keyboardVerticalOffset={nav ? -(NAV_H + ins.bottom) : 0}>
        {top !== undefined && <View style={{ paddingTop: ins.top + 12, paddingHorizontal: 16, paddingBottom: 14 }}>{top}</View>}
        <View style={{ flex: 1, backgroundColor: C.bg, borderTopLeftRadius: fixed && !pad ? 0 : 24, borderTopRightRadius: fixed && !pad ? 0 : 24, overflow: 'hidden' }}>
          {fixed ? (
            <View style={[{ flex: 1 }, pad && { padding: 16, paddingBottom: 0 }, style]}>
              {head}
              {children}
            </View>
          ) : (
            <ScrollView {...kbProps} contentContainerStyle={[{ padding: 16, paddingTop: 18, paddingBottom: 28 + (nav || bar ? 0 : ins.bottom), width: '100%', maxWidth: MAX_W, alignSelf: 'center', flexGrow: 1 }, style]} refreshControl={refresh ? <RefreshControl refreshing={busy} onRefresh={refresh} tintColor={C.mid} colors={[C.mid]} /> : undefined}>
              {head}
              {children}
            </ScrollView>
          )}
          {over}
        </View>
        {bar ? <View style={{ flexDirection: 'row', gap: 10, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: C.line, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 10 + (nav ? 0 : bottom), alignItems: 'center' }}>{bar}</View> : null}
      </KeyboardAvoidingView>
      {nav ? <BottomNav kind={nav} /> : null}
    </Grad>
  )
}

/** Yuklanish / xato holati. Ma’lumot bor bo‘lsa null qaytaradi. */
export function Gate({ q }: { q: Query<unknown> }) {
  if (q.data !== undefined) return null
  if (q.error)
    return <Empty icon={q.error.status === 404 ? 'searchx' : 'alert'} title={q.error.status === 404 ? 'Topilmadi' : 'Yuklanmadi'} text={q.error.message} action={q.error.status === 404 ? <Btn label="Bosh sahifa" kind="soft" onPress={() => router.dismissTo('/')} /> : <Btn label="Qayta urinish" kind="soft" onPress={() => q.reload()} />} />
  return (
    <View style={{ paddingVertical: 72 }}>
      <Spin size="large" />
    </View>
  )
}

/** Faqat kirganlar ko‘radigan sahifada mehmonga ko‘rsatiladi. */
export function LoginNeeded({ next, icon, text }: { next: string; icon: IconName; text: string }) {
  return <Empty icon={icon} title="Avval kiring" text={text} action={<Btn label="Kirish" href={'/kirish?next=' + encodeURIComponent(next)} />} />
}

type Item = { href: string; icon: IconName; label: string; badge?: number; plus?: boolean; match: (p: string) => boolean }

function BottomNav({ kind }: { kind: 'buyer' | 'seller' }) {
  const ins = useSafeAreaInsets()
  const path = usePathname()
  const { token } = useStore()
  const { data: n, reload } = useApi('counts', token ? 'counts' : null)
  useFocusEffect(
    useCallback(() => {
      // Amaldan keyin darhol, qolgan paytda har 30 soniyada yangilanadi.
      const off = onStale(reload)
      const t = setInterval(reload, 30000)
      return () => {
        off()
        clearInterval(t)
      }
    }, [reload]),
  )
  const items: Item[] =
    kind === 'seller'
      ? [
          { href: '/biznes', icon: 'dash', label: 'Panel', match: (p) => p === '/biznes' },
          { href: '/biznes/elonlar', icon: 'box', label: 'E’lonlar', match: (p) => p === '/biznes/elonlar' },
          { href: '/biznes/elon/yangi', icon: 'plus', label: 'Qo‘shish', plus: true, match: () => false },
          { href: '/biznes/bandlar', icon: 'cal', label: 'Bandlar', badge: n?.bk, match: (p) => p === '/biznes/bandlar' },
          { href: '/biznes/xabarlar', icon: 'chat', label: 'Xabarlar', badge: n?.msgs, match: (p) => p === '/biznes/xabarlar' },
        ]
      : [
          { href: '/', icon: 'home', label: 'Asosiy', match: (p) => p === '/' || p === '/qidiruv' },
          { href: '/xarita', icon: 'map', label: 'Xarita', match: (p) => p === '/xarita' },
          { href: '/biznes/elon/yangi', icon: 'plus', label: 'E’lon', plus: true, match: () => false },
          { href: '/xabarlar', icon: 'chat', label: 'Xabarlar', badge: n?.msgs, match: (p) => p.startsWith('/xabarlar') },
          { href: '/profil', icon: 'user', label: 'Profil', match: (p) => /^\/(profil|saqlanganlar|bandlarim|bildirishnomalar|yordam|haqida|maxfiylik|shartlar)/.test(p) },
        ]
  const press = (i: Item) => {
    if (i.plus) return router.push(i.href as Href)
    if (path === i.href) return
    if (kind === 'buyer') return router.dismissTo(i.href as Href)
    // Sotuvchi bo‘limlari “Panel” ustida almashadi: orqaga tugmasi doim panelga qaytaradi.
    if (i.href === '/biznes') router.dismissTo(i.href as Href)
    else if (path === '/biznes') router.push(i.href as Href)
    else router.replace(i.href as Href)
  }
  return (
    <View accessibilityRole="tablist" style={{ backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: C.line, flexDirection: 'row', paddingHorizontal: 4, paddingTop: 6, paddingBottom: 6 + ins.bottom }}>
      {items.map((i) => {
        const on = i.match(path)
        const c = i.plus ? C.ink : on ? C.link : C.muted
        return (
          <Press key={i.href} onPress={() => press(i)} accessibilityRole="tab" accessibilityLabel={i.badge ? `${i.label}, ${i.badge} ta yangi` : i.label} accessibilityState={{ selected: on }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, height: 53 }}>
            {i.plus ? (
              <Grad style={{ width: 48, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(33,12,174,0.25)' }}>
                <Icon name="plus" size={22} color="#fff" />
              </Grad>
            ) : (
              <Icon name={i.icon} size={22} color={c} />
            )}
            <T s={11.5} w={on || i.plus ? 800 : 600} c={c} lh={16} numberOfLines={1} maxFontSizeMultiplier={1.1}>
              {i.label}
            </T>
            {i.badge ? <BadgeN n={i.badge} style={{ position: 'absolute', top: 0, left: '50%', marginLeft: 4, borderWidth: 2, borderColor: '#fff' }} /> : null}
          </Press>
        )
      })}
    </View>
  )
}

export const fill = StyleSheet.absoluteFill
