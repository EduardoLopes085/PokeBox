import { setupServer } from "msw/node";

import { http, HttpResponse } from "msw";
import { CONFIG } from "../config";

export const server = setupServer(
  http.get(CONFIG.apiBaseUrl + "/auth/password-options", () => HttpResponse.json({ data: { enabled: true } }))
);
