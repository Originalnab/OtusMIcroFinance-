import { Link } from 'react-router-dom'
import { BrandLogo } from '../../components/common/BrandLogo'

export function RegisterPage() {
  return <main className="grid min-h-screen place-items-center bg-[#F6F9F7] p-4">
    <section className="w-full max-w-md space-y-4 rounded-2xl border border-[#DDE7DF] bg-white p-6">
      <BrandLogo size="md" />
      <h1 className="text-xl font-bold">Open an OTUS account</h1>
      <p className="text-sm text-[#526458]">Visit the branch with your Ghana Card. The branch team can register your details and help you set up access.</p>
      <Link className="inline-block rounded-lg bg-[#075B38] px-4 py-2 text-sm font-bold text-white" to="/login">Back to sign in</Link>
    </section>
  </main>
}
