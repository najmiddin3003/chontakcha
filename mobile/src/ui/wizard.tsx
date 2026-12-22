import AsyncStorage from '@react-native-async-storage/async-storage'
import { useEffect, useMemo, useState } from 'react'
import { BackHandler, useWindowDimensions, View } from 'react-native'
import { BUSINESS_TYPES, CATEGORIES, MAX_PHOTOS, UNITS } from '@shared/categories'
import { hourLabel, money } from '@shared/format'
import { areaById } from '@shared/geo'
import { EMPTY_LISTING, type BusinessInput, type ListingInput } from '@shared/seller-types'
import { DRAFT_KEY, go, replace } from '@/lib/actions'
import type { SellerBiz } from '@shared/api-types'
import { get, post, type Api } from '@/lib/api'
import { C, MAX_W } from '@/lib/theme'
import { Btn, Card, Checklist, Chip, Grad, H1, H2, HRow, Icon, LinkBtn, Muted, Note, Pic, T, Tag, Tile } from './core'
import { Err, Hint, Input, Label, MoneyInput, Seg, Select, SwitchRow } from './form'
import { AddTile, Photo, usePhotoPicker } from './photos'
import { Screen, TopBack } from './screen'
import { bizError, BizFields, fullPhone, localPhone } from './seller'
import { toast } from './toast'

const STEP = ['', 'Rasmlar', 'Ma’lumot', 'Sotuv shartlari', 'Ko‘rib chiqish', 'Biznes ma’lumotlari']

function emptyBiz(area: string, phone: string | null): BusinessInput {
  const a = areaById(area)
  return { name: '', category: BUSINESS_TYPES[0], phone: localPhone(phone), address: '', lat: a.lat, lng: a.lng, area: a.id, open_time: '09:00', close_time: '21:00', days: '1234567', about: '', logo_url: null, delivery: false, delivery_fee: null, delivery_eta: '', delivery_area: '' }
}

