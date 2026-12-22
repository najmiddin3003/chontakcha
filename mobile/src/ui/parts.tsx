import { useState, type ReactNode } from 'react'
import { FlatList, Modal, Pressable, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { CHAT_REPORT_REASONS, REPORT_REASONS } from '@shared/categories'
import { dateLong } from '@shared/format'
import type { Promo } from '@shared/types'
import { go, needLogin } from '@/lib/actions'
import { post, src } from '@/lib/api'
import { C, MAX_W } from '@/lib/theme'
import { Btn, Icon, LinkBtn, Pic, Press, T, Tag, type IconName } from './core'
import { Image } from 'expo-image'
import { Input, Label, RadioList, Sheet } from './form'
import { toast } from './toast'

export function Gallery({ photos, badges }: { photos: string[]; badges?: ReactNode }) {
  const { width, height } = useWindowDimensions()
  const ins = useSafeAreaInsets()
  const w = Math.min(width, MAX_W) - 34
  const h = Math.min(w, Math.round(height * 0.55))
  const [i, setI] = useState(0)
  const [full, setFull] = useState<number | null>(null)
  return (
    <View style={{ borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: C.line, backgroundColor: '#fff', alignSelf: 'center', width: w + 2 }}>
      {photos.length ? (
        <FlatList
          horizontal
          pagingEnabled
          data={photos}
          keyExtractor={(p, k) => p + k}
          showsHorizontalScrollIndicator={false}
          getItemLayout={(_, k) => ({ length: w, offset: w * k, index: k })}
          scrollEventThrottle={32}
          onScroll={(e) => setI(Math.max(0, Math.min(photos.length - 1, Math.round(e.nativeEvent.contentOffset.x / w))))}
          renderItem={({ item, index }) => (
            <Pressable onPress={() => setFull(index)} accessibilityRole="imagebutton" accessibilityLabel={`${index + 1}-rasm, kattalashtirish`}>
              <Pic uri={item} contentFit="contain" style={{ width: w, height: h, backgroundColor: '#f6f7fa' }} />
            </Pressable>
          )}
        />
      ) : (
        <View style={{ height: Math.round(w * 0.86), alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="image" size={32} color="#9aa3b5" />
        </View>
      )}
      <View pointerEvents="none" style={{ position: 'absolute', left: 12, top: 12, flexDirection: 'row', gap: 6 }}>
        {badges}
      </View>
      {photos.length > 1 && <Tag tone="dark" label={`${i + 1} / ${photos.length}`} style={{ position: 'absolute', right: 12, bottom: 12 }} />}
      <Modal visible={full !== null} transparent animationType="fade" onRequestClose={() => setFull(null)} statusBarTranslucent navigationBarTranslucent>
        <View style={{ flex: 1, backgroundColor: '#000' }}>
          <FlatList
            horizontal
            pagingEnabled
            data={photos}
            initialScrollIndex={full ?? 0}
            keyExtractor={(p, k) => p + k}
            showsHorizontalScrollIndicator={false}
            getItemLayout={(_, k) => ({ length: width, offset: width * k, index: k })}
            renderItem={({ item }) => <Image source={src(item)} contentFit="contain" style={{ width, height: '100%' }} />}
          />
          <Press onPress={() => setFull(null)} accessibilityLabel="Yopish" style={{ position: 'absolute', right: 16, top: ins.top + 12, width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="x" color="#fff" size={22} />
          </Press>
        </View>
      </Modal>
    </View>
  )
}

export function PromoCard({ promo }: { promo: Promo }) {
  return (
    <View style={{ flexDirection: 'row', gap: 12, borderWidth: 1, borderColor: '#bfe9cf', backgroundColor: C.greenTint, borderRadius: 18, padding: 14 }}>
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.green, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="tag" color="#fff" />
      </View>
      <View style={{ flex: 1 }}>
        <T s={11.5} w={800} ls={0.9} upper c={C.green}>
          Aksiya{promo.until ? ` · ${dateLong(promo.until + 'T12:00:00Z')}gacha` : ''}
        </T>
        <T w={700} mt={2}>
          {promo.body}
        </T>
      </View>
    </View>
  )
}

function ReportSheet({ title, reasons, withNote, onClose, send }: { title: string; reasons: string[]; withNote?: boolean; onClose: () => void; send: (reason: string, note: string) => ReturnType<typeof post> }) {
  const [reason, setReason] = useState(reasons[0])
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  return (
    <Sheet
      open
      title={title}
      onClose={onClose}
      footer={
        <Btn
          label="Yuborish"
          grow
          busy={busy}
          onPress={async () => {
            setBusy(true)
            const r = await send(reason, note)
            onClose()
            toast(r.ok ? 'Rahmat! Ma’muriyat tekshiradi.' : r.error)
          }}
        />
      }
    >
      <RadioList items={reasons} value={reason} onChange={setReason} />
      {withNote && (
        <>
          <Label opt="ixtiyoriy">Izoh</Label>
          <Input area maxLength={300} value={note} onChangeText={setNote} placeholder="Nima noto‘g‘ri?" />
        </>
      )}
    </Sheet>
  )
}

export function ReportButton({ listingId }: { listingId: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <LinkBtn icon="flag" label="Shikoyat qilish" c={C.muted} onPress={() => setOpen(true)} />
      {open && <ReportSheet title="E’lon haqida xabar berish" reasons={REPORT_REASONS} withNote onClose={() => setOpen(false)} send={(reason, note) => post('report/listing', { id: listingId, reason, note })} />}
    </>
  )
}
export const ChatReport = ({ id, onClose }: { id: string; onClose: () => void }) => <ReportSheet title="Shikoyat" reasons={CHAT_REPORT_REASONS} onClose={onClose} send={(reason) => post('report/chat', { id, reason, note: '' })} />

/** Sotuvchi bilan suhbatni ochadi (kerak bo‘lsa avval kirish so‘raladi). */
export function useOpenChat(path: string) {
  const [busy, setBusy] = useState(false)
  return {
    busy,
    open: async (t: { listingId?: string; businessId?: string }) => {
      if (busy || needLogin(path)) return
      setBusy(true)
      const r = await post<{ id: string }>('chats/open', t)
      setBusy(false)
      if (r.ok) go('/xabarlar/' + r.id)
      else toast(r.error)
    },
  }
}

export function BigTile({ icon, label, onPress, href, on, off }: { icon: IconName; label: string; onPress?: () => void; href?: string; on?: boolean; off?: boolean }) {
  const c = off ? C.muted : on ? '#fff' : C.link
  return (
    <Press href={href} onPress={onPress} accessibilityLabel={label} style={{ flex: 1, height: 68, borderRadius: 16, backgroundColor: off ? C.grey : on ? C.deep : C.tint, alignItems: 'center', justifyContent: 'center', gap: 5 }}>
      <Icon name={icon} size={22} color={c} />
      <T s={13} w={700} c={c} numberOfLines={1} adjustsFontSizeToFit>
        {label}
      </T>
    </Press>
  )
}
