import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query } from '@nestjs/common';
import { TreatmentTypesService } from './treatment-types.service';
import { CreateTreatmentTypeDto } from './dto/create-treatment-type.dto';
import { UpdateTreatmentTypeDto } from './dto/update-treatment-type.dto';
import { FindTreatmentTypesDto } from './dto/find-treatment-types.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { TreatmentTypeResponseDto, Pagination } from '@eyesup/contracts';

@ApiTags('treatment-types')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('treatment-types')
export class TreatmentTypesController {
  constructor(private readonly treatmentTypesService: TreatmentTypesService) {}

  @Post()
  @ApiOperation({ summary: 'Crea un nuovo tipo di trattamento' })
  @ApiBody({ type: CreateTreatmentTypeDto })
  create(@Body() createDto: CreateTreatmentTypeDto): Promise<TreatmentTypeResponseDto> {
    return this.treatmentTypesService.create(createDto);
  }

  @Get()
  @ApiOperation({ summary: 'Lista tipi di trattamento con paginazione e ricerca' })
  findAll(@Query() query: FindTreatmentTypesDto): Promise<Pagination<TreatmentTypeResponseDto>> {
    return this.treatmentTypesService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Recupera un tipo di trattamento per ID' })
  findOne(@Param('id') id: string): Promise<TreatmentTypeResponseDto> {
    return this.treatmentTypesService.findOne(+id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Aggiorna un tipo di trattamento' })
  update(@Param('id') id: string, @Body() updateDto: UpdateTreatmentTypeDto): Promise<TreatmentTypeResponseDto> {
    return this.treatmentTypesService.update(+id, updateDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Elimina un tipo di trattamento' })
  remove(@Param('id') id: string): Promise<TreatmentTypeResponseDto> {
    return this.treatmentTypesService.remove(+id);
  }
}
