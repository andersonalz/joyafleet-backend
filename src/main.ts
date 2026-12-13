import 'reflect-metadata';
import { createHash } from 'node:crypto';
import {
  BadRequestException, Body, Controller, Get, GoneException, Module, NotFoundException, Post, Query,
} from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AdminController, AdminGuard } from './admin';
import { AdminContentController } from './content';
import { Database } from './database';
import { AdminMediaController, MediaService, PublicMediaController } from './media';

@Controller('health')
class HealthController {
  constructor(private readonly database: Database) {}

  @Get()
  async check() {
    await this.database.$queryRaw`SELECT 1`;
    return { status: 'ok' };
  }
}

@Controller('public')
class PublicContentController {
  constructor(private readonly database: Database) {}

  @Post('newsletter-subscriptions')
  async subscribe(@Body('email') input: unknown, @Body('locale') locale: unknown, @Body('consent') consent: unknown) {
    const email = typeof input === 'string' ? input.trim().toLowerCase() : '';
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      (locale !== 'en' && locale !== 'fa') || consent !== true) {
      throw new BadRequestException('Invalid newsletter subscription');
    }
    await this.database.newsletterSubscription.createMany({ data: { email, locale }, skipDuplicates: true });
    return { ok: true };
  }

  @Post('demo-requests')
  async requestDemo(@Body() body: unknown) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new BadRequestException('Invalid request body');
    }
    const fields = body as Record<string, unknown>;
    const field = (name: string, limit: number, required = true) => {
      const input = fields[name] ?? '';
      if (typeof input !== 'string' || input.trim().length > limit || (required && !input.trim())) {
        throw new BadRequestException(`Invalid ${name}`);
      }
      return input.trim();
    };
    const locale = field('locale', 2);
    if (locale !== 'en' && locale !== 'fa') throw new BadRequestException('Invalid locale');
    const intent = field('intent', 20);
    if (!['demo', 'trial', 'customization', 'general'].includes(intent)) {
      throw new BadRequestException('Invalid intent');
    }
    const email = field('email', 254).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new BadRequestException('Invalid email');

    const requestId = field('requestId', 36);
    if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(requestId)) {
      throw new BadRequestException('Invalid request ID');
    }
    const data = {
      locale,
      intent,
      module: field('module', 64, false) || null,
      name: field('name', 200),
      email,
      company: field('company', 200),
      role: field('role', 200, false) || null,
      operatorType: field('operatorType', 100, false) || null,
      message: field('message', 5000),
    } as const;
    const deduplicationKey = createHash('sha256').update(requestId.toLowerCase()).update(JSON.stringify(data)).digest('hex');
    return this.database.demoRequest.upsert({
      where: { deduplicationKey },
      create: { ...data, deduplicationKey },
      update: { deduplicationKey },
      select: { id: true },
    });
  }

  @Get('content')
  async content(@Query('path') path: string, @Query('locale') locale: string) {
    if (typeof path !== 'string' || (locale !== 'en' && locale !== 'fa')) {
      throw new NotFoundException();
    }

    const translation = await this.database.contentTranslation.findFirst({
      where: { locale, entry: { path } },
      include: { entry: true, publishedRevision: true, _count: { select: { revisions: true } } },
    });

    if (translation?.deletedAt || (translation && !translation.publishedRevision && translation._count.revisions)) {
      throw new GoneException();
    }
    if (!translation?.publishedRevision) throw new NotFoundException();
    const { entry, publishedRevision } = translation;
    return {
      id: entry.id,
      kind: entry.kind,
      path: entry.path,
      locale,
      revision: publishedRevision.version,
      document: publishedRevision.document,
    };
  }

  @Get('content-index')
  async contentIndex(@Query('locale') locale: string) {
    if (locale !== 'en' && locale !== 'fa') throw new BadRequestException('Invalid locale');
    const translations = await this.database.contentTranslation.findMany({
      where: { locale, deletedAt: null, publishedRevisionId: { not: null }, entry: { kind: { not: 'menu' } } },
      select: {
        entry: { select: { path: true, kind: true } },
        publishedRevision: { select: { createdAt: true } },
      },
      orderBy: { entry: { path: 'asc' } },
    });
    return translations.map(({ entry, publishedRevision }) => ({
      ...entry,
      publishedAt: publishedRevision?.createdAt,
    }));
  }

  @Get('publication-index')
  async publicationIndex(@Query('locale') locale: string, @Query('baseline') baseline: string = '') {
    if (locale !== 'en' && locale !== 'fa') throw new BadRequestException('Invalid locale');
    if (typeof baseline !== 'string' || baseline.length > 2000) throw new BadRequestException('Invalid baseline');
    const paths = baseline ? baseline.split(',') : [];
    if (paths.some((path) => !/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/i.test(path))) {
      throw new BadRequestException('Invalid baseline path');
    }

    const translations = await this.database.contentTranslation.findMany({
      where: {
        locale,
        entry: { kind: { not: 'menu' } },
        OR: [
          { deletedAt: null, publishedRevisionId: { not: null } },
          { entry: { path: { in: paths } } },
        ],
      },
      select: {
        deletedAt: true,
        entry: { select: { path: true, kind: true } },
        publishedRevision: { select: { createdAt: true } },
        _count: { select: { revisions: true } },
      },
    });

    return {
      entries: translations.flatMap(({ entry, deletedAt, publishedRevision }) =>
        !deletedAt && publishedRevision ? [{ ...entry, publishedAt: publishedRevision.createdAt }] : []),
      withdrawals: translations.flatMap(({ entry, deletedAt, publishedRevision, _count }) =>
        deletedAt || (!publishedRevision && _count.revisions > 0) ? [entry.path] : []),
    };
  }
}

@Module({
  controllers: [HealthController, PublicContentController, AdminController, AdminContentController, AdminMediaController, PublicMediaController],
  providers: [Database, AdminGuard, MediaService],
})
class AppModule {}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks();
  await app.listen(Number(process.env.PORT ?? 4000), process.env.HOST ?? '127.0.0.1');
}

void bootstrap();
