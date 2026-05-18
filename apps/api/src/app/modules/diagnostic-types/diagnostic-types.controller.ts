import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query } from '@nestjs/common';
import { DiagnosticTypesService } from './diagnostic-types.service';
import { CreateDiagnosticTypeDto } from './dto/create-diagnostic-type.dto';
import { UpdateDiagnosticTypeDto } from './dto/update-diagnostic-type.dto';
import { FindDiagnosticTypesDto } from './dto/find-diagnostic-types.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { DiagnosticTypeResponseDto, Pagination } from '@eyesup/contracts';

@ApiTags('diagnostic-types')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('diagnostic-types')
export class DiagnosticTypesController {
  constructor(private readonly diagnosticTypesService: DiagnosticTypesService) {}

  @Post()
  @ApiOperation({ summary: 'Crea un nuovo tipo di attività diagnostica' })
  @ApiBody({ type: CreateDiagnosticTypeDto })
  create(@Body() createDto: CreateDiagnosticTypeDto): Promise<DiagnosticTypeResponseDto> {
    return this.diagnosticTypesService.create(createDto);
  }

  @Get()
  @ApiOperation({ summary: 'Lista tipi di attività diagnostica con paginazione e ricerca' })
  findAll(@Query() query: FindDiagnosticTypesDto): Promise<Pagination<DiagnosticTypeResponseDto>> {
    return this.diagnosticTypesService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Recupera un tipo di attività diagnostica per ID' })
  findOne(@Param('id') id: string): Promise<DiagnosticTypeResponseDto> {
    return this.diagnosticTypesService.findOne(+id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Aggiorna un tipo di attività diagnostica' })
  update(@Param('id') id: string, @Body() updateDto: UpdateDiagnosticTypeDto): Promise<DiagnosticTypeResponseDto> {
    return this.diagnosticTypesService.update(+id, updateDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Elimina un tipo di attività diagnostica' })
  remove(@Param('id') id: string): Promise<DiagnosticTypeResponseDto> {
    return this.diagnosticTypesService.remove(+id);
  }
}
