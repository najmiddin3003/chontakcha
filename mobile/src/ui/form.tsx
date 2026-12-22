import { useEffect, useState, type ReactNode } from 'react'
import { Animated, Keyboard, KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, Switch as RNSwitch, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { money } from '@shared/format'
import { C, FONT, isIOS, MAX_W } from '@/lib/theme'
import { Grad, H2, Icon, List, Muted, Press, T, type IconName } from './core'
import { to, useAnim } from './motion'

export const Label = ({ children, opt, first }: { children: ReactNode; opt?: string; first?: boolean }) => (
  <T s={13} w={700} c={C.ink2} style={{ marginTop: first ? 0 : 16, marginBottom: 8 }}>
    {children}
    {opt ? <T s={13} c={C.muted}>{` · ${opt}`}</T> : null}
  </T>
)
export const Hint = ({ children, center }: { children: ReactNode; center?: boolean }) => (
  <Muted s={12.5} mt={6} center={center}>
    {children}
  </Muted>
)
export const Err = ({ children }: { children?: ReactNode }) =>
  children ? (
    <T s={13} w={600} c={C.redText} mt={8} accessibilityLiveRegion="polite">
      {children}
    </T>
  ) : null

export function Input({ area, style, minH = 110, ...p }: TextInputProps & { area?: boolean; minH?: number }) {
  const [focus, setFocus] = useState(false)
  return (
    <TextInput
      placeholderTextColor={C.ph}
      multiline={area}
      maxFontSizeMultiplier={1.3}
      {...p}
      onFocus={(e) => (setFocus(true), p.onFocus?.(e))}
      onBlur={(e) => (setFocus(false), p.onBlur?.(e))}
      style={[
        { height: 52, borderRadius: 14, borderWidth: 1, borderColor: focus ? C.mid : C.line3, backgroundColor: p.editable === false ? C.grey : '#fff', paddingHorizontal: 16, fontSize: 16, fontFamily: FONT[600], color: C.ink, outlineWidth: 0 },
        area && { height: undefined, minHeight: minH, paddingTop: 14, paddingBottom: 14, textAlignVertical: 'top', fontFamily: FONT[500], lineHeight: 23 },
        focus && { boxShadow: '0 0 0 3px rgba(55,106,202,0.15)' },
        style,
      ]}
    />
  )
}
/** Raqamli maydon: 9390000 → “9 390 000”. */
export const MoneyInput = ({ value, onChange, zero, ...p }: Omit<TextInputProps, 'value' | 'onChange'> & { value: number | null; onChange: (n: number) => void; zero?: boolean }) => (
  <Input inputMode="numeric" placeholder="0" value={value ? money(value) : zero && value === 0 ? '0' : ''} onChangeText={(t) => onChange(Number(t.replace(/\D/g, '').slice(0, 12)) || 0)} {...p} />
)

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <RNSwitch value={on} onValueChange={onChange} accessibilityLabel={label} trackColor={{ false: C.line3, true: C.mid }} thumbColor="#fff" ios_backgroundColor={C.line3} {...{ activeThumbColor: '#fff' }} />
}
export function SwitchRow({ on, onChange, label, sub, s = 15.5 }: { on: boolean; onChange: (v: boolean) => void; label: string; sub?: string; s?: number }) {
  return (
    <Pressable onPress={() => onChange(!on)} accessible={false} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ flex: 1 }}>
        <T s={s} w={700}>
          {label}
        </T>
        {sub ? <Muted mt={1}>{sub}</Muted> : null}
      </View>
      <Switch on={on} onChange={onChange} label={label} />
    </Pressable>
  )
}

/** Pastdan chiqadigan oyna (saytdagi Drawer). */
export function Sheet({ open, title, onClose, children, footer }: { open: boolean; title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  const { bottom } = useSafeAreaInsets()
  const y = useAnim()
  // Qorong‘i fon joyida paydo bo‘ladi, oynaning o‘zi pastdan ko‘tariladi.
  useEffect(() => {
    if (open) y.setValue(0)
    to(y, open ? 1 : 0, open ? 380 : 180).start()
  }, [open, y])
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable accessibilityLabel="Yopish" onPress={onClose} style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(14,20,51,0.45)' }]} />
        <Animated.View accessibilityViewIsModal style={{ backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '90%', width: '100%', maxWidth: MAX_W, alignSelf: 'center', transform: [{ translateY: y.interpolate({ inputRange: [0, 1], outputRange: [420, 0] }) }] }}>
          <View style={{ width: 44, height: 5, borderRadius: 3, backgroundColor: C.line3, alignSelf: 'center', marginTop: 8 }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 10, paddingBottom: 8 }}>
            <H2 grow>{title}</H2>
            <Press onPress={onClose} accessibilityLabel="Yopish" hitSlop={8} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="x" />
            </Press>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: footer ? 16 : 16 + bottom }}>
            {children}
          </ScrollView>
          {footer ? <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12 + bottom, borderTopWidth: 1, borderTopColor: C.line }}>{footer}</View> : null}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

export function Options<V extends string | number>({ items, value, onPick }: { items: { value: V; label: string; icon?: IconName }[]; value: V; onPick: (v: V) => void }) {
  return (
    <List>
      {items.map((o, i) => (
        <Press key={String(o.value)} onPress={() => onPick(o.value)} accessibilityLabel={o.label} accessibilityState={{ selected: o.value === value }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, paddingHorizontal: 16, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: C.line2 }}>
          {o.icon && <Icon name={o.icon} color={C.link} />}
          <T w={700} grow>
            {o.label}
          </T>
          {o.value === value && <Icon name="check" color={C.green} />}
        </Press>
      ))}
    </List>
  )
}

