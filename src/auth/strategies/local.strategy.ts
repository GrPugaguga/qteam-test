import { Injectable, UnauthorizedException } from "@nestjs/common";
import { Strategy } from 'passport-local';
import { PassportStrategy } from '@nestjs/passport'
import { AuthService } from "../auth.service";
import { PublicUserDto } from 'src/user/dto/public-user.dto';  

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy, 'local') {
  constructor(private readonly authService: AuthService) {
    super({
        usernameField: 'email',
    });

  }

  async validate(email: string, password: string): Promise<PublicUserDto> { 
    const user = await this.authService.validateUser(email, password);

    if(!user){
        throw new UnauthorizedException('Invalid credentials');
    }

    return user;
  }
}
