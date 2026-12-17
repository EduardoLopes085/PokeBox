import { http } from "./http";

export async function passwordOptions() {
  const body = await http.get("/auth/password-options");
  return body.data.enabled;
}

export async function verificationOptions() {
  const body = await http.get("/auth/verification-options");
  return body.data.enabled;
}

export function forgotPassword(email) {
  return http.post("/auth/forgot-password", { email });
}

export function resetPassword(token, newPassword) {
  return http.post("/auth/reset-password", { token, newPassword });
}

// A recuperação pública pode ter sido feita para outra conta no mesmo navegador.
export async function sessaoRevogada() {
  try {
    await http.get("/auth/me", { verificarRevogacao: true, timeout: 5000 });
    return false;
  } catch (error) {
    return error.status === 401;
  }
}

export function changePassword(currentPassword, newPassword) {
  return http.patch("/auth/change-password", { currentPassword, newPassword });
}

export async function getMe() {
  const body = await http.get("/auth/me");
  return body.data.user;
}

export function verifyEmail(token) {
  return http.post("/auth/verify-email", { token });
}

export function resendVerification() {
  return http.post("/auth/resend-verification", {});
}

export async function adminCheck() {
  const body = await http.get("/auth/admin-check");
  return body.data;
}

export async function updateMe(data) {
  const body = await http.patch("/user/me", data);
  return body.data.user;
}

export async function deactivateMe() {
  await http.delete("/user/me");
}
