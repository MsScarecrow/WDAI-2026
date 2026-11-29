const minInput = document.getElementById("min-length");
const maxInput = document.getElementById("max-length");
const uppercaseCheckbox = document.getElementById("uppercase");
const specialCheckbox = document.getElementById("special");
const generateBtn = document.getElementById("generate-button");

const uppercaseLetters = "QWERTYUIOPASDFGHJKLZXCVBNM";
const lowercaseLetters = "qwertyuiopasdfghjklzxcvbnm";
const numbers = "0123456789";
const special = "!@#;:<>?$%^&*()[]{}-_+=.,";

function randomFrom(str) {
  return str[Math.floor(Math.random() * str.length)];
}

generateBtn.addEventListener("click", () => {
  const minLength = Number(minInput.value);
  const maxLength = Number(maxInput.value);
  const includeUppercase = uppercaseCheckbox.checked;
  const includeSpecial = specialCheckbox.checked;

  if (!Number.isInteger(minLength) ||!Number.isInteger(maxLength) || minLength < 1 || maxLength < 1 ||
    minLength > maxLength) {
    alert("Niepoprawna długość hasła");
    return;
  }

  const guaranteedChars = [];
  if (includeUppercase) {
    guaranteedChars.push(randomFrom(uppercaseLetters));
  }
  if (includeSpecial) {
    guaranteedChars.push(randomFrom(special));
  }

  if (maxLength < guaranteedChars.length) {
    alert(`Maksymalna długość hasła musi wynosić co najmniej ${guaranteedChars.length} dla wybranych opcji`
    );
    return;
  }
  const effectiveMin = Math.max(minLength, guaranteedChars.length);
  const length =
    Math.floor(Math.random() * (maxLength - effectiveMin + 1)) + effectiveMin;

  let pool = lowercaseLetters + numbers;
  if (includeUppercase) {
    pool += uppercaseLetters;
  }
  if (includeSpecial) {
    pool += special;
  }

  const chars = [...guaranteedChars];
  while (chars.length < length) {
    chars.push(randomFrom(pool));
  }

  for (let i = chars.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  const password = chars.join("");
  alert(password);
});