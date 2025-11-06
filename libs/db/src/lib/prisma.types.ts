import { PrismaClient } from '@prisma/client';
import { pagination } from '@borscht/prisma-extension-pagination';

const _prisma = new PrismaClient().$extends(pagination());
export type PrismaWithPagination = typeof _prisma;
