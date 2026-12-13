import { randomUUID } from 'node:crypto';
import { mkdir, open, unlink, writeFile } from 'node:fs/promises';
import { isAbsolute, join } from 'node:path';
import {
  BadRequestException, Controller, Get, Header, Injectable, NotFoundException, Param, Post,
  ServiceUnavailableException, StreamableFile, UploadedFile, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import sharp from 'sharp';
import { AdminGuard } from './admin';
import { Database } from './database';

const MAX_UPLOAD_BYTES = 12 * 1024 * 1024;
const FORMATS = ['jpeg', 'png', 'webp', 'avif', 'heif', 'gif'];
const MEDIA_NAME = /^[a-f0-9-]{36}\.webp$/;

function mediaDirectory() {
  const path = process.env.JOYAFLEET_MEDIA_DIR;
  if (!path || !isAbsolute(path)) throw new ServiceUnavailableException('Media storage is unavailable');
  return path;
}

@Injectable()
export class MediaService {
  constructor(private readonly database: Database) {}

  async list() {
    const assets = await this.database.mediaAsset.findMany({
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return assets.map((asset) => ({ ...asset, src: `/media/${asset.filename}` }));
  }

  async upload(file?: { buffer: Buffer; originalname: string }) {
    if (!file?.buffer?.length) throw new BadRequestException('An image is required');
    let output: Awaited<ReturnType<sharp.Sharp['metadata']>>;
    let data: Buffer;
    try {
      const pipeline = sharp(file.buffer, { limitInputPixels: 40_000_000, failOn: 'warning' });
      const input = await pipeline.metadata();
      if (!input.format || !FORMATS.includes(input.format)) throw new Error('Unsupported format');
      data = await pipeline.rotate().resize({ width: 2560, height: 2560, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 84 }).toBuffer();
      output = await sharp(data).metadata();
    } catch {
      throw new BadRequestException('Invalid or unsupported image');
    }

    const filename = `${randomUUID()}.webp`;
    const directory = mediaDirectory();
    await mkdir(directory, { recursive: true });
    const path = join(directory, filename);
    await writeFile(path, data, { flag: 'wx' });
    try {
      const asset = await this.database.mediaAsset.create({
        data: {
          filename,
          originalName: file.originalname.slice(0, 255),
          mimeType: 'image/webp',
          byteSize: data.length,
          width: output.width ?? null,
          height: output.height ?? null,
        },
      });
      return { ...asset, src: `/media/${filename}` };
    } catch (error) {
      await unlink(path);
      throw error;
    }
  }

  async publicFile(filename: string) {
    if (!MEDIA_NAME.test(filename)) throw new NotFoundException();
    const asset = await this.database.mediaAsset.findUnique({ where: { filename } });
    if (!asset) throw new NotFoundException();
    const path = join(mediaDirectory(), filename);
    try {
      const handle = await open(path, 'r');
      return new StreamableFile(handle.createReadStream(), { type: asset.mimeType, length: asset.byteSize });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') throw new NotFoundException();
      throw error;
    }
  }
}

@Controller('admin/media')
@UseGuards(AdminGuard)
export class AdminMediaController {
  constructor(private readonly media: MediaService) {}

  @Get()
  list() {
    return this.media.list();
  }

  @Post()
  @UseInterceptors(FileInterceptor('image', { limits: { fileSize: MAX_UPLOAD_BYTES, files: 1, parts: 2 } }))
  upload(@UploadedFile() file?: { buffer: Buffer; originalname: string }) {
    return this.media.upload(file);
  }
}

@Controller('media')
export class PublicMediaController {
  constructor(private readonly media: MediaService) {}

  @Get(':filename')
  @Header('Cache-Control', 'public, max-age=31536000, immutable')
  @Header('X-Content-Type-Options', 'nosniff')
  file(@Param('filename') filename: string) {
    return this.media.publicFile(filename);
  }
}
