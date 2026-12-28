import { NextResponse } from "next/server";
import { createServerSupabaseClient, createServiceRoleClient } from "@/lib/supabase/server";

// Met à jour le nom (certificats) et le pseudo (classement).
// user_stats n'est pas modifiable depuis le navigateur (RLS) : on passe donc
// par le service role, toujours limité à l'utilisateur connecté.
export async function POST(request) {
  const supabase = createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const fullName = clean(body?.fullName);
  const displayName = clean(body?.displayName);

  if (fullName.length < 2 || fullName.length > 60) {
    return NextResponse.json({ error: "Le nom doit contenir de 2 à 60 caractères." }, { status: 400 });
  }
  if (displayName.length < 2 || displayName.length > 24) {
    return NextResponse.json({ error: "Le pseudo doit contenir de 2 à 24 caractères." }, { status: 400 });
  }

  const db = createServiceRoleClient();

  const { error: statsError } = await db
    .from("user_stats")
    .update({ display_name: displayName })
    .eq("user_id", user.id);

  const { error: userError } = statsError
    ? {}
    : await db.auth.admin.updateUserById(user.id, {
        user_metadata: {
          ...user.user_metadata,
          full_name: fullName,
          display_name: displayName,
        },
      });

  if (statsError || userError) {
    return NextResponse.json({ error: "Enregistrement impossible. Réessayez dans un instant." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

function clean(value) {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
}
