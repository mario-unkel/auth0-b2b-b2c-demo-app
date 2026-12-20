"use client";

import { Auth0Provider } from "@auth0/nextjs-auth0/client";
import { Auth0ComponentProvider } from "@auth0/universal-components-react/rwa";

export default function UniversalProviders({
  domain,
  children,
}: {
  domain: string;
  children: React.ReactNode;
}) {
  return (
    <Auth0Provider>
      <Auth0ComponentProvider
        mode="proxy"
        domain={domain}
        proxyConfig={{ baseUrl: "/" }}
        themeSettings={{ mode: "light", theme: "default" }}
      >
        {children}
      </Auth0ComponentProvider>
    </Auth0Provider>
  );
}