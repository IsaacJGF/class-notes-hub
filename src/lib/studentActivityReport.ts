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
  const activityCards = report.activities.length
    ? report.activities.map((activity, index) => `
      <article class="activity-card status-${activity.status}">
        <div class="activity-heading">
          <div class="activity-title-wrap">
            <span class="activity-index">${String(index + 1).padStart(2, "0")}</span>
            <h2>${escapeHtml(activity.name)}</h2>
          </div>
          <span class="status-pill status-pill-${activity.status}">${getStatusLabel(activity.status)}</span>
        </div>
        <div class="activity-details">
          <div><span>Data da atividade</span><strong>${formatReportDate(activity.date)}</strong></div>
          <div><span>Prazo de entrega</span><strong>${activity.deadline ? formatReportDate(activity.deadline) : "Sem prazo definido"}</strong></div>
          <div><span>Data de entrega</span><strong>${activity.status === "pending" ? "Não entregue" : formatReportDate(activity.markedAt)}</strong></div>
          <div><span>Pontuação</span><strong>${formatPoints(activity.earnedPoints)} / ${formatPoints(activity.maximumPoints)} pts</strong></div>
        </div>
        ${activity.deadlineAdjusted ? '<p class="adjusted-note">Classificação de prazo ajustada pelo professor.</p>' : ""}
      </article>`).join("")
    : '<div class="empty-state">Nenhuma atividade cadastrada para esta turma neste trimestre.</div>';

  const extraPoints = report.extraPoints === null
    ? "Não registrada"
    : `${formatPoints(report.extraPoints)} pts`;

  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Relatório de atividades — ${escapeHtml(report.studentName)}</title>
  <style>
    @page { size: A4 portrait; margin: 14mm; }
    * { box-sizing: border-box; }
    html { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
    body { margin: 0; color: #24364b; font: 10pt/1.45 Arial, Helvetica, sans-serif; }
    .report { width: 100%; max-width: 760px; margin: 0 auto; }
    .report-header { padding: 0 0 14px; border-bottom: 2px solid #193568; }
    .eyebrow { color: #527099; font-size: 8pt; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; }
    h1 { margin: 5px 0 10px; color: #17346a; font-size: 21pt; line-height: 1.2; }
    .student-meta { display: flex; flex-wrap: wrap; gap: 6px 18px; color: #52677f; font-size: 9pt; }
    .student-meta strong { color: #263b54; }
    .summary { margin: 14px 0 16px; }
    .metrics { display: grid; grid-template-columns: repeat(4, 1fr); gap: 7px; }
    .metric { min-height: 58px; padding: 9px 10px; border: 1px solid #d9e3ee; border-radius: 8px; background: #f6f9fc; }
    .metric-label { display: block; color: #61758b; font-size: 7.5pt; }
    .metric-value { display: block; margin-top: 2px; color: #17346a; font-size: 15pt; font-weight: 700; }
    .grade-summary { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px 20px; margin-top: 8px; padding: 10px 12px; border-radius: 8px; background: #edf3fa; }
    .grade-summary span { color: #5c7087; }
    .grade-summary strong { color: #17346a; }
    .section-title { margin: 0 0 8px; color: #17346a; font-size: 12pt; }
    .activity-list { display: flex; flex-direction: column; gap: 8px; }
    .activity-card { break-inside: avoid; page-break-inside: avoid; padding: 10px 12px; border: 1px solid #d9e3ee; border-left: 4px solid #23a566; border-radius: 8px; }
    .activity-card.status-late { border-left-color: #dc941b; }
    .activity-card.status-pending { border-left-color: #d54b4b; }
    .activity-heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
    .activity-title-wrap { display: flex; min-width: 0; align-items: flex-start; gap: 7px; }
    .activity-index { flex: 0 0 auto; color: #7b8da2; font-size: 8pt; font-weight: 700; }
    .activity-heading h2 { margin: 0; color: #263b54; font-size: 10.5pt; overflow-wrap: anywhere; }
    .status-pill { flex: 0 0 auto; padding: 3px 8px; border-radius: 999px; background: #e8f7ef; color: #15834e; font-size: 7.5pt; font-weight: 700; }
    .status-pill-late { background: #fff3dd; color: #9a6108; }
    .status-pill-pending { background: #fdecec; color: #b72e36; }
    .activity-details { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; margin-top: 9px; }
    .activity-details span { display: block; color: #718399; font-size: 7pt; }
    .activity-details strong { display: block; margin-top: 2px; color: #334961; font-size: 8.5pt; overflow-wrap: anywhere; }
    .adjusted-note { margin: 7px 0 0; color: #805f24; font-size: 7.5pt; }
    .empty-state { padding: 22px; border: 1px dashed #c7d4e2; border-radius: 8px; color: #687d93; text-align: center; }
    .report-footer { margin-top: 14px; padding-top: 7px; border-top: 1px solid #d9e3ee; color: #718399; font-size: 7.5pt; text-align: right; }
    @media screen and (max-width: 600px) {
      .metrics { grid-template-columns: repeat(2, 1fr); }
      .activity-details { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media print {
      body { background: #fff; }
      .activity-card { box-shadow: none; }
    }
  </style>
</head>
<body>
  <main class="report">
    <header class="report-header">
      <div class="eyebrow">Diário do Professor · AEP</div>
      <h1>Relatório individual de atividades</h1>
      <div class="student-meta">
        <span><strong>Aluno:</strong> ${escapeHtml(report.studentName)}</span>
        <span><strong>Turma:</strong> ${escapeHtml(report.turmaName)}</span>
        <span><strong>Período:</strong> ${getTermLabel(report.term)}</span>
      </div>
    </header>
    <section class="summary">
      <div class="metrics">
        <div class="metric"><span class="metric-label">Entregues no prazo</span><strong class="metric-value">${report.onTime}</strong></div>
        <div class="metric"><span class="metric-label">Entregues atrasadas</span><strong class="metric-value">${report.late}</strong></div>
        <div class="metric"><span class="metric-label">Pendentes</span><strong class="metric-value">${report.pending}</strong></div>
        <div class="metric"><span class="metric-label">Aproveitamento</span><strong class="metric-value">${formatPoints(report.weightedPercentage)}%</strong></div>
      </div>
      <div class="grade-summary">
        <span>Nota das atividades: <strong>${formatPoints(report.activityGrade)} / ${formatPoints(report.activityMaximum)} pts</strong></span>
        <span>Pontuação extra: <strong>${extraPoints}</strong></span>
      </div>
    </section>
    <section>
      <h2 class="section-title">Situação por atividade</h2>
      <div class="activity-list">${activityCards}</div>
    </section>
    <footer class="report-footer">Gerado em ${escapeHtml(report.generatedAt)}</footer>
  </main>
</body>
</html>`;
}