export function Select<V extends string | number>({ title, value, options, onChange, placeholder = 'Tanlang', style }: { title: string; value: V; options: { value: V; label: string }[]; onChange: (v: V) => void; placeholder?: string; style?: StyleProp<ViewStyle> }) {
  const [open, setOpen] = useState(false)
  const cur = options.find((o) => o.value === value)
  return (
    <>
      <Press onPress={() => setOpen(true)} accessibilityLabel={`${title}: ${cur?.label || placeholder}`} style={[{ height: 52, borderRadius: 14, borderWidth: 1, borderColor: C.line3, backgroundColor: '#fff', paddingLeft: 16, paddingRight: 14, flexDirection: 'row', alignItems: 'center', gap: 8 }, style]}>
        <T s={16} w={600} c={cur ? C.ink : C.ph} numberOfLines={1} grow>
          {cur?.label || placeholder}
        </T>
        <Icon name="chevd" size={20} />
      </Press>
      <Sheet open={open} title={title} onClose={() => setOpen(false)}>
        <Options
          items={options}
          value={value}
          onPick={(v) => {
            onChange(v)
            setOpen(false)
          }}
        />
      </Sheet>
    </>
  )
}

export function Seg<V extends string>({ items, value, onChange }: { items: { value: V; label: string; icon?: IconName; off?: boolean }[]; value: V; onChange: (v: V) => void }) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: C.grey, borderRadius: 14, padding: 4, gap: 4 }}>
      {items.map((o) => {
        const on = o.value === value
        return (
          <Press key={o.value} disabled={o.off} onPress={() => onChange(o.value)} accessibilityState={{ selected: on }} style={[{ flex: 1, height: 42, borderRadius: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }, on && { backgroundColor: '#fff', boxShadow: '0 1px 4px rgba(14,20,51,0.1)' }]}>
            {o.icon && <Icon name={o.icon} size={18} color={on ? C.ink : C.muted} />}
            <T s={14.5} w={700} c={on ? C.ink : C.muted} numberOfLines={1}>
              {o.label}
            </T>
          </Press>
        )
      })}
    </View>
  )
}

export function Tabs<V extends string>({ items, value, onChange }: { items: { value: V; label: string; n?: number }[]; value: V; onChange: (v: V) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, marginBottom: 16, borderBottomWidth: 1, borderBottomColor: C.line, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 4, flexGrow: 1 }} accessibilityRole="tablist">
      {items.map((o) => {
        const on = o.value === value
        return (
          <Pressable key={o.value} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onChange(o.value)} style={{ flexGrow: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 10, height: 48 }}>
            <T w={on ? 800 : 700} c={on ? C.link : C.muted}>
              {o.label}
            </T>
            {o.n !== undefined && (
              <View style={{ backgroundColor: on ? C.tint2 : C.grey, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 1 }}>
                <T s={12} w={800} c={on ? C.link : C.ink2}>
                  {o.n}
                </T>
              </View>
            )}
            {on && <Grad style={{ position: 'absolute', left: 8, right: 8, bottom: 0, height: 3, borderRadius: 3 }} />}
          </Pressable>
        )
      })}
    </ScrollView>
  )
}

export function Stepper({ value, label, min, max, onChange }: { value: number; label: string; min: number; max: number; onChange: (n: number) => void }) {
  const b = (d: number, icon: IconName, a: string) => (
    <Press onPress={() => onChange(Math.min(max, Math.max(min, value + d)))} accessibilityLabel={a} style={{ width: 48, height: '100%', alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon} color={C.mid} />
    </Press>
  )
  return (
    <View style={{ height: 52, borderRadius: 14, borderWidth: 1, borderColor: C.line3, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center' }}>
      {b(-1, 'minus', 'Kamaytirish')}
      <T s={16} w={700} center grow>
        {label}
      </T>
      {b(1, 'plus', 'Ko‘paytirish')}
    </View>
  )
}

export function Radio({ on }: { on: boolean }) {
  return (
    <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: on ? C.mid : '#9aa3b5', alignItems: 'center', justifyContent: 'center' }}>
      {on && <View style={{ width: 11, height: 11, borderRadius: 6, backgroundColor: C.mid }} />}
    </View>
  )
}
export function RadioList({ items, value, onChange }: { items: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <List>
      {items.map((r, i) => (
        <Pressable key={r} accessibilityRole="radio" accessibilityState={{ checked: r === value }} onPress={() => onChange(r)} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 54, paddingHorizontal: 16, borderTopWidth: i ? 1 : 0, borderTopColor: C.line2 }}>
          <Radio on={r === value} />
          <T s={15.5} w={700} grow>
            {r}
          </T>
        </Pressable>
      ))}
    </List>
  )
}
/** Ekran pastidagi tizim chizig‘i uchun joy; klaviatura ochiq paytda kerak emas (0). */
export function useBottomInset(): number {
  const { bottom } = useSafeAreaInsets()
  const [kb, setKb] = useState(false)
  useEffect(() => {
    const subs = [Keyboard.addListener(isIOS ? 'keyboardWillShow' : 'keyboardDidShow', () => setKb(true)), Keyboard.addListener(isIOS ? 'keyboardWillHide' : 'keyboardDidHide', () => setKb(false))]
    return () => subs.forEach((x) => x.remove())
  }, [])
  return kb ? 0 : bottom
}

export const kbProps = { keyboardShouldPersistTaps: 'handled', keyboardDismissMode: isIOS ? 'interactive' : 'on-drag' } as const
