import { setupServer } from "msw/node";

import { http, HttpResponse } from "msw";
import { CONFIG } from "../config";

export const server = setupServer(
  http.get(CONFIG.apiBaseUrl + "/offers/me/summary", () => HttpResponse.json({
    data: { offers: { received: 0, sent: 0 }, trades: { received: 0, sent: 0 } },
  })),
  http.get(CONFIG.apiBaseUrl + "/chat/unread", () => HttpResponse.json({ data: { total: 0, byOffer: {} } })),
  http.get(CONFIG.apiBaseUrl + "/auth/password-options", () => HttpResponse.json({ data: { enabled: true } }))
);
