import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query } from '@nestjs/common';
import { DrugsService } from './drugs.service';
import { CreateDrugDto } from './dto/create-drug.dto';
import { UpdateDrugDto } from './dto/update-drug.dto';
import { FindDrugsDto } from './dto/find-drugs.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { DrugResponseDto } from '@eyesup/contracts';
import { Pagination } from '@eyesup/contracts';

@ApiTags('drugs')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('drugs')
export class DrugsController {
    constructor(private readonly drugsService: DrugsService) { }

    @Post()
    @ApiOperation({ summary: 'Crea un nuovo farmaco' })
    @ApiBody({ type: CreateDrugDto })
    create(@Body() createDrugDto: CreateDrugDto): Promise<DrugResponseDto> {
        return this.drugsService.create(createDrugDto);
    }

    @Get()
    @ApiOperation({ summary: 'Lista farmaci con paginazione e ricerca' })
    findAll(@Query() query: FindDrugsDto): Promise<Pagination<DrugResponseDto>> {
        return this.drugsService.findAll(query);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Recupera un farmaco per ID' })
    findOne(@Param('id') id: string): Promise<DrugResponseDto> {
        return this.drugsService.findOne(+id);
    }

    @Patch(':id')
    @ApiOperation({ summary: 'Aggiorna un farmaco' })
    update(@Param('id') id: string, @Body() updateDrugDto: UpdateDrugDto): Promise<DrugResponseDto> {
        return this.drugsService.update(+id, updateDrugDto);
    }

    @Delete(':id')
    @ApiOperation({ summary: 'Elimina un farmaco' })
    remove(@Param('id') id: string): Promise<DrugResponseDto> {
        return this.drugsService.remove(+id);
    }
}
