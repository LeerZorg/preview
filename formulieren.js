// De HTML gebruikt method="dialog" zodat de browser ook zonder dit script
// geen formuliergegevens in een URL of een POST naar de huidige pagina zet.
(() => {
  const endpoint = new URL("verstuur.php", document.currentScript.src);
  const productie = ["https://www.leerzorg.com", "https://leerzorg.com"].includes(location.origin);

  for (const form of document.querySelectorAll("form[data-form]")) {
    const knop = form.querySelector('input[type="submit"]');
    const status = document.createElement("p");
    status.setAttribute("role", "status");
    status.tabIndex = -1;
    form.append(status);

    // De oude keuzelijsten gebruiken "0" als lege waarde. Met een lege
    // tekenreeks werkt ook de ingebouwde controle op verplichte keuzes.
    for (const optie of form.querySelectorAll('option[value="0"]')) optie.value = "";
    for (const veld of form.querySelectorAll("input[name], textarea")) {
      if (veld.type === "submit" || veld.type === "checkbox") continue;
      veld.maxLength = veld.type === "textarea" ? 3000 : 200;
      if (veld.type === "tel") {
        veld.pattern = String.raw`(?=(?:[^0-9]*[0-9]){6,})[0-9+ .\(\)\-]{6,30}`;
        veld.title = "Vul een telefoonnummer in met minstens zes cijfers.";
      }
      const controleer = () => veld.setCustomValidity(
        veld.required && veld.value && !veld.value.trim() ? "Vul dit veld in." : ""
      );
      veld.addEventListener("input", controleer);
    }

    let token;
    if (productie) {
      knop.disabled = true;
      fetch(endpoint, { mode: "same-origin", cache: "no-store", redirect: "error" })
        .then(antwoord => antwoord.json())
        .then(data => {
          if (!data.token) throw new Error();
          token = data.token;
          knop.disabled = false;
        })
        .catch(() => {
          status.textContent = "Het formulier is tijdelijk gesloten. Bel LeerZorg op 06 54397516.";
        });
    } else {
      const uitleg = document.createElement("p");
      uitleg.textContent = "Testversie. Gebruik verzonnen gegevens. Er wordt niets verstuurd.";
      form.prepend(uitleg);
      form.autocomplete = "off";
      for (const veld of form.querySelectorAll("[autocomplete]")) veld.autocomplete = "off";
    }

    form.addEventListener("submit", async event => {
      event.preventDefault();
      if (!productie) {
        status.textContent = "Het formulier is ingevuld. Dit is een test, er is niets verstuurd.";
        status.focus();
        return;
      }
      if (knop.disabled || !token) return;
      knop.disabled = true;
      status.textContent = "Bezig met verzenden…";
      try {
        const antwoord = await fetch(endpoint, {
          method: "POST",
          mode: "same-origin",
          redirect: "error",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            token,
            formulier: form.dataset.form,
            velden: Object.fromEntries(new FormData(form)),
          }),
        });
        const data = await antwoord.json();
        if (typeof data.bericht !== "string") throw new Error();
        status.textContent = data.bericht;
        if (antwoord.ok) form.reset();
      } catch {
        status.textContent = "We konden de verzending niet bevestigen. Bel bij twijfel 06 54397516.";
      } finally {
        knop.disabled = false;
        status.focus();
      }
    });
  }
})();
