import { 
  Controller, 
  Get, 
  Post, 
  Body, 
  Param, 
  UseGuards,
  ValidationPipe,
  ParseIntPipe
} from '@nestjs/common';
import { AttendanceService } from './attendance.service';
import { CreateAttendanceDto } from './dto/create-attendance.dto';
import { AnalysisDto } from './dto/analysis.dto';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guards';

@Controller('api/attendance')
@UseGuards(JwtAuthGuard)
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Post()
  create(@Body(ValidationPipe) createAttendanceDto: CreateAttendanceDto) {
    return this.attendanceService.create(createAttendanceDto);
  }

  @Get('history/:user_id')
  getHistory(@Param('user_id', ParseIntPipe) userId: number) {
    return this.attendanceService.getHistory(userId);
  }

  @Get('summary/:user_id')
  getSummary(@Param('user_id', ParseIntPipe) userId: number) {
    return this.attendanceService.getSummary(userId);
  }

  @Post('analysis')
  getAnalysis(@Body(ValidationPipe) analysisDto: AnalysisDto) {
    return this.attendanceService.getAnalysis(analysisDto);
  }
}