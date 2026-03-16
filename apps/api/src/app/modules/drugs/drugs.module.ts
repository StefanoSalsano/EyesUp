import { Module } from '@nestjs/common';
import { DrugsService } from './drugs.service';
import { DrugsController } from './drugs.controller';
import { PrismaService } from '@eyesup/db';

@Module({
    controllers: [DrugsController],
    providers: [DrugsService, PrismaService],
})
export class DrugsModule { }