/** Yangi e’lon / tahrirlash: 3 qadam + ko‘rib chiqish; birinchi e’londa biznes ma’lumotlari ham so‘raladi. */
export function ListingWizard({ initial, business, phone, area }: { initial: ListingInput; business: SellerBiz | null; phone: string | null; area: string }) {
  const editing = Boolean(initial.id)
  const hasBiz = Boolean(business)
  const [step, setStep] = useState(1)
  const [d, setD] = useState<ListingInput>(initial)
  const [biz, setBiz] = useState<BusinessInput>(() => emptyBiz(area, phone))
  const [saving, setSaving] = useState<null | 'publish' | 'draft'>(null)
  const [err, setErr] = useState<string | null>(null)
  const [draft, setDraft] = useState<'loading' | 'none' | 'restored'>(editing ? 'none' : 'loading')
  const [similar, setSimilar] = useState<Api['similar'] | null>(null)
  const set = (p: Partial<ListingInput>) => setD((x) => ({ ...x, ...p }))

  // Tugallanmagan e’lon telefonda 7 kun saqlanadi.
  useEffect(() => {
    if (draft !== 'loading') return
    AsyncStorage.getItem(DRAFT_KEY)
      .then((raw) => {
        const j = JSON.parse(raw || 'null') as { d?: ListingInput; biz?: BusinessInput; t?: number } | null
        const ok = j?.d && Date.now() - (j.t || 0) < 7 * 86400000 && (j.d.title || j.d.photos?.length)
        if (ok) {
          setD({ ...EMPTY_LISTING, ...j.d })
          if (j.biz) setBiz((b) => ({ ...b, ...j.biz }))
        }
        setDraft(ok ? 'restored' : 'none')
      })
      .catch(() => setDraft('none'))
  }, [draft])
  useEffect(() => {
    if (editing || draft === 'loading') return
    const t = setTimeout(() => AsyncStorage.setItem(DRAFT_KEY, JSON.stringify({ d, biz, t: Date.now() })).catch(() => {}), 400)
    return () => clearTimeout(t)
  }, [d, biz, editing, draft])

  const { title, unit, category, id } = d
  useEffect(() => {
    let live = true
    const t = setTimeout(async () => {
      if (title.trim().length < 3) return setSimilar(null)
      const r = await get<Api['similar']>('similar?' + new URLSearchParams({ t: title.trim(), u: unit, k: category, x: id || '' })).catch(() => null)
      if (live) setSimilar(r && r.n > 0 ? r : null)
    }, 500)
    return () => {
      live = false
      clearTimeout(t)
    }
  }, [title, unit, category, id])

  // Android “orqaga”: oldingi qadamga qaytadi.
  useEffect(() => {
    const s = BackHandler.addEventListener('hardwareBackPress', () => {
      if (step === 1) return false
      setStep(step - 1)
      return true
    })
    return () => s.remove()
  }, [step])

  const problem = (s: number): string | null => {
    if (s === 1 && !d.photos.length) return 'Kamida bitta rasm qo‘shing'
    if (s === 2) {
      if (d.title.trim().length < 3) return 'Nomini yozing'
      if (!d.category) return 'Kategoriyani tanlang'
      if (!d.price) return 'Narxni yozing'
    }
    if (s === 5) return bizError(biz)
    return null
  }
  const next = () => {
    const e = problem(step)
    setErr(e)
    if (e) toast(e)
    else setStep(step + 1)
  }
  const submit = async (publish: boolean) => {
    const e = hasBiz ? null : problem(5)
    setErr(e)
    if (e) return toast(e)
    setSaving(publish ? 'publish' : 'draft')
    const r = await post<{ id: string; newBusiness: boolean }>('seller/listings/save', { listing: d, business: hasBiz ? null : { ...biz, phone: fullPhone(biz.phone) }, publish })
    setSaving(null)
    if (!r.ok) {
      setErr(r.error)
      toast(r.error)
      const f = r.field || ''
      if (f === 'photos') setStep(1)
      else if (['title', 'category', 'price'].includes(f)) setStep(2)
      else if (!hasBiz && ['name', 'address', 'phone', 'biz'].includes(f)) setStep(5)
      return
    }
    if (!editing) await AsyncStorage.removeItem(DRAFT_KEY).catch(() => {})
    if (!publish) {
      toast('Qoralama saqlandi')
      replace('/biznes/elonlar?tab=qoralama')
    } else if (editing) {
      toast('E’lon yangilandi')
      replace(`/e/${r.id}`)
    } else replace(`/biznes/tayyor/${r.id}${r.newBusiness ? '?yangi=1' : ''}`)
  }

  const last = hasBiz ? 4 : 5
  const kind = (k: ListingInput['kind']) => set({ kind: k, category: CATEGORIES.find((c) => c.id === d.category)?.kinds.includes(k) ? d.category : '', ...(k === 'product' ? { booking: false, condition: d.condition ?? 'new' } : { delivery: false, condition: null }) })

  return (
    <Screen
      key={step}
      nav={null}
      top={<TopBack fallback={hasBiz ? '/biznes' : '/'} close />}
      bar={
        <>
          {step > 1 && <Btn kind="outline" label="Orqaga" onPress={() => setStep(step - 1)} style={{ paddingHorizontal: 22 }} />}
          {step < last ? <Btn grow label={step === 3 ? 'Ko‘rib chiqish' : 'Davom etish'} onPress={next} /> : <Btn grow label={editing ? 'Saqlash' : 'E’lon qilish'} busy={saving === 'publish'} disabled={Boolean(saving)} onPress={() => submit(true)} />}
        </>
      }
    >
      <HRow gap={12}>
        <View style={{ flex: 1 }}>
          <H1>{editing ? 'E’lonni tahrirlash' : step <= 4 ? 'Yangi e’lon' : STEP[5]}</H1>
          <Muted>{step <= 3 ? `${step}/3 · ${STEP[step]}` : step === 4 ? 'Xaridorlar e’loningizni shunday ko‘radi' : 'Bir marta kiritiladi'}</Muted>
        </View>
        {step === 4 && <LinkBtn label="Tahrirlash" onPress={() => setStep(2)} />}
      </HRow>
      {step <= 3 && (
        <HRow gap={6} style={{ marginTop: 12 }}>
          {[1, 2, 3].map((i) => (
            <View key={i} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: C.line, overflow: 'hidden' }}>{i <= step && <Grad style={{ flex: 1 }} />}</View>
          ))}
        </HRow>
      )}
      {draft === 'restored' && step === 1 && (
        <Note tone="tint" icon="history" style={{ marginTop: 12 }}>
          <HRow gap={6} wrap>
            <T s={13.5}>Qoralama tiklandi.</T>
            <LinkBtn
              label="Yangidan boshlash"
              onPress={() => {
                setD(initial)
                setDraft('none')
                AsyncStorage.removeItem(DRAFT_KEY).catch(() => {})
              }}
            />
          </HRow>
        </Note>
      )}
      <View style={{ height: 16 }} />

      {step === 1 && (
        <>
          <Seg items={[{ value: 'product', label: 'Mahsulot', icon: 'box' }, { value: 'service', label: 'Xizmat', icon: 'wrench' }]} value={d.kind} onChange={kind} />
          <H2 mt={20}>Rasmlarni qo‘shing</H2>
          <T c={C.muted} mt={4}>
            Birinchi rasm — asosiy. {MAX_PHOTOS} tagacha.
          </T>
          <Photos photos={d.photos} set={(fn) => setD((x) => ({ ...x, photos: fn(x.photos) }))} />
          <Card style={{ marginTop: 16 }}>
            <T w={700}>Yaxshi rasm uchun</T>
            <Checklist items={['Yorug‘ joyda suratga oling', 'Mahsulot to‘liq ko‘rinsin', 'Fon oddiy va toza bo‘lsin']} />
          </Card>
        </>
      )}
      {step === 2 && <Info d={d} set={set} similar={similar} />}
      {step === 3 && <Terms d={d} set={set} business={business} />}
      {step === 4 && (
        <>
          <Preview d={d} biz={business ?? (biz.name ? biz : null)} />
          <Card style={{ marginTop: 12 }}>
            <T w={700}>Hammasi tayyor</T>
            <Checklist
              items={[
                [`${d.photos.length} ta rasm${d.photos.length < MAX_PHOTOS ? ` (yana ${MAX_PHOTOS - d.photos.length} tagacha qo‘shish mumkin)` : ''}`, d.photos.length > 0],
                'Nomi, kategoriya va narx',
                d.kind === 'product' ? (d.delivery ? 'Yetkazib berish shartlari' : 'Do‘kondan olib ketish') : d.booking ? 'Band qilish vaqtlari' : 'Xizmat shartlari',
                [`Manzil va telefon${hasBiz ? '' : ' — keyingi qadamda'}`, hasBiz],
              ]}
            />
          </Card>
          {!hasBiz && <Note style={{ marginTop: 12 }}>Birinchi e’londa biznes ma’lumotlarini bir marta kiritasiz.</Note>}
          {hasBiz && !editing && <Btn kind="ghost" block label="Qoralama saqlash" busy={saving === 'draft'} disabled={Boolean(saving)} onPress={() => submit(false)} style={{ marginTop: 12 }} />}
        </>
      )}
      {step === 5 && <BizFields b={biz} set={(p) => setBiz((x) => ({ ...x, ...p }))} />}
      <Err>{err}</Err>
    </Screen>
  )
}

