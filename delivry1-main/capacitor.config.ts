import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.koulni.customer",
  appName: "koulni",
  webDir: "dist",
  server: {
    url: "http://localhost:3000",
  },
};

export default config;
