"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

// Fautes de frappe courantes : l'email n'arriverait jamais.
const DOMAIN_TYPOS = {
  "g.mail.com": "gmail.com",
  "gmail.fr": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.con": "gmail.com",
  "gmai.com": "gmail.com",
  "gmal.com": "gmail.com",
  "gmial.com": "gmail.com",
  "gamil.com": "gmail.com",
  "hotmal.com": "hotmail.com",
  "hotmial.com": "hotmail.com",
  "hotmail.con": "hotmail.com",
  "yaho.fr": "yahoo.fr",
  "yaho.com": "yahoo.com",
  "iclou.com": "icloud.com",
  "icloud.fr": "icloud.com",
  "laposte.fr": "laposte.net",
};

function suggestEmail(email) {
  const [name, domain] = email.trim().toLowerCase().split("@");
  return DOMAIN_TYPOS[domain] ? `${name}@${DOMAIN_TYPOS[domain]}` : null;
}

function errorMessage(error) {
  if (error.code === "user_already_exists" || error.code === "email_exists") {
    return "Cette adresse a déjà un compte. Connectez-vous avec le lien ci-dessous.";
  }
  if (error.code === "email_address_invalid") {
    return "Cette adresse email n'est pas valide. Vérifiez-la.";
  }
  if (error.code === "weak_password") {
    return "Ce mot de passe est trop simple. Choisissez-en un plus long.";
  }
  return "L'inscription n'a pas fonctionné. Réessayez dans quelques minutes.";
}

export default function SignupClient() {
  const router = useRouter();
  const supabase = createClient();
  const [fullName, setFullName] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const [suggestion, setSuggestion] = useState(null);
  const [keptEmail, setKeptEmail] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);

    const corrected = suggestEmail(email);
    if (corrected && keptEmail !== email) {
      setSuggestion(corrected);
      return;
    }
    setSuggestion(null);
    setLoading(true);

    const baseUrl =
      process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;

    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          display_name: displayName.trim(),
        },
        // Le lien de confirmation DOIT pointer vers un route handler,
        // pas vers une page. /auth/callback échange le paramètre `code`
        // contre une vraie session, puis redirige vers /dashboard.
        // Pointer directement sur /dashboard confirmait l'email sans
        // jamais créer la session : l'utilisateur retombait sur /login.
        emailRedirectTo: `${baseUrl}/auth/callback?next=/dashboard`,
      },
    });

    if (error) {
      setLoading(false);
      setError(errorMessage(error));
      return;
    }

    // Une session existe dès l'inscription quand « Confirm email » est
    // désactivé dans Supabase : l'élève commence tout de suite.
    if (data.session) {
      router.push("/dashboard");
      router.refresh();
      return;
    }

    setLoading(false);
    setDone(true);
  }

  if (done) {
    return (
      <main className="geo-bg min-h-screen flex items-center justify-center px-4">
        <div className="bg-parchment text-ink rounded-2xl p-8 w-full max-w-sm text-center float-in">
          <h1 className="text-xl font-bold mb-3">Vérifiez votre email</h1>
          <p className="text-base opacity-70 mb-4">
            Un lien de confirmation vient de vous être envoyé à{" "}
            <strong>{email}</strong>. Cliquez dessus pour activer votre compte
            et accéder directement à votre parcours.
          </p>
          <p className="text-sm opacity-70 mb-5">
            Vous ne le voyez pas ? Vérifiez vos{" "}
            <strong>spams / courriers indésirables</strong>.
          </p>
          {/* Supabase n'envoie aucun email si l'adresse a déjà un compte :
              on propose donc une issue à tout le monde, sans révéler
              si l'adresse est connue. */}
          <div className="border-t border-black/10 pt-5">
            <p className="text-base font-semibold mb-3">
              Vous aviez déjà un compte ?
            </p>
            <Link
              href="/login"
              className="block w-full border-2 border-ink/20 font-bold py-3 rounded-xl mb-3"
            >
              Me connecter
            </Link>
            <Link href="/mot-de-passe-oublie" className="underline text-base">
              Mot de passe oublié
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="geo-bg min-h-screen flex items-center justify-center px-4">
      <form
        onSubmit={handleSubmit}
        className="bg-parchment text-ink rounded-2xl p-8 w-full max-w-sm float-in"
      >
        <Link href="/" className="block">
          <img
            src="/logo-mark.png"
            alt="Arabiya+"
            className="h-24 w-auto mx-auto mb-5"
          />
        </Link>
        <h1 className="text-xl font-bold mb-6">Créer un compte</h1>

        <label className="block text-base font-semibold mb-1">
          Nom et prénom
        </label>
        <input
          type="text"
          required
          minLength={2}
          maxLength={60}
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Utilisé sur votre certificat"
          className="w-full border-2 border-black/10 rounded-xl px-3 py-2 mb-4"
        />

        <label className="block text-base font-semibold mb-1">Pseudo</label>
        <input
          type="text"
          required
          minLength={2}
          maxLength={24}
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder="Affiché sur le classement"
          className="w-full border-2 border-black/10 rounded-xl px-3 py-2 mb-4"
        />

        <label className="block text-base font-semibold mb-1">Email</label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setSuggestion(null);
          }}
          className="w-full border-2 border-black/10 rounded-xl px-3 py-2 mb-4"
        />
        {suggestion && (
          <div role="alert" className="border-2 border-gold rounded-xl p-3 mb-4 text-base">
            <p className="mb-2">
              Vouliez-vous dire <strong className="break-all">{suggestion}</strong> ?
            </p>
            <div className="flex gap-4 font-semibold">
              <button
                type="button"
                className="underline"
                onClick={() => {
                  setEmail(suggestion);
                  setSuggestion(null);
                }}
              >
                Oui, corriger
              </button>
              <button
                type="button"
                className="underline"
                onClick={() => {
                  setKeptEmail(email);
                  setSuggestion(null);
                }}
              >
                Non, garder la mienne
              </button>
            </div>
          </div>
        )}

        <label className="block text-base font-semibold mb-1">
          Mot de passe
        </label>
        <input
          type="password"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full border-2 border-black/10 rounded-xl px-3 py-2 mb-4"
        />

        {error && <p role="alert" className="text-rust text-base mb-4">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-gradient-to-b from-gold-light to-gold text-[#241A02] font-bold py-3 rounded-xl disabled:opacity-50"
        >
          {loading ? "Création…" : "Créer mon compte"}
        </button>

        <p className="text-base text-center mt-4 opacity-70">
          Déjà inscrit ?{" "}
          <Link href="/login" className="underline">
            Connectez-vous
          </Link>
        </p>
      </form>
    </main>
  );
}
