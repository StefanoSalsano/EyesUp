import { jsPDF } from 'jspdf';
import { EyeSide, TimeSlot } from '@eyesup/contracts';
import type { CreateAppointmentDto } from '@eyesup/contracts';
import i18n from '../../../../i18n/i18n';

export interface PlannedAppointment extends CreateAppointmentDto {
  localId: string;
  typeLabel?: string;
  drugLabel?: string;
}

export interface TherapeuticPlanPdfData {
  patientName: string;
  patientSurname: string;
  fiscalCode?: string;
  appointments: PlannedAppointment[];
}

const formatDate = (dateStr: string): string => {
  const d = new Date(dateStr);
  return d.toLocaleDateString(i18n.language, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

const formatTimeSlot = (slot: TimeSlot): string => {
  return slot === TimeSlot.MORNING ? i18n.t('calendar.wizard.morning', { ns: 'common' }) : i18n.t('calendar.wizard.afternoon', { ns: 'common' });
};

export const generateTherapeuticPlanPdf = (data: TherapeuticPlanPdfData): void => {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 20;
  const contentW = pageW - margin * 2;

  // ── Brand color (brand-500 ≈ #3b82f6 mapped to #4F7CFF for clean look)
  const BRAND = '#4F7CFF';
  const BRAND_LIGHT = '#EEF2FF';
  const OD_COLOR = '#2563EB';
  const OS_COLOR = '#059669';
  const GRAY_DARK = '#1F2937';
  const GRAY_MID = '#6B7280';
  const GRAY_LIGHT = '#F9FAFB';
  const GRAY_BORDER = '#E5E7EB';

  // ── Helper: draw filled rect
  const fillRect = (x: number, y: number, w: number, h: number, color: string) => {
    doc.setFillColor(color);
    doc.rect(x, y, w, h, 'F');
  };

  // ── Header band
  fillRect(0, 0, pageW, 38, BRAND);

  doc.setTextColor('#FFFFFF');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(i18n.t('therapeuticPlanPdf.title', { ns: 'therapeuticPlan', defaultValue: 'PIANO TERAPEUTICO' }), margin, 16);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(i18n.t('therapeuticPlanPdf.subtitle', { ns: 'therapeuticPlan', defaultValue: 'Programmazione appuntamenti oftalmologici' }), margin, 23);

  // ── Generation date (top right)
  const today = new Date().toLocaleDateString(i18n.language, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  doc.setFontSize(9);
  doc.text(`${i18n.t('therapeuticPlanPdf.generatedAt', { ns: 'therapeuticPlan', defaultValue: 'Generato il' })}: ${today}`, pageW - margin, 16, { align: 'right' });

  // ── Patient card
  const cardY = 44;
  const cardH = 22;
  fillRect(margin, cardY, contentW, cardH, BRAND_LIGHT);
  doc.setDrawColor(BRAND);
  doc.setLineWidth(0.4);
  doc.rect(margin, cardY, contentW, cardH, 'S');

  doc.setTextColor(GRAY_MID);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(i18n.t('therapeuticPlanPdf.patient', { ns: 'therapeuticPlan', defaultValue: 'PAZIENTE' }), margin + 4, cardY + 6);

  doc.setTextColor(GRAY_DARK);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(`${data.patientSurname} ${data.patientName}`, margin + 4, cardY + 14);

  if (data.fiscalCode) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(GRAY_MID);
    doc.text(`CF: ${data.fiscalCode}`, pageW - margin - 4, cardY + 14, { align: 'right' });
  }

  // ── Summary counts
  const odCount = data.appointments.filter((a) => a.eye === EyeSide.RIGHT).length;
  const osCount = data.appointments.filter((a) => a.eye === EyeSide.LEFT).length;
  const totalCount = data.appointments.length;

  const summaryY = cardY + cardH + 8;

  const drawSummaryChip = (x: number, label: string, count: number, color: string) => {
    fillRect(x, summaryY, 40, 12, color);
    doc.setTextColor('#FFFFFF');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text(label, x + 3, summaryY + 5);
    doc.setFontSize(11);
    doc.text(String(count), x + 3, summaryY + 10);
  };

  drawSummaryChip(margin, i18n.t('therapeuticPlanPdf.odLabel', { ns: 'therapeuticPlan', defaultValue: 'OD — Occhio Destro' }), odCount, OD_COLOR);
  drawSummaryChip(margin + 44, i18n.t('therapeuticPlanPdf.osLabel', { ns: 'therapeuticPlan', defaultValue: 'OS — Occhio Sinistro' }), osCount, OS_COLOR);

  // Total
  fillRect(margin + 88, summaryY, 40, 12, '#374151');
  doc.setTextColor('#FFFFFF');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text(i18n.t('therapeuticPlanPdf.totalAppointments', { ns: 'therapeuticPlan', defaultValue: 'Totale appuntamenti' }), margin + 91, summaryY + 5);
  doc.setFontSize(11);
  doc.text(String(totalCount), margin + 91, summaryY + 10);

  // ── Table
  const tableStartY = summaryY + 20;

  // Table header
  const colWidths = [12, 70, 38, 38]; // #, Data, Occhio, Fascia
  const colX = [
    margin,
    margin + colWidths[0],
    margin + colWidths[0] + colWidths[1],
    margin + colWidths[0] + colWidths[1] + colWidths[2],
  ];
  const rowH = 9;
  const headerH = 8;

  fillRect(margin, tableStartY, contentW, headerH, BRAND);
  doc.setTextColor('#FFFFFF');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('#', colX[0] + 3, tableStartY + 5.5);
  doc.text(i18n.t('therapeuticPlanPdf.date', { ns: 'therapeuticPlan', defaultValue: 'Data' }), colX[1] + 3, tableStartY + 5.5);
  doc.text(i18n.t('therapeuticPlanPdf.eye', { ns: 'therapeuticPlan', defaultValue: 'Occhio' }), colX[2] + 3, tableStartY + 5.5);
  doc.text(i18n.t('therapeuticPlanPdf.timeSlot', { ns: 'therapeuticPlan', defaultValue: 'Fascia Oraria' }), colX[3] + 3, tableStartY + 5.5);

  // Sort appointments by date
  const sorted = [...data.appointments].sort((a, b) => a.date.localeCompare(b.date));

  let currentY = tableStartY + headerH;
  let pageCount = 1;

  sorted.forEach((appt, idx) => {
    // New page check
    if (currentY + rowH > pageH - 20) {
      doc.addPage();
      pageCount++;
      currentY = 20;

      // Repeat header on new page
      fillRect(margin, currentY, contentW, headerH, BRAND);
      doc.setTextColor('#FFFFFF');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.text('#', colX[0] + 3, currentY + 5.5);
      doc.text(i18n.t('therapeuticPlanPdf.date', { ns: 'therapeuticPlan', defaultValue: 'Data' }), colX[1] + 3, currentY + 5.5);
      doc.text(i18n.t('therapeuticPlanPdf.eye', { ns: 'therapeuticPlan', defaultValue: 'Occhio' }), colX[2] + 3, currentY + 5.5);
      doc.text(i18n.t('therapeuticPlanPdf.timeSlot', { ns: 'therapeuticPlan', defaultValue: 'Fascia Oraria' }), colX[3] + 3, currentY + 5.5);
      currentY += headerH;
    }

    const isEven = idx % 2 === 0;
    fillRect(margin, currentY, contentW, rowH, isEven ? GRAY_LIGHT : '#FFFFFF');

    // Row border
    doc.setDrawColor(GRAY_BORDER);
    doc.setLineWidth(0.2);
    doc.line(margin, currentY + rowH, margin + contentW, currentY + rowH);

    // Eye badge color
    const eyeColor = appt.eye === EyeSide.RIGHT ? OD_COLOR : OS_COLOR;

    doc.setTextColor(GRAY_MID);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(String(idx + 1), colX[0] + 3, currentY + 6);

    doc.setTextColor(GRAY_DARK);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    // Capitalize first letter
    const dateStr = formatDate(appt.date);
    doc.text(dateStr.charAt(0).toUpperCase() + dateStr.slice(1), colX[1] + 3, currentY + 6);

    // Eye badge pill
    const eyeText = appt.eye === EyeSide.RIGHT ? 'OD' : 'OS';
    fillRect(colX[2] + 3, currentY + 1.5, 12, 6, eyeColor);
    doc.setTextColor('#FFFFFF');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.text(eyeText, colX[2] + 7, currentY + 5.8, { align: 'center' });

    doc.setTextColor(GRAY_DARK);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(formatTimeSlot(appt.timeSlot), colX[3] + 3, currentY + 6);

    currentY += rowH;
  });

  // Bottom border of table
  doc.setDrawColor(BRAND);
  doc.setLineWidth(0.4);
  doc.line(margin, currentY, margin + contentW, currentY);

  // ── Footer on every page
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(GRAY_BORDER);
    doc.setLineWidth(0.3);
    doc.line(margin, pageH - 12, pageW - margin, pageH - 12);
    doc.setTextColor(GRAY_MID);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(i18n.t('therapeuticPlanPdf.footerTitle', { ns: 'therapeuticPlan', defaultValue: 'EyesUp — Piano Terapeutico Oftalmologico' }), margin, pageH - 7);
    doc.text(i18n.t('therapeuticPlanPdf.pageCount', { ns: 'therapeuticPlan', defaultValue: 'Pagina {{p}} di {{totalPages}}', p, totalPages }), pageW - margin, pageH - 7, { align: 'right' });
  }

  doc.save(
    `${i18n.t('therapeuticPlanPdf.filenamePrefix', { ns: 'therapeuticPlan', defaultValue: 'piano-terapeutico' })}-${data.patientSurname.toLowerCase()}-${data.patientName.toLowerCase()}.pdf`,
  );
};
