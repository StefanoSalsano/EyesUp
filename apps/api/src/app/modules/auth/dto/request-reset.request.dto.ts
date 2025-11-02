import { IsEmail } from 'class-validator';

export class RequestResetRequestDto {
  @IsEmail() email!: string;
}
