// Closed beta sign-up. Paste the Apps Script web app URL (ends in /exec) below:
// see docs/inscricao-beta.gs. While it is empty, the form opens the visitor's
// e-mail app with the request already written, so no sign-up is silently lost.
var BETA_ENDPOINT = "https://script.google.com/macros/s/AKfycbzVYElX6zooha9yfwx0Rf7scVrKOIU1nGLQO2LZlKYeWlyEnr9XARNM8ejOPfZG5UW4/exec";
var BETA_MAIL = "bighousemob@gmail.com";

document.addEventListener("DOMContentLoaded", function () {
  var form = document.getElementById("beta-form");
  var msg = document.getElementById("beta-msg");
  var button = form.querySelector("button");

  function say(kind, en, pt) {
    msg.setAttribute("data-kind", kind);
    msg.textContent = document.documentElement.getAttribute("data-lang") === "pt" ? pt : en;
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (form.website.value) return; // bots fill the hidden field
    var data = {
      name: form.elements.nickname.value.trim(),
      email: form.email.value.trim(),
      lang: document.documentElement.getAttribute("data-lang")
    };

    if (!BETA_ENDPOINT) {
      location.href = "mailto:" + BETA_MAIL +
        "?subject=" + encodeURIComponent("Beta Songs of Solara") +
        "&body=" + encodeURIComponent("Nome / Name: " + data.name + "\nGoogle e-mail: " + data.email +
          "\n\nQuero participar do beta fechado. / I want to join the closed beta.");
      say("ok",
        "Your e-mail app should open with the request ready. Send it to finish. If nothing opens, write to " + BETA_MAIL + ".",
        "Seu app de e-mail deve abrir com o pedido pronto. Envie para concluir. Se nada abrir, escreva para " + BETA_MAIL + ".");
      return;
    }

    button.disabled = true;
    say("wait", "Sending...", "Enviando...");
    fetch(BETA_ENDPOINT, { method: "POST", body: new URLSearchParams(data) })
      .then(function (r) { return r.json(); })
      .then(function (r) {
        if (!r.ok) throw new Error(r.error);
        form.reset();
        say("ok", "You're on the list! We'll e-mail you when your turn comes.",
          "Você está na lista! Vamos te chamar por e-mail quando for a hora.");
      })
      .catch(function () {
        say("error", "It didn't go through. Try again, or write to " + BETA_MAIL + ".",
          "Não deu certo. Tente de novo ou escreva para " + BETA_MAIL + ".");
      })
      .then(function () { button.disabled = false; });
  });
});
