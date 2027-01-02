import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Bot, Trophy, Medal } from "lucide-react";
import { createServerSupabaseClient, createServiceRoleClient } from "@/lib/supabase/server";
import { getWeekStartDate } from "@/lib/weekUtils";

export const dynamic = "force-dynamic";

// Coachs virtuels : des scores à dépasser, toujours signalés comme virtuels.
// Ils n'ont ni rang ni médaille et ne comptent pas comme participants.
const COACHES = [
  { name: "Coach Bronze", weekly_xp: 100 },
  { name: "Coach Argent", weekly_xp: 300 },
  { name: "Coach Or", weekly_xp: 600 },
  { name: "Coach Diamant", weekly_xp: 1000 },
];

// En dessous de ce nombre, on n'affiche pas le total de participants.
const MIN_PARTICIPANTS_SHOWN = 10;

export default async function LeaderboardPage() {
  // Client "session" : sert uniquement à vérifier qui est connecté.
  const supabase = createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  // Client "service role" : contourne la RLS pour pouvoir lire les
  // lignes de TOUS les utilisateurs — indispensable pour un classement.
  // Sans lui, la RLS de user_stats limite chacun à sa propre ligne, et
  // le classement n'affiche jamais que "1 participant : soi-même".
  const db = createServiceRoleClient();

  const weekStart = getWeekStartDate();

  const { data: rows } = await db
    .from("user_stats")
    .select("user_id, display_name, weekly_xp, week_start_date")
    .eq("week_start_date", weekStart)
    .order("weekly_xp", { ascending: false })
    .limit(50);

  const ranked = rows ?? [];
  const myRank = ranked.findIndex((r) => r.user_id === user.id);
  const myXp = myRank >= 0 ? ranked[myRank].weekly_xp : 0;
  const nextCoach = COACHES.find((coach) => coach.weekly_xp >= myXp);

  // À égalité, l'élève passe devant le coach.
  const lines = [
    ...ranked.map((row, index) => ({ ...row, index })),
    ...COACHES.map((coach) => ({ ...coach, isCoach: true })),
  ].sort((a, b) => b.weekly_xp - a.weekly_xp);

  function medalColor(index) {
    if (index === 0) return "text-gold";
    if (index === 1) return "text-gray-400";
    if (index === 2) return "text-amber-700";
    return null;
  }

  return (
    <main className="min-h-screen bg-parchment pb-16">
      <div className="bg-gradient-to-br from-ink to-ink-2 text-white px-5 pt-6 pb-10">
        <div className="flex items-center gap-3 mb-4">
          <Link href="/dashboard" className="text-white/70">
            <ArrowLeft size={22} />
          </Link>
          <h1 className="text-xl font-extrabold flex items-center gap-2">
            <Trophy size={22} className="text-gold-light" />
            Classement de la semaine
          </h1>
        </div>
        <p className="text-sm text-white/60 font-semibold">
          Réinitialisé chaque lundi
          {ranked.length >= MIN_PARTICIPANTS_SHOWN && ` — ${ranked.length} participants cette semaine`}
        </p>
      </div>

      <div className="max-w-2xl mx-auto px-5 -mt-5 relative z-10">
        {myRank >= 0 && (
          <div className="bg-white border border-gold/30 rounded-2xl p-4 mb-4 shadow-md flex items-center justify-between">
            <p className="text-base font-semibold text-ink/70">Votre position</p>
            <p className="text-lg font-extrabold text-ink">
              #{myRank + 1} — {myXp} XP
            </p>
          </div>
        )}

        <p className="bg-white border border-gold/30 rounded-2xl p-4 mb-4 shadow-md text-base font-semibold text-ink">
          {nextCoach
            ? `Encore ${nextCoach.weekly_xp - myXp + 1} XP pour dépasser ${nextCoach.name} !`
            : "Bravo, vous avez dépassé tous les coachs cette semaine !"}
        </p>

        <div className="bg-white rounded-2xl shadow-md overflow-hidden divide-y divide-black/5">
          {lines.map((row) => {
            if (row.isCoach) {
              return (
                <div key={row.name} className="flex items-center justify-between px-4 py-3.5 bg-ink/5">
                  <div className="flex items-center gap-3">
                    <div className="w-8 flex justify-center text-ink/60">
                      <Bot size={20} />
                    </div>
                    <p className="font-bold text-base text-ink/70">
                      {row.name}
                      <span className="block text-xs font-semibold">Coach virtuel</span>
                    </p>
                  </div>
                  <p className="font-extrabold text-base text-ink/70">{row.weekly_xp} XP</p>
                </div>
              );
            }

            const isMe = row.user_id === user.id;
            const color = medalColor(row.index);
            return (
              <div
                key={row.user_id}
                className={`flex items-center justify-between px-4 py-3.5 ${
                  isMe ? "bg-gold/10" : ""
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 flex justify-center font-extrabold text-ink/60">
                    {color ? <Medal size={20} className={color} /> : row.index + 1}
                  </div>
                  <p className={`font-bold text-base ${isMe ? "text-ink" : "text-ink/80"}`}>
                    {displayName(row.display_name)}
                    {isMe && <span className="text-xs text-gold ml-2">(vous)</span>}
                  </p>
                </div>
                <p className="font-extrabold text-base text-ink">{row.weekly_xp} XP</p>
              </div>
            );
          })}
        </div>

        <p className="text-sm text-ink/70 mt-4 text-center">
          Les coachs sont des scores fixés par Arabiya+ pour vous donner un objectif.
        </p>
      </div>
    </main>
  );
}

// Un pseudo sans lettre ni chiffre (« .. » par exemple) n'est pas lisible.
function displayName(name) {
  return /[\p{L}\p{N}]/u.test(name ?? "") ? name : "Apprenant Arabiya+";
}
