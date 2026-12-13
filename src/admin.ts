import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import {
  BadRequestException, Body, CanActivate, Controller, Delete, ExecutionContext, Get,
  Headers, Injectable, NotFoundException, Param, Patch, Post, ServiceUnavailableException,
  UnauthorizedException, UseGuards,
} from '@nestjs/common';
import { DemoStatus } from '@prisma/client';
import { Database } from './database';

const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

function sessionHash(authorization?: string) {
  const token = authorization?.match(/^Bearer ([0-9a-f]{64})$/)?.[1];
  if (!token) throw new UnauthorizedException();
  return createHash('sha256').update(token).digest('hex');
}

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly database: Database) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<{ headers: { authorization?: string } }>();
    const tokenHash = sessionHash(request.headers.authorization);
    const session = await this.database.adminSession.findUnique({ where: { tokenHash } });
    if (!session || session.expiresAt <= new Date()) throw new UnauthorizedException();
    return true;
  }
}

@Controller('admin')
export class AdminController {
  constructor(private readonly database: Database) {}

  @Post('sessions')
  async login(@Body('password') password: unknown) {
    const config = process.env.JOYAFLEET_ADMIN_PASSWORD_HASH?.match(/^([0-9a-f]{32}):([0-9a-f]{128})$/);
    if (!config) throw new ServiceUnavailableException();
    if (typeof password !== 'string' || password.length > 256) throw new UnauthorizedException();
    const candidate = scryptSync(password, Buffer.from(config[1], 'hex'), 64);
    if (!timingSafeEqual(candidate, Buffer.from(config[2], 'hex'))) throw new UnauthorizedException();

    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
    await this.database.$transaction([
      this.database.adminSession.deleteMany({ where: { expiresAt: { lte: new Date() } } }),
      this.database.adminSession.create({ data: { tokenHash: sessionHash(`Bearer ${token}`), expiresAt } }),
    ]);
    return { token, expiresAt };
  }

  @Delete('sessions/current')
  @UseGuards(AdminGuard)
  async logout(@Headers('authorization') authorization?: string) {
    await this.database.adminSession.deleteMany({ where: { tokenHash: sessionHash(authorization) } });
    return { ok: true };
  }

  @Get('demo-requests')
  @UseGuards(AdminGuard)
  async demoRequests() {
    const requests = await this.database.demoRequest.findMany({
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      select: {
        id: true, locale: true, intent: true, module: true, name: true, email: true, company: true,
        role: true, operatorType: true, message: true, status: true, createdAt: true, updatedAt: true,
      },
    });
    return { requests };
  }

  @Patch('demo-requests/:id')
  @UseGuards(AdminGuard)
  async updateDemoRequest(@Param('id') id: string, @Body('status') status: unknown) {
    if (typeof status !== 'string' || !Object.values(DemoStatus).includes(status as DemoStatus)) {
      throw new BadRequestException('Invalid status');
    }
    const result = await this.database.demoRequest.updateMany({
      where: { id },
      data: { status: status as DemoStatus },
    });
    if (!result.count) throw new NotFoundException();
    return { id, status };
  }
}
