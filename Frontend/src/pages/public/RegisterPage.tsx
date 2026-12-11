import { PageHero } from '../../components/common/PageHero'
import { Link } from 'react-router-dom'
import { BrandLogo } from '../../components/common/BrandLogo'

export function RegisterPage() {
  return <main className="grid min-h-screen place-items-center bg-[#F6F9F7] p-4">
    <section className="w-full max-w-md space-y-4 rounded-2xl border border-[#DDE7DF] bg-white p-6">
      <BrandLogo size="md" />
      <PageHero image="02-proudly-ghanaian" title="Open an OTUS account" caption="Start with a visit to the branch." />
      <p className="text-sm text-[#526458]">Visit the branch with your Ghana Card. The branch team will register your details, review your identity and explain how to set up sign-in access.</p>
      <Link className="inline-block rounded-lg bg-[#075B38] px-4 py-2 text-sm font-bold text-white" to="/login">Back to sign in</Link>
    </section>
  </main>
}
