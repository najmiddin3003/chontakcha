import { EMPTY_LISTING } from '@shared/seller-types'
import { useApi } from '@/lib/api'
import { useStore } from '@/lib/store'
import { Gate, Screen, TopBack } from '@/ui/screen'
import { useSellerGate } from '@/ui/seller'
import { ListingWizard } from '@/ui/wizard'

export default function NewListing() {
  const { token, area } = useStore()
  const gate = useSellerGate('/biznes/elon/yangi')
  const panel = useApi('panel', token ? 'seller/panel' : null)
  const me = useApi('me', token ? 'me' : null)
  if (!gate && panel.data !== undefined && me.data) return <ListingWizard initial={EMPTY_LISTING} business={panel.data?.biz ?? null} phone={me.data.me.phone} area={area} />
  return (
    <Screen nav={null} top={<TopBack close />} title="Yangi e’lon">
      {gate ?? <Gate q={panel.error ? panel : me} />}
    </Screen>
  )
}
