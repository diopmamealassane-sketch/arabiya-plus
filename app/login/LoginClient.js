"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function LoginClient() {
  const router = useRouter();
  const supabase = createClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [resendState, setResendState] = useState("idle"); // idle, sending, sent, error

  // /auth/confirm et /auth/callback renvoient ici quand le lien reçu par
  // email ne fonctionne plus (expiré ou déjà utilisé).
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("error")) {
      setError(
        "Ce lien a expiré ou a déjà été utilisé. Connectez-vous : si votre compte n'est pas encore activé, nous vous proposerons un nouveau lien."
      );
    }
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setNeedsConfirmation(false);
    setResendState("idle");
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    setLoading(false);
    if (error?.code === "email_not_confirmed" || error?.message === "Email not confirmed") {
      setNeedsConfirmation(true);
      return;
    }
    if (error) {
      setError("Identifiants incorrects. Vérifiez votre email et mot de passe.");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  async function handleResend() {
    setResendState("sending");
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: `${baseUrl}/auth/callback?next=/dashboard` },
    });
    setResendState(error ? "error" : "sent");
  }

  return (
    <main className="geo-bg min-h-screen flex items-center justify-center px-4">
      <form onSubmit={handleSubmit} className="bg-parchment text-ink rounded-2xl p-8 w-full max-w-sm float-in">
        <Link href="/" className="block">
          <img src="/logo-mark.png" alt="Arabiya+" className="h-48 w-auto mx-auto mb-5" />
        </Link>
        <h1 className="text-xl font-bold mb-6">Se connecter</h1>
        <label className="block text-base font-semibold mb-1">Email</label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full border-2 border-black/10 rounded-xl px-3 py-2 mb-4"
        />
        <label className="block text-base font-semibold mb-1">Mot de passe</label>
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full border-2 border-black/10 rounded-xl px-3 py-2 mb-2"
        />
        <p className="text-sm text-right mb-4">
          <Link href="/mot-de-passe-oublie" className="underline opacity-70 hover:opacity-100">
            Mot de passe oublié ?
          </Link>
        </p>
        {error && <p role="alert" className="text-rust text-base mb-4">{error}</p>}
        {needsConfirmation && (
          <div role="alert" className="border-2 border-gold rounded-xl p-4 mb-4 text-base">
            <p className="font-bold mb-1">Votre compte n'est pas encore activé</p>
            <p className="mb-3">
              Ouvrez l'email d'Arabiya+ et touchez « Activer mon compte ».
              Pensez à regarder dans vos spams.
            </p>
            {resendState === "sent" ? (
              <p className="font-semibold text-teal">Nouvel email envoyé !</p>
            ) : (
              <button
                type="button"
                onClick={handleResend}
                disabled={resendState === "sending"}
                className="underline font-semibold disabled:opacity-50"
              >
                {resendState === "sending" ? "Envoi…" : "Recevoir un nouvel email"}
              </button>
            )}
            {resendState === "error" && (
              <p className="text-rust mt-2">
                Envoi impossible pour l'instant. Réessayez dans quelques minutes.
              </p>
            )}
          </div>
        )}
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-gradient-to-b from-gold-light to-gold text-[#241A02] font-bold py-3 rounded-xl disabled:opacity-50"
        >
          {loading ? "Connexion…" : "Se connecter"}
        </button>
        <p className="text-base text-center mt-4 opacity-70">
          Pas de compte ? <Link href="/signup" className="underline">Inscrivez-vous</Link>
        </p>
      </form>
    </main>
  );
}
