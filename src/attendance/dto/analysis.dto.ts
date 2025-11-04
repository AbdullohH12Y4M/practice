import { IsDateString, IsOptional, IsString } from 'class-validator';

export class AnalysisDto {
  @IsDateString()
  @IsOptional()
  start_date?: string;

  @IsDateString()
  @IsOptional()
  end_date?: string;

  @IsString()
  @IsOptional()
  category?: string; // "kelas" atau "jabatan"

  @IsString()
  @IsOptional()
  category_value?: string; // nilai spesifik dari kategori
}