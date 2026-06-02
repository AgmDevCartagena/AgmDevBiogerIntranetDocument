import { IsEmail, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @IsString()
  name: string;

  @IsString()
  @MinLength(8)
  password: string;
}
