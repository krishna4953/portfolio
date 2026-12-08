const menuButton = document.querySelector(".menu-toggle");
const siteNav = document.querySelector("#site-nav");

function closeMenu() {
  menuButton.setAttribute("aria-expanded", "false");
  menuButton.setAttribute("aria-label", "Open navigation menu");
  siteNav.classList.remove("is-open");
}

menuButton.addEventListener("click", () => {
  const isOpen = menuButton.getAttribute("aria-expanded") === "true";
  menuButton.setAttribute("aria-expanded", String(!isOpen));
  menuButton.setAttribute("aria-label", isOpen ? "Open navigation menu" : "Close navigation menu");
  siteNav.classList.toggle("is-open", !isOpen);
});

siteNav.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", closeMenu);
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  closeMenu();
  const feedbackDialog = document.querySelector("#contact-feedback-dialog");
  if (feedbackDialog instanceof HTMLDialogElement && feedbackDialog.open) {
    feedbackDialog.close();
  }
});

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const typingTarget = document.querySelector(".typing-text");
const phrases = ["Software Developer", "IoT Enthusiast", "AI/ML Enthusiast"];

if (prefersReducedMotion) {
  typingTarget.textContent = phrases[0];
} else {
  let phraseIndex = 0;
  let characterIndex = 0;
  let deleting = false;

  function typePhrase() {
    const phrase = phrases[phraseIndex];
    characterIndex += deleting ? -1 : 1;
    typingTarget.textContent = phrase.slice(0, characterIndex);

    let delay = deleting ? 45 : 85;
    if (!deleting && characterIndex === phrase.length) {
      deleting = true;
      delay = 1450;
    } else if (deleting && characterIndex === 0) {
      deleting = false;
      phraseIndex = (phraseIndex + 1) % phrases.length;
      delay = 350;
    }
    window.setTimeout(typePhrase, delay);
  }
  typePhrase();
}

const revealElements = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window && !prefersReducedMotion) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  revealElements.forEach((element) => revealObserver.observe(element));
} else {
  revealElements.forEach((element) => element.classList.add("is-visible"));
}

document.querySelectorAll("[data-profile-photo]").forEach((image) => {
  const fallback = image.parentElement.querySelector(".photo-fallback");
  image.addEventListener("error", () => {
    image.hidden = true;
    fallback.hidden = false;
  });
  image.addEventListener("load", () => {
    image.hidden = false;
    fallback.hidden = true;
  });
  if (image.complete) {
    image.hidden = image.naturalWidth === 0;
    fallback.hidden = image.naturalWidth > 0;
  }
});

document.querySelector("#current-year").textContent = String(new Date().getFullYear());

const projectDialog = document.querySelector("#project-dialog");
document.querySelector("[data-project-open]").addEventListener("click", () => {
  projectDialog.showModal();
});
document.querySelector("[data-project-close]").addEventListener("click", () => {
  projectDialog.close();
});
projectDialog.addEventListener("click", (event) => {
  if (event.target === projectDialog) projectDialog.close();
});

const contactForm = document.querySelector("#contact-form");
const contactFeedbackDialog = document.querySelector("#contact-feedback-dialog");
const feedbackTitle = contactFeedbackDialog.querySelector("[data-feedback-title]");
const feedbackDescription = contactFeedbackDialog.querySelector("[data-feedback-description]");
const feedbackActionButton = contactFeedbackDialog.querySelector("[data-feedback-action]");
const successFeedbackIcon = contactFeedbackDialog.querySelector("[data-feedback-success-icon]");
const errorFeedbackIcon = contactFeedbackDialog.querySelector("[data-feedback-error-icon]");
const submitButton = contactForm.querySelector('button[type="submit"]');
const submitLabel = submitButton.querySelector("[data-submit-label]");
const submitSpinner = submitButton.querySelector(".form-spinner");
const contactFields = [
  { input: contactForm.elements.namedItem("name"), label: "your name" },
  { input: contactForm.elements.namedItem("email"), label: "your email address" },
  { input: contactForm.elements.namedItem("subject"), label: "a subject" },
  { input: contactForm.elements.namedItem("message"), label: "a message" }
];
let isSendingContactMessage = false;
let feedbackFocusTarget = submitButton;

