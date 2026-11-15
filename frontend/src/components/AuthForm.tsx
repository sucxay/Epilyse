"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { describeAuthError, getAuthCallbackUrl, getSupabaseBrowserClient } from "@/lib/supabase";

type AuthMode = "login" | "signup";

function EpilyseMark() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-accent/40 bg-accent/15 shadow-[0_0_24px_rgba(79,124,255,0.16)]">
        <span className="font-mono text-base font-bold text-accent">E</span>
      </div>
      <span className="text-base font-semibold tracking-tight text-white">Epilyse</span>
    </div>
  );
}

function CodeMapIllustration() {
  return (
    <div className="auth-map relative mt-12 hidden max-w-[650px] sm:block" aria-hidden="true">
      <div className="auth-map-glow absolute -inset-12 rounded-full bg-accent/10 blur-3xl" />
      <div className="auth-map-grid absolute inset-0 rounded-2xl opacity-30" />
      <div className="relative overflow-hidden rounded-2xl border border-white/[0.12] bg-[#10131a]/90 shadow-2xl shadow-black/40 backdrop-blur-xl">
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/15 text-accent">
              <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" stroke="currentColor" strokeWidth="1.6">
                <circle cx="6" cy="6" r="2" /><circle cx="18" cy="7" r="2" /><circle cx="12" cy="18" r="2" />
                <path d="m8 6.5 8 0M7.2 7.8l3.7 8.3m6-7.4-3.8 7.2" />
              </svg>
            </span>
            <div>
              <p className="text-xs font-medium text-white">Repository map</p>
              <p className="mt-0.5 text-[10px] text-muted-dark">A clearer view of your code</p>
            </div>
          </div>
          <span className="flex items-center gap-2 rounded-full border border-emerald-400/15 bg-emerald-400/[0.06] px-2.5 py-1 text-[10px] text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 auth-status-pulse" />
            Ready to explore
          </span>
        </div>

        <div className="relative h-[255px] overflow-hidden sm:h-[300px]">
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 650 300" fill="none">
            <path className="auth-map-line auth-map-line-a" d="M117 146 236 91l116 65 125-82M236 91l5 131 111-66 125 69M117 146l124 76 111-66" stroke="url(#map-line)" strokeWidth="1.2" />
            <path d="M117 146 236 91l116 65 125-82M236 91l5 131 111-66 125 69M117 146l124 76 111-66" stroke="rgba(255,255,255,.09)" strokeWidth="1" />
            <defs>
              <linearGradient id="map-line" x1="115" y1="90" x2="480" y2="230" gradientUnits="userSpaceOnUse">
                <stop stopColor="#7896ff" stopOpacity="0" /><stop offset=".52" stopColor="#7896ff" /><stop offset="1" stopColor="#8b77ff" stopOpacity="0" />
              </linearGradient>
            </defs>
          </svg>
          <div className="auth-map-node auth-map-node-one absolute left-[15%] top-[41%]">
            <span className="auth-map-node-dot bg-violet-300" /><span className="auth-map-node-label">entry point</span>
          </div>
          <div className="auth-map-node auth-map-node-two absolute left-[34%] top-[22%]">
            <span className="auth-map-node-dot bg-blue-300" /><span className="auth-map-node-label">module</span>
          </div>
          <div className="auth-map-node auth-map-node-three absolute left-[52%] top-[48%]">
            <span className="auth-map-node-dot auth-map-node-core bg-accent" /><span className="auth-map-node-label">dependency</span>
          </div>
          <div className="auth-map-node auth-map-node-four absolute left-[72%] top-[24%]">
            <span className="auth-map-node-dot bg-cyan-200" /><span className="auth-map-node-label">symbol</span>
          </div>
          <div className="auth-map-node auth-map-node-five absolute left-[73%] top-[69%]">
            <span className="auth-map-node-dot bg-indigo-300" /><span className="auth-map-node-label">module</span>
          </div>
          <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#0b0e14]/85 px-4 py-3 backdrop-blur-md">
            <div className="flex items-center gap-3">
              <span className="h-7 w-1 rounded-full bg-accent" />
              <div><p className="text-[11px] text-white">From files to relationships</p><p className="mt-0.5 text-[10px] text-muted-dark">Explore the structure behind your repository</p></div>
            </div>
            <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4 text-muted" stroke="currentColor" strokeWidth="1.7"><path d="M5 12h14m-6-6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </div>
        </div>
      </div>
    </div>
  );
}

