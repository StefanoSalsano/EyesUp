import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query, Request } from '@nestjs/common';
import { PatientsService } from './patients.service';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PatientResponseDto } from '@eyesup/contracts';
import { FindPatientsDto } from './dto/find-patients.dto';

@ApiTags('patients')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('patients')
export class PatientsController {
  constructor(private readonly patientsService: PatientsService) {}

  @Post()
  @ApiOperation({ summary: 'Crea un nuovo paziente' })
  @ApiBody({ type: CreatePatientDto })
  create(
    @Request() req: { user: { userId: number } },
    @Body() createPatientDto: CreatePatientDto,
  ): Promise<PatientResponseDto> {
    return this.patientsService.create(createPatientDto, req.user.userId);
  }

  @Get()
  findAll(@Query() query: FindPatientsDto) {
    return this.patientsService.findAll(query);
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
  update(
    @Request() req: { user: { userId: number } },
    @Param('id') id: string,
    @Body() updatePatientDto: UpdatePatientDto,
  ) {
    return this.patientsService.update(+id, updatePatientDto, req.user.userId);
  }

  @Delete(':id')
  remove(
    @Request() req: { user: { userId: number } },
    @Param('id') id: string,
  ): Promise<PatientResponseDto> {
    return this.patientsService.remove(+id, req.user.userId);
  }
}
