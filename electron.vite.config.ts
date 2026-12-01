import { defineConfig, externalizeDepsPlugin } from "electron-vite";
import react from "@vitejs/plugin-react";
import { createHash } from "crypto";
import { resolve } from "path";
import type { Plugin } from "vite";

// Get port from environment or use default 5173
const port = parseInt(process.env.PORT || "5173", 10);

/**
 * Production CSP for the renderer. Dev is left alone on purpose: Vite's HMR
 * client and the React refresh preamble are inline scripts. The one inline
 * script that ships (the pre-paint theme class in index.html) is allowed by its
 * sha256, computed from the final HTML so a rewrite of the script cannot
 * silently break the policy. Inline styles stay allowed: motion writes
 * transforms and CSS variables through `style` attributes every frame.
 */
function contentSecurityPolicy(): Plugin {
  return {
    name: "iscrcpy-content-security-policy",
    apply: "build",
    enforce: "post",
    transformIndexHtml(html) {
      const inline = html.match(/<script>([\s\S]*?)<\/script>/);
      if (!inline) throw new Error("index.html: pre-paint theme script not found");
      const digest = createHash("sha256").update(inline[1]).digest("base64");
      const policy = [
        "default-src 'none'",
        `script-src 'self' 'sha256-${digest}'`,
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data:",
        "font-src 'self' data:",
        "connect-src 'self'",
        "media-src 'self'",
        "object-src 'none'",
        "base-uri 'none'",
      ].join("; ");
      return [
        {
          tag: "meta",
          attrs: { "http-equiv": "Content-Security-Policy", content: policy },
          injectTo: "head-prepend",
        },
      ];
    },
  };
}

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin()],
    build: {
      // @ts-expect-error - electron-vite types are incomplete
      rollupOptions: {
        input: {
          main: resolve(__dirname, "electron/main.ts"),
        },
        output: {
          format: "cjs",
          entryFileNames: "[name].cjs",
        },
      },
    },
  },
  preload: {
    plugins: [externalizeDepsPlugin()],
    build: {
      // @ts-expect-error - electron-vite types are incomplete
      rollupOptions: {
        input: {
          preload: resolve(__dirname, "electron/preload.ts"),
        },
        output: {
          format: "cjs",
          entryFileNames: "[name].cjs",
        },
      },
    },
  },
  renderer: {
    root: ".",
    server: {
      // Bind the IPv4 loopback explicitly. `localhost` resolves to ::1 first on this
      // stack, and when IPv6 loopback is unreachable (VPN, firewall, sandbox) Electron's
      // `localhost` load is refused while Vite sits on a dead address → blank window.
      host: "127.0.0.1",
      port,
      // Never drift to another port: main.ts loads 5173 and would show someone else's server.
      strictPort: true,
    },
    build: {
      // electron-vite leaves the renderer unminified by default (1.9 MB with comments and
      // full identifiers); the production bundle parses in half the time minified.
      minify: "esbuild",
      // @ts-expect-error - electron-vite types are incomplete
      rollupOptions: {
        input: resolve(__dirname, "index.html"),
      },
    },
    plugins: [react(), contentSecurityPolicy()],
    resolve: {
      alias: {
        "@": resolve(__dirname, "src"),
      },
    },
  },
});
