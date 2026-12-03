export type GmailPsicologiaErrorCode = "gmail_ausente" | "gmail_recusado" | "gmail_indisponivel";

export class GmailPsicologiaError extends Error {
  constructor(public readonly codigo: GmailPsicologiaErrorCode, public readonly incerto = false) {
    super(codigo === "gmail_ausente"
      ? "A conexão de envio da conta de Psicologia ainda não está configurada."
      : "Não foi possível enviar pela conta de Psicologia.");
    this.name = "GmailPsicologiaError";
  }
}

type Environment = Record<string, string | undefined>;
type TokenResponse = { access_token?: unknown };
type SendResponse = { id?: unknown };

function configuracao(env: Environment) {
  const clientId = env["GOOGLE_PSICOLOGIA_CLIENT_ID"]?.trim();
  const clientSecret = env["GOOGLE_PSICOLOGIA_CLIENT_SECRET"]?.trim();
  const refreshToken = env["GOOGLE_PSICOLOGIA_REFRESH_TOKEN"]?.trim();
  return clientId && clientSecret && refreshToken ? { clientId, clientSecret, refreshToken } : null;
}

export function gmailPsicologiaConfigurado(env: Environment = process.env) {
  return configuracao(env) !== null;
}

export async function enviarMimeGmailPsicologia(
  raw: string,
  request: typeof fetch = fetch,
  env: Environment = process.env,
): Promise<{ id: string }> {
  const config = configuracao(env);
  if (!config) throw new GmailPsicologiaError("gmail_ausente");

  let tokenResponse: Response;
  try {
    tokenResponse = await request("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: config.clientId,
        client_secret: config.clientSecret,
        refresh_token: config.refreshToken,
        grant_type: "refresh_token",
      }),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new GmailPsicologiaError("gmail_indisponivel");
  }

  if (!tokenResponse.ok) throw new GmailPsicologiaError("gmail_recusado");
  let token: TokenResponse;
  try {
    token = await tokenResponse.json() as TokenResponse;
  } catch {
    throw new GmailPsicologiaError("gmail_indisponivel");
  }
  if (typeof token.access_token !== "string" || !token.access_token) {
    throw new GmailPsicologiaError("gmail_recusado");
  }

  let response: Response;
  try {
    response = await request("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
      method: "POST",
      headers: {
        authorization: `Bearer ${token.access_token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ raw }),
      signal: AbortSignal.timeout(30000),
    });
  } catch {
    throw new GmailPsicologiaError("gmail_indisponivel", true);
  }

  if (!response.ok) {
    throw new GmailPsicologiaError(
      [401, 403].includes(response.status) ? "gmail_recusado" : "gmail_indisponivel",
      response.status >= 500 || response.status === 408,
    );
  }

  let result: SendResponse;
  try {
    result = await response.json() as SendResponse;
  } catch {
    throw new GmailPsicologiaError("gmail_indisponivel", true);
  }
  if (typeof result.id !== "string" || !/^[A-Za-z0-9_-]{1,256}$/.test(result.id)) {
    throw new GmailPsicologiaError("gmail_indisponivel", true);
  }
  return { id: result.id };
}
