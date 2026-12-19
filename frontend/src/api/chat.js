import { http } from "./http";

export async function getUnread() {
  return (await http.get("/chat/unread")).data;
}

export async function getChat(id, before) {
  return (await http.get(`/chat/${id}`, { params: { before } })).data;
}

export async function acceptChat(id, safetyAcceptance) {
  return (await http.post(`/chat/${id}/accept`, { safetyAcceptance })).data;
}

export async function blockUser(id, blocked) {
  return (await http.post(`/chat/${id}/block`, { blocked })).data;
}

export async function reportChat(id, reason, details) {
  return (await http.post(`/chat/${id}/report`, { reason, details })).data;
}
