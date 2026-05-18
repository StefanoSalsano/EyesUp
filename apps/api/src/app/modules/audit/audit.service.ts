import { Injectable } from '@nestjs/common';
import { PrismaService } from '@eyesup/db';
import { Prisma } from '@prisma/client';

@Injectable()
export class AuditService {
  constructor(private prisma: PrismaService) {}

  async searchValues(q?: string, excludedIds?: number[]) {
    const latestTemplate = await this.prisma.prisma.templateVersion.findFirst({
      orderBy: { createdAt: 'desc' },
    });

    if (!latestTemplate) return [];

    const where: Prisma.ValueDefWhereInput = {
      type: { in: ['checkbutton', 'checkbutton_year', 'checkbutton_text'] },
      itemDef: {
        templateVersionId: latestTemplate.id,
        type: 'list',
      },
    };

    if (q) {
      where.label = { contains: q, mode: 'insensitive' };
    }

    if (excludedIds && excludedIds.length > 0) {
      where.id = { notIn: excludedIds };
    }

    const values = await this.prisma.prisma.valueDef.findMany({
      where,
      take: 50,
      include: {
        itemDef: {
          include: {
            parent: true,
          },
        },
      },
    });

    return values.map((v) => ({
      id: v.id,
      label: v.label,
      listLabel: v.itemDef?.label,
      fatherLabel: v.itemDef?.parent?.label,
    }));
  }

  async queryPatients(valueDefIds: number[], page = 1, limit = 20) {
    if (!valueDefIds || valueDefIds.length === 0) {
      // Return all patients if no filters
      const [data, total] = await Promise.all([
        this.prisma.prisma.patient.findMany({
          skip: (page - 1) * limit,
          take: limit,
          orderBy: [{ surname: 'asc' }, { name: 'asc' }],
        }),
        this.prisma.prisma.patient.count(),
      ]);
      return { data, meta: this.buildPaginationMeta(total, limit, page) };
    }

    // Filter by latest visit matching ALL valueDefIds
    const valueDefIdsStr = valueDefIds.join(',');
    const requiredCount = valueDefIds.length;

    // Use raw query to find matching patient IDs
    const matchedPatientsRaw = await this.prisma.prisma.$queryRawUnsafe<{ patient_id: number }[]>(`
      WITH LatestVisits AS (
        SELECT id, patient_id
        FROM (
          SELECT id, patient_id, ROW_NUMBER() OVER(PARTITION BY patient_id ORDER BY date DESC, created_at DESC) as rn
          FROM visits
        ) v
        WHERE rn = 1
      )
      SELECT lv.patient_id
      FROM LatestVisits lv
      JOIN clinical_values cv ON cv."visitId" = lv.id
      JOIN patients p ON p.id = lv.patient_id
      WHERE cv."valueDefId" IN (${valueDefIdsStr})
      GROUP BY lv.patient_id, p.surname, p.name
      HAVING COUNT(DISTINCT cv."valueDefId") = ${requiredCount}
      ORDER BY p.surname ASC, p.name ASC
    `);

    const patientIds = matchedPatientsRaw.map((p) => p.patient_id);
    const total = patientIds.length;

    if (total === 0) {
      return { data: [], meta: this.buildPaginationMeta(0, limit, page) };
    }

    // Paginate in memory or via prisma. In this case, patientIds is an array, we can slice it for pagination.
    const pagedIds = patientIds.slice((page - 1) * limit, page * limit);

    const data = await this.prisma.prisma.patient.findMany({
      where: { id: { in: pagedIds } },
      orderBy: [{ surname: 'asc' }, { name: 'asc' }],
    });

    return { data, meta: this.buildPaginationMeta(total, limit, page) };
  }

  async exportPatientsCsv(valueDefIds: number[]) {
    let patientIds: number[];

    if (!valueDefIds || valueDefIds.length === 0) {
      const allPatients = await this.prisma.prisma.patient.findMany({ select: { id: true } });
      patientIds = allPatients.map((p) => p.id);
    } else {
      const valueDefIdsStr = valueDefIds.join(',');
      const requiredCount = valueDefIds.length;

      const matchedPatientsRaw = await this.prisma.prisma.$queryRawUnsafe<{ patient_id: number }[]>(`
        WITH LatestVisits AS (
          SELECT id, patient_id
          FROM (
            SELECT id, patient_id, ROW_NUMBER() OVER(PARTITION BY patient_id ORDER BY date DESC, created_at DESC) as rn
            FROM visits
          ) v
          WHERE rn = 1
        )
        SELECT lv.patient_id
        FROM LatestVisits lv
        JOIN clinical_values cv ON cv."visitId" = lv.id
        WHERE cv."valueDefId" IN (${valueDefIdsStr})
        GROUP BY lv.patient_id
        HAVING COUNT(DISTINCT cv."valueDefId") = ${requiredCount}
      `);
      patientIds = matchedPatientsRaw.map((p) => p.patient_id);
    }

    if (patientIds.length === 0) {
      // Return simple headers if no data
      return 'Nome,Cognome,Codice Fiscale,Sesso,Data di Nascita,Email,Telefono,Indirizzo\n';
    }

    const patients = await this.prisma.prisma.patient.findMany({
      where: { id: { in: patientIds } },
      orderBy: { surname: 'asc' },
    });

    // Convert to CSV manually or using a library. Simple manual approach for now:
    const header = ['Nome', 'Cognome', 'Codice Fiscale', 'Sesso', 'Data di Nascita', 'Email', 'Telefono', 'Indirizzo'];
    const escapeCsv = (str: string | null | undefined) => {
      if (!str) return '""';
      return '"' + String(str).replace(/"/g, '""') + '"';
    };

    const rows = patients.map((p) => [
      escapeCsv(p.name),
      escapeCsv(p.surname),
      escapeCsv(p.fiscalCode),
      escapeCsv(p.gender),
      p.birthDate ? p.birthDate.toISOString().split('T')[0] : '""',
      escapeCsv(p.email),
      escapeCsv(p.phoneMain),
      escapeCsv(p.formattedAddress || p.address),
    ]);

    return [header.join(','), ...rows.map((row) => row.join(','))].join('\n');
  }

  private buildPaginationMeta(total: number, limit: number, page: number) {
    return {
      totalCount: total,
      pageCount: Math.ceil(total / limit),
      currentPage: page,
      isFirstPage: page === 1,
      isLastPage: page >= Math.ceil(total / limit),
      previousPage: page > 1 ? page - 1 : null,
      nextPage: page < Math.ceil(total / limit) ? page + 1 : page,
    };
  }
}
