/**
 * proxy.ts
 * Configures global proxy behaviors or provides proxy utility methods.
 */

// If you need NextAuth or standard APIs to traverse a corporate firewall proxy:
// import { ProxyAgent, setGlobalDispatcher } from 'undici';
// if (process.env.HTTP_PROXY) {
//     const proxyAgent = new ProxyAgent(process.env.HTTP_PROXY);
//     setGlobalDispatcher(proxyAgent);
// }

export async function fetchWithProxy(url: string, options: RequestInit = {}) {
  // Currently acts as a pass-through wrapper.
  // Add your custom proxy headers, CORS overrides, or fetch logic here as needed!
  return fetch(url, {
    ...options,
    headers: {
      ...options.headers,
      "X-Forwarded-For": "proxy",
    },
  });
}
