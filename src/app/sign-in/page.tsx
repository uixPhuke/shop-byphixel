import { StoreHeader } from '@/components/store-header';
import { StoreFooter } from '@/components/store-footer';
import Link from 'next/link';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const messages: Record<string, string> = {
  'check-email': 'Check your inbox to confirm your email address.',
  'auth-failed': 'We could not complete sign-in. Please try again.',
  'invalid-request': 'Enter a valid email and a password of at least 8 characters.',
  'provider-unavailable': 'Sign-in is being configured. Try email sign-in instead.',
};

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ message?: string; next?: string }> }) {
  const params = await searchParams;
  let signedIn = false;
  try {
    const supabase = await createSupabaseServerClient();
    signedIn = Boolean((await supabase.auth.getClaims()).data?.claims);
  } catch {
    // The page remains useful before environment credentials are added.
  }

  return (
    <main id="main-content" tabIndex={-1} className="min-h-screen bg-ink text-paper">
      <StoreHeader returnTo="/account" />
      <div className="account-entry mx-auto grid max-w-6xl px-5 lg:grid-cols-2">
        <section className="self-center py-8 md:p-10">
          <h1 className="dot-display text-4xl md:text-6xl">Your account</h1>
          <p className="mt-4 text-sm text-muted">Track orders and manage your delivery addresses.</p>
        </section>
      <section className="flex items-center justify-center border-t border-line px-5 py-14 lg:border-l lg:border-t-0 md:px-10">
        <div className="w-full max-w-md">
          <p className="pixel-label mb-3 text-[10px] uppercase text-accent">Account</p>
          <h2 className="mb-3 text-3xl tracking-tight">{signedIn ? 'You’re signed in.' : 'Welcome back.'}</h2>
          {signedIn ? (
            <form action="/api/auth/sign-out" method="post" className="mt-8">
              <button className="w-full bg-accent px-5 py-4 text-sm font-semibold text-ink transition-colors hover:bg-accent-hover">Sign out</button>
            </form>
          ) : (
            <>
              <p className="mb-8 text-sm leading-6 text-muted">Sign in to keep your finds close. </p>
              {params.message && messages[params.message] && <p role="status" className="mb-5 border border-line bg-surface px-4 py-3 text-sm text-paper">{messages[params.message]}</p>}
              <a href={`/api/auth/google?next=${encodeURIComponent(params.next ?? '/')}`} className="mb-6 flex w-full items-center justify-center border border-line px-5 py-3.5 text-sm transition-colors hover:border-accent hover:text-accent focus-visible:border-accent">Continue with Google <span aria-hidden="true" className="ml-2">↗</span></a>
              <div className="mb-6 flex items-center gap-4 text-[10px] uppercase tracking-[0.14em] text-muted"><span className="h-px flex-1 bg-line" />or use email<span className="h-px flex-1 bg-line" /></div>
              <form action="/api/auth/email" method="post" className="space-y-4">
                <input type="hidden" name="next" value={params.next ?? '/'} />
                <label className="block text-xs text-muted" htmlFor="email">Email address</label>
                <input id="email" name="email" type="email" autoComplete="email" required maxLength={254} className="-mt-3 w-full border border-line bg-surface px-4 py-3.5 text-sm text-paper placeholder:text-muted focus-visible:border-accent" placeholder="you@example.com" />
                <label className="block pt-2 text-xs text-muted" htmlFor="password">Password</label>
                <input id="password" name="password" type="password" autoComplete="current-password" required minLength={8} maxLength={128} className="-mt-3 w-full border border-line bg-surface px-4 py-3.5 text-sm text-paper placeholder:text-muted focus-visible:border-accent" placeholder="At least 8 characters" />
                <div className="grid grid-cols-2 gap-3 pt-3">
                  <button name="intent" value="sign-in" className="bg-accent px-4 py-3.5 text-sm font-semibold text-ink transition-colors hover:bg-accent-hover">Sign in</button>
                  <button name="intent" value="sign-up" className="border border-line px-4 py-3.5 text-sm transition-colors hover:border-accent hover:text-accent">Create account</button>
                </div>
              </form>
            </>
          )}
          <p className="mt-7 text-xs leading-5 text-muted">No account needed to browse or check out as a guest.</p>
          <Link href="/" className="mt-8 inline-flex min-h-6 items-center text-xs text-muted underline decoration-line underline-offset-4 hover:text-accent">← Back to byphixel</Link>
        </div>
      </section>
      </div>
      <StoreFooter />
    </main>
  );
}
