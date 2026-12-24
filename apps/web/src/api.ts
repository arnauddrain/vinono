import type {
  AddBottlesInput,
  Cellar,
  CellarInput,
  LoginInput,
  LogQuery,
  Settings,
  Tasting,
  TastingInput,
  Wine,
  WineInput,
} from '@vinono/shared';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

/** Dispatched on any 401: the app then shows the login screen. */
export const UNAUTHORIZED_EVENT = 'vinono:unauthorized';

export async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Impossible de joindre le serveur. Vérifiez la connexion Wi-Fi.', 0);
  }
  if (response.status === 401 && url !== urls.login) {
    window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    throw new ApiError('Connexion requise', 401);
  }
  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as { message?: unknown } | null;
    const message = typeof data?.message === 'string' ? data.message : 'Une erreur est survenue.';
    throw new ApiError(message, response.status);
  }
  return response.status === 204 ? (undefined as T) : ((await response.json()) as T);
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Une erreur est survenue.';
}

export interface WineDetail {
  wine: Wine;
  tastings: Tasting[];
}

export const urls = {
  wines: '/api/wines',
  wine: (id: number) => `/api/wines/${id}`,
  suggestions: '/api/wines/suggestions',
  tastings: '/api/tastings',
  cellars: '/api/cellars',
  settings: '/api/settings',
  logs: ({ page, order, action, entityType }: LogQuery) => {
    const params = new URLSearchParams({ page: String(page), order });
    if (action) params.set('action', action);
    if (entityType) params.set('entityType', entityType);
    return `/api/logs?${params}`;
  },
  login: '/api/auth/login',
  logout: '/api/auth/logout',
};

export const api = {
  login: (input: LoginInput) => request<void>('POST', urls.login, input),
  logout: () => request<void>('POST', urls.logout),
  getCellars: () => request<Cellar[]>('GET', urls.cellars),
  createCellar: (input: CellarInput) => request<void>('POST', urls.cellars, input),
  renameCellar: (id: number, input: CellarInput) =>
    request<void>('PUT', `${urls.cellars}/${id}`, input),
  deleteCellar: (id: number, moveTo?: number) =>
    request<void>('DELETE', `${urls.cellars}/${id}${moveTo ? `?moveTo=${moveTo}` : ''}`),
  getSettings: () => request<Settings>('GET', urls.settings),
  updateSettings: (input: Settings) => request<Settings>('PUT', urls.settings, input),
  createWine: (input: WineInput) => request<Wine>('POST', urls.wines, input),
  updateWine: (id: number, input: WineInput) => request<Wine>('PUT', urls.wine(id), input),
  deleteWine: (id: number) => request<void>('DELETE', urls.wine(id)),
  addBottles: (id: number, input: AddBottlesInput) =>
    request<Wine>('POST', `${urls.wine(id)}/bottles`, input),
  createTasting: (input: TastingInput) => request<Tasting>('POST', urls.tastings, input),
  updateTasting: (id: number, input: TastingInput) =>
    request<Tasting>('PUT', `${urls.tastings}/${id}`, input),
  deleteTasting: (id: number) => request<void>('DELETE', `${urls.tastings}/${id}`),
};
