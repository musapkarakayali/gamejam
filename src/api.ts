export const showcase = import.meta.env.MODE === "showcase";
export const api: (url: string, options?: RequestInit) => Promise<Response> =
  import.meta.env.MODE === "showcase"
    ? async (url, options) =>
        (await import("../demo/engine.mjs")).request(url, options)
    : (url, options) => fetch(url, options);
