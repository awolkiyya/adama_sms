
export const dashboardMockData = {
    annualPeriod: {
      id: "period-2026",
      name: "2026/2027",
      status: "ACTIVE",
      startDate: "2026-07-01",
      endDate: "2027-06-30",
    },
  
    traders: {
      total: 12450,
      annual: 10280,
      newThisYear: 430,
      removed: 125,
    },
  
    paymentStatus: {
      paid: 7840,
      unpaid: 1640,
      unknown: 800,
    },
  
    sms: {
      total: 8740,
      accepted: 8420,
      failed: 320,
    },
  
    monthlyRegistrations: [
      { month: "July", traders: 420 },
      { month: "August", traders: 580 },
      { month: "September", traders: 760 },
      { month: "October", traders: 640 },
      { month: "November", traders: 890 },
      { month: "December", traders: 720 },
      { month: "January", traders: 0 },
      { month: "February", traders: 0 },
      { month: "March", traders: 0 },
      { month: "April", traders: 0 },
      { month: "May", traders: 0 },
      { month: "June", traders: 0 },
    ],
  
    recentActivities: [
      {
        id: "ACT-001",
        title: "Trader data imported",
        description: "450 trader records imported successfully",
        type: "IMPORT",
        date: "2026-12-09T08:30:00",
        status: "SUCCESS",
      },
      {
        id: "ACT-002",
        title: "SMS campaign completed",
        description: "Payment reminder campaign submitted to 320 traders",
        type: "SMS",
        date: "2026-12-09T07:45:00",
        status: "SUCCESS",
      },
      {
        id: "ACT-003",
        title: "Annual trader status updated",
        description: "85 traders marked as PAID",
        type: "PAYMENT",
        date: "2026-12-08T15:20:00",
        status: "SUCCESS",
      },
      {
        id: "ACT-004",
        title: "SMS campaign submission failed",
        description: "12 messages were rejected by the SMS gateway",
        type: "SMS",
        date: "2026-12-08T11:10:00",
        status: "WARNING",
      },
    ],
  };
  
  export type DashboardMockData = typeof dashboardMockData;
  