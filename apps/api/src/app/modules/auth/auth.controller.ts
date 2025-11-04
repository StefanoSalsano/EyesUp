import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RequestResetRequestDto } from './dto/request-reset.request.dto';
import { ResetPasswordRequestDto } from './dto/reset-password.request.dto';
import { LoginRequestDto } from './dto/login.request.dto';
import { ApiBody, ApiOkResponse } from '@nestjs/swagger';
import { LoginResponseDto } from './dto/login.response.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('login')
  @ApiBody({ type: LoginRequestDto })
  @ApiOkResponse({ type: LoginResponseDto })
  @HttpCode(200)
  login(@Body() dto: LoginRequestDto): Promise<LoginResponseDto> {
    return this.auth.login(dto.email, dto.password);
  }

  @Post('refresh')
  @HttpCode(200)
  refresh(@Body() dto: { refreshToken: string }) {
    return this.auth.refresh(dto.refreshToken);
  }

  @Post('logout')
  @HttpCode(200)
  logout(@Body() dto: { refreshToken: string }) {
    return this.auth.logout(dto.refreshToken);
  }

  @Post('request-reset')
  @HttpCode(200)
  requestReset(@Body() dto: RequestResetRequestDto) {
    return this.auth.requestReset(dto.email);
  }

  @Post('reset')
  @HttpCode(200)
  reset(@Body() dto: ResetPasswordRequestDto) {
    return this.auth.resetPassword(dto.token, dto.newPassword);
  }
}
