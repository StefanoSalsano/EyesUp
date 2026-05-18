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
  Request,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { Express } from 'express';
import 'multer';
import { DiagnosticActivitiesService } from './diagnostic-activities.service';
import { DiagnosticActivityResponseDto, DiagnosticActivityFileResponseDto, Pagination } from '@eyesup/contracts';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { GetDiagnosticActivitiesQueryDto } from './dto/get-diagnostic-activities.dto';
import { CreateDiagnosticActivityDto } from './dto/create-diagnostic-activity.dto';
import { UpdateDiagnosticActivityDto } from './dto/update-diagnostic-activity.dto';

@Controller('diagnostic-activities')
@UseGuards(JwtAuthGuard)
export class DiagnosticActivitiesController {
  constructor(private readonly diagnosticActivitiesService: DiagnosticActivitiesService) {}

  @Post()
  create(
    @Request() req: { user: { userId: number } },
    @Body() createDto: CreateDiagnosticActivityDto,
  ): Promise<DiagnosticActivityResponseDto> {
    return this.diagnosticActivitiesService.create(createDto, req.user.userId);
  }

  @Get()
  findAll(@Query() query: GetDiagnosticActivitiesQueryDto): Promise<Pagination<DiagnosticActivityResponseDto>> {
    return this.diagnosticActivitiesService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Promise<DiagnosticActivityResponseDto> {
    return this.diagnosticActivitiesService.findOne(id);
  }

  @Patch(':id')
  update(
    @Request() req: { user: { userId: number } },
    @Param('id', ParseIntPipe) id: number,
    @Body() updateDto: UpdateDiagnosticActivityDto,
  ): Promise<DiagnosticActivityResponseDto> {
    return this.diagnosticActivitiesService.update(id, updateDto, req.user.userId);
  }

  @Delete(':id')
  remove(
    @Request() req: { user: { userId: number } },
    @Param('id', ParseIntPipe) id: number,
  ): Promise<DiagnosticActivityResponseDto> {
    return this.diagnosticActivitiesService.remove(id, req.user.userId);
  }

  @Get(':id/files')
  findFiles(@Param('id', ParseIntPipe) id: number): Promise<DiagnosticActivityFileResponseDto[]> {
    return this.diagnosticActivitiesService.findFiles(id);
  }

  @Post(':id/files')
  @UseInterceptors(FilesInterceptor('files'))
  uploadFiles(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFiles() files: Express.Multer.File[],
  ): Promise<DiagnosticActivityFileResponseDto[]> {
    return this.diagnosticActivitiesService.uploadFiles(id, files);
  }

  @Delete(':id/files/:fileId')
  removeFile(
    @Param('id', ParseIntPipe) id: number,
    @Param('fileId', ParseIntPipe) fileId: number,
  ): Promise<{ success: boolean }> {
    return this.diagnosticActivitiesService.removeFile(id, fileId);
  }
}
