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

    const b = translations[lang].booking;

    // Page intro
    document.getElementById("booking-page-title").innerText = b.page_title;
    document.getElementById("booking-intro").innerText = b.intro;
    document.getElementById("booking-summary").innerText = b.summary;

    // Field labels are visible on this form, so the label text is the only copy
    // that has to move — there are no placeholders duplicating it.
    document.getElementById("booking-name-label").innerText = b.name;
    document.getElementById("booking-email-label").innerText = b.email;
    document.getElementById("booking-age-label").innerText = b.age;
    document.getElementById("booking-age-hint").innerText = b.age_hint;
    document.getElementById("booking-guardian-label").innerText = b.guardian;
    document.getElementById("booking-guardian-hint").innerText = b.guardian_hint;
    document.getElementById("booking-availability-label").innerText = b.availability;
    document.getElementById("booking-availability").placeholder = b.availability_placeholder;

    document.getElementById("booking-platform-label").innerText = b.platform;
    document.getElementById("booking-platform-teams-label").innerText = b.platform_teams;
    document.getElementById("booking-platform-meet-label").innerText = b.platform_meet;

    document.getElementById("booking-language-label").innerText = b.language;
    document.getElementById("booking-language-pt-label").innerText = b.language_pt;
    document.getElementById("booking-language-en-label").innerText = b.language_en;

    document.getElementById("booking-no-reason").innerText = b.no_reason_notice;

    // Consent label carries a link, and the link target differs per language.
    document.getElementById("booking-consent-label").innerHTML = b.consent_html;
    document.getElementById("booking-submit").innerText = b.submit;

    // The five steps are the same copy the Consultas page shows, read from one
    // place so the two pages cannot describe different processes.
    document.getElementById("booking-steps-title").innerText = b.steps_title;
    const steps = document.getElementById("booking-next-steps");
    steps.innerHTML = "";
    translations[lang].consultations.booking_steps_html.forEach(step => {
      const li = document.createElement("li");
      li.innerHTML = step;
      steps.appendChild(li);
    });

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

  // The practice sees adolescents as well as adults, so the form has to be able
  // to collect a guardian's name. The field stays out of the way until the age
  // entered calls for it, and "required" is toggled with the visibility — a
  // hidden required control blocks submission and cannot be focused to explain why.
  const ageField = document.getElementById("booking-age");
  const guardianField = document.getElementById("booking-guardian-field");
  const guardianInput = document.getElementById("booking-guardian");

  function syncGuardianField() {
    const age = parseInt(ageField.value, 10);
    const isMinor = Number.isFinite(age) && age > 0 && age < 18;
    guardianField.classList.toggle("hidden", !isMinor);
    guardianInput.required = isMinor;
    if (!isMinor) guardianInput.value = "";
  }

  ageField.addEventListener("input", syncGuardianField);
  syncGuardianField();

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
