const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("diarioDesktop", {
  saveStudentActivityReport: (request) => ipcRenderer.invoke("report:save-student-activity-pdf", request),
});
