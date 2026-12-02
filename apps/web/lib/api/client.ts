import config from "@/lib/config";

// Shared fetch client for the NestJS API (apps/api). See
// INFORMATION ARCHITECTURE.md §0: "client-side mutations go through ... a
// typed API client hitting the same REST routes."
export const API_BASE_URL = `${config.env.nestApiUrl}/api/admin`;

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    });
  } catch (error) {
    throw new Error("Could not reach the API — is apps/api running?", { cause: error });
  }

  if (!response.ok) {
    throw new Error(await extractErrorMessage(response));
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

async function extractErrorMessage(response: Response): Promise<string> {
  const body: unknown = await response.json().catch(() => null);
  if (body && typeof body === "object" && "message" in body) {
    const { message } = body as { message: unknown };
    if (Array.isArray(message)) return message.join(" ");
    if (typeof message === "string") return message;
  }
  return `Request failed (${response.status})`;
}
