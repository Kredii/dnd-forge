"use client";

import { useRouter } from "next/navigation";
import { RpgButton } from "@/components/rpg-ui";
import { createClient } from "@/lib/supabase/client";

export default function LogoutButton() {
  const router = useRouter();
  const supabase = createClient();

  async function logout() {
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <RpgButton onClick={logout}>
      Odhlásiť
    </RpgButton>
  );
}