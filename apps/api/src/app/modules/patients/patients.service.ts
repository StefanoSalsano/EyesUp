import { ConflictException, Injectable } from '@nestjs/common';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { PrismaService } from '@eyesup/db';
import { Prisma, Patient } from '@prisma/client';
import { CreatePatientDto } from './dto/create-patient.dto';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { Pagination, PaginationMeta, PatientResponseDto, AuditLogAction } from '@eyesup/contracts';
import { FindPatientsDto } from './dto/find-patients.dto';

interface DBPatient
  extends Omit<
    Patient,
    | 'fiscalCode'
    | 'birthDate'
    | 'birthPlace'
    | 'formattedAddress'
    | 'postalCode'
    | 'phoneCountry'
    | 'phoneMain'
    | 'avatarThumb'
    | 'avatarThumbCircle'
    | 'lockTimestamp'
    | 'createdAt'
    | 'updatedAt'
    | 'buildId'
  > {
  fiscal_code: string;
  birth_date: Date | null;
  birth_place: string;
  formatted_address: string | null;
  postal_code: string | null;
  phone_country: string | null;
  phone_main: string | null;
  avatar_thumb: string | null;
  avatar_thumb_circle: string | null;
  lock_timestamp: Date | null;
  created_at: Date;
  updated_at: Date;
  build_id: number | null;
}

@Injectable()
export class PatientsService {
  constructor(
    private db: PrismaService,
    private auditLogsService: AuditLogsService,
  ) {}

