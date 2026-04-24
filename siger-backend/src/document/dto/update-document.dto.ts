import { IsOptional, IsString, IsNotEmpty } from 'class-validator';

export class UpdateDocumentDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  code?: string;

  @IsOptional()
  @IsString()
  version?: string;


  @IsOptional()
  @IsString()
  publishedAt?: string;

}