function GithubIcon() {
  return (
    <svg aria-hidden="true" className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 .5a12 12 0 0 0-3.79 23.39c.6.11.82-.26.82-.58v-2.04c-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.09-.75.08-.74.08-.74 1.2.09 1.83 1.23 1.83 1.23 1.07 1.83 2.8 1.3 3.48.99.11-.77.42-1.3.76-1.6-2.66-.3-5.46-1.33-5.46-5.93 0-1.31.47-2.38 1.23-3.22-.12-.3-.53-1.52.12-3.17 0 0 1-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.3-1.55 3.3-1.23 3.3-1.23.65 1.65.24 2.87.12 3.17.76.84 1.23 1.91 1.23 3.22 0 4.61-2.8 5.62-5.47 5.92.43.37.81 1.1.81 2.22v3.29c0 .32.22.69.83.57A12 12 0 0 0 12 .5Z" />
    </svg>
  );
}

function EyeIcon({ hidden }: { hidden: boolean }) {
  return hidden ? (
    <svg aria-hidden="true" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
      <path d="M3 3l18 18M10.58 10.58a2 2 0 0 0 2.83 2.83M9.88 4.24A10.7 10.7 0 0 1 12 4c5 0 8.5 4 9.5 6-.42.84-1.32 2.1-2.7 3.05M6.23 6.23C3.85 7.58 2.7 9.42 2.5 10c1 2 4.5 6 9.5 6 1.18 0 2.27-.22 3.25-.59" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ) : (
    <svg aria-hidden="true" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
      <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
      <circle cx="12" cy="12" r="2.5" />
    </svg>
  );
}

function Field({
  id,
  label,
  type = "text",
  placeholder,
  autoComplete,
  action,
  value,
  onChange,
}: {
  id: string;
  label: string;
  type?: string;
  placeholder: string;
  autoComplete?: string;
  action?: React.ReactNode;
  value?: string;
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="text-xs font-medium text-ink">
          {label}
        </label>
        {action}
      </div>
      <input
        id={id}
        name={id}
        type={type}
        placeholder={placeholder}
        autoComplete={autoComplete}
        value={value}
        onChange={onChange}
        required
        className="h-11 w-full rounded-md border border-white/[0.1] bg-[#0d1117] px-3.5 text-sm text-ink outline-none transition-colors placeholder:text-muted-dark hover:border-white/[0.16] focus:border-accent focus:ring-2 focus:ring-accent/15"
      />
    </div>
  );
}

