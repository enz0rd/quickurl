import { createHash } from "crypto";

const COMMON = new Set([
  "12345678", "123456789", "1234567890", "password", "password1", "password123",
  "qwerty123", "qwertyuiop", "11111111", "00000000", "abc12345", "iloveyou",
  "senha123", "12341234", "1q2w3e4r", "quickurl", "quickurl123",
]);

// k-anonymity: só os 5 primeiros caracteres do SHA-1 saem do servidor.
// Se o serviço estiver fora, o cadastro segue.
async function isBreached(password: string) {
  const sha1 = createHash("sha1").update(password).digest("hex").toUpperCase();
  try {
    const res = await fetch(`https://api.pwnedpasswords.com/range/${sha1.slice(0, 5)}`, {
      headers: { "Add-Padding": "true" },
      signal: AbortSignal.timeout(2000),
    });
    if (!res.ok) return false;
    return (await res.text()).split("\n").some((line) => {
      const [suffix, count] = line.trim().split(":");
      return suffix === sha1.slice(5) && Number(count) > 0;
    });
  } catch {
    return false;
  }
}

// Devolve a mensagem de erro, ou null se a senha for aceitável.
export async function passwordProblem(password: unknown) {
  if (typeof password !== "string" || password.length < 8) {
    return "Password must be at least 8 characters long";
  }
  if (Buffer.byteLength(password) > 72) {
    return "Password must be at most 72 bytes long";
  }
  if (COMMON.has(password.toLowerCase()) || (await isBreached(password))) {
    return "This password is too common or has appeared in a data breach, please choose another one";
  }
  return null;
}
