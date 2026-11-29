export const PASSWORD_RULE_HINT =
  "12 to 128 characters, with no spaces or whitespace.";

export function validatePasswordRule(password: string): string | null {
  if (/\s/.test(password)) {
    return "Password must not contain whitespace.";
  }
  if (password.length < 12 || password.length > 128) {
    return "Password must be between 12 and 128 characters.";
  }
  return null;
}
