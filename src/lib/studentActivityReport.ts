import { formatPoints, getTermLabel } from "@/lib/academicTerms";
import type { AcademicTerm } from "@/types";

export type StudentActivityReportStatus = "on-time" | "late" | "pending";

export interface StudentActivityReportData {
  studentName: string;
  turmaName: string;
  term: AcademicTerm;
  generatedAt: string;
  onTime: number;
  late: number;
  pending: number;
  weightedPercentage: number;
  activityGrade: number;
  activityMaximum: number;
  extraPoints: number | null;
  activities: Array<{
    name: string;
    date: string;
    deadline?: string;
    status: StudentActivityReportStatus;
    markedAt?: string;
    earnedPoints: number;
    maximumPoints: number;
    deadlineAdjusted: boolean;
  }>;
}

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (character) => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
}[character] ?? character));

function formatReportDate(value?: string): string {
  if (!value) return "—";
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return escapeHtml(value);
  return `${match[3]}/${match[2]}/${match[1]}`;
}

function getStatusLabel(status: StudentActivityReportStatus): string {
  if (status === "pending") return "Pendente";
  if (status === "late") return "Entregue com atraso";
  return "Entregue no prazo";
}

export function makeStudentActivityReportFilename(studentName: string, term: AcademicTerm): string {
  const safeName = studentName
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "") || "aluno";
  return `Relatorio_Atividades_${safeName}_${term}o_trimestre.pdf`;
}

