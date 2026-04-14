import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  UseGuards,
  Param,
  ParseIntPipe,
  UseInterceptors,
  UploadedFiles,
  Delete,
  Patch,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { Express } from 'express';
import 'multer';
import { TreatmentsService } from './treatments.service';
import { TreatmentResponseDto, TreatmentFileResponseDto, Pagination } from '@eyesup/contracts';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { GetTreatmentsQueryDto } from './dto/get-treatments.dto';
import { CreateTreatmentDto } from './dto/create-treatment.dto';
import { UpdateTreatmentDto } from './dto/update-treatment.dto';

@Controller('treatments')
@UseGuards(JwtAuthGuard)
export class TreatmentsController {
  constructor(private readonly treatmentsService: TreatmentsService) {}

  @Post()
  create(@Body() createTreatmentDto: CreateTreatmentDto): Promise<TreatmentResponseDto> {
    return this.treatmentsService.create(createTreatmentDto);
  }

  @Get()
  findAll(@Query() query: GetTreatmentsQueryDto): Promise<Pagination<TreatmentResponseDto>> {
    return this.treatmentsService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Promise<TreatmentResponseDto> {
    return this.treatmentsService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateTreatmentDto: UpdateTreatmentDto,
  ): Promise<TreatmentResponseDto> {
    return this.treatmentsService.update(id, updateTreatmentDto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number): Promise<TreatmentResponseDto> {
    return this.treatmentsService.remove(id);
  }

  @Get(':id/files')
  findFiles(@Param('id', ParseIntPipe) id: number): Promise<TreatmentFileResponseDto[]> {
    return this.treatmentsService.findFiles(id);
  }

  @Post(':id/files')
  @UseInterceptors(FilesInterceptor('files'))
  uploadFiles(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFiles() files: Express.Multer.File[],
  ): Promise<TreatmentFileResponseDto[]> {
    return this.treatmentsService.uploadFiles(id, files);
  }

  @Delete(':id/files/:fileId')
  removeFile(
    @Param('id', ParseIntPipe) id: number,
    @Param('fileId', ParseIntPipe) fileId: number,
  ): Promise<{ success: boolean }> {
    return this.treatmentsService.removeFile(id, fileId);
  }
}
