import { redirect } from 'next/navigation'

// Legacy route — /buyer/explore was an early placeholder before the retailer
// section was renamed. Anyone hitting it (old bookmarks, past emails,
// pre-existing sessions signed in before the redirect was fixed) is silently
// forwarded to the real dashboard so they don't land on a dead shell page.
export const dynamic = 'force-dynamic'

export default function Page() {
  redirect('/retailer/dashboard')
}
