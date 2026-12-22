import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { pickPhotos } from '@/lib/actions'
import { C } from '@/lib/theme'
import { Icon, Pic, Press, Spin, T, type IconName } from './core'
import { Options, Sheet } from './form'

export const AddTile = ({ size, icon = 'camera', label, busy, onPress }: { size: number; icon?: IconName; label: string; busy?: boolean; onPress: () => void }) => (
  <Press onPress={onPress} disabled={busy} accessibilityLabel={label} style={{ width: size, height: size, borderRadius: 16, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.line3, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
    {busy ? <Spin /> : <Icon name={icon} color={C.mid} />}
    <T s={12.5} w={700} c={C.mid} center numberOfLines={1} adjustsFontSizeToFit>
      {busy ? 'Yuklanmoqda' : label}
    </T>
  </Press>
)

/** “Suratga olish” yoki “Galereyadan” — har ikkisi bitta oynada. */
export function usePhotoPicker(o: { kind: 'l' | 'b' | 'r'; limit?: number; max?: number; onUrl: (u: string) => void }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(0)
  const run = (camera: boolean) => {
    setOpen(false)
    // iOS’da oyna yopilib bo‘lmasdan kamera/galereya ochilmaydi.
    setTimeout(() => pickPhotos({ ...o, limit: camera ? 1 : o.limit, camera, onStart: setBusy, onDone: () => setBusy((n) => Math.max(0, n - 1)) }), 450)
  }
  return {
    busy,
    pick: () => setOpen(true),
    sheet: (
      <Sheet open={open} title="Rasm qo‘shish" onClose={() => setOpen(false)}>
        <Options items={[{ value: 'c', label: 'Suratga olish', icon: 'camera' }, { value: 'g', label: 'Galereyadan tanlash', icon: 'image' }]} value="" onPick={(v) => run(v === 'c')} />
      </Sheet>
    ),
  }
}

export function Photo({ uri, size, onRemove, main, onLeft, onRight }: { uri: string; size: number; onRemove: () => void; main?: boolean; onLeft?: () => void; onRight?: () => void }) {
  const mv = (icon: IconName, a: string, on: () => void) => (
    <Press onPress={on} hitSlop={4} accessibilityLabel={a} style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center', transform: [{ scaleX: icon === 'chev' && a.startsWith('Old') ? -1 : 1 }] }}>
      <Icon name={icon} size={16} />
    </Press>
  )
  return (
    <View style={{ width: size, height: size, borderRadius: 16, overflow: 'hidden', backgroundColor: C.grey }}>
      <Pic uri={uri} style={StyleSheet.absoluteFill} />
      {main && (
        <View style={{ position: 'absolute', left: 6, top: 6, backgroundColor: 'rgba(14,20,51,0.82)', borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2 }}>
          <T s={11} w={800} c="#fff">
            Asosiy
          </T>
        </View>
      )}
      <Press onPress={onRemove} hitSlop={6} accessibilityLabel="O‘chirish" style={{ position: 'absolute', right: 6, top: 6, width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(14,20,51,0.72)', alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="x" size={16} color="#fff" />
      </Press>
      <View style={{ position: 'absolute', left: 6, bottom: 6, flexDirection: 'row', gap: 4 }}>
        {onLeft && mv('chev', 'Oldinga surish', onLeft)}
        {onRight && mv('chev', 'Keyinga surish', onRight)}
      </View>
    </View>
  )
}
