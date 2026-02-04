import { ConflictException, Injectable } from '@nestjs/common';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { PrismaService } from '@eyesup/db';
import { Prisma, Patient } from '@prisma/client';
import { CreatePatientDto } from './dto/create-patient.dto';
import { Pagination, PaginationMeta, PatientResponseDto } from '@eyesup/contracts';

@Injectable()
export class PatientsService {
  constructor(private db: PrismaService) {}

  async create(data: CreatePatientDto): Promise<PatientResponseDto> {
    await this.checkDuplicateFiscalCode(data.fiscalCode);
    try {
      return this.toPatientPublic(await this.db.prisma.patient.create({ data }));
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw new ConflictException('Codice fiscale già in uso');
      }
      throw e;
    }
  }

  async findAll(limit: number, page: number): Promise<Pagination<PatientResponseDto>> {
    const result = await this.db.prisma.patient
      .paginate({
        orderBy: { name: 'asc' },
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

  async update(id: number, data: UpdatePatientDto) {
    return await this.db.prisma.patient.update({ where: { id }, data });
  }

  async remove(id: number): Promise<PatientResponseDto> {
    return this.toPatientPublic(await this.db.prisma.patient.delete({ where: { id } }));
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
