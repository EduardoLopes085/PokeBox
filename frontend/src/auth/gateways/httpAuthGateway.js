import { CAMPOS_EDITAVEIS } from "../../utils/perfil";

export class HttpAuthGateway {
  constructor(http) {
    this.http = http;
  }

  async login({ email, password }) {
    const body = await this.http.post("/auth/login", { email, password });
    return body.data;
  }

  async register(payload) {
    const fields = [...CAMPOS_EDITAVEIS, "username", "email", "password"];
    const data = Object.fromEntries(fields.filter(key => key in payload).map(key => [key, payload[key]]));
    const body = await this.http.post("/auth/register", data);
    return body.data;
  }
}
