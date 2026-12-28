import Link from "next/link";
import { redirect } from "next/navigation";
import {
  AlertTriangle, ArrowLeft, ArrowRight, ChevronDown, ChevronRight, UserRound,
} from "lucide-react";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { LogoutButton, PasswordForm, ProfileForm } from "./CompteForms";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Mon compte",
  robots: { index: false, follow: false },
};

export default async function ComptePage({ searchParams }) {
  const supabase = createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const [{ data: stats }, { data: subscription }, { count: completedLessons }] =
    await Promise.all([
      supabase
        .from("user_stats")
        .select("display_name, xp_total, streak_count")
        .eq("user_id", user.id)
        .single(),
      supabase
        .from("subscriptions")
        .select("status, stripe_customer_id")
        .eq("user_id", user.id)
        .single(),
      supabase
        .from("user_progress")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("status", "completed"),
    ]);

  const isPremium = subscription?.status === "active";
  const pastDue = subscription?.status === "past_due";
  // Un ancien abonné garde l'accès à ses factures.
  const hasStripeAccount = isPremium || pastDue || !!subscription?.stripe_customer_id;
  const portalError = searchParams?.abonnement === "indisponible";
  const displayName = stats?.display_name || user.user_metadata?.display_name || "";

  return (
    <main className="min-h-screen bg-parchment text-ink pb-16">
      <div className="bg-gradient-to-br from-ink to-ink-2 text-white px-5 pt-6 pb-10">
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <Link href="/dashboard" aria-label="Retour au tableau de bord" className="text-white/70">
            <ArrowLeft size={22} />
          </Link>
          <h1 className="text-xl font-extrabold flex items-center gap-2">
            <UserRound size={22} className="text-gold-light" />
            Mon compte
          </h1>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-5 -mt-5 relative z-10 grid gap-4">
        {portalError && (
          <p role="alert" className="bg-white border border-red-300 rounded-2xl p-4 shadow-md text-red-600 font-bold">
            Votre espace abonnement n'a pas pu s'ouvrir.{" "}
            <Link href="/contact" className="underline">
              Écrivez-nous
            </Link>{" "}
            : nous modifierons ou résilierons votre abonnement pour vous.
          </p>
        )}

        {pastDue && (
          <PortalForm className="bg-white border border-red-300 rounded-2xl p-4 shadow-md flex items-center gap-3 text-red-600 font-bold">
            <AlertTriangle size={20} className="shrink-0" />
            <span className="flex-1">Votre dernier paiement a échoué. Mettre ma carte à jour</span>
            <ArrowRight size={18} className="shrink-0" />
          </PortalForm>
        )}

        <section className="bg-white border border-gold/30 rounded-2xl p-5 shadow-md">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="min-w-0">
              <p className="font-extrabold text-lg break-words">{displayName || "Apprenant Arabiya+"}</p>
              <p className="text-sm text-ink/70 font-semibold break-all">{user.email}</p>
            </div>
            <span className="bg-gold/20 text-sm font-extrabold px-3 py-1 rounded-full shrink-0">
              {isPremium || pastDue ? "Premium" : "Gratuit"}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <Stat value={completedLessons ?? 0} label="Leçons" />
            <Stat value={stats?.xp_total ?? 0} label="XP" />
            <Stat value={stats?.streak_count ?? 0} label="Jours de suite" />
          </div>
        </section>

        {!isPremium && !pastDue && (
          <Link
            href="/pricing"
            className="bg-gradient-to-b from-gold-light to-gold text-[#241A02] font-extrabold px-4 py-3 rounded-xl flex items-center justify-center gap-1.5"
          >
            Découvrir Premium <ArrowRight size={16} />
          </Link>
        )}

        <Panel title="Modifier mon profil">
          <ProfileForm
            initialFullName={user.user_metadata?.full_name || ""}
            initialDisplayName={displayName}
          />
        </Panel>

        <Panel title="Changer mon mot de passe">
          <PasswordForm />
        </Panel>

        <LogoutButton />

        <nav aria-label="Aide et informations" className="mt-4 text-sm font-semibold text-ink/70 divide-y divide-ink/10">
          <Row href="/contact">Aide et contact</Row>
          <Row href="/cgv">Conditions générales de vente</Row>
          <Row href="/politique-confidentialite">Confidentialité</Row>
          <Row href="/contact">Demander la suppression de mon compte</Row>
          {/* Discret, mais toujours visible et avec le mot « résilier » :
              c'est exigé par l'article L215-1-1 du Code de la consommation. */}
          {hasStripeAccount && (
            <PortalForm className="py-3 flex items-center justify-between">
              Gérer ou résilier mon abonnement <ChevronRight size={16} className="shrink-0" />
            </PortalForm>
          )}
        </nav>
      </div>
    </main>
  );
}

function Stat({ value, label }) {
  return (
    <div className="bg-ink/5 rounded-xl py-3">
      <p className="text-xl font-extrabold">{value}</p>
      <p className="text-xs text-ink/70 font-semibold">{label}</p>
    </div>
  );
}

function Panel({ title, children }) {
  return (
    <details className="group bg-white border border-gold/30 rounded-2xl shadow-md">
      <summary className="p-5 font-bold cursor-pointer list-none [&::-webkit-details-marker]:hidden flex items-center justify-between">
        {title}
        <ChevronDown size={20} className="transition group-open:rotate-180" />
      </summary>
      <div className="px-5 pb-5">{children}</div>
    </details>
  );
}

function Row({ href, children }) {
  return (
    <Link href={href} className="py-3 flex items-center justify-between">
      {children} <ChevronRight size={16} className="shrink-0" />
    </Link>
  );
}

// Un formulaire plutôt qu'un lien : l'accès à Stripe est créé au moment du clic.
function PortalForm({ className, children }) {
  return (
    <form action="/api/portail-abonnement" method="post">
      <button type="submit" className={`w-full text-left ${className}`}>
        {children}
      </button>
    </form>
  );
}
