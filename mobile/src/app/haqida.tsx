import Constants from 'expo-constants'
import { Image } from 'expo-image'
import { Btn, Muted, T } from '@/ui/core'
import { Head, P, Page } from '@/ui/prose'

export default function About() {
  return (
    <Page title="Ilova haqida">
      <Image source={require('@assets/brand/logo_word.png')} style={{ height: 30, width: 196 }} contentFit="contain" accessibilityLabel="Cho‘ntakcha" />
      <P mt={16}>
        <T w={700}>Cho‘ntakcha</T> — har doim cho‘ntagingizda foyda. Yaqin atrofdagi do‘konlar narxlarini solishtiring, eng arzon va eng yaqin taklifni toping, sotuvchi bilan to‘g‘ridan-to‘g‘ri yozishing.
      </P>
      <P>Versiya {Constants.expoConfig?.version}. Hozircha Chortoq, Namangan, Uychi va Uchqo‘rg‘on hududlarida.</P>
      <Head>Biznesingiz bormi?</Head>
      <P mt={0}>Mahsulot va xizmatlaringizni joylang — yaqin atrofdagi xaridorlar sizni topadi.</P>
      <Btn kind="soft" label="E’lon berish" href="/biznes/elon/yangi" style={{ marginTop: 12, alignSelf: 'flex-start' }} />
      <Muted mt={16}>Xarita ma’lumotlari: © OpenStreetMap hissadorlari.</Muted>
    </Page>
  )
}
