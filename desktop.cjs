const { app, BrowserWindow, protocol, net, shell } = require("electron");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
protocol.registerSchemesAsPrivileged([
  {
    scheme: "atlas",
    privileges: { standard: true, secure: true, supportFetchAPI: true },
  },
]);
app.whenReady().then(() => {
  protocol.handle("atlas", (request) => {
    const url = new URL(request.url);
    if (
      url.host !== "local" ||
      !/^\/(index\.html|fields\/[a-zA-Z]+(?:-[0-8])?\.(?:jpg|png)|slides\/\d+\.(?:jpg|png)|assets\/[\w.-]+|[fm](?:-[a-z_]+\.bin|\.json))$/.test(
        url.pathname,
      )
    )
      return new Response(null, { status: 404 });
    return net.fetch(
      pathToFileURL(path.join(__dirname, "dist", url.pathname)).href,
    );
  });
  const win = new BrowserWindow({
    width: 1440,
    height: 910,
    minWidth: 900,
    minHeight: 650,
    backgroundColor: "#0d141e",
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  win.webContents.on("will-navigate", (event) => event.preventDefault());
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (
      /^https:\/\/(journal\.pan\.olsztyn\.pl|cjfs\.agriculturejournals\.cz|www\.academia\.edu|patentimages\.storage\.googleapis\.com|cdn\.humanatlas\.io|commons\.wikimedia\.org|openstax\.org|(?:www|pmc)\.ncbi\.nlm\.nih\.gov|doi\.org|creativecommons\.org|www\.proteinatlas\.org|artlibre\.org)\//.test(
        url,
      )
    )
      shell.openExternal(url);
    return { action: "deny" };
  });
  win.loadURL("atlas://local/index.html");
  win.once("ready-to-show", () => {
    if (!process.argv.includes("--smoke")) win.show();
  });
});
app.on("window-all-closed", () => app.quit());
