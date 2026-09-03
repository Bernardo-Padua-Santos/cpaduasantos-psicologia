// Language precedence: ?lang= in the URL, then the visitor's stored choice,
// then Portuguese. The URL parameter matters for search: translation happens
// client-side, and a crawler arrives with empty localStorage, so without it
// the English content has no address and is never indexed.
const urlLang = new URLSearchParams(window.location.search).get('lang');
let lang = (urlLang === 'pt' || urlLang === 'en')
  ? urlLang
  : (localStorage.getItem('lang') || 'pt');
localStorage.setItem('lang', lang); // Make sure it's saved

document.addEventListener("DOMContentLoaded", () => {
  let translations = {}; // Store translations here

  // Load translations from the JSON file
  Promise.all([
    fetch("translations.json").then((response) => response.json()),
    footerReady
  ])
    .then(([data]) => {
      translations = data;
      setLanguage(localStorage.getItem('lang'));
    })
    .catch((error) => console.error("Error loading translations:", error));

  // Function to update the page content based on the selected language
  function setLanguage(lang) {

    if (!translations[lang]) {
      console.error(`Language ${lang} not found in translations.`);
      return;
    }

    current_language = lang;

    // Update header content
    document.getElementById("subtitle").innerText = translations[lang].title;

    // Update navigation menu
    document.getElementById("menu-home").innerText = translations[lang].menu.home;
    document.getElementById("menu-about-me").innerText = translations[lang].menu.about_me;
    document.getElementById("menu-consultations").innerText = translations[lang].menu.consultations;
    document.getElementById("menu-contacts").innerText = translations[lang].menu.contacts;

    document.getElementById("menu-home-mobile").innerText = translations[lang].menu.home;
    document.getElementById("menu-about-me-mobile").innerText = translations[lang].menu.about_me;
    document.getElementById("menu-consultations-mobile").innerText = translations[lang].menu.consultations;
    document.getElementById("menu-contacts-mobile").innerText = translations[lang].menu.contacts;

      // Update "Sobre Mim / About Me" section
      document.getElementById("about-title").innerText = translations[lang].about_me.heading;
      document.getElementById("about-intro").innerHTML = translations[lang].about_me.intro;
      document.getElementById("about-purpose").innerText = translations[lang].about_me.purpose;
      document.getElementById("about-approach").innerText = translations[lang].about_me.approach;
  
      // Update first quote
      document.getElementById("quote-1").innerText = translations[lang].about_me.quote_1.text;
      document.getElementById("author-1").innerText = translations[lang].about_me.quote_1.author;

      // Update closing statement
      document.getElementById("about-closing").innerText = translations[lang].about_me.closing;
      document.getElementById("about-invite").innerText = translations[lang].about_me.invite;
  
      // Update signature
      document.getElementById("signature-name").innerText = translations[lang].about_me.signature.name;
      document.getElementById("signature-position").innerText = translations[lang].about_me.signature.position;
      document.getElementById("signature-license").innerText = translations[lang].about_me.signature.license;

          // Termos de utilização
      document.getElementById("terms-title").innerText = translations[lang].terms.title;
      document.getElementById("terms-intro").innerText = translations[lang].terms.intro;

      const termsList = document.getElementById("terms-list");
      termsList.innerHTML = ""; // limpar antes de preencher

      translations[lang].terms.items.forEach(item => {
        const li = document.createElement("li");
        li.innerHTML = `<strong>${item.split(":")[0]}:</strong> ${item.split(":").slice(1).join(":")}`;
        termsList.appendChild(li);
      });

      const lastUpdate = document.getElementById("last-update");
      lastUpdate.innerHTML = ""; // Clear previous content
      const p = document.createElement("p");
      p.innerHTML = `<strong>${translations[lang].terms.last_update.split(":")[0]}:</strong> ${translations[lang].terms.last_update.split(":").slice(1).join(":")}`;
      lastUpdate.appendChild(p);

    // Modal - Política de Privacidade
    document.getElementById("privacy-title").innerText = translations[lang].privacy.title;
    document.getElementById("privacy-intro").innerText = translations[lang].privacy.intro;

    const privacyList = document.getElementById("privacy-list");
    privacyList.innerHTML = "";
    
    translations[lang].privacy.items.forEach(item => {
      const section = document.createElement("div");
      const [title, ...bodyParts] = item.split("\n");
      const body = bodyParts.join("<br>");
      let processedBody = body.replace(
        /psi\.carolinapaduasantos@gmail\.com/g,
        '<a href="mailto:psi.carolinapaduasantos@gmail.com">psi.carolinapaduasantos@gmail.com</a>'
      );
      processedBody = processedBody.replace(/www\.carolinasantos\-psicologia\.com/g, '<a href="https://www.carolinasantos-psicologia.com">www.carolinasantos-psicologia.com</a>');
      section.innerHTML = `<p><strong>${title}</strong><br>${processedBody}</p>`;
      privacyList.appendChild(section);
    });

      // Keep the document language in sync so screen readers use the right pronunciation.
    document.documentElement.lang = lang;

    // Lives in footer.html, which is fetched — guard in case that request failed.
    const emergency = document.getElementById("footer-emergency");
    if (emergency) emergency.innerText = translations[lang].footer.emergency_notice;

    const carolinaImage = document.getElementById("carolinaImage");
    if (carolinaImage) carolinaImage.alt = translations[lang].alt.carolina;

    document.getElementById("privacy-link").innerText = translations[lang].footer.privacy_policy;
      document.getElementById("terms-link").innerText = translations[lang].footer.terms_of_use;

      const lastReview = document.getElementById("last-review");
      lastReview.innerHTML = ""; // Clear previous content
      const p2 = document.createElement("p");
      p2.innerHTML = `<strong>${translations[lang].privacy.last_review.split(":")[0]}:</strong> ${translations[lang].privacy.last_review.split(":").slice(1).join(":")}`;
      lastReview.appendChild(p2);
    // Log for testing
    console.log(`Language set to ${lang}`);
  }

  const langSwitcher = document.getElementById("lang-switch");
  const langSwticherMobile = document.getElementById("lang-switch-mobile");
  if (langSwitcher && langSwticherMobile) {
    langSwitcher.value = lang;
    langSwticherMobile.value = lang;
    langSwitcher.addEventListener("change", (e) => {
      lang = e.target.value;
      langSwticherMobile.value = lang; // Sync mobile switcher
      localStorage.setItem('lang', lang);
      setLanguage(lang);
    });
    langSwticherMobile.addEventListener("change", (e) => {
      lang = e.target.value;
      langSwitcher.value = lang; // Sync desktop switcher
      localStorage.setItem('lang', lang);
      setLanguage(lang);
    });
  }
});

