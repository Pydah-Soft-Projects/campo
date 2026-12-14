import {
  UserPlus,
  Users,
  Wallet,
  Bus,
  Building2,
  Briefcase,
  ClipboardCheck,
  Activity,
  Package,
  BookOpen,
  Library,
  Wrench,
  UserCheck,
  Award,
  Layers,
} from 'lucide-react';

export const ORGANIZATION_TYPES = [
  'University',
  'Autonomous College',
  'Engineering / Degree College',
  'School / Junior College',
  'Multi-Campus Group',
  'Coaching / Training Institute',
  'Other',
];

export const STUDENT_STRENGTH_OPTIONS = [
  'Under 500 students',
  '500 – 1,500 students',
  '1,500 – 5,000 students',
  '5,000 – 15,000 students',
  '15,000+ students',
];

export const ONBOARDING_APP_GROUPS = [
  { num: '01', title: 'Academics Operations' },
  { num: '02', title: 'Administrative Operations' },
  { num: '03', title: 'Campus Operations' },
  { num: '04', title: 'Student Management & Engagement' },
];

export const ONBOARDING_APPLICATIONS = [
  {
    id: 'crm',
    name: 'CRM',
    fullName: 'Unified Campus CRM Portal',
    shortCode: 'crm',
    category: 'Administrative Operations',
    icon: Layers,
    mandatory: true,
    description: 'Unified portal combining all institutional portals and campus workflows under one workspace.',
  },
  {
    id: 'admissions',
    name: 'Admissions',
    fullName: 'Admissions Portal',
    shortCode: 'admissions',
    category: 'Administrative Operations',
    icon: UserPlus,
    description: 'Lead capture, counselor follow-ups, merit lists, and student admissions pipeline.',
  },
  {
    id: 'sdms',
    name: 'SDMS',
    fullName: 'Student Data Management System',
    shortCode: 'sdms',
    category: 'Student Management & Engagement',
    icon: Users,
    description: 'Unified student profiles, academic history, documents, and parent directory.',
  },
  {
    id: 'fees',
    name: 'Fees Management',
    fullName: 'Fees & Payments Management',
    shortCode: 'fees',
    category: 'Administrative Operations',
    icon: Wallet,
    description: 'Fee structures, online payments, automated reminders, and ledger reconciliation.',
  },
  {
    id: 'transport',
    name: 'Transport Management',
    fullName: 'Campus Transport & Fleet',
    shortCode: 'transport',
    category: 'Campus Operations',
    icon: Bus,
    description: 'Route planning, bus pass allocation, GPS fleet tracking, and transport dues.',
  },
  {
    id: 'hostel',
    name: 'Hostel Management',
    fullName: 'Hostel & Residential Management',
    shortCode: 'hostel',
    category: 'Campus Operations',
    icon: Building2,
    description: 'Block/room inventory, resident check-in/out, mess billing, and gate passes.',
  },
  {
    id: 'hrms',
    name: 'HRMS',
    fullName: 'HRMS & Payroll',
    shortCode: 'hrms',
    category: 'Administrative Operations',
    icon: Briefcase,
    description: 'Faculty & staff records, biometric attendance, leave workflows, and payroll.',
  },
  {
    id: 'ems',
    name: 'EMS',
    fullName: 'Examination Management System',
    shortCode: 'ems',
    category: 'Academics Operations',
    icon: ClipboardCheck,
    description: 'Exam scheduling, hall tickets, mark compilation, and result publication.',
  },
  {
    id: 'stationery',
    name: 'Stationery Management',
    fullName: 'Stationery & Campus Store',
    shortCode: 'stationery',
    category: 'Campus Operations',
    icon: Package,
    description: 'Campus store stock, semester kit distribution, and departmental orders.',
  },
  {
    id: 'academics',
    name: 'Academic Management',
    fullName: 'Academic Management & Timetables',
    shortCode: 'academics',
    category: 'Academics Operations',
    icon: BookOpen,
    description: 'Timetables, lesson plans, faculty substitutions, and curriculum tracking.',
  },
  {
    id: 'library',
    name: 'Library Management',
    fullName: 'Library & Digital Catalog',
    shortCode: 'library',
    category: 'Academics Operations',
    icon: Library,
    description: 'Book catalog, barcode circulation, due alerts, and digital resources.',
  },
  {
    id: 'maintenance',
    name: 'Maintenance & Assets',
    fullName: 'Campus Maintenance & Assets',
    shortCode: 'maintenance',
    category: 'Campus Operations',
    icon: Wrench,
    description: 'Facility tickets, asset tracking, preventive maintenance, and SLA logs.',
  },
  {
    id: 'recruitment',
    name: 'Staff Recruitment',
    fullName: 'Faculty & Staff Recruitment',
    shortCode: 'recruitment',
    category: 'Administrative Operations',
    icon: UserCheck,
    description: 'Vacancy approvals, applicant screening, interview panels, and onboarding.',
  },
  {
    id: 'placement',
    name: 'Placement Training',
    fullName: 'Placement & Career Training',
    shortCode: 'placement',
    category: 'Academics Operations',
    icon: Award,
    description: 'Placement batches, company drives, mock assessments, and student readiness.',
  },
];

export function sanitizeOrgCode(value = '') {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32);
}

export function sanitizeCustomDomain(value = '') {
  return String(value)
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '')
    .replace(/^www\./, '');
}

export function getMainPortalUrl(orgCode, domainType, customDomain) {
  const code = sanitizeOrgCode(orgCode) || 'client1';
  if (domainType === 'custom_domain') {
    const clean = sanitizeCustomDomain(customDomain) || 'clientdomain.edu.in';
    return `portal.${clean}`;
  }
  return `${code}.campo.co.in`;
}

export function getAppAccessUrl(orgCode, domainType, customDomain, shortCode) {
  const code = sanitizeOrgCode(orgCode) || 'client1';
  if (domainType === 'custom_domain') {
    const clean = sanitizeCustomDomain(customDomain) || 'clientdomain.edu.in';
    return `${shortCode}.${clean}`;
  }
  return `${code}-${shortCode}.campo.co.in`;
}
