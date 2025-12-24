import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, ExtractJwt } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { PublicUserDto } from 'src/user/dto/public-user.dto';

export interface JwtPayload {
  id: number;
  email: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    private configService: ConfigService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKeyProvider: (request, rawJwtToken, done) => {
        const secret = this.configService.get<string>('JWT_SECRET');
        done(null, secret);
      }
    });
  }

  async validate(payload: JwtPayload): Promise<PublicUserDto> {
    return { 
      id: payload.id, 
      name: payload.name, 
      email: payload.email,
      createdAt: payload.createdAt,
      updatedAt: payload.updatedAt,
    };
  }
}
