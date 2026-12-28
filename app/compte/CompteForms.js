"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const inputClass =
  "w-full border-2 border-black/10 rounded-xl px-3 py-2 mb-4 text-base text-ink bg-white";
const buttonClass =
  "w-full bg-gradient-to-b from-gold-light to-gold text-[#241A02] font-bold py-3 rounded-xl disabled:opacity-50";

export function ProfileForm({ initialFullName, initialDisplayName }) {
  const router = useRouter();
  const [fullName, setFullName] = useState(initialFullName);
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch("/api/update-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, displayName }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessage({ ok: true, text: "Profil enregistré." });
        router.refresh();
      } else {
        setMessage({ text: data.error });
      }
    } catch {
      setMessage({ text: "Connexion impossible. Réessayez dans un instant." });
    }
    setLoading(false);
  }

  return (
    <form onSubmit={handleSubmit}>
      <label htmlFor="fullName" className="block text-sm font-semibold mb-1">
        Nom et prénom (sur vos certificats)
      </label>
      <input
        id="fullName"
        required
        minLength={2}
        maxLength={60}
        autoComplete="name"
        value={fullName}
        onChange={(e) => setFullName(e.target.value)}
        className={inputClass}
      />
      <label htmlFor="displayName" className="block text-sm font-semibold mb-1">
        Pseudo (sur le classement)
      </label>
      <input
        id="displayName"
        required
        minLength={2}
        maxLength={24}
        autoComplete="nickname"
        value={displayName}
        onChange={(e) => setDisplayName(e.target.value)}
        className={inputClass}
      />
      <Message message={message} />
      <button type="submit" disabled={loading} className={buttonClass}>
        {loading ? "Enregistrement…" : "Enregistrer"}
      </button>
    </form>
  );
}

export function PasswordForm() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [showReset, setShowReset] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage(null);
    setShowReset(false);
    if (password !== confirm) {
      setMessage({ text: "Les deux mots de passe sont différents." });
      return;
    }
    setLoading(true);
    const { error } = await createClient().auth.updateUser({ password });
    setLoading(false);
    if (error?.code === "same_password") {
      setMessage({ text: "Choisissez un mot de passe différent de l'actuel." });
    } else if (error) {
      setMessage({ text: "Le mot de passe n'a pas pu être changé ici." });
      setShowReset(true);
    } else {
      setPassword("");
      setConfirm("");
      setMessage({ ok: true, text: "Mot de passe modifié." });
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <label htmlFor="password" className="block text-sm font-semibold mb-1">
        Nouveau mot de passe
      </label>
      <input
        id="password"
        type="password"
        required
        minLength={6}
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className={inputClass}
      />
      <label htmlFor="confirm" className="block text-sm font-semibold mb-1">
        Confirmez le mot de passe
      </label>
      <input
        id="confirm"
        type="password"
        required
        minLength={6}
        autoComplete="new-password"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        className={inputClass}
      />
      <Message message={message} />
      {showReset && (
        <Link href="/mot-de-passe-oublie" className="block underline text-sm font-semibold mb-4">
          Recevoir un lien par email
        </Link>
      )}
      <button type="submit" disabled={loading} className={buttonClass}>
        {loading ? "Modification…" : "Changer le mot de passe"}
      </button>
    </form>
  );
}

export function LogoutButton() {
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    await createClient().auth.signOut({ scope: "local" });
    window.location.href = "/login";
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className="w-full bg-white border-2 border-ink/20 text-ink font-bold py-3 rounded-xl flex items-center justify-center gap-2 disabled:opacity-50"
    >
      <LogOut size={18} /> {loading ? "Déconnexion…" : "Se déconnecter"}
    </button>
  );
}

function Message({ message }) {
  if (!message) return null;
  return (
    <p role="status" className={`text-sm font-semibold mb-4 ${message.ok ? "text-teal" : "text-rust"}`}>
      {message.text}
    </p>
  );
}
