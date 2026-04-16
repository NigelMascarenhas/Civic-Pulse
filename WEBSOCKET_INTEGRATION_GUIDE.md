// Add this to TrackStatusScreen.tsx after line 68 (after reportId check)

// 🔌 WebSocket: Listen for real-time status updates
useEffect(() => {
  if (!reportId) return;

  // Import socketService
  const socketService = require('../services/socketService').default;

  // Join the report room to receive updates
  socketService.joinReportRoom(reportId);

  // Listen for status updates
  const handleStatusUpdate = (data: any) => {
    if (data.reportId === reportId) {
      console.log('📡 Real-time status update received:', data.status);
      
      // Show alert to user
      Alert.alert(
        'Status Updated!',
        `Report status changed to: ${data.status}`,
        [{text: 'OK', onPress: () => fetchReport Status()}]
      );

      // Refresh report data
      fetchReportStatus();
    }
  };

  socketService.onReportStatusUpdate(handleStatusUpdate);

  // Cleanup
  return () => {
    socket Service.leaveReportRoom(reportId);
    socketService.off('report:status:update', handleStatusUpdate);
  };
}, [reportId]);
