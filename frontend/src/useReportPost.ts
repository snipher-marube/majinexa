import { useRef } from "react";
import { useMutation } from "@tanstack/react-query";
export function useReportPost(url: string) {
  const pending = useRef<{ body: string; key: string } | null>(null);
  return useMutation({
    networkMode: "always",
    gcTime: 0,
    retry: false,
    mutationFn: async (body: string) => {
      const token = document.cookie
        .split("; ")
        .find((c) => c.startsWith("csrftoken="))
        ?.split("=")[1];
      if (!token) throw Error();
      if (pending.current?.body !== body)
        pending.current = { body, key: crypto.randomUUID() };
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "X-CSRFToken": token,
          "Idempotency-Key": pending.current.key,
          "Content-Type": "application/json",
        },
        body,
        signal: AbortSignal.timeout(15000),
      });
      if (response.status !== 201) throw Error(String(response.status));
      pending.current = null;
    },
  });
}
