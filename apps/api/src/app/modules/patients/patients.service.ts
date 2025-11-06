import { ConflictException, Injectable } from '@nestjs/common';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { PrismaService } from '@eyesup/db';
import { Prisma, Patient } from '@prisma/client';
import { CreatePatientDto } from './dto/create-patient.dto';
import { PatientPublic } from '@eyesup/contracts';

@Injectable()
export class PatientsService {
  constructor(private prisma: PrismaService) {}

  async create(data: CreatePatientDto): Promise<PatientPublic> {
    await this.checkDuplicateFiscalCode(data.fiscalCode);
    try {
      return this.toPatientPublic(
        await this.prisma.patient.create({ data })
      );
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw new ConflictException('Codice fiscale già in uso');
      }
      throw e;
    }
  }

  findAll() {
    return this.prisma.patient.findMany();
  }

  findOne(id: number) {
    return this.prisma.patient.findUnique({ where: { id } });
  }

  update(id: number, data: UpdatePatientDto) {
    return this.prisma.patient.update({ where: { id }, data });
  }

  remove(id: number) {
    return this.prisma.patient.delete({ where: { id } });
  }

  async checkDuplicateFiscalCode(fiscalCode: string): Promise<void> {
    const exist = await this.prisma.patient.findFirst({ where: { fiscalCode: fiscalCode }});
    if (exist) {
      throw new ConflictException('Codice fiscale già in uso');
    }
  }

  private toPatientPublic(p: Patient): PatientPublic {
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
    }
  }
}