function Photos({ photos, set }: { photos: string[]; set: (fn: (p: string[]) => string[]) => void }) {
  const { width } = useWindowDimensions()
  const size = Math.floor((Math.min(width, MAX_W) - 32 - 20) / 3)
  const left = MAX_PHOTOS - photos.length
  const pic = usePhotoPicker({ kind: 'l', limit: left, onUrl: (u) => set((p) => (p.length < MAX_PHOTOS ? [...p, u] : p)) })
  const move = (i: number, j: number) =>
    set((p) => {
      const c = [...p]
      ;[c[i], c[j]] = [c[j], c[i]]
      return c
    })
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 16 }}>
      {photos.map((p, i) => (
        <Photo key={p} uri={p} size={size} main={!i} onRemove={() => set((x) => x.filter((y) => y !== p))} onLeft={i ? () => move(i, i - 1) : undefined} onRight={i < photos.length - 1 ? () => move(i, i + 1) : undefined} />
      ))}
      {left > 0 && <AddTile size={size} label={photos.length ? 'Yana rasm' : 'Rasm qo‘shish'} busy={pic.busy > 0} onPress={pic.pick} />}
      {pic.sheet}
    </View>
  )
}

type StepProps = { d: ListingInput; set: (p: Partial<ListingInput>) => void }

