import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAttendanceDto } from './dto/create-attendance.dto';
import { AnalysisDto } from './dto/analysis.dto';

@Injectable()
export class AttendanceService {
  constructor(private prisma: PrismaService) {}

  async create(createAttendanceDto: CreateAttendanceDto) {
    // Check if user exists
    const user = await this.prisma.user.findUnique({
      where: { id: createAttendanceDto.user_id },
    });

    if (!user) {
      throw new NotFoundException('User tidak ditemukan');
    }

    // Parse date or use current date
    const attendanceDate = createAttendanceDto.date 
      ? new Date(createAttendanceDto.date)
      : new Date();

    // Check if attendance already exists for this user on this date
    const startOfDay = new Date(attendanceDate);
    startOfDay.setHours(0, 0, 0, 0);
    
    const endOfDay = new Date(attendanceDate);
    endOfDay.setHours(23, 59, 59, 999);

    const existingAttendance = await this.prisma.attendance.findFirst({
      where: {
        userId: createAttendanceDto.user_id,
        date: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
    });

    if (existingAttendance) {
      throw new BadRequestException('Presensi untuk hari ini sudah dicatat');
    }

    const attendance = await this.prisma.attendance.create({
      data: {
        userId: createAttendanceDto.user_id,
        date: attendanceDate,
        status: createAttendanceDto.status,
        notes: createAttendanceDto.notes,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            username: true,
          },
        },
      },
    });

    return {
      success: true,
      message: 'Presensi berhasil dicatat',
      data: attendance,
    };
  }

  async getHistory(userId: number) {
    // Check if user exists
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User tidak ditemukan');
    }

    const attendances = await this.prisma.attendance.findMany({
      where: { userId },
      orderBy: { date: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            username: true,
          },
        },
      },
    });

    return {
      success: true,
      data: attendances,
    };
  }

  async getSummary(userId: number) {
    // Check if user exists
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User tidak ditemukan');
    }

    // Get current month's start and end dates
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

    const attendances = await this.prisma.attendance.findMany({
      where: {
        userId,
        date: {
          gte: startOfMonth,
          lte: endOfMonth,
        },
      },
    });

    // Count by status
    const summary = {
      total: attendances.length,
      hadir: attendances.filter(a => a.status === 'hadir').length,
      izin: attendances.filter(a => a.status === 'izin').length,
      sakit: attendances.filter(a => a.status === 'sakit').length,
      alpha: attendances.filter(a => a.status === 'alpha').length,
    };

    // Calculate percentage
    const totalDaysInMonth = endOfMonth.getDate();
    const attendancePercentage = summary.total > 0 
      ? ((summary.hadir / totalDaysInMonth) * 100).toFixed(2)
      : '0.00';

    return {
      success: true,
      data: {
        user_id: userId,
        user_name: user.name,
        month: now.toLocaleString('id-ID', { month: 'long', year: 'numeric' }),
        summary,
        attendance_percentage: parseFloat(attendancePercentage),
      },
    };
  }

  async getAnalysis(analysisDto: AnalysisDto) {
    // Parse dates or use default (current month)
    const now = new Date();
    const startDate = analysisDto.start_date 
      ? new Date(analysisDto.start_date)
      : new Date(now.getFullYear(), now.getMonth(), 1);
    
    const endDate = analysisDto.end_date
      ? new Date(analysisDto.end_date)
      : new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

    // Build where clause
    const whereClause: any = {
      date: {
        gte: startDate,
        lte: endDate,
      },
    };

    // Add category filter if provided
    if (analysisDto.category && analysisDto.category_value) {
      if (analysisDto.category === 'kelas') {
        whereClause.user = {
          class: analysisDto.category_value,
        };
      } else if (analysisDto.category === 'jabatan') {
        whereClause.user = {
          position: analysisDto.category_value,
        };
      }
    }

    const attendances = await this.prisma.attendance.findMany({
      where: whereClause,
      include: {
        user: true,
      },
    });

    // Group by user
    const userMap = new Map();

    attendances.forEach(attendance => {
      const userId = attendance.user.id;
      if (!userMap.has(userId)) {
        userMap.set(userId, {
          user_id: userId,
          user_name: attendance.user.name,
          role: attendance.user.role,
          class: attendance.user.class,
          position: attendance.user.position,
          total_days: 0,
          hadir: 0,
          izin: 0,
          sakit: 0,
          alpha: 0,
        });
      }

      const userData = userMap.get(userId);
      userData.total_days++;
      userData[attendance.status]++;
    });

    // Calculate percentages and convert to array
    const analysis = Array.from(userMap.values()).map(user => {
      const totalDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
      const attendancePercentage = totalDays > 0
        ? ((user.hadir / totalDays) * 100).toFixed(2)
        : '0.00';

      return {
        ...user,
        attendance_percentage: parseFloat(attendancePercentage),
      };
    });

    // Sort by attendance percentage
    analysis.sort((a, b) => b.attendance_percentage - a.attendance_percentage);

    return {
      success: true,
      data: {
        period: {
          start_date: startDate.toISOString().split('T')[0],
          end_date: endDate.toISOString().split('T')[0],
        },
        category: analysisDto.category || null,
        category_value: analysisDto.category_value || null,
        total_users: analysis.length,
        analysis,
      },
    };
  }
}