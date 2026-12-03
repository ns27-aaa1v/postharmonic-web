// Google Drive picker for the Connectors dialog. Inert unless both keys are set in .env.

export const driveConfigured = Boolean(
  import.meta.env.VITE_GOOGLE_CLIENT_ID && import.meta.env.VITE_GOOGLE_API_KEY,
);

declare global {
  interface Window {
    // biome-ignore lint/suspicious/noExplicitAny: Google's loader scripts add untyped globals; only the members used here are touched.
    gapi?: any;
    // biome-ignore lint/suspicious/noExplicitAny: same as above, the GSI and Picker APIs are not typed here.
    google?: any;
  }
}

const API_SCRIPT = "https://apis.google.com/js/api.js";
const GSI_SCRIPT = "https://accounts.google.com/gsi/client";
const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.readonly";

const loaded = new Map<string, Promise<void>>();

/** Appends a script tag once per src and resolves when it has loaded. */
export function loadScript(src: string): Promise<void> {
  const cached = loaded.get(src);
  if (cached) return cached;
  const promise = new Promise<void>((resolve, reject) => {
    const el = document.createElement("script");
    el.src = src;
    el.async = true;
    el.onload = () => resolve();
    el.onerror = () => {
      loaded.delete(src);
      el.remove();
      reject(new Error(`Could not load ${src}`));
    };
    document.head.appendChild(el);
  });
  loaded.set(src, promise);
  return promise;
}

function requestToken(clientId: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: DRIVE_SCOPE,
      callback: (resp: { access_token?: string; error?: string }) => {
        if (resp.access_token) resolve(resp.access_token);
        else reject(new Error(resp.error ?? "Google did not return an access token"));
      },
      error_callback: (err: { type?: string }) =>
        reject(new Error(err.type ?? "Google sign-in was closed")),
    });
    client.requestAccessToken();
  });
}

/** Opens the Drive picker and resolves with the picked files ([] if cancelled). */
export async function pickDriveFiles(): Promise<{ name: string; size: number }[]> {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const apiKey = import.meta.env.VITE_GOOGLE_API_KEY;
  if (!clientId || !apiKey) throw new Error("Google Drive keys are not configured");

  await Promise.all([loadScript(API_SCRIPT), loadScript(GSI_SCRIPT)]);
  await new Promise<void>((resolve) => window.gapi.load("picker", () => resolve()));

  const token = await requestToken(clientId);

  return new Promise((resolve, reject) => {
    try {
      const { picker: gpicker } = window.google;
      const picker = new gpicker.PickerBuilder()
        .addView(gpicker.ViewId.DOCS)
        .enableFeature(gpicker.Feature.MULTISELECT_ENABLED)
        .setOAuthToken(token)
        .setDeveloperKey(apiKey)
        .setCallback(
          (data: { action: string; docs?: { name: string; sizeBytes?: string | number }[] }) => {
            if (data.action === gpicker.Action.PICKED) {
              resolve(
                (data.docs ?? []).map((doc) => ({
                  name: doc.name,
                  size: Number(doc.sizeBytes ?? 0),
                })),
              );
            } else if (data.action === gpicker.Action.CANCEL) {
              resolve([]);
            }
          },
        )
        .build();
      picker.setVisible(true);
    } catch (error) {
      reject(error);
    }
  });
}
