import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';

@Injectable()
export class OptionalJwtGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const token = req.cookies?.token;   // ← yahi line zaroori hai
    if (token) {
      try {
        req.user = jwt.verify(token, process.env.JWT_SECRET as string);
      } catch {}
    }
    return true;
  }
}