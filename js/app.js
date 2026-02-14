(() => {
  
  const IDS = {
    "PASSWORD_SCREEN": "password-screen",
    "PASS_SUBMIT": "password-submit",
    "PASS_INPUT": "password-input",
    "LOADING_SCREEN": "loading-screen",
    "LETTER_READ_SCREEN": "letter-read-screen",
    "LETTER_TEXT": "letter-text",
    "LETTER_CARD": "letter-card",
    "LETTER_LID": "letter-lid",
    "LETTER_LOCK": "letter-lock",
    "LETTER_MESSAGE": "letter-message"
  }

  // Password screen elements.
  let passwordScreen;
  let passwordSubmit;
  let passwordInput;

  // Loading screen elements.
  let loadingScreen;

  // Letter read screen.
  let letterReadScreen;
  let letterText;
  let letterCard;
  let letterLid;
  let letterLock;
  let letterMessage;

  // State.
  let password;

  const init = () => {
    setUpPasswordScreen();
    setUpLoadingScreen();
    setUpLetterReadScreen();
  }

  const setUpPasswordScreen = () => {
    passwordScreen = document.querySelector(`#${IDS.PASSWORD_SCREEN}`);
    passwordInput = document.querySelector(`#${IDS.PASS_INPUT}`);
    passwordSubmit = document.querySelector(`#${IDS.PASS_SUBMIT}`);

    passwordSubmit.addEventListener("click", () => {
      password = passwordInput.value;
      hide(passwordScreen);
      show(loadingScreen)
      const date = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/New_York",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(new Date());
      loadLetter(date, password);
    })
  };

  const setUpLetterReadScreen = () => {
    letterReadScreen = document.querySelector(`#${IDS.LETTER_READ_SCREEN}`);
    letterText = document.querySelector(`#${IDS.LETTER_TEXT}`);
    letterCard = document.querySelector(`#${IDS.LETTER_CARD}`);
    letterLid = document.querySelector(`#${IDS.LETTER_LID}`);
    letterLock = document.querySelector(`#${IDS.LETTER_LOCK}`);
    letterMessage = document.querySelector(`#${IDS.LETTER_MESSAGE}`);
  }

  const setUpLoadingScreen = () => {
    loadingScreen = document.querySelector(`#${IDS.LOADING_SCREEN}`);
  }

  function base64ToBuf(b64) {
    return Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  }

  async function deriveKey(password, salt) {
    const enc = new TextEncoder();

    const keyMaterial = await crypto.subtle.importKey(
      "raw",
      enc.encode(password),
      "PBKDF2",
      false,
      ["deriveKey"]
    );

    return crypto.subtle.deriveKey(
      {
        name: "PBKDF2",
        salt,
        iterations: 100_000,
        hash: "SHA-256"
      },
      keyMaterial,
      { name: "AES-GCM", length: 256 },
      false,
      ["decrypt"]
    );
  }

  async function decryptLetter(data, password) {
    const salt = base64ToBuf(data.salt);
    const iv = base64ToBuf(data.iv);
    const ciphertext = base64ToBuf(data.ciphertext);

    const key = await deriveKey(password.trim(), salt);

    try {
      const decrypted = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: iv.buffer },
        key,
        ciphertext.buffer
      );

      return new TextDecoder().decode(decrypted);
    } catch (e) {
      return null;
    }
  }

  async function loadLetter(date, password) {
    
    await new Promise((resolve) => {setTimeout(() => {
      resolve();
    }, 2000);});

    try {
      const res = await fetch(`letters/letter-${date}.json`);
      const encrypted = await res.json();
      let text = await decryptLetter(encrypted, password);
      console.log(text);
      if (text != null){
        letterText.textContent = text; 
        renderLetter(false);  
        return;
      }

    } catch (e) {
    }
    renderLetter(true);
  }

  function daysUntilNext() {
    // Start date in Eastern Time (Feb 4, 2026 is EST = UTC-05:00)
    const start = Date.parse("2026-02-04T00:00:00-05:00");

    // Get today's date in Eastern Time
    const now = new Date();
    const estTodayString = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/New_York",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now); // gives YYYY-MM-DD format

    const current = Date.parse(`${estTodayString}T00:00:00-05:00`);


    const msPerDay = 86400000;

    const diffDays = Math.floor((current - start) / msPerDay);
    console.log(diffDays);

    const mod = ((diffDays % 2) + 2) % 2; // safe modulo

    return mod === 0 ? 0 : 2 - mod;
  }

  const renderLetter = (isLocked) => {

    if (isLocked) {
      let numDays = daysUntilNext();
      let ended = new Date().toISOString().slice(0, 10) === "2026-02-28";

      if (!ended) {
        letterMessage.querySelector("h1").textContent = `Your next letter is locked. It will be unlocked in ${numDays + (numDays > 1 ? " days" : " day")}.`
      } else {
        letterMessage.querySelector("h1").textContent = `You are out of letters!`;
      }
      letterMessage.classList.remove("hidden");
    }

    hide(loadingScreen);
    show(letterReadScreen);

    if(!isLocked) {
      letterLock.classList.add("removeLock");
      letterReadScreen.addEventListener("animationend", (e) => {
        if (e.animationName === "flipUp") {
          letterLid.style.zIndex = "0";
          letterCard.classList.add("slide-in-card");
        } 
        if (e.animationName === "disappear") {
          letterLid.classList.add("open-lid");
        }
      })
    } else {
      
    }
  }

  const show = (elem) => {
    elem.classList.remove('hidden');
  }

  const hide = (elem) => {
    elem.classList.add('hidden');
  }

  document.addEventListener("DOMContentLoaded", () => {
    init();
  })
})();

