// Verificação de sessão sem Prisma: usada pelas rotas e pelo middleware.
import jwt from "jsonwebtoken";

export type Session = {
  id: string;
  email: string;
  customerId: string | null;
};

const ISSUER = "quickurl";
const SESSION_AUDIENCE = "quickurl-users";
const TWOFA_AUDIENCE = "quickurl-2fa";

export function jwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not set");
  return secret;
}

export function signSession(user: { id: string; email: string; stripeCustomerId: string | null }) {
  return jwt.sign(
    { id: user.id, email: user.email, customerId: user.stripeCustomerId },
    jwtSecret(),
    {
      expiresIn: process.env.JWT_TOKEN_EXP || "1h",
      issuer: ISSUER,
      audience: SESSION_AUDIENCE,
      algorithm: "HS256",
    } as jwt.SignOptions
  );
}

// Só aceita token de sessão: assinatura, algoritmo, emissor e audiência.
// Tokens de reset de senha, 2FA, troca de e-mail e plano são recusados.
export function verifySessionToken(token: string | null | undefined): Session | null {
  if (!token) return null;
  try {
    const payload = jwt.verify(token, jwtSecret(), {
      algorithms: ["HS256"],
      issuer: ISSUER,
      audience: SESSION_AUDIENCE,
    });
    if (typeof payload !== "object" || typeof payload.id !== "string" || !payload.id) return null;
    return payload as unknown as Session;
  } catch {
    return null;
  }
}

// Prova de que a senha já foi conferida; vale só para concluir o login com 2FA.
export function signTwoFAChallenge(userId: string) {
  return jwt.sign({ uid: userId }, jwtSecret(), {
    expiresIn: "5m",
    issuer: ISSUER,
    audience: TWOFA_AUDIENCE,
    algorithm: "HS256",
  });
}

export function verifyTwoFAChallenge(challenge: unknown): string | null {
  if (typeof challenge !== "string" || !challenge) return null;
  try {
    const payload = jwt.verify(challenge, jwtSecret(), {
      algorithms: ["HS256"],
      issuer: ISSUER,
      audience: TWOFA_AUDIENCE,
    });
    return typeof payload === "object" && typeof payload.uid === "string" ? payload.uid : null;
  } catch {
    return null;
  }
}
