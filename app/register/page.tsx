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

export default function RegisterPage() {
  const router = useRouter();
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    const { error } = await supabase.auth.signUp({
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
          onSubmit={handleRegister}
          className="rpg-shell rounded-[2rem] p-5 sm:p-8"
        >
          <RpgPanel>
            <RpgPanelTitle
              icon="🧙"
              title="Registrácia"
              subtitle="Vytvor si účet pre D&D Forge."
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
                  minLength={6}
                />
              </div>
            </div>

            {error && <RpgErrorMessage>{error}</RpgErrorMessage>}

            <div className="mt-6 grid gap-3">
              <RpgButton type="submit" variant="primary" disabled={loading}>
                {loading ? "Vytváram účet..." : "Vytvoriť účet"}
              </RpgButton>

              <Link href="/login" className="text-center">
                <span className="text-sm font-semibold text-zinc-400 transition hover:text-amber-300">
                  Už máš účet? Prihlás sa
                </span>
              </Link>
            </div>
          </RpgPanel>
        </form>
      </section>
    </main>
  );
}