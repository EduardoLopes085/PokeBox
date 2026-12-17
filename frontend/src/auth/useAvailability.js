import { useEffect, useState } from "react";

export default function useAvailability(check) {
  const [status, setStatus] = useState("loading");
  useEffect(() => {
    if (status !== "loading") return;
    let active = true;
    check()
      .then(enabled => { if (active) setStatus(enabled ? "enabled" : "disabled"); })
      .catch(() => { if (active) setStatus("error"); });
    return () => { active = false; };
  }, [status, check]);
  return { status, retry: () => setStatus("loading") };
}