export function AuthForm({ mode }: { mode: AuthMode }) {
  const isLogin = mode === "login";
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setIsSubmitting(true);

    try {
      const formData = new FormData(event.currentTarget);
      const normalizedEmail = email.trim().toLowerCase();
      const password = String(formData.get("password") ?? "");
      const supabase = getSupabaseBrowserClient();

      if (isLogin) {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
        if (signInError) throw signInError;
        router.replace("/");
        return;
      }

      const fullName = String(formData.get("full-name") ?? "").trim();
      const confirmPassword = String(formData.get("confirm-password") ?? "");
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }

      const { data, error: signUpError } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo: getAuthCallbackUrl(),
        },
      });
      if (signUpError) throw signUpError;
      if (data.session) {
        router.replace("/");
      } else {
        setMessage("Check your email to verify your account before signing in.");
      }
    } catch (authError) {
      const authMessage = authError instanceof Error ? authError.message : "Authentication failed.";
      setError(
        mode === "signup" ? authMessage : describeAuthError(authMessage, mode),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="auth-scene relative min-h-screen w-full overflow-hidden bg-[#090b10] px-5 py-7 text-ink sm:px-8 sm:py-9 lg:px-12">
      <div className="auth-scene-glow auth-scene-glow-one" />
      <div className="auth-scene-glow auth-scene-glow-two" />
      <div className="auth-scene-grid" />

      <div className="relative z-10 mx-auto grid min-h-[calc(100vh-3.5rem)] w-full max-w-[1440px] items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(380px,460px)] lg:gap-20">
        <section className="auth-copy flex flex-col justify-center py-4 lg:min-h-[700px] lg:py-10">
          <Link href="/login" className="mb-12 inline-flex w-fit" aria-label="Epilyse home">
            <EpilyseMark />
          </Link>
          <div className="max-w-[760px]">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-accent/20 bg-accent/[0.08] px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-blue-200 sm:text-[11px]">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-300 auth-status-pulse" />
              Repository intelligence for every engineer
            </div>
            <h1 className="auth-headline max-w-[760px] text-[clamp(2.8rem,6.5vw,6.3rem)] font-medium leading-[0.98] tracking-[-0.065em] text-white">
              See how your<br className="hidden xl:block" /> codebase <span className="auth-headline-accent">really works.</span>
            </h1>
            <p className="auth-subheadline mt-6 max-w-[570px] text-sm leading-7 text-[#a0a8b7] sm:text-base sm:leading-8">
              Trace the connections behind your code. Explore dependencies, understand structure, and move through your repository with confidence.
            </p>
          </div>

          <CodeMapIllustration />

          <div className="mt-8 hidden items-center gap-3 text-[11px] text-muted-dark sm:flex">
            <span className="h-px w-8 bg-white/15" />
            <span>Less guesswork. More context.</span>
          </div>
        </section>

        <div className="mx-auto w-full max-w-[460px]">
        <section className="auth-card-enter w-full rounded-2xl border border-white/[0.1] bg-[#11151c]/90 p-6 shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-9 lg:my-8">
          <div className="mb-8">
            <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
              {isLogin ? "Your workspace awaits" : "Start with your repository"}
            </p>
            <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-[28px]">
              {isLogin ? "Welcome back" : "Create your account"}
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              {isLogin
                ? "Sign in to pick up where your code takes you."
                : "Create an account and bring your codebase into focus."}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <Field
                id="full-name"
                label="Full name"
                placeholder="Ada Lovelace"
                autoComplete="name"
              />
            )}

            <Field
              id="email"
              label="Email"
              type="email"
              placeholder="you@company.com"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value.trim())}
            />

            <Field
              id="password"
              label="Password"
              type={showPassword ? "text" : "password"}
              placeholder={isLogin ? "Enter your password" : "Create a password"}
              autoComplete={isLogin ? "current-password" : "new-password"}
              action={
                isLogin ? (
                  <Link href="#forgot-password" className="text-xs text-accent transition-colors hover:text-accent-hover">
                    Forgot password?
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    className="inline-flex items-center gap-1.5 text-xs text-muted transition-colors hover:text-ink"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    <EyeIcon hidden={!showPassword} />
                    {showPassword ? "Hide" : "Show"}
                  </button>
                )
              }
            />

            {!isLogin && (
              <Field
                id="confirm-password"
                label="Confirm password"
                type={showPassword ? "text" : "password"}
                placeholder="Repeat your password"
                autoComplete="new-password"
              />
            )}

            {isLogin && (
              <label className="flex items-center gap-2.5 pt-1 text-xs text-muted">
                <input
                  type="checkbox"
                  name="remember"
                  className="h-3.5 w-3.5 rounded border-white/20 bg-[#0d1117] text-accent accent-accent focus:ring-accent/30"
                />
                <span>Remember me</span>
              </label>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="group flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-accent text-sm font-semibold text-white shadow-[0_8px_24px_rgba(79,124,255,0.2)] transition-all hover:-translate-y-0.5 hover:bg-accent-hover hover:shadow-[0_12px_30px_rgba(79,124,255,0.28)] focus:outline-none focus:ring-2 focus:ring-accent/50 disabled:cursor-wait disabled:opacity-60"
            >
              {isSubmitting ? "Please wait..." : isLogin ? "Sign in to Epilyse" : "Create account"}
              {!isSubmitting && <span className="transition-transform group-hover:translate-x-1">→</span>}
            </button>
            {error && (
              <p role="alert" className="text-xs leading-5 text-danger">
                {error}
              </p>
            )}
            {message && (
              <p role="status" className="text-xs leading-5 text-muted">
                {message}
              </p>
            )}
          </form>

          <div className="my-6 flex items-center gap-3">
            <span className="h-px flex-1 bg-white/[0.08]" />
            <span className="text-[10px] uppercase tracking-[0.18em] text-muted-dark">or continue with</span>
            <span className="h-px flex-1 bg-white/[0.08]" />
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={async () => {
              setError("");
              setMessage("");
              setIsSubmitting(true);
              try {
                const { error: oauthError } = await getSupabaseBrowserClient().auth.signInWithOAuth({
                  provider: "github",
                  options: { redirectTo: getAuthCallbackUrl() },
                });
                if (oauthError) throw oauthError;
              } catch (authError) {
                setError(
                  describeAuthError(
                    authError instanceof Error ? authError.message : "Authentication failed.",
                    mode,
                  ),
                );
                setIsSubmitting(false);
              }
            }}
            className="flex h-12 w-full items-center justify-center gap-2.5 rounded-lg border border-white/[0.12] bg-white/[0.025] text-sm font-medium text-ink transition-all hover:border-white/[0.2] hover:bg-white/[0.06] focus:outline-none focus:ring-2 focus:ring-white/10"
          >
            <GithubIcon />
            Continue with GitHub
          </button>
        </section>

        <div className="text-center">
        <p className="mt-6 text-sm text-muted">
          {isLogin ? "New to Epilyse?" : "Already have an account?"}{" "}
          <Link
            href={isLogin ? "/signup" : "/login"}
            className="font-medium text-accent transition-colors hover:text-accent-hover"
          >
            {isLogin ? "Create account" : "Log in"}
          </Link>
        </p>

        <p className="mt-7 text-[11px] leading-5 text-muted-dark">
          Secure sign-in, built for your code.
        </p>
        </div>
        </div>
      </div>
    </main>
  );
}
