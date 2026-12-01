import { defineConfig, externalizeDepsPlugin } from "electron-vite";
import react from "@vitejs/plugin-react";
import { existsSync, readdirSync, readFileSync } from "fs";
import { join, resolve } from "path";
import type { Plugin } from "vite";
import { inlineScriptCspHash } from "./electron/cspHash";

// Get port from environment or use default 5173
const port = parseInt(process.env.PORT || "5173", 10);

/**
 * The splash is on screen before the bundle (and its i18n) exists, so its slogan is picked by
 * index.html's inline script from the locale strings injected here (`app.slogan` in
 * src/i18n/locales/*.json — the single source; the script only holds the placeholder). Runs in
 * dev and build; the CSP plugin below hashes the final script.
 */
function splashSlogans(): Plugin {
  const localesDir = resolve(__dirname, "src/i18n/locales");
  const slogans = Object.fromEntries(
    readdirSync(localesDir)
      .filter((file) => file.endsWith(".json"))
      .sort()
      .map((file) => {
        const slogan = JSON.parse(readFileSync(join(localesDir, file), "utf8")).app?.slogan;
        if (typeof slogan !== "string" || !slogan.trim()) throw new Error(`${file}: app.slogan is missing`);
        return [file.replace(/\.json$/, ""), slogan];
      }),
  );
  return {
    name: "iscrcpy-splash-slogans",
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        if (!html.includes("__ISCRCPY_SPLASH_SLOGANS__")) {
          throw new Error("index.html: __ISCRCPY_SPLASH_SLOGANS__ placeholder not found");
        }
        return html.replace("__ISCRCPY_SPLASH_SLOGANS__", JSON.stringify(slogans));
      },
    },
  };
}

/**
 * Production CSP for the renderer. Dev is left alone on purpose: Vite's HMR
 * client and the React refresh preamble are inline scripts. The one inline
 * script that ships (the pre-paint theme class in index.html) is allowed by its
 * sha256, computed from the final HTML so a rewrite of the script cannot
 * silently break the policy. The hash is taken the way the browser takes it
 * (LF-normalised text, see electron/cspHash.ts). Inline styles stay allowed:
 * motion writes transforms and CSS variables through `style` attributes every frame.
 */
function contentSecurityPolicy(): Plugin {
  return {
    name: "iscrcpy-content-security-policy",
    apply: "build",
    enforce: "post",
    transformIndexHtml(html) {
      const digest = inlineScriptCspHash(html);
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
    closeBundle() {
      // Self-check the written artefact: the declared hash must be the one the browser will
      // compute from the file as it ended up on disk. A later Vite/electron-vite stage that
      // rewrote the inline script, or a line-ending change, would otherwise only show up as a
      // silently blocked theme script in the packaged app.
      const file = resolve(__dirname, "out/renderer/index.html");
      if (!existsSync(file)) throw new Error(`CSP self-check: ${file} was not written`);
      const written = readFileSync(file, "utf8");
      const declared = written.match(/sha256-([A-Za-z0-9+/=]+)/)?.[1];
      const actual = inlineScriptCspHash(written);
      if (declared !== actual) {
        throw new Error(`CSP self-check failed: out/renderer/index.html declares sha256-${declared} but the browser hashes its inline script to sha256-${actual}`);
      }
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
    plugins: [splashSlogans(), react(), contentSecurityPolicy()],
    resolve: {
      alias: {
        "@": resolve(__dirname, "src"),
      },
    },
  },
});
