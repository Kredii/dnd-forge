"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  RpgButton,
  RpgErrorMessage,
  RpgFieldLabel,
  RpgInput,
  RpgPanel,
  RpgPanelTitle,
} from "@/components/rpg-ui";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <main className="rpg-page flex min-h-screen items-center justify-center px-6 py-12">
      <section className="w-full max-w-md">
        <form
          onSubmit={handleLogin}
          className="rpg-shell rounded-[2rem] p-5 sm:p-8"
        >
          <RpgPanel>
            <RpgPanelTitle
              icon="🔐"
              title="Prihlásenie"
              subtitle="Prihlás sa do svojich character sheetov."
            />

            <div className="mt-6 space-y-4">
              <div>
                <RpgFieldLabel>Email</RpgFieldLabel>
                <RpgInput
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </div>

              <div>
                <RpgFieldLabel>Heslo</RpgFieldLabel>
                <RpgInput
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
              </div>
            </div>

            {error && <RpgErrorMessage>{error}</RpgErrorMessage>}

            <div className="mt-6 grid gap-3">
              <RpgButton type="submit" variant="primary" disabled={loading}>
                {loading ? "Prihlasujem..." : "Prihlásiť sa"}
              </RpgButton>

              <Link href="/register" className="text-center">
                <span className="text-sm font-semibold text-zinc-400 transition hover:text-amber-300">
                  Ešte nemáš účet? Registruj sa
                </span>
              </Link>
            </div>
          </RpgPanel>
        </form>
      </section>
    </main>
  );
}