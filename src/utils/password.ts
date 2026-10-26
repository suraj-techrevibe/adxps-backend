import { randomInt } from "node:crypto";

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 20;
export const PASSWORD_SPECIAL_CHARACTERS = "!@#$%^&*()-_=+[]{}:,.?";

const UPPERCASE_CHARACTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const LOWERCASE_CHARACTERS = "abcdefghijklmnopqrstuvwxyz";
const DIGIT_CHARACTERS = "0123456789";

function randomCharacter(characters: string) {
  return characters[randomInt(characters.length)];
}

export function generateSecurePassword(length = 12): string {
  if (length < 4 || length > PASSWORD_MAX_LENGTH) {
    throw new Error("Generated password length must be between 4 and 20 characters");
  }

  const requiredCharacters = [
    randomCharacter(UPPERCASE_CHARACTERS),
    randomCharacter(LOWERCASE_CHARACTERS),
    randomCharacter(DIGIT_CHARACTERS),
    randomCharacter(PASSWORD_SPECIAL_CHARACTERS),
  ];
  const allCharacters =
    UPPERCASE_CHARACTERS +
    LOWERCASE_CHARACTERS +
    DIGIT_CHARACTERS +
    PASSWORD_SPECIAL_CHARACTERS;

  while (requiredCharacters.length < length) {
    requiredCharacters.push(randomCharacter(allCharacters));
  }

  for (let index = requiredCharacters.length - 1; index > 0; index -= 1) {
    const swapIndex = randomInt(index + 1);
    [requiredCharacters[index], requiredCharacters[swapIndex]] = [
      requiredCharacters[swapIndex],
      requiredCharacters[index],
    ];
  }

  return requiredCharacters.join("");
}
