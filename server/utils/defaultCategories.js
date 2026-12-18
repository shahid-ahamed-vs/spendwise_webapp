export const DEFAULT_CATEGORIES = [
  // HOME
  { name: 'House Rent', type: 'expense', group: 'HOME', icon: 'Home', color: '#3B82F6', description: 'Monthly housing rent and lease payments' },
  { name: 'Electricity', type: 'expense', group: 'HOME', icon: 'Zap', color: '#F59E0B', description: 'Electricity utility bills' },
  { name: 'Water Bill', type: 'expense', group: 'HOME', icon: 'Droplets', color: '#0EA5E9', description: 'Municipal and tank water charges' },
  { name: 'Gas', type: 'expense', group: 'HOME', icon: 'Flame', color: '#EF4444', description: 'Cooking gas cylinder or piped gas' },
  { name: 'Maintenance', type: 'expense', group: 'HOME', icon: 'Wrench', color: '#6366F1', description: 'Society charges and home repairs' },
  { name: 'Internet', type: 'expense', group: 'HOME', icon: 'Wifi', color: '#8B5CF6', description: 'Broadband and fiber internet' },

  // FOOD
  { name: 'Groceries', type: 'expense', group: 'FOOD', icon: 'ShoppingBasket', color: '#10B981', description: 'Daily groceries, vegetables, and essentials' },
  { name: 'Restaurant', type: 'expense', group: 'FOOD', icon: 'Utensils', color: '#F97316', description: 'Dining out and cafes' },
  { name: 'Snacks', type: 'expense', group: 'FOOD', icon: 'Cookie', color: '#D97706', description: 'Tea, coffee, and quick bites' },
  { name: 'Food Delivery', type: 'expense', group: 'FOOD', icon: 'Bike', color: '#EC4899', description: 'Online food orders' },

  // TRANSPORT
  { name: 'Petrol', type: 'expense', group: 'TRANSPORT', icon: 'Fuel', color: '#EF4444', description: 'Petrol fuel refills' },
  { name: 'Diesel', type: 'expense', group: 'TRANSPORT', icon: 'Fuel', color: '#B91C1C', description: 'Diesel fuel refills' },
  { name: 'Public Transport', type: 'expense', group: 'TRANSPORT', icon: 'Bus', color: '#06B6D4', description: 'Metro, bus, and train tickets' },
  { name: 'Taxi', type: 'expense', group: 'TRANSPORT', icon: 'CarTaxiFront', color: '#EAB308', description: 'Cab and auto rides' },
  { name: 'Parking', type: 'expense', group: 'TRANSPORT', icon: 'SquareParking', color: '#64748B', description: 'Parking fees and tolls' },
  { name: 'Vehicle Maintenance', type: 'expense', group: 'TRANSPORT', icon: 'Settings', color: '#475569', description: 'Servicing, tires, and repairs' },

  // PERSONAL
  { name: 'Shopping', type: 'expense', group: 'PERSONAL', icon: 'ShoppingBag', color: '#A855F7', description: 'General personal purchases' },
  { name: 'Clothing', type: 'expense', group: 'PERSONAL', icon: 'Shirt', color: '#EC4899', description: 'Apparel and footwear' },
  { name: 'Healthcare', type: 'expense', group: 'PERSONAL', icon: 'HeartPulse', color: '#EF4444', description: 'Doctor visits, medicines, and lab tests' },
  { name: 'Education', type: 'expense', group: 'PERSONAL', icon: 'GraduationCap', color: '#3B82F6', description: 'Courses, books, and tuition' },
  { name: 'Entertainment', type: 'expense', group: 'PERSONAL', icon: 'Film', color: '#8B5CF6', description: 'Movies, streaming, and events' },
  { name: 'Mobile Recharge', type: 'expense', group: 'PERSONAL', icon: 'Smartphone', color: '#14B8A6', description: 'Mobile plans and data packs' },
  { name: 'Personal Care', type: 'expense', group: 'PERSONAL', icon: 'Sparkles', color: '#F43F5E', description: 'Grooming and wellness' },

  // FINANCIAL
  { name: 'EMI', type: 'expense', group: 'FINANCIAL', icon: 'CalendarClock', color: '#6366F1', description: 'Equated monthly installments' },
  { name: 'Loan', type: 'expense', group: 'FINANCIAL', icon: 'Landmark', color: '#4F46E5', description: 'Loan principal and interest repayments' },
  { name: 'Insurance', type: 'expense', group: 'FINANCIAL', icon: 'ShieldCheck', color: '#059669', description: 'Health, life, and vehicle insurance' },
  { name: 'Bank Charges', type: 'expense', group: 'FINANCIAL', icon: 'CreditCard', color: '#64748B', description: 'Card fees and bank charges' },

  // FAMILY
  { name: 'Children', type: 'expense', group: 'FAMILY', icon: 'Baby', color: '#F59E0B', description: 'School fees and kids needs' },
  { name: 'Parents', type: 'expense', group: 'FAMILY', icon: 'Users', color: '#10B981', description: 'Parents support and medical needs' },
  { name: 'Family Shopping', type: 'expense', group: 'FAMILY', icon: 'Store', color: '#EC4899', description: 'Household and family purchases' },
  { name: 'Other Family Expenses', type: 'expense', group: 'FAMILY', icon: 'HeartHandshake', color: '#8B5CF6', description: 'Miscellaneous family costs' },

  // OTHER
  { name: 'Travel', type: 'expense', group: 'OTHER', icon: 'Plane', color: '#0EA5E9', description: 'Trips, hotels, and flights' },
  { name: 'Gifts', type: 'expense', group: 'OTHER', icon: 'Gift', color: '#F43F5E', description: 'Presents and celebrations' },
  { name: 'Donations', type: 'expense', group: 'OTHER', icon: 'HandHeart', color: '#10B981', description: 'Charity and contributions' },
  { name: 'Miscellaneous', type: 'expense', group: 'OTHER', icon: 'Layers', color: '#6B7280', description: 'Uncategorized expenses' },

  // BUSINESS
  { name: 'Office Rent', type: 'expense', group: 'BUSINESS', icon: 'Building2', color: '#3B82F6', description: 'Workspace and office lease' },
  { name: 'Employee Expenses', type: 'expense', group: 'BUSINESS', icon: 'Briefcase', color: '#6366F1', description: 'Payroll, stipends, and reimbursements' },
  { name: 'Equipment', type: 'expense', group: 'BUSINESS', icon: 'Laptop', color: '#0EA5E9', description: 'Hardware, tools, and machinery' },
  { name: 'Operational Expenses', type: 'expense', group: 'BUSINESS', icon: 'BarChart3', color: '#F59E0B', description: 'Software, marketing, and operations' },

  // INCOME
  { name: 'Salary', type: 'income', group: 'INCOME', icon: 'Wallet', color: '#10B981', description: 'Monthly salary and bonuses' },
  { name: 'Business Income', type: 'income', group: 'INCOME', icon: 'Building', color: '#059669', description: 'Client invoices and business revenue' },
  { name: 'Freelancing', type: 'income', group: 'INCOME', icon: 'Laptop', color: '#3B82F6', description: 'Freelance projects and consulting' },
  { name: 'Part-time Income', type: 'income', group: 'INCOME', icon: 'Clock', color: '#14B8A6', description: 'Part-time earnings' },
  { name: 'Rental Income', type: 'income', group: 'INCOME', icon: 'KeyRound', color: '#6366F1', description: 'Property rental receipts' },
  { name: 'Investment Income', type: 'income', group: 'INCOME', icon: 'TrendingUp', color: '#8B5CF6', description: 'Dividends, interest, and capital gains' },
  { name: 'Other Income', type: 'income', group: 'INCOME', icon: 'PlusCircle', color: '#6B7280', description: 'Refunds and other inflows' },
];