function showContactFeedback(type, description, focusTarget = submitButton) {
  const isSuccess = type === "success";
  const copy = {
    success: { title: "Message Sent!", action: "Done" },
    validation: { title: "Please check your details", action: "Try Again" },
    error: { title: "Submission Failed", action: "Try Again" }
  }[type];

  contactFeedbackDialog.dataset.state = type;
  feedbackTitle.textContent = copy.title;
  feedbackDescription.textContent = description;
  feedbackActionButton.textContent = copy.action;
  successFeedbackIcon.toggleAttribute("hidden", !isSuccess);
  errorFeedbackIcon.toggleAttribute("hidden", isSuccess);
  feedbackFocusTarget = focusTarget;
  if (!contactFeedbackDialog.open) contactFeedbackDialog.showModal();
}

function validateContactForm() {
  contactFields.forEach(({ input, label }) => {
    input.setCustomValidity("");
    const value = input.value.trim();
    let error = "";
    if (!value) {
      error = `Please enter ${label}.`;
    } else if (input.type === "email" && !input.validity.valid) {
      error = "Please enter a valid email address.";
    }
    input.setCustomValidity(error);
    input.setAttribute("aria-invalid", String(Boolean(error)));
  });

  const invalidField = contactFields.find(({ input }) => !input.checkValidity());
  if (!invalidField) return true;

  showContactFeedback("validation", invalidField.input.validationMessage, invalidField.input);
  return false;
}

feedbackActionButton.addEventListener("click", () => {
  contactFeedbackDialog.close();
  feedbackFocusTarget.focus();
});

contactFeedbackDialog.addEventListener("click", (event) => {
  if (event.target === contactFeedbackDialog) contactFeedbackDialog.close();
});

contactForm.addEventListener("input", (event) => {
  if (!(event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement)) return;
  event.target.setCustomValidity("");
  event.target.removeAttribute("aria-invalid");
});

contactForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (isSendingContactMessage) return;
  if (!validateContactForm()) return;

  isSendingContactMessage = true;
  submitButton.disabled = true;
  contactForm.setAttribute("aria-busy", "true");
  submitSpinner.hidden = false;
  submitLabel.textContent = "Sending...";

  try {
    const formData = new FormData(contactForm);
    const payload = {
      name: String(formData.get("name") || "").trim(),
      email: String(formData.get("email") || "").trim(),
      subject: String(formData.get("subject") || "").trim(),
      message: String(formData.get("message") || "").trim()
    };
    const response = await fetch("https://formsubmit.co/ajax/krishnasuryasai@gmail.com", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify(payload)
    });
    let result;
    try {
      result = await response.json();
    } catch {
      throw new Error("The email service returned an unexpected response. Please try again.");
    }
    const accepted = result && (result.success === true || result.success === "true");
    if (!response.ok || !accepted) {
      const serviceMessage = result && typeof result.message === "string"
        ? result.message.trim()
        : "";
      throw new Error(
        serviceMessage
          ? serviceMessage
          : "The email service could not accept your message. Please try again."
      );
    }

    contactForm.reset();
    contactFields.forEach(({ input }) => input.removeAttribute("aria-invalid"));
    showContactFeedback(
      "success",
      "Thanks for reaching out! Your message has been delivered to Krishna."
    );
  } catch (error) {
    console.error("Contact form submission failed:", error);
    const description = error instanceof TypeError
      ? "We couldn't connect to the email service. Check your internet connection and try again."
      : error instanceof Error
        ? error.message
        : "We couldn't send your message. Please try again.";
    showContactFeedback("error", description);
  } finally {
    isSendingContactMessage = false;
    submitButton.disabled = false;
    contactForm.setAttribute("aria-busy", "false");
    submitSpinner.hidden = true;
    submitLabel.textContent = "Send message";
  }
});
