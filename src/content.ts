import {
  BadRequestException, Body, ConflictException, Controller, Delete, Get,
  NotFoundException, Param, Post, Put, Query, UseGuards,
} from '@nestjs/common';
import { ContentKind, Locale, Prisma } from '@prisma/client';
import { AdminGuard } from './admin';
import { Database } from './database';

function localeOf(value: unknown): Locale {
  if (value !== 'en' && value !== 'fa') throw new BadRequestException('Invalid locale');
  return value;
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function localPath(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 512 &&
    /^\/(?:[\p{L}\p{M}\p{N}_-]+(?:\/[\p{L}\p{M}\p{N}_-]+)*)?$/u.test(value);
}

function webLink(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 2048 &&
    /^(?:\/(?!\/)|#|https:\/\/)/i.test(value) &&
    !value.includes('\\') && !Array.from(value).some((character) => {
      const code = character.charCodeAt(0);
      return code <= 32 || code === 127;
    });
}

function documentOf(value: unknown): Prisma.InputJsonObject {
  const validMenu = (items: unknown, depth: number): boolean =>
    depth < 5 && Array.isArray(items) && items.length <= 100 &&
    new Set(items.map((item) => item?.id)).size === items.length &&
    items.every((item) => record(item) && typeof item.id === 'string' && item.id.length > 0 &&
      typeof item.label === 'string' && item.label.trim().length > 0 && item.label.length <= 200 &&
      webLink(item.href) && (item.children === undefined || validMenu(item.children, depth + 1)));
  if (!record(value) || typeof value.title !== 'string' || typeof value.description !== 'string' ||
      !Array.isArray(value.sections) || value.sections.length > 200 ||
      new Set(value.sections.map((section) => section?.id)).size !== value.sections.length ||
      (value.navigation !== undefined && !validMenu(value.navigation, 0))) {
    throw new BadRequestException('Invalid content document');
  }
  for (const section of value.sections) {
    if (!record(section) || typeof section.id !== 'string' || !section.id ||
        typeof section.visible !== 'boolean' || !record(section.fields) || !record(section.images) ||
        !Object.values(section.fields).every((field) => field === null ||
          ['string', 'number', 'boolean'].includes(typeof field))) {
      throw new BadRequestException('Invalid section');
    }
    for (const image of Object.values(section.images)) {
      if (!record(image) || !webLink(image.src) || typeof image.alt !== 'string' ||
          ![image.width, image.height].every((size) =>
            typeof size === 'number' && Number.isInteger(size) && size > 0 && size <= 30_000)) {
        throw new BadRequestException('Invalid image');
      }
    }
  }
  return value as Prisma.InputJsonObject;
}

@UseGuards(AdminGuard)
@Controller('admin/content')
export class AdminContentController {
  constructor(private readonly database: Database) {}

  @Get()
  list(@Query('locale') value: string) {
    return this.database.contentTranslation.findMany({
      where: { locale: localeOf(value) },
      include: { entry: true, publishedRevision: { select: { document: true } } },
      orderBy: { entry: { path: 'asc' } },
    });
  }

  @Post()
  async create(@Body() body: unknown) {
    if (!record(body) || !localPath(body.path) ||
        (body.kind !== 'page' && body.kind !== 'menu' && body.kind !== 'article')) {
      throw new BadRequestException('Invalid content entry');
    }
    const path = body.path;
    const kind: ContentKind = body.kind;
    if ((kind === 'article') !== /^\/blog\/[^/]+$/u.test(path) ||
        (kind === 'menu') !== (path === '/navigation')) {
      throw new BadRequestException('Invalid path for content type');
    }
    const locale = localeOf(body.locale);
    const draft = documentOf(body.document);
    try {
      return await this.database.$transaction(async (transaction) => {
        const entry = await transaction.contentEntry.upsert({
          where: { path }, create: { path, kind }, update: {},
        });
        if (entry.kind !== kind) throw new ConflictException('Path has a different content type');
        return transaction.contentTranslation.create({ data: { entryId: entry.id, locale, draft } });
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Translation already exists');
      }
      throw error;
    }
  }

  @Put(':id/draft')
  async saveDraft(@Param('id') id: string, @Body() body: unknown) {
    if (!record(body) || typeof body.version !== 'number' || !Number.isInteger(body.version)) {
      throw new BadRequestException('Invalid draft version');
    }
    const result = await this.database.contentTranslation.updateMany({
      where: { id, deletedAt: null, draftVersion: body.version },
      data: { draft: documentOf(body.document), draftVersion: { increment: 1 } },
    });
    if (!result.count) throw new ConflictException('Draft changed, was deleted, or does not exist');
    return { version: body.version + 1 };
  }

  @Post(':id/publish')
  async publish(@Param('id') id: string, @Body('version') version: unknown) {
    if (typeof version !== 'number' || !Number.isInteger(version)) {
      throw new BadRequestException('Invalid draft version');
    }
    return this.database.$transaction(async (transaction) => {
      const current = await transaction.contentTranslation.findUnique({ where: { id } });
      if (!current || current.deletedAt) throw new NotFoundException();
      if (current.draftVersion !== version) throw new ConflictException('Draft changed');
      const revision = await transaction.contentRevision.upsert({
        where: { translationId_version: { translationId: id, version } },
        create: { translationId: id, version, document: documentOf(current.draft) },
        update: {},
      });
      if (current.publishedRevisionId === revision.id) return revision;
      const updated = await transaction.contentTranslation.updateMany({
        where: { id, deletedAt: null, draftVersion: version },
        data: { publishedRevisionId: revision.id },
      });
      if (!updated.count) throw new ConflictException('Draft changed or was deleted');
      return revision;
    });
  }

  @Delete(':id/publication')
  async unpublish(@Param('id') id: string) {
    const result = await this.database.contentTranslation.updateMany({
      where: { id, deletedAt: null },
      data: { publishedRevisionId: null },
    });
    if (!result.count) throw new NotFoundException();
    return { ok: true };
  }

  @Get(':id/revisions')
  revisions(@Param('id') id: string) {
    return this.database.contentRevision.findMany({
      where: { translationId: id }, orderBy: { version: 'desc' },
    });
  }

  @Delete(':id')
  async removeArticle(@Param('id') id: string) {
    const result = await this.database.contentTranslation.updateMany({
      where: { id, deletedAt: null, entry: { kind: 'article' } },
      data: { deletedAt: new Date(), publishedRevisionId: null },
    });
    if (!result.count) throw new NotFoundException();
    return { ok: true };
  }

  @Post(':id/restore')
  async restoreArticle(@Param('id') id: string) {
    const result = await this.database.contentTranslation.updateMany({
      where: { id, deletedAt: { not: null }, entry: { kind: 'article' } },
      data: { deletedAt: null },
    });
    if (!result.count) throw new NotFoundException();
    return { ok: true };
  }
}
