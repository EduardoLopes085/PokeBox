import { useEffect, useRef, useState } from "react";
import { useAuthService } from "../auth/useAuthService";
import { Validator } from "../auth/validator";
import { registerRules } from "../auth/rules";
import { mascararCep, mascararTelefone } from "../utils/mascaras";

const credentials = new Validator(registerRules);
const masks = { phone: mascararTelefone, cep: mascararCep };
const privateFields = ["phone", "cep", "street", "number", "neighborhood", "complement"];

export function useRegisterForm(onSuccess) {
  const auth = useAuthService();
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);
  const [expanded, setExpanded] = useState(false);
  const form = useRef(null);
  const focusTarget = useRef(null);

  useEffect(() => {
    if (!focusTarget.current || loading) return;
    form.current?.elements.namedItem(focusTarget.current)?.focus();
    focusTarget.current = null;
  }, [step, errors, loading]);

  function bind(name) {
    return {
      id: name,
      name,
      value: values[name] ?? "",
      "aria-invalid": !!errors[name],
      "aria-describedby": errors[name] ? name + "-erro" : undefined,
      onChange(event) {
        const raw = event.target.value;
        const value = masks[name] ? masks[name](raw) : raw;
        setValues(current => ({ ...current, [name]: value }));
        const accountChanged = name === "email" || name === "username";
        if (errors[name] || (accountChanged && errors.password)) {
          setErrors(current => ({ ...current, [name]: undefined, ...(accountChanged && { password: undefined }) }));
        }
        setMessage("");
      },
    };
  }

  function back() {
    focusTarget.current = "name";
    setStep(1);
    setErrors({});
    setMessage("");
  }

  async function submit(event) {
    event.preventDefault();
    if (loading) return;
    const payload = {
      ...values,
      name: values.name?.trim() ?? "",
      username: values.username?.trim() ?? "",
      email: values.email?.trim() ?? "",
    };
    setMessage("");
    if (step === 1) {
      const invalid = credentials.validate(payload);
      setErrors(invalid);
      focusTarget.current = Object.keys(invalid)[0] ?? "city";
      if (!Object.keys(invalid).length) setStep(2);
      return;
    }

    setLoading(true);
    const result = await auth.register(payload);
    setLoading(false);
    if (result.ok) {
      onSuccess?.(result.user);
      return;
    }
    const invalid = result.errors ?? {};
    const credentialError = Object.keys(registerRules).find(key => invalid[key]);
    if (credentialError || result.conflict) {
      setStep(1);
      focusTarget.current = credentialError ?? "username";
    } else {
      if (privateFields.some(key => invalid[key])) setExpanded(true);
      focusTarget.current = Object.keys(invalid)[0];
    }
    setErrors(invalid);
    setMessage(result.message ?? "");
  }

  return { values, form, step, errors, message, loading, expanded, setExpanded, bind, submit, back };
}
