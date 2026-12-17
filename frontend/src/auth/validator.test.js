import { describe, expect, it } from "vitest";
import { loginRules, registerRules } from "./rules";
import { Validator } from "./validator";

describe("Validator com as regras de login", () => {
  it.each([loginRules, registerRules])("limita o e-mail a 254 caracteres", rules => {
    const email = "a".repeat(58) + "@" + ("b".repeat(63) + ".").repeat(3) + "com";
    const check = new Validator(rules);
    expect(check.validate({ email }).email).toBeUndefined();
    expect(check.validate({ email: "a" + email }).email).toMatch(/254/);
  });
  const validator = new Validator(loginRules);

  it("aceita e-mail e senha preenchidos", () => {
    expect(validator.validate({ email: "ash@pokebox.dev", password: "qualquer" })).toEqual({});
  });

  it("pede e-mail e senha quando estão vazios", () => {
    expect(validator.validate({})).toEqual({
      email: "Informe seu e-mail.",
      password: "Informe sua senha.",
    });
  });

  it("recusa e-mail sem domínio", () => {
    expect(validator.validate({ email: "ash@", password: "x" }).email).toBe("E-mail inválido.");
  });
});

describe("Validator com as regras de cadastro", () => {
  const validator = new Validator(registerRules);
  const valido = {
    name: "Ash Ketchum",
    username: "ash_ketchum",
    email: "ash@pokebox.dev",
    password: "aquarela na serra",
    confirmPassword: "aquarela na serra",
  };

  it("aceita um cadastro válido", () => {
    expect(validator.validate(valido)).toEqual({});
  });

  it("aceita senha com exatamente 8 caracteres", () => {
    expect(validator.validate({ ...valido, password: "Sol7!mar", confirmPassword: "Sol7!mar" })).toEqual({});
  });

  it("recusa senha com menos de 8 caracteres", () => {
    expect(validator.validate({ ...valido, password: "1234567", confirmPassword: "1234567" }).password)
      .toBe("Use pelo menos 8 caracteres.");
  });

  it("recusa senha com mais de 72 caracteres", () => {
    const longa = "a".repeat(73);
    expect(validator.validate({ ...valido, password: longa, confirmPassword: longa }).password)
      .toBe("Máximo de 72 bytes. Acentos e emojis podem ocupar mais de um byte.");
  });

  it.each(["colecionador_01", "ASH@POKEBOX.DEV", "abcabcabcabcabc", "12345678", "123456789012345", "á".repeat(36) + "!"])(
    "rejeita senhas previsíveis, pessoais ou acima de 72 bytes (%#)", password => {
      const email = "ASH@POKEBOX.DEV";
      expect(validator.validate({ ...valido, email, username: "colecionador_01", password }).password).toBeTruthy();
    }
  );

  it("recusa nome com uma letra só", () => {
    expect(validator.validate({ ...valido, name: "A" }).name).toBe("Nome muito curto.");
  });

  it("recusa username com letra maiúscula", () => {
    expect(validator.validate({ ...valido, username: "Ash" }).username)
      .toBe("Use 3–20 caracteres: letras minúsculas, números ou _.");
  });

  it("avisa quando a confirmação não bate", () => {
    expect(validator.validate({ ...valido, confirmPassword: "outra-senha" }).confirmPassword)
      .toBe("As senhas não coincidem.");
  });

  it("mostra só o primeiro erro de cada campo", () => {
    expect(validator.validate({ ...valido, email: "" }).email).toBe("Informe seu e-mail.");
  });
});
