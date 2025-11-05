import { Injectable } from '@nestjs/common';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { PrismaService } from '@eyesup/db';

@Injectable()
export class PatientsService {
  constructor(private prisma: PrismaService) {}

  create(data: CreatePatientDto) {
    return this.prisma.patient.create({ data });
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
}