// Exposed as a promise so setLanguage() can wait for the footer DOM to exist
// before writing the terms/privacy modal text into it.
const footerReady = fetch("footer.html")
.then(response => response.text())
.then(data => {
  document.getElementById("footer-placeholder").innerHTML = data;

  // Modal logic
  const modal = document.getElementById("terms-modal");
  const openBtn = document.getElementById("terms-link");
  const closeBtn = modal.querySelector(".close");

    // PRIVACY MODAL
  const privacyModal = document.getElementById("privacy-modal");
  const privacyBtn = document.getElementById("privacy-link");
  const privacyCloseBtn = privacyModal.querySelector(".close");

  privacyBtn.addEventListener("click", function (e) {
    e.preventDefault();
    privacyModal.classList.remove("hidden");
  });

  privacyCloseBtn.addEventListener("click", function () {
    privacyModal.classList.add("hidden");
  });

  window.addEventListener("click", function (e) {
    if (e.target === privacyModal) {
      privacyModal.classList.add("hidden");
    }
  });

  openBtn.addEventListener("click", function (e) {
    e.preventDefault();
    modal.classList.remove("hidden");
  });

  closeBtn.addEventListener("click", function () {
    modal.classList.add("hidden");
  });

  window.addEventListener("click", function (e) {
    if (e.target === modal) {
      modal.classList.add("hidden");
    }
  });
})
.catch(error => console.error("Error loading footer:", error));

const hamburger = document.getElementById("hamburger");
const mobileMenu = document.getElementById("mobileMenu");
const overlay = document.getElementById("overlay");

function openMobileMenu() {
  mobileMenu.classList.add("show");
  overlay.classList.add("show");
  mobileMenu.classList.remove("hidden");
  overlay.classList.remove("hidden");
  document.body.style.overflow = "hidden";
  hamburger.setAttribute("aria-expanded", "true");
}

function closeMobileMenu() {
  mobileMenu.classList.remove("show");
  overlay.classList.remove("show");
  setTimeout(() => {
    mobileMenu.classList.add("hidden");
    overlay.classList.add("hidden");
  }, 300);
  document.body.style.overflow = "auto";
  hamburger.setAttribute("aria-expanded", "false");
}

hamburger.addEventListener("click", openMobileMenu);
overlay.addEventListener("click", closeMobileMenu);

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && mobileMenu.classList.contains("show")) {
    closeMobileMenu();
    hamburger.focus();
  }
});

