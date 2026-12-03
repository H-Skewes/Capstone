const BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");

export const USE_MOCK_DATA = import.meta.env.MODE === "mock" || import.meta.env.VITE_USE_MOCK_DATA === "true";

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function apiGet<T>(path: string, params?: Record<string, string | undefined>): Promise<T> {
  const query = new URLSearchParams();
  Object.entries(params ?? {}).forEach(([key, value]) => {
    if (value) query.set(key, value);
  });
  const qs = query.toString();

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}${qs ? `?${qs}` : ""}`, {
      headers: { Accept: "application/json" },
    });
  } catch {
    throw new ApiError(0, "Could not reach the API. Is the backend running on port 8000?");
  }

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = await response.json();
      if (typeof body?.detail === "string") message = body.detail;
    } catch {
      // keep the default message
    }
    throw new ApiError(response.status, message);
  }

  return (await response.json()) as T;
}
