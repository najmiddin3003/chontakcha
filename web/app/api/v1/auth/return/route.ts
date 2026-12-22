/** Telegram botdagi “Ilovaga qaytish” tugmasi: telefonda ilovani ochadi. */
export function GET() {
  return new Response(null, { status: 302, headers: { location: 'chontakcha://kirish' } })
}
