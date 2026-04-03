import { Body, Controller, HttpCode, Post, Get, UseGuards, Request } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RequestResetDto } from './dto/request-reset.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { LoginRequestDto } from './dto/login.request.dto';
import { ApiBody, ApiOkResponse } from '@nestjs/swagger';
import { LoginResponseDto } from './dto/login.response.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpdatePasswordDto } from './dto/update-password.dto';
import { CheckEmailDto } from './dto/check-email.dto';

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

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @HttpCode(200)
  getMe(@Request() req: { user: { userId: number } }) {
    return this.auth.getMe(req.user.userId);
  }

  @Post('profile') // Use POST to bypass browser strict preflight PUT issues, or map PUT as well via @Put('profile')
  @UseGuards(JwtAuthGuard)
  @HttpCode(200)
  updateProfile(@Request() req: { user: { userId: number } }, @Body() dto: UpdateProfileDto) {
    return this.auth.updateProfile(req.user.userId, dto);
  }

  @Post('check-email')
  @UseGuards(JwtAuthGuard)
  @HttpCode(200)
  checkEmail(@Request() req: { user: { userId: number } }, @Body() dto: CheckEmailDto) {
    return this.auth.checkEmail(req.user.userId, dto);
  }

  @Post('password')
  @UseGuards(JwtAuthGuard)
  @HttpCode(200)
  updatePassword(@Request() req: { user: { userId: number } }, @Body() dto: UpdatePasswordDto) {
    return this.auth.updatePassword(req.user.userId, dto);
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
  requestReset(@Body() dto: RequestResetDto) {
    return this.auth.requestReset(dto.email);
  }

  @Post('reset')
  @HttpCode(200)
  reset(@Body() dto: ResetPasswordDto) {
    return this.auth.resetPassword(dto.token, dto.newPassword);
  }

  @Post('confirm-email-change')
  @HttpCode(200)
  confirmEmailChange(@Body() dto: { token: string }) {
    return this.auth.confirmEmailChange(dto.token);
  }
}

