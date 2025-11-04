import { IsInt, IsString, IsNotEmpty, IsOptional, IsIn, IsDateString } from 'class-validator';

export class CreateAttendanceDto {
  @IsInt()
  @IsNotEmpty()
  user_id: number;

  @IsDateString()
  @IsOptional()
  date?: string;

  @IsString()
  @IsNotEmpty()
  @IsIn(['hadir', 'izin', 'sakit', 'alpha'])
  status: string;

  @IsString()
  @IsOptional()
  notes?: string;
}