import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as jwt from 'jsonwebtoken';

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const token = req.cookies?.token;

    if (!token) throw new UnauthorizedException('Not logged in');

    try {
      const payload: any = jwt.verify(token, process.env.JWT_SECRET as string);
      if (payload.role !== 'ADMIN') {
        throw new ForbiddenException('Admin only');
      }
      req.user = payload;
      return true;
    } catch (e: any) {
      if (e instanceof ForbiddenException) throw e;
      throw new UnauthorizedException('Invalid token');
    }
  }
}