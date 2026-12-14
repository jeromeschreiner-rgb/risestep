// Commun à toutes les pages du site : l'adresse de contact publique (variable GitHub
// SITE_CONTACT_EMAIL, écrite dans config.js à la publication), ou « adresse à venir ».
(function () {
  var contact = (window.RISESTEP && window.RISESTEP.contact) || "";
  document.querySelectorAll("[data-contact]").forEach(function (el) {
    if (!contact) return;
    var lien = document.createElement("a");
    lien.href = "mailto:" + contact;
    lien.textContent = contact;
    el.replaceChildren(lien);
  });
})();
