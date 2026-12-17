import type { Metadata } from "next";
import { SignInForm } from "@/components/auth/SignInForm";
import { BrandMark } from "@/components/layout/BrandMark";

export const metadata: Metadata = {
  title: "Sign in",
};

export default function SignInPage() {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <section className="hidden flex-col bg-navy-900 p-10 text-white lg:flex xl:p-16">
        <BrandMark />
        <div className="my-auto max-w-md">
          <p className="text-xs font-semibold uppercase tracking-wider text-gold-400">Member portal</p>
          <p className="mt-3 text-3xl font-semibold leading-tight xl:text-4xl">
            Your savings, loans and statements in one place.
          </p>
          <p className="mt-4 text-navy-50/80">
            Check balances, follow your loan repayments and download statements any time.
          </p>
        </div>
      </section>

      <main className="flex items-center justify-center bg-canvas p-6 sm:p-10">
        <div className="w-full max-w-sm">
          <div className="mb-8 text-navy-900 lg:hidden">
            <BrandMark />
          </div>
          <h1 className="text-2xl font-semibold text-navy-900">Sign in</h1>
          <p className="mb-6 mt-1 text-sm text-muted">Use your member number and password.</p>
          <div className="rounded-lg border border-line bg-white p-5 sm:p-6">
            <SignInForm redirectTo="/" />
          </div>
        </div>
      </main>
    </div>
  );
}
