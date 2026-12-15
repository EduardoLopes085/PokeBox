import { useEffect, useRef, useState } from "react";
import { useAuthService } from "../auth/useAuthService";

export function useLoginForm(onSuccess) {
  const auth = useAuthService();
  const form = useRef(null);
  const [values, setValues] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState({ text: "", kind: "" });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (Object.keys(errors).length) form.current?.querySelector('[aria-invalid="true"]')?.focus();
  }, [errors]);

  const setField = (name) => (e) =>
    setValues((v) => ({ ...v, [name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setErrors({});
    setMessage({ text: "", kind: "" });
    setLoading(true);

    const r = await auth.login({
      email: values.email.trim(),
      password: values.password,
    });

    setLoading(false);

    if (r.ok) {     
      onSuccess?.(r.user);
    } else if (r.errors) {
      setErrors(r.errors);
    } else {
      setMessage({ text: r.message, kind: "error" });
    }
  };

  return { form, values, errors, message, loading, setField, submit };
}