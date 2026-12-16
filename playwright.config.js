const { defineConfig } = require("@playwright/test");
const { chromiumOptions } = require("./tests/e2e/support");

module.exports = defineConfig({
    testDir: "./tests/e2e",
    testMatch: "**/*.spec.js",
    forbidOnly: Boolean(process.env.CI),
    reporter: "list",
    use: {
        locale: "pt-BR",
        viewport: { width: 1366, height: 768 },
        trace: "retain-on-failure",
    },
    projects: [
        { name: "chromium", use: { browserName: "chromium", launchOptions: chromiumOptions } },
        { name: "firefox", use: { browserName: "firefox" } },
        { name: "webkit", use: { browserName: "webkit" } },
    ],
});
