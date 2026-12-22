import { View } from 'react-native'
import { parseSearch, searchHref } from '@shared/search'
import { go } from '@/lib/actions'
import { useApi } from '@/lib/api'
import { C } from '@/lib/theme'
import { ResultsMap } from '@/ui/results-map'
import { Gate, Screen } from '@/ui/screen'
import { SearchTop } from '@/ui/search'

const EMPTY = parseSearch({})

export default function MapTab() {
  const q = useApi('map', 'map')
  return (
    <Screen fixed pad={false} top={<SearchTop s={EMPTY} onApply={(s) => go(searchHref({ ...s, view: 'xarita' }))} />}>
      {q.data ? <ResultsMap items={q.data.items} /> : <View style={{ flex: 1, backgroundColor: C.bg }}><Gate q={q} /></View>}
    </Screen>
  )
}