function Info({ d, set, similar }: StepProps & { similar: Api['similar'] | null }) {
  const cats = useMemo(() => CATEGORIES.filter((c) => c.kinds.includes(d.kind)).map((c) => ({ value: c.id, label: c.name })), [d.kind])
  const spec = (i: number, p: Partial<{ k: string; v: string }>) => set({ specs: d.specs.map((x, j) => (j === i ? { ...x, ...p } : x)) })
  return (
    <>
      <Label first>Nomi</Label>
      <Input value={d.title} onChangeText={(title) => set({ title })} maxLength={80} placeholder={d.kind === 'product' ? 'Masalan: Kir yuvish mashinasi · 7 kg' : 'Masalan: Santexnik xizmati'} />
      <Hint>Xaridor qidiradigan so‘zlar bilan yozing</Hint>
      <Label>Kategoriya</Label>
      <Select title="Kategoriya" value={d.category} options={cats} onChange={(category) => set({ category })} />
      {d.kind === 'product' && (
        <>
          <Label>Holati</Label>
          <HRow>
            <Chip label="Yangi" on={d.condition !== 'used'} icon={d.condition !== 'used' ? 'check' : undefined} onPress={() => set({ condition: 'new' })} />
            <Chip label="Ishlatilgan" on={d.condition === 'used'} icon={d.condition === 'used' ? 'check' : undefined} onPress={() => set({ condition: 'used' })} />
          </HRow>
        </>
      )}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1.4 }}>
          <Label>Narx</Label>
          <MoneyInput value={d.price} onChange={(price) => set({ price })} />
        </View>
        <View style={{ flex: 1 }}>
          <Label>Birlik</Label>
          <Select title="Birlik" value={d.unit} options={UNITS.map((u) => ({ value: u, label: u }))} onChange={(unit) => set({ unit })} />
        </View>
      </View>
      {similar && (
        <Note tone="tint" icon="chart" style={{ marginTop: 12 }}>
          <View>
            <T s={13.5} w={700}>
              Yaqin atrofda: {money(similar.min)}
              {similar.max !== similar.min ? ` – ${money(similar.max)}` : ''} so‘m
            </T>
            <Muted>{similar.n} ta do‘konda o‘xshash e’lon bor</Muted>
          </View>
        </Note>
      )}
      <Label opt="ixtiyoriy">Tavsif</Label>
      <Input area value={d.description} onChangeText={(description) => set({ description })} maxLength={1500} placeholder="Holati, kafolat, rangi, o‘lchami…" />
      <Label opt="ixtiyoriy">Xususiyatlar</Label>
      {d.specs.map((s, i) => (
        <HRow key={i} gap={10} style={{ marginBottom: 8 }}>
          <Input value={s.k} placeholder="Rangi" maxLength={30} onChangeText={(k) => spec(i, { k })} style={{ flex: 1, minWidth: 0 }} />
          <Input value={s.v} placeholder="Oq" maxLength={60} onChangeText={(v) => spec(i, { v })} style={{ flex: 1, minWidth: 0 }} />
          <Btn kind="outline" h={52} icon="trash" a11y="O‘chirish" onPress={() => set({ specs: d.specs.filter((_, j) => j !== i) })} />
        </HRow>
      ))}
      {d.specs.length < 10 && <Btn kind="soft" sm icon="plus" label="Xususiyat qo‘shish" style={{ alignSelf: 'flex-start' }} onPress={() => set({ specs: [...d.specs, { k: '', v: '' }] })} />}
    </>
  )
}

const hours = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => ({ value: from + i, label: hourLabel(from + i) }))

