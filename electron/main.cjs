const { app, BrowserWindow, dialog, ipcMain } = require("electron");
const { autoUpdater } = require("electron-updater");
const fs = require("node:fs/promises");
const path = require("path");

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 1024,
    minHeight: 700,
    title: "Diário do Professor",
    icon: path.join(__dirname, "../build/icon.ico"),
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.loadFile(path.join(__dirname, "../dist/index.html"));
}

ipcMain.handle("report:save-student-activity-pdf", async (event, request) => {
  const senderUrl = event.senderFrame?.url ?? "";
  if (!senderUrl.startsWith("file://")) {
    throw new Error("A solicitação de PDF não veio da janela local do aplicativo.");
  }

  const html = request?.html;
  const requestedName = request?.fileName;
  if (typeof html !== "string" || html.length > 2_000_000 || typeof requestedName !== "string") {
    throw new Error("Os dados do relatório são inválidos.");
  }

  const baseName = path.basename(requestedName).replace(/[^\w.\- ]/g, "_");
  const fileName = baseName.toLowerCase().endsWith(".pdf") ? baseName : `${baseName}.pdf`;
  const options = {
    title: "Salvar relatório de atividades em PDF",
    defaultPath: path.join(app.getPath("documents"), fileName),
    filters: [{ name: "Documento PDF", extensions: ["pdf"] }],
  };
  const parentWindow = BrowserWindow.fromWebContents(event.sender);
  const saveResult = parentWindow
    ? await dialog.showSaveDialog(parentWindow, options)
    : await dialog.showSaveDialog(options);

  if (saveResult.canceled || !saveResult.filePath) return { canceled: true };

  const pdfWindow = new BrowserWindow({
    show: false,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  try {
    await pdfWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
    const pdf = await pdfWindow.webContents.printToPDF({
      pageSize: "A4",
      printBackground: true,
      preferCSSPageSize: true,
      displayHeaderFooter: false,
      margins: { top: 12 / 25.4, bottom: 12 / 25.4, left: 12 / 25.4, right: 12 / 25.4 },
    });
    await fs.writeFile(saveResult.filePath, pdf);
    return { canceled: false, filePath: saveResult.filePath };
  } finally {
    if (!pdfWindow.isDestroyed()) pdfWindow.close();
  }
});

function setupAutoUpdater() {
  if (!app.isPackaged) {
    return;
  }

  autoUpdater.autoDownload = true;

  autoUpdater.on("update-downloaded", () => {
    dialog
      .showMessageBox({
        type: "info",
        buttons: ["Reiniciar agora", "Depois"],
        defaultId: 0,
        cancelId: 1,
        title: "Atualização disponível",
        message: "Uma nova versão do Diário do Professor foi baixada.",
        detail: "Reinicie o aplicativo para concluir a instalação.",
      })
      .then(({ response }) => {
        if (response === 0) {
          autoUpdater.quitAndInstall();
        }
      });
  });

  autoUpdater.checkForUpdatesAndNotify().catch((error) => {
    console.error("Não foi possível verificar atualizações:", error);
  });
}

app.whenReady().then(() => {
  createWindow();
  setupAutoUpdater();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
