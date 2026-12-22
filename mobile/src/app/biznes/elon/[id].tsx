import { useLocalSearchParams } from 'expo-router'
import { useApi } from '@/lib/api'
import { useStore } from '@/lib/store'
import { Gate, Screen, TopBack } from '@/ui/screen'
import { useSellerGate } from '@/ui/seller'
import { ListingWizard } from '@/ui/wizard'

export default function EditListing() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { token, area } = useStore()
  const gate = useSellerGate(`/biznes/elon/${id}`)
  const q = useApi('sellerListing', token ? `seller/listings/${id}` : null)
  if (!gate && q.data) return <ListingWizard key={id} initial={q.data.input} business={q.data.biz} phone={null} area={area} />
  return (
    <Screen nav={null} top={<TopBack fallback="/biznes/elonlar" close />} title="E’lonni tahrirlash">
      {gate ?? <Gate q={q} />}
    </Screen>
  )
}
