import { Server } from 'socket.io';
import { Server as HTTPServer } from 'http';

let io: Server | null = null;

const isProduction = (process.env.NODE_ENV || 'development') === 'production';

const socketCorsOrigin = (
  origin: string | undefined,
  callback: (err: Error | null, allow?: boolean) => void
) => {
  if (!isProduction) {
    callback(null, true);
    return;
  }
  if (!origin) {
    callback(null, true);
    return;
  }
  const allowed = (process.env.CORS_ORIGINS || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
  if (allowed.length === 0) {
    callback(null, true);
    return;
  }
  callback(null, allowed.includes(origin));
};

/**
 * Initialize Socket.io server
 */
export const initializeSocketIO = (httpServer: HTTPServer): Server => {
  io = new Server(httpServer, {
    cors: {
      origin: socketCorsOrigin,
      credentials: true,
      methods: ['GET', 'POST'],
    },
    transports: ['websocket', 'polling'],
  });

  // Connection handler
  io.on('connection', (socket) => {
    console.log(`🔌 Client connected: ${socket.id}`);

    // Join room for user-specific updates
    socket.on('join:user', (userId: string) => {
      socket.join(`user:${userId}`);
      console.log(`👤 User ${userId} joined their room`);
    });

    // Join room for report-specific updates
    socket.on('join:report', (reportId: string) => {
      socket.join(`report:${reportId}`);
      console.log(`📝 Joined report room: ${reportId}`);
    });

    // Leave room
    socket.on('leave:report', (reportId: string) => {
      socket.leave(`report:${reportId}`);
      console.log(`👋 Left report room: ${reportId}`);
    });

    // Disconnect handler
    socket.on('disconnect', () => {
      console.log(`⚡ Client disconnected: ${socket.id}`);
    });
  });

  console.log('✅ Socket.io initialized successfully');
  return io;
};

/**
 * Get Socket.io instance
 */
export const getIO = (): Server => {
  if (!io) {
    throw new Error('Socket.io not initialized! Call initializeSocketIO first.');
  }
  return io;
};

/**
 * Emit report status update to all connected clients
 */
export const emitReportStatusUpdate = (
  reportId: string,
  status: string,
  updatedReport: any
) => {
  if (!io) {
    console.warn('⚠️  Socket.io not initialized, skipping event emission');
    return;
  }

  // Emit to all clients watching this report
  io.to(`report:${reportId}`).emit('report:status:update', {
    reportId,
    status,
    updatedAt: new Date(),
    report: updatedReport,
  });

  // Also emit to the report owner
  if (updatedReport.reportedBy) {
    io.to(`user:${updatedReport.reportedBy}`).emit('report:status:update', {
      reportId,
      status,
      updatedAt: new Date(),
      report: updatedReport,
    });
  }

  console.log(`📡 Emitted status update for report ${reportId}: ${status}`);
};

/**
 * Emit new report created event
 */
export const emitNewReport = (report: any) => {
  if (!io) return;

  io.emit('report:new', {
    reportId: report._id,
    category: report.category,
    severity: report.severity,
    location: report.location,
    createdAt: new Date(),
  });

  console.log(`📡 Emitted new report: ${report._id}`);
};

/**
 * Emit report upvote event
 */
export const emitReportUpvoted = (reportId: string, upvoteCount: number) => {
  if (!io) return;

  io.to(`report:${reportId}`).emit('report:upvoted', {
    reportId,
    upvoteCount,
    updatedAt: new Date(),
  });

  console.log(`📡 Emitted upvote for report ${reportId}`);
};

/**
 * Emit notification to specific user
 */
export const emitUserNotification = (
  userId: string,
  notification: {
    title: string;
    message: string;
    type: string;
    data?: any;
  }
) => {
  if (!io) return;

  io.to(`user:${userId}`).emit('notification', {
    ...notification,
    timestamp: new Date(),
  });

  console.log(`📡 Sent notification to user ${userId}`);
};

export default {
  initializeSocketIO,
  getIO,
  emitReportStatusUpdate,
  emitNewReport,
  emitReportUpvoted,
  emitUserNotification,
};