export function buildStudentActivityReportHtml(report: StudentActivityReportData): string {
  const footer = `<footer class="report-footer">Gerado em ${escapeHtml(report.generatedAt)}</footer>`;
  const activityRows = report.activities.map((activity, index) => `
      <tr class="activity-row status-${activity.status}">
        <th scope="row" class="activity-name"><span class="activity-index">${String(index + 1).padStart(2, "0")}</span><span class="activity-title">${escapeHtml(activity.name)}</span></th>
        <td class="activity-date">${formatReportDate(activity.date)}</td>
        <td class="activity-deadline">${activity.deadline ? formatReportDate(activity.deadline) : "Sem prazo definido"}</td>
        <td class="activity-delivery">${activity.status === "pending" ? "Não entregue" : formatReportDate(activity.markedAt)}</td>
        <td class="activity-status"><span class="status-label status-label-${activity.status}">${getStatusLabel(activity.status)}</span>${activity.deadlineAdjusted ? '<span class="adjusted-note">Classificação de prazo ajustada pelo professor.</span>' : ""}</td>
        <td class="activity-points">${formatPoints(activity.earnedPoints)} / ${formatPoints(activity.maximumPoints)} pts</td>
      </tr>`);
  const activityTable = report.activities.length
    ? `<div class="activity-table-scroll" role="region" aria-label="Tabela de atividades" tabindex="0">
        <table class="activity-table" aria-labelledby="activities-title">
          <colgroup><col class="col-name"><col class="col-date"><col class="col-deadline"><col class="col-delivery"><col class="col-status"><col class="col-points"></colgroup>
          <thead><tr><th scope="col">Atividade</th><th scope="col">Data</th><th scope="col">Prazo</th><th scope="col">Entrega</th><th scope="col">Situação</th><th scope="col">Pontuação</th></tr></thead>
          ${activityRows.length > 1 ? `<tbody class="activity-body">${activityRows.slice(0, -1).join("")}</tbody>` : ""}
          <tbody class="activity-tail">
            ${activityRows.at(-1)}
            <tr class="report-footer-row"><td colspan="6">${footer}</td></tr>
          </tbody>
        </table>
      </div>`
    : `<div class="empty-report"><div class="empty-state">Nenhuma atividade cadastrada para esta turma neste trimestre.</div>${footer}</div>`;

  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Relatório de atividades — ${escapeHtml(report.studentName)}</title>
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    * { box-sizing: border-box; }
    html { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
    body { margin: 0; color: #24364b; font: 10pt/1.45 Arial, Helvetica, sans-serif; }
    .report { width: 100%; max-width: 760px; margin: 0 auto; }
    .report-header { padding: 0 0 8px; border-bottom: 1px solid #D4E1F0; break-inside: avoid; page-break-inside: avoid; font-family: Inter, Arial, Helvetica, sans-serif; }
    .report-header h1 { margin: 0 0 3px; color: #354F78; font-size: 26pt; font-weight: 600; line-height: 1.15; overflow-wrap: anywhere; }
    .student-meta { margin: 0; color: #526782; font-size: 11pt; line-height: 1.35; overflow-wrap: anywhere; }
    .summary { margin: 12px 0 14px; break-inside: avoid; page-break-inside: avoid; }
    .metrics { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)) minmax(0, 1.65fr); align-items: start; gap: 8px 12px; padding: 10px 12px; border: 1px solid #D4E1F0; border-radius: 6px; background: #F2F6FB; }
    .metric { min-width: 0; }
    .metric-label { display: block; color: #526782; font-size: 9pt; line-height: 1.3; overflow-wrap: anywhere; }
    .metric-value { display: block; margin-top: 3px; color: #354F78; font-size: 16pt; font-weight: 600; line-height: 1.2; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
    .metric-on-time .metric-value { color: #166534; }
    .metric-late .metric-value { color: #92400E; }
    .metric-pending .metric-value { color: #9C303E; }
    .metric-grade .metric-value { font-size: 14pt; }
    .metric-unit { font-size: 9pt; font-weight: 500; }
    .section-title { margin: 0 0 8px; color: #354F78; font-size: 12pt; break-after: avoid; }
    .activity-table-scroll { max-width: 100%; overflow-x: auto; }
    .activity-table-scroll:focus-visible { outline: 2px solid #345D9D; outline-offset: -2px; }
    .activity-table { width: 100%; border-collapse: collapse; table-layout: fixed; color: #263D59; font-size: 9.5pt; line-height: 1.35; }
    .col-name { width: 26%; }
    .col-date { width: 13%; }
    .col-deadline { width: 14%; }
    .col-delivery { width: 14%; }
    .col-status { width: 18%; }
    .col-points { width: 15%; }
    .activity-table th, .activity-table td { padding: 7px 5px; text-align: left; vertical-align: top; border-bottom: 1px solid #D4E1F0; overflow-wrap: anywhere; }
    .activity-table thead th { background: #E7EFFA; color: #354F78; font-weight: 600; font-size: 9.5pt; }
    .activity-row:nth-child(even) { background: #F8FAFD; }
    .activity-row { break-inside: avoid; page-break-inside: avoid; }
    .activity-name { font-weight: 600; }
    .activity-index { display: inline-block; color: #526782; margin-right: 5px; font-size: 8pt; font-weight: 500; }
    .activity-date, .activity-deadline, .activity-delivery, .activity-points { font-variant-numeric: tabular-nums; }
    .activity-points { font-weight: 600; }
    .status-label { font-weight: 600; color: #166534; }
    .status-label-late { color: #92400E; }
    .status-label-pending { color: #9C303E; }
    .adjusted-note { display: block; margin-top: 3px; color: #526782; font-size: 8pt; line-height: 1.3; font-weight: 400; }
    .empty-state { padding: 14px; border: 1px solid #D4E1F0; border-radius: 6px; color: #526782; text-align: center; }
    .activity-tail .activity-row:nth-child(odd) { background: #fff; }
    .activity-body:has(> .activity-row:last-child:nth-child(odd)) + .activity-tail .activity-row { background: #F8FAFD; }
    .activity-table .report-footer-row td { border: 0; padding: 0; background: #fff; }
    .report-footer { margin-top: 14px; padding-top: 7px; border-top: 1px solid #d9e3ee; color: #718399; font-size: 7.5pt; text-align: right; }
    @media screen and (max-width: 600px) {
      .metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .activity-table { min-width: 640px; }
    }
    @media print {
      body { background: #fff; }
      .activity-table-scroll { overflow: visible; }
      .report { max-width: none; }
      .activity-table { width: 100%; min-width: 0; }
      .activity-table thead { display: table-header-group; break-inside: avoid; }
      .activity-table th, .activity-table td { padding: 5px 5px; }
      .activity-table .report-footer-row td { padding: 0; }
      .activity-tail, .empty-report { break-inside: avoid; page-break-inside: avoid; }
      .activity-tail .activity-row { break-after: avoid; page-break-after: avoid; }
      .report-footer-row { break-before: avoid; page-break-before: avoid; }
      .report-footer { margin-top: 7px; padding-top: 5px; color: #526782; }
      .report-header, .summary, .section-title { break-after: avoid; }
      .activity-table tr { break-inside: avoid; page-break-inside: avoid; }
    }
  </style>
</head>
<body>
  <main class="report">
    <header class="report-header">
      <h1>${escapeHtml(report.studentName)}</h1>
      <p class="student-meta">Turma ${escapeHtml(report.turmaName)} · ${getTermLabel(report.term)} · AEP</p>
    </header>
    <section class="summary" aria-label="Resumo das atividades">
      <div class="metrics">
        <div class="metric metric-on-time"><span class="metric-label">No prazo</span><strong class="metric-value">${report.onTime}</strong></div>
        <div class="metric metric-late"><span class="metric-label">Com atraso</span><strong class="metric-value">${report.late}</strong></div>
        <div class="metric metric-pending"><span class="metric-label">Pendentes</span><strong class="metric-value">${report.pending}</strong></div>
        <div class="metric metric-grade"><span class="metric-label">Nota das atividades</span><strong class="metric-value">${formatPoints(report.activityGrade)} / ${formatPoints(report.activityMaximum)} <span class="metric-unit">pts</span></strong></div>
      </div>
    </section>
    <section class="activities-section" aria-labelledby="activities-title">
      <h2 class="section-title" id="activities-title">Atividades</h2>
      ${activityTable}
    </section>
  </main>
</body>
</html>`;
}
