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
import { VisitsService } from './visits.service';
import {
  Pagination,
  VisitResponseDto,
  VisitDetailsResponseDto,
  VisitFileResponseDto,
} from '@eyesup/contracts';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { GetVisitsQueryDto } from './dto/get-visits.dto';
import { CreateVisitDto } from './dto/create-visit.dto';
import { UpdateVisitDto } from './dto/update-visit.dto';

@Controller('visits')
@UseGuards(JwtAuthGuard)
export class VisitsController {
  constructor(private readonly visitsService: VisitsService) {}

  @Post()
  create(
    @Request() req: { user: { userId: number } },
    @Body() createVisitDto: CreateVisitDto,
  ): Promise<VisitResponseDto> {
    return this.visitsService.create(createVisitDto, req.user.userId);
  }

  @Get()
  findAll(@Query() query: GetVisitsQueryDto): Promise<Pagination<VisitResponseDto>> {
    return this.visitsService.findAll(query);
  }

  @Get('templates/latest')
  getLatestTemplate() {
    return this.visitsService.getLatestTemplateVersion();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Promise<VisitDetailsResponseDto> {
    return this.visitsService.findOne(id);
  }

  @Patch(':id')
  update(
    @Request() req: { user: { userId: number } },
    @Param('id', ParseIntPipe) id: number,
    @Body() updateVisitDto: UpdateVisitDto,
  ): Promise<VisitResponseDto> {
    return this.visitsService.update(id, updateVisitDto, req.user.userId);
  }

  @Delete(':id')
  remove(
    @Request() req: { user: { userId: number } },
    @Param('id', ParseIntPipe) id: number,
  ): Promise<VisitResponseDto> {
    return this.visitsService.remove(id, req.user.userId);
  }

  @Get(':id/files')
  findFiles(@Param('id', ParseIntPipe) id: number): Promise<VisitFileResponseDto[]> {
    return this.visitsService.findFiles(id);
  }

  @Post(':id/files')
  @UseInterceptors(FilesInterceptor('files'))
  uploadFiles(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFiles() files: Express.Multer.File[],
  ): Promise<VisitFileResponseDto[]> {
    return this.visitsService.uploadFiles(id, files);
  }

  @Delete(':id/files/:fileId')
  removeFile(
    @Param('id', ParseIntPipe) id: number,
    @Param('fileId', ParseIntPipe) fileId: number,
  ): Promise<{ success: boolean }> {
    return this.visitsService.removeFile(id, fileId);
  }
}
