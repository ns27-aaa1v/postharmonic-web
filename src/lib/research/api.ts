import type { Credits, License, Listing, Project, ProjectSummary, RunEvent, Shortfall } from "./types";

export class ApiError extends Error {
  status: number;
  body: unknown;
  constructor(status: number, body: unknown) {
    super(`API ${status}`);
    this.status = status;
    this.body = body;
  }
}

async function json<T>(res: Response): Promise<T> {
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, body);
  return body as T;
}

const post = (url: string, body?: unknown) =>
  fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

export const api = {
  create: (question: string) => post("/api/projects", { question }).then((r) => json<Project>(r)),
  project: (id: string) => fetch(`/api/projects/${id}`).then((r) => json<Project>(r)),
  events: (id: string, after: number) =>
    fetch(`/api/projects/${id}/events?after=${after}`).then((r) => json<RunEvent[]>(r)),
  /** Resolves to the project, or to the shortfall when credits are short (402). */
  approve: async (id: string): Promise<Project | { shortfall: Shortfall }> => {
    const res = await post(`/api/projects/${id}/approve`);
    if (res.status === 402) return { shortfall: (await res.json()) as Shortfall };
    return json<Project>(res);
  },
  checkout: (pack: string, project_id: string) =>
    post("/api/credits/checkout", { pack, project_id }).then((r) => json<{ checkout_url: string }>(r)),
  projects: () => fetch("/api/projects").then((r) => json<ProjectSummary[]>(r)),
  credits: () => fetch("/api/credits").then((r) => json<Credits>(r)),
  checkWatch: (id: string) => post(`/api/projects/${id}/watch/check`).then((r) => json<Project>(r)),
  followUp: (hitId: string) => post(`/api/watch-hits/${hitId}/follow-up`).then((r) => json<Project>(r)),
  /** 404 when the project has no live sandbox. */
  desktop: (id: string) => fetch(`/api/projects/${id}/desktop`).then((r) => json<{ url: string }>(r)),
  listings: (id: string) => fetch(`/api/projects/${id}/listings`).then((r) => json<Listing[]>(r)),
  createListing: (
    id: string,
    body: { experiment_id: string; title: string; summary: string; price_cents: number },
  ) => post(`/api/projects/${id}/listings`, body).then((r) => json<Listing>(r)),
  market: () => fetch("/api/market/listings").then((r) => json<Listing[]>(r)),
  listing: (id: string) => fetch(`/api/market/listings/${id}`).then((r) => json<Listing>(r)),
  /** CREEM returns the buyer to /market/{id}?license={token}. */
  buyListing: (id: string) =>
    post(`/api/market/listings/${id}/checkout`).then((r) => json<{ checkout_url: string; license: string }>(r)),
  license: (token: string) => fetch(`/api/market/licenses/${token}`).then((r) => json<License>(r)),
};
