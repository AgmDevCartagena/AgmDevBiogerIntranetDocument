import { IsOptional, IsString, IsNotEmpty } from 'class-validator';

export class UpdateDocumentDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;
}