  async create(data: CreatePatientDto, userId: number): Promise<PatientResponseDto> {
    await this.checkDuplicateFiscalCode(data.fiscalCode);
    try {
      const patient = await this.db.prisma.patient.create({ data });
      await this.auditLogsService.createLog(userId, 'patient', patient.id, AuditLogAction.CREATE_PATIENT);
      return this.toPatientPublic(patient);
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw new ConflictException('Codice fiscale già in uso');
      }
      throw e;
    }
  }

  async findAll(query: FindPatientsDto): Promise<Pagination<PatientResponseDto>> {
    const {
      limit,
      page,
      search,
      hasDraftVisit,
      startDate,
      endDate,
      sortBy = 'updatedAt',
      sortOrder = 'desc',
    } = query;

    // --- Build Date Range Logic ---
    let dateFilterSql = Prisma.empty;
    let baseWhereVisits: Prisma.VisitWhereInput = {};

    if (startDate || endDate) {
      const getStartOfDay = (dateStr: string) => {
        const d = new Date(dateStr);
        d.setUTCHours(0, 0, 0, 0);
        return d;
      };
      const getEndOfDay = (dateStr: string) => {
        const d = new Date(dateStr);
        d.setUTCHours(23, 59, 59, 999);
        return d;
      };

      // ...
      if (startDate && endDate) {
        const start = getStartOfDay(startDate);
        const end = getEndOfDay(endDate);
        dateFilterSql = Prisma.sql`AND v.created_at >= ${start} AND v.created_at <= ${end}`;
        baseWhereVisits.createdAt = { gte: start, lte: end };
      } else if (startDate) {
        const start = getStartOfDay(startDate);
        dateFilterSql = Prisma.sql`AND v.created_at >= ${start}`;
        baseWhereVisits.createdAt = { gte: start };
      } else if (endDate) {
        const end = getEndOfDay(endDate);
        dateFilterSql = Prisma.sql`AND v.created_at <= ${end}`;
        baseWhereVisits.createdAt = { lte: end };
      }
    }

    const isSearch = search && search.trim().length > 0;
    const isLastVisitSort = sortBy === 'lastVisitDate';

    if (isSearch || isLastVisitSort) {
      let searchSql = Prisma.empty;
      if (isSearch) {
        // Normalize search term: replace multiple spaces with single space
        const normalizedSearch = search.trim().replace(/\s+/g, ' ');
        const searchTerm = `%${normalizedSearch}%`;
        searchSql = Prisma.sql`AND (
          LOWER(REGEXP_REPLACE(CONCAT(surname, ' ', name), '\\s+', ' ', 'g')) LIKE LOWER(${searchTerm})
          OR LOWER(REGEXP_REPLACE(CONCAT(name, ' ', surname), '\\s+', ' ', 'g')) LIKE LOWER(${searchTerm})
          OR LOWER(surname) LIKE LOWER(${searchTerm})
          OR LOWER(name) LIKE LOWER(${searchTerm})
          OR LOWER(fiscal_code) LIKE LOWER(${searchTerm})
        )`;
      }

      const offset = (page - 1) * limit;

      const draftSql = hasDraftVisit ? Prisma.sql`AND v.status = 'draft'` : Prisma.empty;

      const visitConditionSql =
        hasDraftVisit || startDate || endDate
          ? Prisma.sql`AND EXISTS (
              SELECT 1 FROM visits v 
              WHERE v.patient_id = patients.id 
              ${draftSql} 
              ${dateFilterSql}
            )`
          : Prisma.empty;

      const orderSql = (() => {
        if (sortBy === 'lastName') {
          return sortOrder === 'asc'
            ? Prisma.sql`ORDER BY surname ASC, name ASC`
            : Prisma.sql`ORDER BY surname DESC, name DESC`;
        }
        if (sortBy === 'lastVisitDate') {
          return sortOrder === 'asc'
            ? Prisma.sql`ORDER BY (SELECT MAX(date) FROM visits WHERE patient_id = patients.id) ASC NULLS LAST`
            : Prisma.sql`ORDER BY (SELECT MAX(date) FROM visits WHERE patient_id = patients.id) DESC NULLS LAST`;
        }
        return sortOrder === 'asc'
          ? Prisma.sql`ORDER BY updated_at ASC`
          : Prisma.sql`ORDER BY updated_at DESC`;
      })();

      // Use raw SQL
      const patients = await this.db.prisma.$queryRaw<DBPatient[]>`
        SELECT patients.* FROM patients
        WHERE 1=1
          ${searchSql}
          ${visitConditionSql}
        ${orderSql}
        LIMIT ${limit} OFFSET ${offset}
      `;

      const totalCountResult = await this.db.prisma.$queryRaw<{ count: bigint }[]>`
        SELECT COUNT(patients.*) as count FROM patients
        WHERE 1=1
          ${searchSql}
          ${visitConditionSql}
      `;

      const total = Number(totalCountResult[0].count);
      const pageCount = Math.ceil(total / limit);
      const isLastPage = page >= pageCount;
      const isFirstPage = page === 1;

      return {
        data: patients.map((p) =>
          this.toPatientPublic({
            ...p,
            fiscalCode: p.fiscal_code,
            birthDate: p.birth_date ? new Date(p.birth_date) : null,
            birthPlace: p.birth_place,
            formattedAddress: p.formatted_address,
            postalCode: p.postal_code,
            phoneCountry: p.phone_country,
            phoneMain: p.phone_main,
            avatarThumb: p.avatar_thumb,
            avatarThumbCircle: p.avatar_thumb_circle,
            lockTimestamp: p.lock_timestamp ? new Date(p.lock_timestamp) : null,
            createdAt: p.created_at ? new Date(p.created_at) : new Date(),
            updatedAt: p.updated_at ? new Date(p.updated_at) : new Date(),
            buildId: p.build_id,
          } as unknown as Patient),
        ),
        meta: {
          isFirstPage,
          isLastPage,
          currentPage: page,
          previousPage: page > 1 ? page - 1 : null,
          nextPage: page < pageCount ? page + 1 : page, // Temporary workaround if nextPage must be number
          pageCount,
          totalCount: total,
        } as PaginationMeta,
      };
    }

    // If no search and no raw sort, use regular pagination
    if (hasDraftVisit) {
      baseWhereVisits.status = 'draft';
    }

    const baseWhere: Prisma.PatientWhereInput =
      hasDraftVisit || startDate || endDate
        ? {
            visits: {
              some: baseWhereVisits,
            },
          }
        : {};

    const orderByInput: Prisma.PatientOrderByWithRelationInput = (() => {
      const order = sortOrder === 'asc' ? 'asc' : 'desc';
      if (sortBy === 'lastName') return { surname: order };
      return { updatedAt: order };
    })();

    const result = await this.db.prisma.patient
      .paginate({
        where: baseWhere,
        orderBy: orderByInput,
      })
      .withPages({
        limit,
        page,
        includePageCount: true,
      });

    const { data, meta } = result as unknown as { data: Patient[]; meta: PaginationMeta };
    return {
      data: data.map(this.toPatientPublic),
      meta,
    };
  }

  async findOne(id: number): Promise<PatientResponseDto> {
    return this.toPatientPublic(await this.db.prisma.patient.findUnique({ where: { id } }));
  }

  async update(id: number, data: UpdatePatientDto, userId: number) {
    const updated = await this.db.prisma.patient.update({ where: { id }, data });
    await this.auditLogsService.createLog(userId, 'patient', id, AuditLogAction.UPDATE_PATIENT);
    return updated;
  }

  async remove(id: number, userId: number): Promise<PatientResponseDto> {
    const deleted = await this.db.prisma.patient.delete({ where: { id } });
    await this.auditLogsService.createLog(userId, 'patient', id, AuditLogAction.DELETE_PATIENT);
    return this.toPatientPublic(deleted);
  }

  async checkDuplicateFiscalCode(fiscalCode: string): Promise<void> {
    const exist = await this.db.prisma.patient.findFirst({ where: { fiscalCode: fiscalCode } });
    if (exist) {
      throw new ConflictException('Codice fiscale già in uso');
    }
  }

  private toPatientPublic(p: Patient): PatientResponseDto {
    return {
      id: p.id,
      name: p.name,
      surname: p.surname,
      fiscalCode: p.fiscalCode,
      gender: p.gender,
      ethnicity: p.ethnicity,
      birthDate: p.birthDate.toISOString(),
      birthPlace: p.birthPlace,
      email: p.email,
      phoneCountry: p.phoneCountry,
      phoneMain: p.phoneMain,
      formattedAddress: p.formattedAddress,
      info: p.info,
    };
  }
}
