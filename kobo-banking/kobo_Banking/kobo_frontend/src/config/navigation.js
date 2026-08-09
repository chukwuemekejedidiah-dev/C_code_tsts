// Personal and business nav items are kept separate so the sidebar
// can switch cleanly between modes without showing everything at once.
export const PERSONAL_NAV = [
  { id: "overview",     label: "Overview"     },
  { id: "transactions", label: "Transactions" },
  { id: "loans",        label: "Loans"        },
  { id: "insights",     label: "Insights"     },
  { id: "banks",        label: "Accounts"     },
  { id: "consents",     label: "Consents"     },
  { id: "security",     label: "Security"     },
];

// Back-office nav for ADMIN-role users - a separate, stripped-down
// shell for reviewing/approving loan applications.
export const ADMIN_NAV = [
  { id: "admin-loans", label: "Loan Applications" },
];

export const BUSINESS_NAV = [
  { id: "business",  label: "Dashboard"    },
  { id: "payroll",   label: "Payroll"      },
  { id: "transfers", label: "Send Money"   },
  { id: "tax",       label: "Tax & Pension"},
  { id: "security",  label: "Security"     },
  { id: "contracts", label: "Contracts"    },
];
