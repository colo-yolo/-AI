import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('tianji', {
  generateAnalysis: (input) => ipcRenderer.invoke('analysis:generate', input),
  askAIInterpretation: (payload) => ipcRenderer.invoke('analysis:aiQuestion', payload),
  previewAIRequest: (payload) => ipcRenderer.invoke('analysis:aiPreview', payload),
  saveHistory: (payload) => ipcRenderer.invoke('history:save', payload),
  listHistory: () => ipcRenderer.invoke('history:list'),
  exportHistoryMarkdown: (id) => ipcRenderer.invoke('history:export', id),
  exportHistoryHtml: (id) => ipcRenderer.invoke('history:exportHtml', id),
  exportMarkdown: (payload) => ipcRenderer.invoke('file:exportMarkdown', payload),
  exportHtml: (payload) => ipcRenderer.invoke('file:exportHtml', payload)
});
