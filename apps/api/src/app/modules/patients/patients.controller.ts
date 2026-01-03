import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query } from '@nestjs/common';
import { PatientsService } from './patients.service';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PatientResponseDto } from '@eyesup/contracts';
import { FindAllDto } from '../../dto/find-all.dto';

@ApiTags('patients')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('patients')
export class PatientsController {
  constructor(private readonly patientsService: PatientsService) {}

  @Post()
  @ApiOperation({ summary: 'Crea un nuovo paziente' })
  @ApiBody({ type: CreatePatientDto })
  create(@Body() createPatientDto: CreatePatientDto): Promise<PatientResponseDto> {
    return this.patientsService.create(createPatientDto);
  }

  @Get()
  findAll(@Query() findAllPatientsDto: FindAllDto) {
    const { limit, page } = findAllPatientsDto;
    return this.patientsService.findAll(limit, page);
  }

  @Get('checkDuplicateFiscalCode')
  @ApiOperation({ summary: 'Check duplicate fiscal code' })
  checkDuplicateFiscalCode(@Query('fiscalCode') fiscalCode: string): Promise<void> {
    return this.patientsService.checkDuplicateFiscalCode(fiscalCode);
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<PatientResponseDto> {
    return this.patientsService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updatePatientDto: UpdatePatientDto) {
    return this.patientsService.update(+id, updatePatientDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string): Promise<PatientResponseDto> {
    return this.patientsService.remove(+id);
  }
}
