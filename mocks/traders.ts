
export interface Trader {
    id: string;
    tin: string;
    full_name: string;
    business_name: string;
    phone_number: string;
    registered_at: string;
  }
  
  export const tradersMockData: Trader[] = [
    {
      id: "TRD-001",
      tin: "0012345678",
      full_name: "Abebe Bekele",
      business_name: "Abebe Electronics",
      phone_number: "0911234567",
      registered_at: "2026-07-12",
    },
    {
      id: "TRD-002",
      tin: "0023456789",
      full_name: "Kebede Alemu",
      business_name: "Kebede Clothing Shop",
      phone_number: "0922345678",
      registered_at: "2026-07-15",
    },
    {
      id: "TRD-003",
      tin: "0034567890",
      full_name: "Hana Mohammed",
      business_name: "Hana General Trading",
      phone_number: "0913456789",
      registered_at: "2026-07-20",
    },
    {
      id: "TRD-004",
      tin: "0045678901",
      full_name: "Dawit Tadesse",
      business_name: "Dawit Building Materials",
      phone_number: "0934567890",
      registered_at: "2026-08-02",
    },
    {
      id: "TRD-005",
      tin: "0056789012",
      full_name: "Mekdes Girma",
      business_name: "Mekdes Cosmetics",
      phone_number: "0945678901",
      registered_at: "2026-08-10",
    },
    {
      id: "TRD-006",
      tin: "0067890123",
      full_name: "Mohammed Hassan",
      business_name: "Hassan Furniture",
      phone_number: "0915678901",
      registered_at: "2026-08-18",
    },
    {
      id: "TRD-007",
      tin: "0078901234",
      full_name: "Selamawit Bekele",
      business_name: "Selamawit Food Store",
      phone_number: "0926789012",
      registered_at: "2026-09-01",
    },
    {
      id: "TRD-008",
      tin: "0089012345",
      full_name: "Tesfaye Worku",
      business_name: "Tesfaye Mobile Shop",
      phone_number: "0937890123",
      registered_at: "2026-09-12",
    },
  ];
  