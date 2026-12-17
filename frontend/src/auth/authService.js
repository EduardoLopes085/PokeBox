import { montarMudancas, validarPerfil } from "../utils/perfil";
import { errosPorCampo, mensagemAmigavel } from "../api/mensagens";

export class AuthService {
  constructor(gateway, tokenStore, userStore, loginValidator, registerValidator) {
    this.gateway = gateway;
    this.tokenStore = tokenStore;
    this.userStore = userStore;
    this.loginValidator = loginValidator;
    this.registerValidator = registerValidator;
    this.listeners = new Set();
    this.saidaVoluntaria = false;
    this.session = tokenStore.get() ? { user: userStore.get() } : null;
  }

  getSession = () => this.session;

  acompanharSessao() {
    const session = this.session;
    const token = this.tokenStore.get();
    return {
      autenticada: Boolean(token),
      atual: () => session === this.session && token === this.tokenStore.get(),
    };
  }

  saiuPorVontade = () => this.saidaVoluntaria;

  subscribe = (listener) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  logout({ voluntaria = false } = {}) {
    this.saidaVoluntaria = voluntaria;
    this.tokenStore.clear();
    this.userStore.clear();
    this.setSession(null);
  }

  startSession(token, user) {
    const sessionUser = { name: user.name, username: user.username };
    this.saidaVoluntaria = false;
    this.tokenStore.set(token);
    this.userStore.set(sessionUser);
    this.setSession({ user: sessionUser });
  }

  setSession(session) {
    this.session = session;
    this.listeners.forEach((listener) => listener());
  }

  falha(erro) {
    const errors = errosPorCampo(erro.details);
    if (Object.keys(errors).length) return { ok: false, errors };
    return { ok: false, message: mensagemAmigavel(erro) };
  }

  async login(credentials) {
    const errors = this.loginValidator.validate(credentials);
    if (Object.keys(errors).length) return { ok: false, errors };

    try {
      const { token, user } = await this.gateway.login(credentials);
      this.startSession(token, user);
      return { ok: true, user };
    } catch (e) {
      return this.falha(e);
    }
  }

  async register(payload) {
    const profile = montarMudancas(payload, {});
    const errors = { ...validarPerfil(profile), ...this.registerValidator.validate(payload) };
    if (!profile.city || profile.city.length < 2 || !/\p{L}/u.test(profile.city)) errors.city = "Informe sua cidade.";
    if (!profile.state) errors.state = "Selecione a UF.";
    if (Object.keys(errors).length) return { ok: false, errors };

    try {
      const { token, user } = await this.gateway.register({
        ...profile,
        username: payload.username,
        email: payload.email,
        password: payload.password,
      });
      this.startSession(token, user);
      return { ok: true, user };
    } catch (e) {
      if (e.status === 409) {
        return { ok: false, conflict: true, message: "E-mail ou nome de usuário já cadastrado." };
      }
      return this.falha(e);
    }
  }
}
