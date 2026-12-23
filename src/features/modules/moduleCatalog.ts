import {
  Banknote,
  BookMarked,
  BookOpenCheck,
  Boxes,
  CalendarDays,
  CalendarRange,
  ChartNoAxesCombined,
  ClipboardCheck,
  ClipboardList,
  FileSpreadsheet,
  Home,
  IndianRupee,
  NotebookPen,
  Network,
  ShieldCheck,
  Sparkles,
  Trophy,
  Utensils,
  UserRoundCog,
  Users,
  WalletCards,
  type LucideIcon,
} from 'lucide-react'

export type ModuleCategory =
  | 'Overview'
  | 'Students'
  | 'Academics'
  | 'Teachers'
  | 'Attendance'
  | 'Finance'
  | 'Exams & results'
  | 'Operations'
  | 'Administration'

export type SchoolModule = {
  id: string
  title: string
  category: ModuleCategory
  description: string
  icon: LucideIcon
  workflow: string[]
  workspaceAreas: string[]
  tone: string
}

export const modules: SchoolModule[] = [
  {
    id: 'home',
    title: 'Home',
    category: 'Overview',
    description: 'A focused overview of school activity and the work ahead.',
    icon: Home,
    workflow: ['Review school pulse', 'Check what is coming up', 'Open a workspace'],
    workspaceAreas: ['School overview', 'Recent activity', 'Quick access'],
    tone: 'blue',
  },
  {
    id: 'student',
    title: 'Student',
    category: 'Students',
    description: 'A central workspace for admissions, student profiles, and records.',
    icon: Users,
    workflow: ['Find or admit a student', 'Review the student profile', 'Maintain school records'],
    workspaceAreas: ['Student directory', 'Admissions', 'Student profiles', 'Student records'],
    tone: 'blue',
  },
  {
    id: 'student-cumulative-record',
    title: 'Student Cumulative Record',
    category: 'Students',
    description: 'Longitudinal student records organized by learner and academic year.',
    icon: FileSpreadsheet,
    workflow: ['Select a student and year', 'Review learning and participation', 'Prepare a cumulative record'],
    workspaceAreas: ['Academic progress', 'Attendance history', 'Achievements', 'Record review'],
    tone: 'sky',
  },
  {
    id: 'hpc-card',
    title: 'HPC Card',
    category: 'Academics',
    description: 'A structured workspace for holistic progress and competency records.',
    icon: Sparkles,
    workflow: ['Choose a learner and period', 'Record competency observations', 'Review the progress card'],
    workspaceAreas: ['Learner progress', 'Competencies', 'Observations', 'Card review'],
    tone: 'violet',
  },
  {
    id: 'homework',
    title: 'Homework',
    category: 'Academics',
    description: 'Plan class assignments and keep submission tracking in one place.',
    icon: BookOpenCheck,
    workflow: ['Prepare an assignment', 'Assign class, subject, and due date', 'Review submissions'],
    workspaceAreas: ['Assignments', 'Class distribution', 'Due dates', 'Submission tracking'],
    tone: 'blue',
  },
  {
    id: 'teaching-diary',
    title: 'Teaching Diary',
    category: 'Academics',
    description: 'A daily teaching workspace for plans, lessons, and completion notes.',
    icon: NotebookPen,
    workflow: ['Choose class, subject, and date', 'Record the lesson plan', 'Review completed diary entries'],
    workspaceAreas: ['Lesson plans', 'Daily entries', 'Class coverage', 'Diary review'],
    tone: 'sky',
  },
  {
    id: 'daily-paripath',
    title: 'Daily Paripath',
    category: 'Academics',
    description: 'Organize the daily school assembly program and its participants.',
    icon: CalendarDays,
    workflow: ['Create a daily program', 'Arrange segments and participants', 'Review completion'],
    workspaceAreas: ['Program schedule', 'Participants', 'Daily archive'],
    tone: 'amber',
  },
  {
    id: 'academic-event-management',
    title: 'Academic Event Management',
    category: 'Academics',
    description: 'Coordinate academic events, audiences, schedules, and follow-up.',
    icon: CalendarRange,
    workflow: ['Create an event', 'Set the schedule and audience', 'Publish and review'],
    workspaceAreas: ['Event calendar', 'Event details', 'Audience', 'Past events'],
    tone: 'violet',
  },
  {
    id: 'time-table',
    title: 'Time Table',
    category: 'Academics',
    description: 'Plan class schedules and keep teacher and period assignments visible.',
    icon: ClipboardList,
    workflow: ['Set periods and classes', 'Assign teachers and subjects', 'Review schedule conflicts'],
    workspaceAreas: ['Class timetable', 'Teacher timetable', 'Period setup', 'Conflict review'],
    tone: 'blue',
  },
  {
    id: 'teacher-service-book',
    title: 'Teacher Service Book',
    category: 'Teachers',
    description: 'An organized service-history workspace for authorized school staff.',
    icon: UserRoundCog,
    workflow: ['Find a teacher', 'Review service history', 'Prepare an authorized record'],
    workspaceAreas: ['Teacher directory', 'Service history', 'Record review'],
    tone: 'sky',
  },
  {
    id: 'attendance',
    title: 'Attendance',
    category: 'Attendance',
    description: 'A clear daily workflow for class attendance and attendance reports.',
    icon: ClipboardCheck,
    workflow: ['Choose date and class', 'Review the class roll', 'Complete attendance reports'],
    workspaceAreas: ['Daily attendance', 'Class-wise view', 'Attendance reports'],
    tone: 'green',
  },
  {
    id: 'account',
    title: 'Account',
    category: 'Finance',
    description: 'Organize account heads, financial entries, and school account reports.',
    icon: WalletCards,
    workflow: ['Review account heads', 'Record an authorized entry', 'Review account reports'],
    workspaceAreas: ['Account heads', 'Transactions', 'Balances', 'Reports'],
    tone: 'blue',
  },
  {
    id: 'fee',
    title: 'Fee',
    category: 'Finance',
    description: 'A structured fee workspace for charges, collections, and outstanding dues.',
    icon: IndianRupee,
    workflow: ['Configure fee structure', 'Record a collection', 'Review dues and history'],
    workspaceAreas: ['Fee structure', 'Fee collection', 'Pending fees', 'Payment history'],
    tone: 'green',
  },
  {
    id: 'payroll',
    title: 'Payroll',
    category: 'Finance',
    description: 'Prepare payroll periods and review salary records with controlled access.',
    icon: Banknote,
    workflow: ['Set up a payroll period', 'Review salary components', 'Approve and record payroll'],
    workspaceAreas: ['Salary components', 'Payroll periods', 'Payroll review'],
    tone: 'amber',
  },
  {
    id: 'result',
    title: 'Result',
    category: 'Exams & results',
    description: 'Manage result entry, processing, review, and student performance.',
    icon: ChartNoAxesCombined,
    workflow: ['Enter subject marks', 'Validate and process results', 'Review performance'],
    workspaceAreas: ['Result entry', 'Processing', 'Performance review', 'Published results'],
    tone: 'violet',
  },
  {
    id: 'board-results',
    title: 'Board Results',
    category: 'Exams & results',
    description: 'Review board examination outcomes and school-level result summaries.',
    icon: Trophy,
    workflow: ['Record or import outcomes', 'Verify student records', 'Review result summaries'],
    workspaceAreas: ['Board exam records', 'Student outcomes', 'Result analysis'],
    tone: 'amber',
  },
  {
    id: 'exam',
    title: 'Exam',
    category: 'Exams & results',
    description: 'Plan examinations, subject coverage, and schedules in one workspace.',
    icon: BookMarked,
    workflow: ['Create an examination', 'Configure subjects and schedule', 'Review exam readiness'],
    workspaceAreas: ['Exam calendar', 'Exam setup', 'Subject schedule', 'Readiness review'],
    tone: 'blue',
  },
  {
    id: 'mdm',
    title: 'MDM',
    category: 'Operations',
    description: 'Organize daily meal-program records and period summaries.',
    icon: Utensils,
    workflow: ['Record daily program details', 'Review participation counts', 'Prepare period summaries'],
    workspaceAreas: ['Daily records', 'Participation', 'Program reports'],
    tone: 'green',
  },
  {
    id: 'inventory',
    title: 'Inventory',
    category: 'Operations',
    description: 'Track school items, stock movements, and inventory reports.',
    icon: Boxes,
    workflow: ['Add an item record', 'Record stock movement', 'Review balances and reports'],
    workspaceAreas: ['Item records', 'Stock receipts', 'Stock issues', 'Stock reports'],
    tone: 'amber',
  },
  {
    id: 'permission',
    title: 'Permission',
    category: 'Administration',
    description: 'Structure users, roles, and module-level access for the school.',
    icon: ShieldCheck,
    workflow: ['Review user access', 'Assign a role', 'Review module permissions'],
    workspaceAreas: ['Users', 'Roles', 'Module access', 'Access review'],
    tone: 'violet',
  },
  {
    id: 'department',
    title: 'Department',
    category: 'Administration',
    description: 'Organize school departments, staff assignments, and responsibilities.',
    icon: Network,
    workflow: ['Create a department', 'Assign staff and responsibilities', 'Review department records'],
    workspaceAreas: ['Department directory', 'Staff assignments', 'Responsibilities'],
    tone: 'sky',
  },
]

export const moduleCategories: ModuleCategory[] = [
  'Overview',
  'Students',
  'Academics',
  'Teachers',
  'Attendance',
  'Finance',
  'Exams & results',
  'Operations',
  'Administration',
]

export function getModuleById(id: string | undefined) {
  return modules.find((module) => module.id === id)
}