function Terms({ d, set, business: b }: StepProps & { business: SellerBiz | null }) {
  return (
    <View style={{ gap: 12 }}>
      <Card>
        <SwitchRow on={d.available} onChange={(available) => set({ available })} label={d.kind === 'product' ? 'Sotuvda bor' : 'Hozir xizmat ko‘rsatamiz'} sub="O‘chirsangiz, e’lon “Tugagan” bo‘ladi" />
      </Card>
      {d.kind === 'product' ? (
        <Card>
          <SwitchRow on={d.delivery} onChange={(v) => set({ delivery: v, delivery_fee: v ? (d.delivery_fee ?? b?.delivery_fee ?? 0) : d.delivery_fee, delivery_eta: d.delivery_eta || b?.delivery_eta || '', delivery_area: d.delivery_area || b?.delivery_area || '' })} label="Yetkazib berish" sub="Do‘koningiz o‘zi olib boradi" />
          {d.delivery && (
            <>
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
                <View style={{ flex: 1 }}>
                  <Label first>Narxi, so‘m</Label>
                  <MoneyInput zero value={d.delivery_fee} onChange={(delivery_fee) => set({ delivery_fee })} />
                </View>
                <View style={{ flex: 1 }}>
                  <Label first>Vaqti</Label>
                  <Input value={d.delivery_eta} onChangeText={(delivery_eta) => set({ delivery_eta })} placeholder="1 kun ichida" maxLength={40} />
                </View>
              </View>
              <Hint>0 — bepul</Hint>
              <Label>Hudud</Label>
              <Input value={d.delivery_area} onChangeText={(delivery_area) => set({ delivery_area })} placeholder="Chortoq tumani" maxLength={60} />
            </>
          )}
        </Card>
      ) : (
        <Card>
          <SwitchRow on={d.booking} onChange={(booking) => set({ booking })} label="Band qilish" sub="Xaridor sana va vaqtni tanlab so‘rov yuboradi, siz tasdiqlaysiz" />
          {d.booking && (
            <>
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
                <View style={{ flex: 1 }}>
                  <Label first>Boshlanishi</Label>
                  <Select title="Boshlanishi" value={d.booking_start} options={hours(0, 23)} onChange={(h) => set({ booking_start: h, booking_end: Math.max(h + 1, d.booking_end) })} />
                </View>
                <View style={{ flex: 1 }}>
                  <Label first>Tugashi</Label>
                  <Select title="Tugashi" value={d.booking_end} options={hours(d.booking_start + 1, 24)} onChange={(booking_end) => set({ booking_end })} />
                </View>
              </View>
              <Label opt="ixtiyoriy, vergul bilan">Joylar</Label>
              <Input value={d.rooms} onChangeText={(rooms) => set({ rooms })} placeholder="Masalan: Umumiy zal, VIP xona" maxLength={200} />
              <Hint>Har bir joy bir vaqtda bitta band qabul qiladi.</Hint>
            </>
          )}
        </Card>
      )}
      {b && (
        <Card style={{ flexDirection: 'row', gap: 12 }}>
          <Tile icon="store" />
          <View style={{ flex: 1 }}>
            <T w={700}>Do‘kondan olib ketish</T>
            <Muted mt={4}>{b.address}</Muted>
          </View>
          <LinkBtn label="O‘zgartirish" onPress={() => go('/biznes/malumot')} style={{ alignSelf: 'flex-start' }} />
        </Card>
      )}
      <Note>Telefon va ish vaqti biznes profilingizdan olinadi.</Note>
    </View>
  )
}

function Preview({ d, biz }: { d: ListingInput; biz: { name: string; address: string } | null }) {
  return (
    <Card>
      <View>
        {d.photos[0] ? <Pic uri={d.photos[0]} style={{ width: '100%', aspectRatio: 1, borderRadius: 16 }} /> : null}
        {d.photos.length > 1 && <Tag tone="dark" label={`1 / ${d.photos.length}`} style={{ position: 'absolute', right: 12, bottom: 12 }} />}
      </View>
      <T s={26} w={800} mt={12}>
        {d.price ? money(d.price) : '—'}
        <T s={16} w={600} c={C.muted}>{`  ${d.unit}`}</T>
      </T>
      <T s={17} w={700} mt={4}>
        {d.title || 'Nomi'}
      </T>
      <HRow wrap gap={6} style={{ marginTop: 8 }}>
        {d.kind === 'product' && <Tag tone="blue" label={d.condition === 'used' ? 'Ishlatilgan' : 'Yangi'} />}
        <Tag tone={d.available ? 'green' : ''} dot={d.available} label={d.available ? 'Mavjud' : 'Tugagan'} />
        {d.delivery && <Tag icon="truck" label="Yetkaziladi" />}
        {d.booking && <Tag tone="blue" icon="cal" label="Band qilish" />}
      </HRow>
      <HRow gap={4} style={{ marginTop: 8 }}>
        <Icon name="checkc" size={16} color={C.green} />
        <T s={13} w={700} c={C.green}>
          Narx bugun tasdiqlangan
        </T>
      </HRow>
      {biz && (
        <Muted mt={8}>
          <T s={13} w={700}>
            {biz.name}
          </T>{' '}
          · {biz.address}
        </Muted>
      )}
    </Card>
  )
}
