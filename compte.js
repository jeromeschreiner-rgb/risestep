// Espace joueur du site (Jérôme, 03/12/2026) : créer un compte, se connecter, récupérer ses
// données (fonction serveur « exporter-donnees ») et supprimer son compte (« supprimer-compte »,
// mot de passe à retaper). Adresse du serveur et clé publique : config.js, écrit à la publication.
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.117.3/+esm";

const config = window.RISESTEP || {};
const $ = (id) => document.getElementById(id);
const message = $("message");

function afficher(texte, erreur = false) {
  message.textContent = texte;
  message.classList.toggle("message--erreur", erreur);
  message.classList.remove("cache");
  message.scrollIntoView({ block: "nearest" });
}

if (!config.supabaseUrl || !config.cleePublique) {
  afficher("L'espace joueur n'est pas encore disponible : le serveur n'est pas configuré pour le site.", true);
} else {
  const client = createClient(config.supabaseUrl, config.cleePublique);

  async function montrer() {
    const { data } = await client.auth.getSession();
    const email = data.session?.user.email;
    $("connexion").classList.toggle("cache", !!email);
    $("espace").classList.toggle("cache", !email);
    if (email) $("email-connecte").textContent = email;
  }

  // Erreurs courantes du serveur de comptes, en français.
  function erreurCompte(error) {
    const m = (error && error.message) || "";
    if (/invalid login/i.test(m)) return "E-mail ou mot de passe incorrect.";
    if (/already registered/i.test(m)) return "Un compte existe déjà avec cet e-mail : connecte-toi.";
    if (/email not confirmed/i.test(m)) return "Confirme d'abord ton e-mail avec le lien reçu, puis connecte-toi.";
    if (/password/i.test(m)) return "Mot de passe trop court : 6 caractères au moins.";
    return "Le serveur n'a pas pu répondre. Réessaie dans un instant.";
  }

  $("connexion").addEventListener("submit", async (e) => {
    e.preventDefault();
    const action = e.submitter && e.submitter.dataset.action;
    const email = $("email").value.trim();
    const password = $("mot-de-passe").value;
    if (action === "creation") {
      const { data, error } = await client.auth.signUp({ email, password, options: { emailRedirectTo: location.href.split("#")[0] } });
      if (error) return afficher(erreurCompte(error), true);
      afficher(data.session ? "Compte créé ! Tu peux maintenant jouer avec cet e-mail sur ton téléphone." : "Compte créé ! Ouvre l'e-mail de confirmation que nous venons de t'envoyer, puis connecte-toi.");
    } else {
      const { error } = await client.auth.signInWithPassword({ email, password });
      if (error) return afficher(erreurCompte(error), true);
      message.classList.add("cache");
    }
    await montrer();
  });

  $("deconnexion").addEventListener("click", async () => {
    await client.auth.signOut();
    afficher("Tu es déconnecté.");
    await montrer();
  });

  $("exporter").addEventListener("click", async () => {
    const { data, error } = await client.functions.invoke("exporter-donnees", { body: {} });
    if (error || !data) return afficher("Tes données n'ont pas pu être préparées. Réessaie dans un instant.", true);
    const fichier = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const lien = document.createElement("a");
    lien.href = URL.createObjectURL(fichier);
    lien.download = `risestep-mes-donnees-${new Date().toISOString().slice(0, 10)}.json`;
    lien.click();
    URL.revokeObjectURL(lien.href);
    afficher("Tes données sont téléchargées : un fichier JSON, lisible avec un éditeur de texte.");
  });

  $("supprimer").addEventListener("submit", async (e) => {
    e.preventDefault();
    const motDePasse = $("mot-de-passe-suppression").value;
    const { error } = await client.functions.invoke("supprimer-compte", { body: { motDePasse } });
    if (error) {
      const statut = error.context && error.context.status;
      return afficher(statut === 403 ? "Mot de passe incorrect : ton compte n'a pas été supprimé." : "La suppression n'a pas pu se faire. Réessaie dans un instant.", true);
    }
    await client.auth.signOut({ scope: "local" }).catch(() => undefined);
    $("mot-de-passe-suppression").value = "";
    afficher("Ton compte et toutes tes données ont été supprimés. Merci d'avoir joué !");
    await montrer();
  });

  client.auth.onAuthStateChange(() => void montrer());
  void montrer();
}
