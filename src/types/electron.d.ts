export {};

declare global {
  interface Window {
    diarioDesktop?: {
      saveStudentActivityReport: (request: {
        html: string;
        fileName: string;
      }) => Promise<{
        canceled: boolean;
        filePath?: string;
      }>;
    };
  }
}
