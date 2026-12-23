import { useEffect, useState, type FormEvent } from 'react'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { db } from '../../lib/firebase'
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Eye,
  FileText,
  Pencil,
  Plus,
  Printer,
  Search,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import './StudentWorkspace.css'

export interface StudentRecord {
  id: string
  applicationId: string
  photoUrl?: string
  // Registration Details (from image)
  bookNo: string
  registerNo: string
  saralId: string
  apaarId: string
  pen: string
  educationalYear: string
  admissionClass: string
  currentClass: string
  division: string
  dateOfAdmission: string
  // Student's Personal Details
  firstName: string
  middleName: string
  lastName: string
  dob: string
  gender: string
  bloodGroup: string
  aadharNo: string
  religion: string
  category: string
  caste: string
  motherTongue: string
  nationality: string
  email: string
  phone: string
  // Address Details
  currentAddress: string
  city: string
  state: string
  pinCode: string
  sameAsCurrent: boolean
  permanentAddress: string
  // Previous School Details
  previousSchool: string
  previousClass: string
  tcNumber: string
  tcDate: string
  medium: string
  // Other Details
  aadhaarLinkedMobile: string
  birthmark: string
  physicallyChallenged: 'Yes' | 'No' | ''
  elgaLevel: string
  rteAdmission: 'Yes' | 'No' | ''
  bplBeneficiary: 'Yes' | 'No' | ''
  aayBeneficiary: 'Yes' | 'No' | ''
  boarderStudent: 'Yes' | 'No' | ''
  scholarship: 'Yes' | 'No' | ''
  nccScoutGuide: 'NCC' | 'Scout Guide' | ''
  admissionType: string
  rollNo: string
  transportRequired: boolean
  busRoute: string
  hostelRequired: boolean
  medicalInfo: string
  documents: string[]
  // Parents Details
  fatherName: string
  fatherOccupation: string
  fatherPhone: string
  fatherEmail: string
  motherName: string
  motherOccupation: string
  motherPhone: string
  motherEmail: string
  guardianName: string
  guardianRelation: string
  guardianPhone: string
  emergencyContactName: string
  emergencyContactPhone: string
  // Bank Details
  accountHolderName: string
  bankName: string
  branchName: string
  accountNumber: string
  ifscCode: string
  createdAt: string
}

const STORAGE_KEY = 'dss_students_v2'

const INITIAL_STUDENTS: StudentRecord[] = []

const EMPTY_FORM: Omit<StudentRecord, 'id' | 'applicationId' | 'createdAt'> = {
  photoUrl: '',
  bookNo: '',
  registerNo: '',
  saralId: '',
  apaarId: '',
  pen: '',
  educationalYear: '2026-27',
  admissionClass: '',
  currentClass: '',
  division: '',
  dateOfAdmission: new Date().toISOString().slice(0, 10),
  firstName: '',
  middleName: '',
  lastName: '',
  dob: '',
  gender: '',
  bloodGroup: '',
  aadharNo: '',
  religion: '',
  category: 'General',
  caste: '',
  motherTongue: '',
  nationality: 'Indian',
  email: '',
  phone: '',
  currentAddress: '',
  city: '',
  state: '',
  pinCode: '',
  sameAsCurrent: true,
  permanentAddress: '',
  previousSchool: '',
  previousClass: '',
  tcNumber: '',
  tcDate: '',
  medium: 'English',
  aadhaarLinkedMobile: '',
  birthmark: '',
  physicallyChallenged: '',
  elgaLevel: '',
  rteAdmission: '',
  bplBeneficiary: '',
  aayBeneficiary: '',
  boarderStudent: '',
  scholarship: '',
  nccScoutGuide: '',
  admissionType: 'New Admission',
  rollNo: '',
  transportRequired: false,
  busRoute: '',
  hostelRequired: false,
  medicalInfo: '',
  documents: [],
  fatherName: '',
  fatherOccupation: '',
  fatherPhone: '',
  fatherEmail: '',
  motherName: '',
  motherOccupation: '',
  motherPhone: '',
  motherEmail: '',
  guardianName: '',
  guardianRelation: '',
  guardianPhone: '',
  emergencyContactName: '',
  emergencyContactPhone: '',
  accountHolderName: '',
  bankName: '',
  branchName: '',
  accountNumber: '',
  ifscCode: '',
}

const BOOK_OPTIONS = ['Book 1', 'Book 2', 'Book 3', 'Book 4']
const YEAR_OPTIONS = ['2024-25', '2025-26', '2026-27', '2027-28']
const CLASS_OPTIONS = [
  'Nursery',
  'LKG',
  'UKG',
  '1st',
  '2nd',
  '3rd',
  '4th',
  '5th',
  '6th',
  '7th',
  '8th',
  '9th',
  '10th',
  '11th',
  '12th',
]
const DIVISION_OPTIONS = ['A', 'B', 'C', 'D']

type SectionKey = 'personal' | 'address' | 'previous' | 'other' | 'parents' | 'bank'

function loadStudents(): StudentRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return INITIAL_STUDENTS
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : INITIAL_STUDENTS
  } catch {
    return INITIAL_STUDENTS
  }
}

/**
 * Assigns 1-based roll numbers per Class + Division, sorted alphabetically by surname (lastName),
 * then firstName and middleName.
 */
function assignRollNumbers(list: StudentRecord[]): StudentRecord[] {
  const groups = new Map<string, StudentRecord[]>()
  for (const s of list) {
    const key = `${s.currentClass.trim()}||${s.division.trim()}`
    const group = groups.get(key)
    if (group) group.push(s)
    else groups.set(key, [s])
  }

  const rollById = new Map<string, string>()
  for (const group of groups.values()) {
    group.sort((a, b) => {
      const byLast = a.lastName.trim().localeCompare(b.lastName.trim(), undefined, { sensitivity: 'base' })
      if (byLast !== 0) return byLast
      const byFirst = a.firstName.trim().localeCompare(b.firstName.trim(), undefined, { sensitivity: 'base' })
      if (byFirst !== 0) return byFirst
      return a.middleName.trim().localeCompare(b.middleName.trim(), undefined, { sensitivity: 'base' })
    })
    group.forEach((s, idx) => {
      rollById.set(s.id, String(idx + 1))
    })
  }

  return list.map((s) => ({
    ...s,
    rollNo: rollById.get(s.id) ?? s.rollNo,
  }))
}

export function StudentWorkspace() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const tabParam = searchParams.get('tab')
  const activeSubTab = tabParam === 'forms' ? 'forms' : tabParam === 'reports' ? 'reports' : tabParam === 'import-export' ? 'import-export' : tabParam === 'promote' ? 'promote' : 'register'
  const [promoteFromClass, setPromoteFromClass] = useState('')
  const [promoteToClass, setPromoteToClass] = useState('')
  const [promoteFromYear, setPromoteFromYear] = useState('2026-27')
  const [promoteToYear, setPromoteToYear] = useState('2027-28')
  const [promoteFromDiv, setPromoteFromDiv] = useState('All')
  const [promoteToDiv, setPromoteToDiv] = useState('Keep')
  const [selectedForm, setSelectedForm] = useState<'admission' | 'shifaras' | null>(null)
  const [shifarasView, setShifarasView] = useState<'form' | 'saved'>('form')
  const [issuedShifaras, setIssuedShifaras] = useState<Array<{
    id: string
    studentName: string
    parentName: string
    classDiv: string
    academicYear: string
    registerNo: string
    dob: string
    progress: string
    conduct: string
    reason: string
    date: string
    remarks: string
  }>>(() => {
    try {
      const raw = localStorage.getItem('dss_issued_shifaras_v1')
      return raw ? JSON.parse(raw) : []
    } catch {
      return []
    }
  })

  const saveIssuedShifaras = (next: typeof issuedShifaras) => {
    setIssuedShifaras(next)
    try {
      localStorage.setItem('dss_issued_shifaras_v1', JSON.stringify(next))
    } catch {
      // ignore
    }
  }
  const [showShifarasDropdown, setShowShifarasDropdown] = useState(false)
  const [shifarasForm, setShifarasForm] = useState({
    studentName: '',
    parentName: '',
    classDiv: '',
    academicYear: '2026-27',
    registerNo: '',
    dob: '',
    progress: 'Excellent',
    conduct: 'Excellent',
    reason: 'Scholarship',
    date: new Date().toISOString().slice(0, 10),
    remarks: '',
  })
  const [selectedReport, setSelectedReport] = useState<'lc' | 'outward' | 'bonafide' | 'nirgam' | 'caste' | 'minority' | null>(null)
  const [minorityGender, setMinorityGender] = useState('All')
  const [minorityClass, setMinorityClass] = useState('')
  const [minorityDiv, setMinorityDiv] = useState('')
  const [casteDivFilter, setCasteDivFilter] = useState('')
  const [casteCatFilter, setCasteCatFilter] = useState('All')
  const [showNirgamNameDropdown, setShowNirgamNameDropdown] = useState(false)
  const [nirgamView, setNirgamView] = useState<'form' | 'saved'>('form')
  const [nirgamClassFilter, setNirgamClassFilter] = useState('All')
  const [nirgamDivFilter, setNirgamDivFilter] = useState('All')
  const [issuedNirgams, setIssuedNirgams] = useState<Array<{
    id: string
    registerNo: string
    searchName: string
    className: string
    conduct: string
    reason: string
    remark: string
    nirgamDate: string
    certificatePrintDate: string
  }>>(() => {
    try {
      const raw = localStorage.getItem('dss_issued_nirgam_v1')
      return raw ? JSON.parse(raw) : []
    } catch {
      return []
    }
  })

  const saveIssuedNirgams = (next: typeof issuedNirgams) => {
    setIssuedNirgams(next)
    try {
      localStorage.setItem('dss_issued_nirgam_v1', JSON.stringify(next))
    } catch {
      // ignore
    }
  }

  const printNirgamDocument = (rec: {
    registerNo: string
    searchName: string
    className: string
    conduct: string
    reason: string
    remark: string
    nirgamDate: string
    certificatePrintDate: string
  }) => {
    const win = window.open('', '_blank', 'width=820,height=800')
    if (!win) return
    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>Nirgam Report - ${rec.searchName || 'Student'}</title>
          <style>
            body { font-family: Georgia, serif; margin: 0; padding: 32px; color: #0f172a; }
            .cert { border: 3px double #0f4c81; padding: 28px 34px; max-width: 700px; margin: 0 auto; }
            .header { text-align: center; border-bottom: 2px solid #0f4c81; padding-bottom: 12px; margin-bottom: 20px; }
            .school { font-size: 22px; font-weight: 700; color: #0f4c81; text-transform: uppercase; }
            .title { display: inline-block; margin-top: 10px; padding: 5px 18px; background: #0f4c81; color: #fff; font-size: 15px; font-weight: 700; border-radius: 4px; }
            table { width: 100%; border-collapse: collapse; font-family: system-ui, sans-serif; font-size: 14px; }
            td { padding: 9px 12px; border: 1px solid #cbd5e1; }
            td.lbl { width: 42%; font-weight: 600; background: #f8fafc; color: #334155; }
            .sigs { display: flex; justify-content: space-between; margin-top: 56px; font-family: system-ui, sans-serif; font-size: 13px; font-weight: 600; }
            .sig-line { border-top: 1px solid #334155; padding-top: 6px; width: 170px; text-align: center; }
          </style>
        </head>
        <body>
          <div class="cert">
            <div class="header">
              <div class="school">Northstar School</div>
              <div class="title">Nirgam Report</div>
            </div>
            <table>
              <tr><td class="lbl">Register No</td><td>${rec.registerNo || '—'}</td></tr>
              <tr><td class="lbl">Student Name</td><td><strong>${rec.searchName || '—'}</strong></td></tr>
              <tr><td class="lbl">Class</td><td>${rec.className || '—'}</td></tr>
              <tr><td class="lbl">Conduct</td><td>${rec.conduct || '—'}</td></tr>
              <tr><td class="lbl">Reason</td><td>${rec.reason || '—'}</td></tr>
              <tr><td class="lbl">Remark</td><td>${rec.remark || '—'}</td></tr>
              <tr><td class="lbl">Nirgam Date</td><td>${rec.nirgamDate || '—'}</td></tr>
              <tr><td class="lbl">Certificate Print Date</td><td>${rec.certificatePrintDate || '—'}</td></tr>
            </table>
            <div class="sigs">
              <div class="sig-line">Clerk</div>
              <div class="sig-line">Principal</div>
            </div>
          </div>
          <script>setTimeout(() => { window.print(); }, 300);</script>
        </body>
      </html>
    `)
    win.document.close()
  }

  const [nirgamForm, setNirgamForm] = useState({
    registerNo: '',
    searchName: '',
    className: '',
    conduct: 'Excellent',
    reason: 'Graduated',
    remark: 'Going Elsewhere',
    nirgamDate: new Date().toISOString().slice(0, 10),
    certificatePrintDate: new Date().toISOString().slice(0, 10),
  })
  const [outwardView, setOutwardView] = useState<'form' | 'register'>('form')
  const [lcView, setLcView] = useState<'form' | 'saved'>('form')
  const [bonafideView, setBonafideView] = useState<'form' | 'saved'>('form')
  const [outwardSearch, setOutwardSearch] = useState('')
  const [outwardDocFilter, setOutwardDocFilter] = useState('All')
  const [outwardDateFilter, setOutwardDateFilter] = useState('')
  const [lcClassFilter, setLcClassFilter] = useState('All')
  const [lcDivFilter, setLcDivFilter] = useState('All')
  const [showBonafideNameDropdown, setShowBonafideNameDropdown] = useState(false)
  const [bonafideClassFilter, setBonafideClassFilter] = useState('All')
  const [bonafideDivFilter, setBonafideDivFilter] = useState('All')
  const [issuedBonafides, setIssuedBonafides] = useState<Array<{
    id: string
    registerNo: string
    searchName: string
    motherName: string
    religion: string
    className: string
    academicYear: string
    dob: string
    owNo: string
    showOwNo: boolean
    reason: string
    issuedDate: string
  }>>(() => {
    try {
      const raw = localStorage.getItem('dss_issued_bonafide_v1')
      return raw ? JSON.parse(raw) : []
    } catch {
      return []
    }
  })

  const saveIssuedBonafides = (next: typeof issuedBonafides) => {
    setIssuedBonafides(next)
    try {
      localStorage.setItem('dss_issued_bonafide_v1', JSON.stringify(next))
    } catch {
      // ignore
    }
  }

  const printBonafideDocument = (rec: {
    registerNo: string
    searchName: string
    motherName: string
    religion: string
    className: string
    academicYear: string
    dob: string
    owNo: string
    showOwNo: boolean
    reason: string
    issuedDate: string
  }) => {
    const win = window.open('', '_blank', 'width=820,height=760')
    if (!win) return
    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>Bonafide Certificate - ${rec.searchName || 'Student'}</title>
          <style>
            body { font-family: Georgia, 'Times New Roman', serif; margin: 0; padding: 36px; color: #0f172a; background: #fff; }
            .cert { border: 3px double #0f4c81; padding: 30px 36px; max-width: 700px; margin: 0 auto; }
            .header { text-align: center; border-bottom: 2px solid #0f4c81; padding-bottom: 14px; margin-bottom: 22px; }
            .school { font-size: 24px; font-weight: 700; color: #0f4c81; text-transform: uppercase; letter-spacing: 0.04em; }
            .title { display: inline-block; margin-top: 12px; padding: 6px 22px; background: #0f4c81; color: #fff; font-size: 16px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; border-radius: 4px; }
            .meta { display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 20px; font-family: system-ui, sans-serif; }
            .body-text { font-size: 16px; line-height: 1.9; margin: 18px 0 28px; text-align: justify; }
            .sigs { display: flex; justify-content: space-between; margin-top: 64px; font-family: system-ui, sans-serif; font-size: 13px; font-weight: 600; }
            .sig-line { border-top: 1px solid #334155; padding-top: 6px; width: 170px; text-align: center; }
          </style>
        </head>
        <body>
          <div class="cert">
            <div class="header">
              <div class="school">Northstar School</div>
              <div class="title">Bonafide Certificate</div>
            </div>
            <div class="meta">
              <div><strong>Register No:</strong> ${rec.registerNo || '—'}</div>
              ${rec.showOwNo && rec.owNo ? `<div><strong>O.W. No:</strong> ${rec.owNo}</div>` : ''}
              <div><strong>Date:</strong> ${rec.issuedDate || new Date().toISOString().slice(0, 10)}</div>
            </div>
            <div class="body-text">
              This is to certify that <strong>${rec.searchName || '—'}</strong>,
              son/daughter of <strong>${rec.motherName || '—'}</strong>,
              is a bonafide student of this school studying in Class <strong>${rec.className || '—'}</strong>
              for the academic year <strong>${rec.academicYear || '—'}</strong>.
              His/Her Date of Birth as per school General Register is <strong>${rec.dob || '—'}</strong>
              and Religion is <strong>${rec.religion || '—'}</strong>.
              This certificate is issued for the purpose of <strong>${rec.reason || '—'}</strong>.
            </div>
            <div class="sigs">
              <div class="sig-line">Clerk</div>
              <div class="sig-line">Principal</div>
            </div>
          </div>
          <script>setTimeout(() => { window.print(); }, 300);</script>
        </body>
      </html>
    `)
    win.document.close()
  }

  const [outwardRecords, setOutwardRecords] = useState<Array<{
    id: string
    outwardNo: string
    outwardDate: string
    recipientName: string
    recipientType: string
    address: string
    studentId: string
    subject: string
    documentType: string
    purpose: string
    sendingMode: string
    dispatchRef: string
    remarks: string
    attachmentName: string
  }>>(() => {
    try {
      const raw = localStorage.getItem('dss_outward_records_v1')
      return raw ? JSON.parse(raw) : []
    } catch {
      return []
    }
  })

  const saveOutwardRecords = (next: typeof outwardRecords) => {
    setOutwardRecords(next)
    try {
      localStorage.setItem('dss_outward_records_v1', JSON.stringify(next))
    } catch {
      // ignore
    }
  }

  const nextOutwardNo = () => `OUT/${new Date().getFullYear()}/${String(outwardRecords.length + 1).padStart(3, '0')}`

  const [outwardForm, setOutwardForm] = useState({
    outwardDate: new Date().toISOString().slice(0, 10),
    recipientName: '',
    recipientType: 'Parent',
    address: '',
    studentId: '',
    subject: '',
    documentType: 'Official Letter',
    purpose: '',
    sendingMode: 'Hand Delivery',
    dispatchRef: '',
    remarks: '',
    attachmentName: '',
  })

  const [bonafideForm, setBonafideForm] = useState({
    registerNo: '',
    searchName: '',
    motherName: '',
    religion: '',
    className: '',
    academicYear: '2026-27',
    dob: '',
    owNo: '',
    showOwNo: false,
    reason: 'To avail of travel benefits',
  })
  const [issuedLcs, setIssuedLcs] = useState<Array<{
    id: string
    registerNo: string
    studentNameEnglish: string
    className: string
    sinceWhen: string
    progress: string
    conduct: string
    reason: string
    remark: string
    owNo: string
    showOwNo: boolean
    dateOfLeaving: string
    certificatePrintDate: string
  }>>(() => {
    try {
      const raw = localStorage.getItem('dss_issued_lc_v1')
      return raw ? JSON.parse(raw) : []
    } catch {
      return []
    }
  })

  const saveIssuedLcs = (next: typeof issuedLcs) => {
    setIssuedLcs(next)
    try {
      localStorage.setItem('dss_issued_lc_v1', JSON.stringify(next))
    } catch {
      // ignore
    }
  }

  const printLcDocument = (rec: {
    registerNo: string
    studentNameEnglish: string
    className: string
    sinceWhen: string
    progress: string
    conduct: string
    reason: string
    remark: string
    owNo: string
    showOwNo: boolean
    dateOfLeaving: string
    certificatePrintDate: string
  }) => {
    const win = window.open('', '_blank', 'width=820,height=920')
    if (!win) return
    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>Leaving Certificate - ${rec.studentNameEnglish || 'Student'}</title>
          <style>
            body { font-family: Georgia, 'Times New Roman', serif; margin: 0; padding: 32px; color: #0f172a; background: #fff; }
            .cert { border: 3px double #0f4c81; padding: 28px 34px; max-width: 720px; margin: 0 auto; }
            .header { text-align: center; border-bottom: 2px solid #0f4c81; padding-bottom: 14px; margin-bottom: 20px; }
            .school { font-size: 24px; font-weight: 700; color: #0f4c81; letter-spacing: 0.04em; text-transform: uppercase; }
            .sub { font-size: 13px; color: #475569; margin-top: 4px; }
            .title { display: inline-block; margin-top: 12px; padding: 6px 22px; background: #0f4c81; color: #fff; font-size: 16px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; border-radius: 4px; }
            .meta { display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 18px; font-family: system-ui, sans-serif; }
            table { width: 100%; border-collapse: collapse; font-family: system-ui, sans-serif; font-size: 14px; }
            td { padding: 9px 12px; border: 1px solid #cbd5e1; }
            td.lbl { width: 42%; font-weight: 600; background: #f8fafc; color: #334155; }
            .note { margin-top: 18px; font-size: 13px; color: #475569; font-style: italic; }
            .sigs { display: flex; justify-content: space-between; margin-top: 56px; font-family: system-ui, sans-serif; font-size: 13px; font-weight: 600; }
            .sig-line { border-top: 1px solid #334155; padding-top: 6px; width: 170px; text-align: center; }
            @media print { body { padding: 12px; } }
          </style>
        </head>
        <body>
          <div class="cert">
            <div class="header">
              <div class="school">Northstar School</div>
              <div class="sub">Central Student Records &amp; Academic Administration</div>
              <div class="title">Leaving Certificate</div>
            </div>
            <div class="meta">
              <div><strong>Register No:</strong> ${rec.registerNo || '—'}</div>
              ${rec.showOwNo && rec.owNo ? `<div><strong>O.W. No:</strong> ${rec.owNo}</div>` : ''}
              <div><strong>Date:</strong> ${rec.certificatePrintDate || '—'}</div>
            </div>
            <table>
              <tr><td class="lbl">1. Name of the Student</td><td><strong>${rec.studentNameEnglish || '—'}</strong></td></tr>
              <tr><td class="lbl">2. Class &amp; Division</td><td>${rec.className || '—'}</td></tr>
              <tr><td class="lbl">3. Date of Admission (Since When)</td><td>${rec.sinceWhen || '—'}</td></tr>
              <tr><td class="lbl">4. Progress</td><td>${rec.progress || '—'}</td></tr>
              <tr><td class="lbl">5. Conduct</td><td>${rec.conduct || '—'}</td></tr>
              <tr><td class="lbl">6. Date of Leaving School</td><td>${rec.dateOfLeaving || '—'}</td></tr>
              <tr><td class="lbl">7. Reason for Leaving School</td><td>${rec.reason || '—'}</td></tr>
              <tr><td class="lbl">8. Remarks</td><td>${rec.remark || '—'}</td></tr>
            </table>
            <div class="note">Certified that the above information is in accordance with the School General Register.</div>
            <div class="sigs">
              <div class="sig-line">Class Teacher</div>
              <div class="sig-line">Clerk</div>
              <div class="sig-line">Principal</div>
            </div>
          </div>
          <script>
            setTimeout(() => { window.print(); }, 300);
          </script>
        </body>
      </html>
    `)
    win.document.close()
  }
  const [showLcNameDropdown, setShowLcNameDropdown] = useState(false)
  const [lcForm, setLcForm] = useState({
    registerNo: '',
    searchName: '',
    studentNameEnglish: '',
    className: '',
    sinceWhen: '',
    progress: 'Excellent',
    conduct: 'Excellent',
    reason: 'Graduated',
    remark: 'Going Elsewhere',
    owNo: '',
    showOwNo: false,
    dateOfLeaving: new Date().toISOString().slice(0, 10),
    certificatePrintDate: new Date().toISOString().slice(0, 10),
  })
  const [students, setStudents] = useState<StudentRecord[]>(loadStudents)
  const [view, setView] = useState<'directory' | 'add' | 'profile'>('directory')
  const [form, setForm] = useState<Omit<StudentRecord, 'id' | 'applicationId' | 'createdAt'>>(EMPTY_FORM)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [successMsg, setSuccessMsg] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [classFilter, setClassFilter] = useState('All')
  const [selectedStudent, setSelectedStudent] = useState<StudentRecord | null>(null)
  const [openSections, setOpenSections] = useState<Record<SectionKey, boolean>>({
    personal: true,
    address: false,
    previous: false,
    other: false,
    parents: false,
    bank: false,
  })

  useEffect(() => {
    const syncFromCloud = async () => {
      try {
        const stuSnap = await getDoc(doc(db, 'dss_data', 'students'))
        if (stuSnap.exists() && Array.isArray(stuSnap.data()?.list)) {
          const cloudList = assignRollNumbers(stuSnap.data().list)
          setStudents(cloudList)
          localStorage.setItem(STORAGE_KEY, JSON.stringify(cloudList))
        }
      } catch {
        // fallback to localStorage if offline or rules not ready
      }
    }
    syncFromCloud()
  }, [])

  const saveToStorage = (next: StudentRecord[]) => {
    const withRolls = assignRollNumbers(next)
    setStudents(withRolls)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(withRolls))
    } catch {
      // ignore storage quota errors
    }
    setDoc(doc(db, 'dss_data', 'students'), { list: withRolls }).catch(() => {})
  }

  const updateField = <K extends keyof Omit<StudentRecord, 'id' | 'applicationId' | 'createdAt'>>(
    key: K,
    value: Omit<StudentRecord, 'id' | 'applicationId' | 'createdAt'>[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[key]
        return next
      })
    }
  }

  const handlePhotoChange = (file: File | undefined) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateField('photoUrl', reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  const toggleSection = (key: SectionKey) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const setAllSections = (open: boolean) => {
    setOpenSections({
      personal: open,
      address: open,
      previous: open,
      other: open,
      parents: open,
      bank: open,
    })
  }

  const validate = () => {
    const nextErrors: Record<string, string> = {}
    if (!form.registerNo.trim()) nextErrors.registerNo = 'Register NO is required'
    if (!form.currentClass) nextErrors.currentClass = 'Current Class is required'
    if (!form.firstName.trim()) nextErrors.firstName = 'First name is required'
    if (!form.lastName.trim()) nextErrors.lastName = 'Last name is required'
    if (!form.dob) nextErrors.dob = 'Date of birth is required'
    if (!form.gender) nextErrors.gender = 'Gender is required'
    if (!form.fatherName.trim() && !form.motherName.trim() && !form.guardianName.trim()) {
      nextErrors.fatherName = 'At least one parent or guardian name is required'
    }
    if (!form.fatherPhone.trim() && !form.motherPhone.trim() && !form.phone.trim()) {
      nextErrors.fatherPhone = 'At least one contact phone number is required'
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      setOpenSections((prev) => ({
        ...prev,
        personal: true,
        parents: Boolean(nextErrors.fatherName || nextErrors.fatherPhone) || prev.parents,
      }))
    }
    return Object.keys(nextErrors).length === 0
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!validate()) return

    const year = new Date().getFullYear()
    const nextNum = String(students.length + 1).padStart(4, '0')
    const applicationId = `APP-${year}-${nextNum}`

    const newStudent: StudentRecord = {
      ...form,
      permanentAddress: form.sameAsCurrent
        ? [form.currentAddress, form.city, form.state, form.pinCode].filter(Boolean).join(', ')
        : form.permanentAddress,
      id: `stu-${Date.now()}`,
      applicationId,
      createdAt: new Date().toISOString(),
    }

    saveToStorage([newStudent, ...students])
    setForm(EMPTY_FORM)
    setSuccessMsg(
      `Student "${newStudent.firstName} ${newStudent.lastName}" registered! Application ID: ${applicationId}`
    )
    setView('directory')
  }

  const handleDelete = (id: string) => {
    const next = students.filter((s) => s.id !== id)
    saveToStorage(next)
    if (selectedStudent?.id === id) {
      setSelectedStudent(null)
      setView('directory')
    }
  }

  const filteredStudents = students.filter((s) => {
    const fullName = `${s.firstName} ${s.middleName} ${s.lastName}`.toLowerCase()
    const matchesSearch =
      !searchQuery.trim() ||
      fullName.includes(searchQuery.toLowerCase()) ||
      s.registerNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.saralId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.fatherPhone.includes(searchQuery) ||
      s.phone.includes(searchQuery)
    const matchesClass = classFilter === 'All' || s.currentClass === classFilter
    return matchesSearch && matchesClass
  })

  return (
    <div className="module-workspace-page">
      <div className="breadcrumbs">
        <button
          type="button"
          onClick={() => {
            if (selectedReport === 'outward' && outwardView === 'register') {
              setOutwardView('form')
              return
            }
            if (selectedReport === 'lc' && lcView === 'saved') {
              setLcView('form')
              return
            }
            if (selectedReport === 'bonafide' && bonafideView === 'saved') {
              setBonafideView('form')
              return
            }
            if (selectedReport === 'nirgam' && nirgamView === 'saved') {
              setNirgamView('form')
              return
            }
            if (selectedReport) {
              setSelectedReport(null)
              return
            }
            if (selectedForm === 'shifaras' && shifarasView === 'saved') {
              setShifarasView('form')
              return
            }
            if (selectedForm) {
              setSelectedForm(null)
              return
            }
            navigate(-1)
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            background: 'none',
            border: 'none',
            padding: 0,
            color: 'inherit',
            font: 'inherit',
            cursor: 'pointer',
          }}
        >
          <ArrowLeft size={15} /> Back
        </button>
      </div>

      <div className="workspace-heading">
        <div className="workspace-icon tone-blue">
          <Users size={24} />
        </div>
        <div className="workspace-title">
          <div className="eyebrow">STUDENTS WORKSPACE</div>
          <h1>
            {activeSubTab === 'forms'
              ? selectedForm === 'admission'
                ? 'Admission Form'
                : selectedForm === 'shifaras'
                ? 'Shifaras Form'
                : 'Forms'
              : activeSubTab === 'reports'
              ? selectedReport === 'lc'
                ? 'Leaving Certificate'
                : selectedReport === 'outward'
                ? 'Outward Report'
                : selectedReport === 'bonafide'
                ? 'Bonafide Certificate'
                : selectedReport === 'nirgam'
                ? 'Nirgam Report'
                : selectedReport === 'caste'
                ? 'Caste Report'
                : selectedReport === 'minority'
                ? 'Minority Report'
                : 'Reports'
              : activeSubTab === 'import-export'
              ? 'Import/Export'
              : activeSubTab === 'promote'
              ? 'Promote Students'
              : 'Student'}
            <span className="title-period">.</span>
          </h1>
          <p className="page-intro">
            A central workspace for admissions, student profiles, and records.
          </p>
        </div>

        <div className="student-header-actions">
          {activeSubTab === 'register' && (view === 'directory' ? (
            <button
              type="button"
              className="btn-primary-student"
              onClick={() => {
                setSuccessMsg('')
                setView('add')
              }}
            >
              <UserPlus size={16} /> Add New Student
            </button>
          ) : selectedReport === 'bonafide' ? (
          bonafideView === 'saved' ? (() => {
            const filteredBonafides = issuedBonafides.filter((rec) => {
              const cls = rec.className || ''
              const matchClass = bonafideClassFilter === 'All' || cls.startsWith(bonafideClassFilter)
              const matchDiv = bonafideDivFilter === 'All' || cls.includes(`- ${bonafideDivFilter}`) || cls.endsWith(bonafideDivFilter)
              return matchClass && matchDiv
            })
            return (
              <div className="student-directory-card" style={{ padding: '1.25rem 1.5rem', maxWidth: '920px', margin: '0 auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#0f172a' }}>
                    Issued Bonafide Certificates ({filteredBonafides.length})
                  </h3>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <select
                      value={bonafideClassFilter}
                      onChange={(e) => setBonafideClassFilter(e.target.value)}
                      style={{ padding: '0.35rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.84rem', background: '#fff' }}
                    >
                      <option value="All">All Classes</option>
                      {CLASS_OPTIONS.map((cls) => (
                        <option key={cls} value={cls}>Class {cls}</option>
                      ))}
                    </select>
                    <select
                      value={bonafideDivFilter}
                      onChange={(e) => setBonafideDivFilter(e.target.value)}
                      style={{ padding: '0.35rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.84rem', background: '#fff' }}
                    >
                      <option value="All">All Divisions</option>
                      {['A', 'B', 'C', 'D'].map((d) => (
                        <option key={d} value={d}>Div {d}</option>
                      ))}
                    </select>
                    <button type="button" className="btn-secondary-student" onClick={() => setBonafideView('form')}>
                      <Plus size={15} /> New Bonafide
                    </button>
                  </div>
                </div>
                <div className="student-table-wrap">
                  <table className="student-table">
                    <thead>
                      <tr>
                        <th>Register No</th>
                        <th>Student Name</th>
                        <th>Class</th>
                        <th>Issued Date</th>
                        <th>Reason</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredBonafides.length === 0 ? (
                        <tr>
                          <td colSpan={6} style={{ textAlign: 'center', color: '#64748b', padding: '1rem' }}>
                            No Bonafide Certificates found for selected Class / Division.
                          </td>
                        </tr>
                      ) : filteredBonafides.map((rec) => (
                        <tr key={rec.id}>
                          <td className="mono-cell">{rec.registerNo || '—'}</td>
                          <td><strong>{rec.searchName || '—'}</strong></td>
                          <td>{rec.className || '—'}</td>
                          <td className="mono-cell">{rec.issuedDate || '—'}</td>
                          <td>{rec.reason || '—'}</td>
                          <td>
                            <div className="table-actions">
                              <button type="button" className="icon-btn" title="Re-Print Bonafide" onClick={() => printBonafideDocument(rec)}>
                                <Printer size={15} />
                              </button>
                              <button type="button" className="icon-btn danger" title="Remove Record" onClick={() => saveIssuedBonafides(issuedBonafides.filter((x) => x.id !== rec.id))}>
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          })() : (
          <div style={{ display: 'grid', gap: '1.25rem', maxWidth: '920px', margin: '0 auto' }}>
          <div className="student-directory-card" style={{ padding: '1.25rem 1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '0.6rem', marginBottom: '0.75rem' }}>
              <button type="button" className="btn-secondary-student" onClick={() => setBonafideView('saved')}>
                Saved ({issuedBonafides.length})
              </button>
              <button
                type="button"
                className="btn-primary-student"
                onClick={() => {
                  const rec = {
                    id: `bon-${Date.now()}`,
                    ...bonafideForm,
                    issuedDate: new Date().toISOString().slice(0, 10),
                  }
                  if (rec.registerNo || rec.searchName) {
                    saveIssuedBonafides([rec, ...issuedBonafides])
                  }
                  printBonafideDocument(rec)
                }}
              >
                <Printer size={15} /> Print Bonafide
              </button>
            </div>

            <h2 style={{ textAlign: 'center', color: '#0f4c81', margin: '0 0 1rem', fontSize: '1.25rem' }}>
              Bonafide Certificate
            </h2>

            <div className="cert-form-grid">
              {[
                { label: 'Register No', key: 'registerNo' as const, placeholder: '' },
                { label: 'Name', key: 'searchName' as const, placeholder: 'Search by name...' },
                { label: "Mother's Name", key: 'motherName' as const, placeholder: '' },
                { label: 'Religion', key: 'religion' as const, placeholder: '' },
                { label: 'Class', key: 'className' as const, placeholder: '' },
                { label: 'Academic Year', key: 'academicYear' as const, placeholder: '' },
                { label: 'DOB', key: 'dob' as const, placeholder: '' },
                { label: 'O.W. No.', key: 'owNo' as const, placeholder: 'Temporary O.W.No change, no change to the database.' },
              ].map((field) => (
                <div key={field.key} className="cert-form-row">
                  <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>{field.label}</label>
                  <div style={{ position: 'relative', width: '100%' }}>
                    <input
                      type="text"
                      placeholder={field.placeholder}
                      value={bonafideForm[field.key]}
                      onFocus={() => {
                        if (field.key === 'searchName') setShowBonafideNameDropdown(true)
                      }}
                      onBlur={() => {
                        if (field.key === 'searchName') setTimeout(() => setShowBonafideNameDropdown(false), 150)
                      }}
                      onChange={(e) => {
                        const val = e.target.value
                        setBonafideForm((prev) => ({ ...prev, [field.key]: val }))
                        if (field.key === 'searchName') setShowBonafideNameDropdown(true)
                      }}
                      style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }}
                    />
                    {field.key === 'searchName' && showBonafideNameDropdown && (
                      <div
                        style={{
                          position: 'absolute',
                          top: '100%',
                          left: 0,
                          right: 0,
                          zIndex: 20,
                          background: '#ffffff',
                          border: '1px solid #cbd5e1',
                          borderRadius: '8px',
                          marginTop: '4px',
                          maxHeight: '200px',
                          overflowY: 'auto',
                          boxShadow: '0 8px 20px rgba(15, 23, 42, 0.12)',
                        }}
                      >
                        {students
                          .filter((s) =>
                            `${s.firstName} ${s.middleName} ${s.lastName} ${s.registerNo}`
                              .toLowerCase()
                              .includes(bonafideForm.searchName.trim().toLowerCase())
                          )
                          .map((s) => {
                            const fullName = `${s.firstName} ${s.middleName ? `${s.middleName} ` : ''}${s.lastName}`
                            return (
                              <button
                                key={s.id}
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault()
                                  setBonafideForm((prev) => ({
                                    ...prev,
                                    registerNo: s.registerNo,
                                    searchName: fullName,
                                    motherName: s.motherName || '',
                                    religion: s.religion || '',
                                    className: `${s.currentClass}${s.division ? ` - ${s.division}` : ''}`,
                                    academicYear: s.educationalYear || '2026-27',
                                    dob: s.dob || '',
                                  }))
                                  setShowBonafideNameDropdown(false)
                                }}
                                style={{
                                  display: 'block',
                                  width: '100%',
                                  textAlign: 'left',
                                  padding: '0.55rem 0.75rem',
                                  border: 'none',
                                  borderBottom: '1px solid #f1f5f9',
                                  background: '#ffffff',
                                  cursor: 'pointer',
                                  fontSize: '0.86rem',
                                  color: '#0f172a',
                                }}
                              >
                                <strong>{fullName}</strong>{' '}
                                <span style={{ color: '#64748b' }}>
                                  ({s.registerNo} · {s.currentClass}{s.division ? `-${s.division}` : ''})
                                </span>
                              </button>
                            )
                          })}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Reason</label>
                <select
                  value={bonafideForm.reason}
                  onChange={(e) => setBonafideForm((prev) => ({ ...prev, reason: e.target.value }))}
                  style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', background: '#ffffff', width: '100%' }}
                >
                  {['To avail of travel benefits', 'Scholarship', 'Bank Account', 'Passport / ID', 'Other'].map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.86rem', color: '#334155', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={bonafideForm.showOwNo}
                  onChange={(e) => setBonafideForm((prev) => ({ ...prev, showOwNo: e.target.checked }))}
                />
                Show O.W. No. on Certificate
              </label>
            </div>
          </div>
          </div>
          )
        ) : selectedReport === 'nirgam' ? (
          nirgamView === 'saved' ? (() => {
            const filteredNirgams = issuedNirgams.filter((rec) => {
              const cls = rec.className || ''
              const matchClass = nirgamClassFilter === 'All' || cls.startsWith(nirgamClassFilter)
              const matchDiv = nirgamDivFilter === 'All' || cls.includes(`- ${nirgamDivFilter}`) || cls.endsWith(nirgamDivFilter)
              return matchClass && matchDiv
            })
            return (
              <div className="student-directory-card" style={{ padding: '1.25rem 1.5rem', maxWidth: '920px', margin: '0 auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#0f172a' }}>
                    Issued Nirgam Reports ({filteredNirgams.length})
                  </h3>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <select value={nirgamClassFilter} onChange={(e) => setNirgamClassFilter(e.target.value)} style={{ padding: '0.35rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.84rem', background: '#fff' }}>
                      <option value="All">All Classes</option>
                      {CLASS_OPTIONS.map((cls) => <option key={cls} value={cls}>Class {cls}</option>)}
                    </select>
                    <select value={nirgamDivFilter} onChange={(e) => setNirgamDivFilter(e.target.value)} style={{ padding: '0.35rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.84rem', background: '#fff' }}>
                      <option value="All">All Divisions</option>
                      {['A', 'B', 'C', 'D'].map((d) => <option key={d} value={d}>Div {d}</option>)}
                    </select>
                    <button type="button" className="btn-secondary-student" onClick={() => setNirgamView('form')}>
                      <Plus size={15} /> New Nirgam
                    </button>
                  </div>
                </div>
                <div className="student-table-wrap">
                  <table className="student-table">
                    <thead>
                      <tr>
                        <th>Register No</th>
                        <th>Student Name</th>
                        <th>Class</th>
                        <th>Nirgam Date</th>
                        <th>Reason</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredNirgams.length === 0 ? (
                        <tr><td colSpan={6} style={{ textAlign: 'center', color: '#64748b', padding: '1rem' }}>No Nirgam Reports found.</td></tr>
                      ) : filteredNirgams.map((rec) => (
                        <tr key={rec.id}>
                          <td className="mono-cell">{rec.registerNo || '—'}</td>
                          <td><strong>{rec.searchName || '—'}</strong></td>
                          <td>{rec.className || '—'}</td>
                          <td className="mono-cell">{rec.nirgamDate || '—'}</td>
                          <td>{rec.reason || '—'}</td>
                          <td>
                            <div className="table-actions">
                              <button type="button" className="icon-btn" title="Re-Print" onClick={() => printNirgamDocument(rec)}><Printer size={15} /></button>
                              <button type="button" className="icon-btn danger" title="Remove" onClick={() => saveIssuedNirgams(issuedNirgams.filter((x) => x.id !== rec.id))}><Trash2 size={15} /></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          })() : (
          <div className="student-directory-card" style={{ padding: '1.25rem 1.5rem', maxWidth: '920px', margin: '0 auto' }}>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.75rem' }}>
              <button type="button" className="btn-secondary-student" onClick={() => setNirgamView('saved')}>
                Saved ({issuedNirgams.length})
              </button>
            </div>
            <h2 style={{ textAlign: 'center', color: '#0f4c81', margin: '0 0 1rem', fontSize: '1.25rem' }}>
              Nirgam Report
            </h2>

            <div className="cert-form-grid">
              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Register No</label>
                <input type="text" value={nirgamForm.registerNo} onChange={(e) => setNirgamForm((p) => ({ ...p, registerNo: e.target.value }))} style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }} />
              </div>

              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Name</label>
                <div style={{ position: 'relative', width: '100%' }}>
                  <input
                    type="text"
                    placeholder="Search by name..."
                    value={nirgamForm.searchName}
                    onFocus={() => setShowNirgamNameDropdown(true)}
                    onBlur={() => setTimeout(() => setShowNirgamNameDropdown(false), 150)}
                    onChange={(e) => {
                      setNirgamForm((p) => ({ ...p, searchName: e.target.value }))
                      setShowNirgamNameDropdown(true)
                    }}
                    style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }}
                  />
                  {showNirgamNameDropdown && (
                    <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 20, background: '#fff', border: '1px solid #cbd5e1', borderRadius: '8px', marginTop: '4px', maxHeight: '200px', overflowY: 'auto', boxShadow: '0 8px 20px rgba(15, 23, 42, 0.12)' }}>
                      {students
                        .filter((s) => `${s.firstName} ${s.middleName} ${s.lastName} ${s.registerNo}`.toLowerCase().includes(nirgamForm.searchName.trim().toLowerCase()))
                        .map((s) => {
                          const fullName = `${s.firstName} ${s.middleName ? `${s.middleName} ` : ''}${s.lastName}`
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault()
                                setNirgamForm((p) => ({
                                  ...p,
                                  registerNo: s.registerNo,
                                  searchName: fullName,
                                  className: `${s.currentClass}${s.division ? ` - ${s.division}` : ''}`,
                                }))
                                setShowNirgamNameDropdown(false)
                              }}
                              style={{ display: 'block', width: '100%', textAlign: 'left', padding: '0.55rem 0.75rem', border: 'none', borderBottom: '1px solid #f1f5f9', background: '#fff', cursor: 'pointer', fontSize: '0.86rem', color: '#0f172a' }}
                            >
                              <strong>{fullName}</strong> <span style={{ color: '#64748b' }}>({s.registerNo} · {s.currentClass}{s.division ? `-${s.division}` : ''})</span>
                            </button>
                          )
                        })}
                    </div>
                  )}
                </div>
              </div>

              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Class</label>
                <input type="text" value={nirgamForm.className} onChange={(e) => setNirgamForm((p) => ({ ...p, className: e.target.value }))} style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }} />
              </div>

              {[
                { label: 'Conduct', key: 'conduct' as const, options: ['Excellent', 'Very Good', 'Good', 'Satisfactory'] },
                { label: 'Reason', key: 'reason' as const, options: ['Graduated', "Parent's Request", 'Transfer', 'Higher Studies', 'Other'] },
                { label: 'Remark', key: 'remark' as const, options: ['Going Elsewhere', 'Passed & Promoted', 'Completed Course', 'Other'] },
              ].map((sel) => (
                <div key={sel.key} className="cert-form-row">
                  <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>{sel.label}</label>
                  <select value={nirgamForm[sel.key]} onChange={(e) => setNirgamForm((p) => ({ ...p, [sel.key]: e.target.value }))} style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', background: '#fff', width: '100%' }}>
                    {sel.options.map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
              ))}

              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Nirgam Date</label>
                <input type="date" value={nirgamForm.nirgamDate} onChange={(e) => setNirgamForm((p) => ({ ...p, nirgamDate: e.target.value }))} style={{ padding: '0.45rem 0.65rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }} />
              </div>

              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Certificate Print Date</label>
                <input type="date" value={nirgamForm.certificatePrintDate} onChange={(e) => setNirgamForm((p) => ({ ...p, certificatePrintDate: e.target.value }))} style={{ padding: '0.45rem 0.65rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }} />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '1.25rem' }}>
              <button
                type="button"
                className="btn-primary-student"
                onClick={() => {
                  const rec = { id: `nir-${Date.now()}`, ...nirgamForm }
                  if (rec.registerNo || rec.searchName) {
                    saveIssuedNirgams([rec, ...issuedNirgams])
                  }
                  printNirgamDocument(rec)
                }}
              >
                <Printer size={15} /> Print
              </button>
            </div>
          </div>
          )
        ) : selectedReport === 'minority' ? (() => {
          const filteredMinority = students.filter((s) => {
            const rel = (s.religion || '').trim().toLowerCase()
            const isMinority = rel !== '' && rel !== 'hindu'
            const matchGender = minorityGender === 'All' || s.gender === minorityGender
            const matchClass = !minorityClass || s.currentClass === minorityClass
            const matchDiv = !minorityDiv || s.division === minorityDiv
            return isMinority && matchGender && matchClass && matchDiv
          })
          return (
            <div className="student-directory-card student-admission-print-area" style={{ padding: '1.25rem 1.5rem' }}>
              <h2 style={{ textAlign: 'center', color: '#0f4c81', margin: '0 0 1rem', fontSize: '1.25rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.65rem' }}>
                Minority Report
              </h2>
              <div className="file-header-actions" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.85rem' }}>
                <button type="button" className="btn-primary-student" onClick={() => { setMinorityGender('All'); setMinorityClass(''); setMinorityDiv('') }}>
                  Clear
                </button>
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155' }}>
                    Select Gender{' '}
                    <select value={minorityGender} onChange={(e) => setMinorityGender(e.target.value)} style={{ marginLeft: '0.35rem', padding: '0.4rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#fff' }}>
                      <option value="All">All</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                  </label>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155' }}>
                    Select Class{' '}
                    <select value={minorityClass} onChange={(e) => setMinorityClass(e.target.value)} style={{ marginLeft: '0.35rem', padding: '0.4rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#fff' }}>
                      <option value="">Select</option>
                      {CLASS_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </label>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155' }}>
                    Select Division{' '}
                    <select value={minorityDiv} onChange={(e) => setMinorityDiv(e.target.value)} style={{ marginLeft: '0.35rem', padding: '0.4rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#fff' }}>
                      <option value="">Select</option>
                      {['A', 'B', 'C', 'D'].map((d) => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </label>
                </div>
                <button type="button" className="btn-primary-student" onClick={() => window.print()}>
                  <Printer size={15} /> Print
                </button>
              </div>
              <div className="student-table-wrap">
                <table className="student-table">
                  <thead>
                    <tr>
                      <th>Register No</th>
                      <th>Student Name</th>
                      <th>Class &amp; Div</th>
                      <th>Gender</th>
                      <th>Religion</th>
                      <th>Category / Caste</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMinority.length === 0 ? (
                      <tr><td colSpan={6} style={{ textAlign: 'center', color: '#64748b', padding: '1.25rem' }}>No minority student records found.</td></tr>
                    ) : filteredMinority.map((s) => (
                      <tr key={s.id}>
                        <td className="mono-cell">{s.registerNo}</td>
                        <td><strong>{s.firstName} {s.middleName ? `${s.middleName} ` : ''}{s.lastName}</strong></td>
                        <td>{s.currentClass}{s.division ? ` - ${s.division}` : ''}</td>
                        <td>{s.gender || '—'}</td>
                        <td>{s.religion || '—'}</td>
                        <td>{s.category || s.caste || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )
        })() : selectedReport === 'caste' ? (() => {
          const isMr = localStorage.getItem('language') === 'mr'
          const divFiltered = students.filter((s) => casteDivFilter === 'All' || s.division === casteDivFilter)
          const defaultCastes = ['General', 'OBC', 'SC', 'ST', 'VJNT', 'SBC']
          const extraCastes = Array.from(new Set(divFiltered.map((s) => (s.category || s.caste || '').trim()).filter(Boolean)))
          const allCastes = Array.from(new Set([...defaultCastes, ...extraCastes]))
          const casteRows = casteCatFilter === 'All' ? allCastes : allCastes.filter((c) => c.toLowerCase() === casteCatFilter.toLowerCase())

          const countCell = (caste: string, cls: string, gender: 'Male' | 'Female') =>
            divFiltered.filter((s) => {
              const sCaste = (s.category || s.caste || 'General').trim()
              return sCaste.toLowerCase() === caste.toLowerCase() && s.currentClass === cls && s.gender === gender
            }).length

          return (
            <div className="student-directory-card student-admission-print-area" style={{ padding: '1.25rem 1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
                <h2 style={{ margin: 0, color: '#0f4c81', fontSize: '1.25rem' }}>
                  {isMr ? 'जातनिहाय विद्यार्थी अहवाल (Caste Wise Report)' : 'Caste Wise Report'}
                </h2>
                <div className="file-header-actions" style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <select
                    value={casteCatFilter}
                    onChange={(e) => setCasteCatFilter(e.target.value)}
                    style={{ padding: '0.45rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.88rem', background: '#fff' }}
                  >
                    <option value="All">{isMr ? 'सर्व जाती (All Castes)' : 'All Castes'}</option>
                    {allCastes.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <select
                    value={casteDivFilter}
                    onChange={(e) => setCasteDivFilter(e.target.value)}
                    style={{ padding: '0.45rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.88rem', background: '#fff' }}
                  >
                    <option value="">{isMr ? 'तुकडी निवडा (Select Division)' : 'Select Division'}</option>
                    <option value="All">{isMr ? 'सर्व तुकड्या (All Divisions)' : 'All Divisions'}</option>
                    {['A', 'B', 'C', 'D'].map((d) => (
                      <option key={d} value={d}>{isMr ? `तुकडी ${d}` : `Division ${d}`}</option>
                    ))}
                  </select>
                  <button type="button" className="btn-primary-student" onClick={() => window.print()}>
                    <Printer size={15} /> {isMr ? 'प्रिंट' : 'Print'}
                  </button>
                </div>
              </div>

              <div className="student-table-wrap" style={{ overflowX: 'auto' }}>
                <table className="student-table" style={{ fontSize: '0.8rem', textAlign: 'center', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: '#bfdbfe', color: '#0f172a' }}>
                      <th rowSpan={2} style={{ textAlign: 'center', verticalAlign: 'middle', border: '1px solid #64748b', background: '#bfdbfe' }}>{isMr ? 'जात / प्रवर्ग' : 'Caste'}</th>
                      {CLASS_OPTIONS.map((cls) => (
                        <th key={cls} colSpan={2} style={{ textAlign: 'center', border: '1px solid #64748b', background: '#bfdbfe' }}>{cls}</th>
                      ))}
                      <th colSpan={2} style={{ textAlign: 'center', border: '1px solid #64748b', background: '#bfdbfe' }}>{isMr ? 'एकूण' : 'Total'}</th>
                      <th rowSpan={2} style={{ textAlign: 'center', verticalAlign: 'middle', border: '1px solid #64748b', background: '#bfdbfe' }}>{isMr ? 'बेरीज' : 'Sum'}</th>
                    </tr>
                    <tr style={{ background: '#bfdbfe', color: '#0f172a' }}>
                      {CLASS_OPTIONS.map((cls) => (
                        <>
                          <th key={`${cls}-b`} style={{ border: '1px solid #64748b', padding: '0.35rem 0.4rem', background: '#bfdbfe' }}>{isMr ? 'मुले' : 'Boy'}</th>
                          <th key={`${cls}-g`} style={{ border: '1px solid #64748b', padding: '0.35rem 0.4rem', background: '#bfdbfe' }}>{isMr ? 'मुली' : 'Girl'}</th>
                        </>
                      ))}
                      <th style={{ border: '1px solid #64748b', padding: '0.35rem 0.4rem', background: '#bfdbfe' }}>{isMr ? 'मुले' : 'Boy'}</th>
                      <th style={{ border: '1px solid #64748b', padding: '0.35rem 0.4rem', background: '#bfdbfe' }}>{isMr ? 'मुली' : 'Girl'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {casteRows.map((caste) => {
                      const rowBoys = CLASS_OPTIONS.reduce((sum, cls) => sum + countCell(caste, cls, 'Male'), 0)
                      const rowGirls = CLASS_OPTIONS.reduce((sum, cls) => sum + countCell(caste, cls, 'Female'), 0)
                      return (
                        <tr key={caste}>
                          <td style={{ textAlign: 'left', fontWeight: 600 }}>{caste}</td>
                          {CLASS_OPTIONS.map((cls) => (
                            <>
                              <td key={`${caste}-${cls}-b`} style={{ borderLeft: '1px solid #f1f5f9' }}>{countCell(caste, cls, 'Male')}</td>
                              <td key={`${caste}-${cls}-g`}>{countCell(caste, cls, 'Female')}</td>
                            </>
                          ))}
                          <td style={{ borderLeft: '2px solid #cbd5e1', fontWeight: 600 }}>{rowBoys}</td>
                          <td style={{ fontWeight: 600 }}>{rowGirls}</td>
                          <td style={{ fontWeight: 700, color: '#0f4c81' }}>{rowBoys + rowGirls}</td>
                        </tr>
                      )
                    })}
                    <tr style={{ background: '#f8fafc', fontWeight: 700 }}>
                      <td style={{ textAlign: 'left' }}>{isMr ? 'एकूण' : 'Total'}</td>
                      {CLASS_OPTIONS.map((cls) => {
                        const b = casteRows.reduce((s, c) => s + countCell(c, cls, 'Male'), 0)
                        const g = casteRows.reduce((s, c) => s + countCell(c, cls, 'Female'), 0)
                        return (
                          <>
                            <td key={`tot-${cls}-b`} style={{ borderLeft: '1px solid #e2e8f0' }}>{b}</td>
                            <td key={`tot-${cls}-g`}>{g}</td>
                          </>
                        )
                      })}
                      {(() => {
                        const allB = casteRows.reduce((s, c) => s + CLASS_OPTIONS.reduce((cs, cls) => cs + countCell(c, cls, 'Male'), 0), 0)
                        const allG = casteRows.reduce((s, c) => s + CLASS_OPTIONS.reduce((cs, cls) => cs + countCell(c, cls, 'Female'), 0), 0)
                        return (
                          <>
                            <td style={{ borderLeft: '2px solid #cbd5e1' }}>{allB}</td>
                            <td>{allG}</td>
                            <td style={{ color: '#0f4c81' }}>{allB + allG}</td>
                          </>
                        )
                      })()}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )
        })() : (
            <button
              type="button"
              className="btn-secondary-student"
              onClick={() => setView('directory')}
            >
              <ArrowLeft size={16} /> Back to Directory
            </button>
          ))}
        </div>
      </div>

      {activeSubTab === 'promote' ? (
        <div className="student-directory-card" style={{ padding: '1.5rem' }}>
          {successMsg && (
            <div className="student-success-banner" style={{ marginBottom: '1rem' }}>
              <CheckCircle2 size={18} />
              <span>{successMsg}</span>
              <button type="button" onClick={() => setSuccessMsg('')} aria-label="Dismiss">
                <X size={15} />
              </button>
            </div>
          )}
          <h2 style={{ textAlign: 'center', margin: '0 0 1.25rem', color: '#0f4c81', fontSize: '1.3rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.75rem' }}>
            Promote Students
          </h2>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: '280px', maxWidth: '380px' }}>
              <div style={{ fontWeight: 600, color: '#0f4c81', marginBottom: '0.5rem', fontSize: '0.95rem' }}>Current Class Details</div>
              <table style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid #475569' }}>
                <tbody>
                  <tr>
                    <td style={{ background: '#bfdbfe', fontWeight: 700, padding: '0.65rem 0.85rem', border: '1px solid #475569', width: '42%', textAlign: 'center', fontSize: '0.86rem' }}>Academic Year</td>
                    <td style={{ padding: '0.45rem 0.6rem', border: '1px solid #475569', background: '#f8fafc' }}>
                      <select value={promoteFromYear} onChange={(e) => setPromoteFromYear(e.target.value)} style={{ width: '100%', padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#fff' }}>
                        <option value="">Select Year</option>
                        {['2025-26', '2026-27', '2027-28'].map((y) => <option key={y} value={y}>{y}</option>)}
                      </select>
                    </td>
                  </tr>
                  <tr>
                    <td style={{ background: '#bfdbfe', fontWeight: 700, padding: '0.65rem 0.85rem', border: '1px solid #475569', textAlign: 'center', fontSize: '0.86rem' }}>Class</td>
                    <td style={{ padding: '0.45rem 0.6rem', border: '1px solid #475569', background: '#f8fafc' }}>
                      <select value={promoteFromClass} onChange={(e) => setPromoteFromClass(e.target.value)} style={{ width: '100%', padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#fff' }}>
                        <option value="">Select Class</option>
                        {CLASS_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </td>
                  </tr>
                  <tr>
                    <td style={{ background: '#bfdbfe', fontWeight: 700, padding: '0.65rem 0.85rem', border: '1px solid #475569', textAlign: 'center', fontSize: '0.86rem' }}>Division</td>
                    <td style={{ padding: '0.45rem 0.6rem', border: '1px solid #475569', background: '#f8fafc' }}>
                      <select value={promoteFromDiv} onChange={(e) => setPromoteFromDiv(e.target.value)} style={{ width: '100%', padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#fff' }}>
                        <option value="All">All Divisions</option>
                        {['A', 'B', 'C', 'D'].map((d) => <option key={d} value={d}>{d}</option>)}
                      </select>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div style={{ fontSize: '2rem', fontWeight: 700, color: '#15803d', lineHeight: 1 }}>→</div>

            <div style={{ flex: 1, minWidth: '280px', maxWidth: '380px' }}>
              <div style={{ fontWeight: 600, color: '#0f4c81', marginBottom: '0.5rem', fontSize: '0.95rem' }}>Promote to the next class</div>
              <table style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid #475569' }}>
                <tbody>
                  <tr>
                    <td style={{ background: '#bfdbfe', fontWeight: 700, padding: '0.65rem 0.85rem', border: '1px solid #475569', width: '42%', textAlign: 'center', fontSize: '0.86rem' }}>Target Year</td>
                    <td style={{ padding: '0.45rem 0.6rem', border: '1px solid #475569', background: '#f8fafc' }}>
                      <select value={promoteToYear} onChange={(e) => setPromoteToYear(e.target.value)} style={{ width: '100%', padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#fff' }}>
                        <option value="">Select Year</option>
                        {['2026-27', '2027-28', '2028-29'].map((y) => <option key={y} value={y}>{y}</option>)}
                      </select>
                    </td>
                  </tr>
                  <tr>
                    <td style={{ background: '#bfdbfe', fontWeight: 700, padding: '0.65rem 0.85rem', border: '1px solid #475569', textAlign: 'center', fontSize: '0.86rem' }}>Target Class</td>
                    <td style={{ padding: '0.45rem 0.6rem', border: '1px solid #475569', background: '#f8fafc' }}>
                      <select value={promoteToClass} onChange={(e) => setPromoteToClass(e.target.value)} style={{ width: '100%', padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#fff' }}>
                        <option value="">Select Class</option>
                        {CLASS_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </td>
                  </tr>
                  <tr>
                    <td style={{ background: '#bfdbfe', fontWeight: 700, padding: '0.65rem 0.85rem', border: '1px solid #475569', textAlign: 'center', fontSize: '0.86rem' }}>Target Division</td>
                    <td style={{ padding: '0.45rem 0.6rem', border: '1px solid #475569', background: '#f8fafc' }}>
                      <select value={promoteToDiv} onChange={(e) => setPromoteToDiv(e.target.value)} style={{ width: '100%', padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#fff' }}>
                        <option value="Keep">Keep Current</option>
                        {['A', 'B', 'C', 'D'].map((d) => <option key={d} value={d}>{d}</option>)}
                      </select>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', marginTop: '1.5rem' }}>
            <button
              type="button"
              className="btn-primary-student"
              disabled={!promoteFromClass || !promoteToClass || promoteFromClass === promoteToClass}
              onClick={() => {
                const targets = students.filter(
                  (s) => s.currentClass === promoteFromClass && (promoteFromDiv === 'All' || s.division === promoteFromDiv)
                )
                if (targets.length === 0) {
                  setSuccessMsg(`No students found in ${promoteFromClass}${promoteFromDiv === 'All' ? '' : ` - ${promoteFromDiv}`}.`)
                  return
                }
                saveToStorage(
                  students.map((s) =>
                    s.currentClass === promoteFromClass && (promoteFromDiv === 'All' || s.division === promoteFromDiv)
                      ? {
                          ...s,
                          currentClass: promoteToClass,
                          educationalYear: promoteToYear || s.educationalYear,
                          division: promoteToDiv === 'Keep' ? s.division : promoteToDiv,
                        }
                      : s
                  )
                )
                setSuccessMsg(`Promoted ${targets.length} student(s) from ${promoteFromClass} to ${promoteToClass}!`)
              }}
            >
              Promote Students
            </button>
          </div>
        </div>
      ) : activeSubTab === 'import-export' ? (
        <div className="student-directory-card" style={{ padding: '1.5rem' }}>
          <h3 style={{ margin: '0 0 0.5rem', color: '#0f172a' }}>Import / Export Students</h3>
          <p style={{ margin: '0 0 1.25rem', color: '#64748b', fontSize: '0.9rem' }}>
            Export registered students to CSV or import student records.
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              type="button"
              className="btn-primary-student"
              onClick={() => {
                const headers = ['Register No', 'First Name', 'Middle Name', 'Last Name', 'Class', 'Division', 'Roll No', 'Gender', 'DOB', 'Phone']
                const asText = (v: string | undefined) => (v ? `="${String(v).replace(/"/g, '""')}"` : '""')
                const rows = students.map((s) => [asText(s.registerNo), s.firstName, s.middleName, s.lastName, s.currentClass, s.division, s.rollNo, s.gender, asText(s.dob), asText(s.phone)])
                const csv = [headers.map((h) => `"${h}"`), ...rows.map((r) => r.map((v, idx) => (idx === 0 || idx === 8 || idx === 9 ? String(v) : `"${String(v ?? '').replace(/"/g, '""')}"`)))].map((r) => r.join(',')).join('\n')
                const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
                const url = URL.createObjectURL(blob)
                const a = document.createElement('a')
                a.href = url
                a.download = 'students.csv'
                a.click()
                URL.revokeObjectURL(url)
              }}
            >
              Export Students (CSV)
            </button>

            <label className="btn-secondary-student" style={{ cursor: 'pointer' }}>
              <Upload size={15} /> Import Students (CSV)
              <input
                type="file"
                accept=".csv"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  const reader = new FileReader()
                  reader.onload = () => {
                    const text = String(reader.result || '')
                    const lines = text.split(/\r?\n/).filter((l) => l.trim())
                    if (lines.length < 2) return
                    const cleanCell = (val: string) =>
                      val.trim().replace(/^="?|"$/g, '').replace(/""/g, '"')
                    const imported: StudentRecord[] = lines.slice(1).map((line, idx) => {
                      const cols = line.split(',').map(cleanCell)
                      return {
                        ...EMPTY_FORM,
                        id: `stu-imp-${Date.now()}-${idx}`,
                        applicationId: '',
                        registerNo: cols[0] || `IMP-${Date.now()}-${idx + 1}`,
                        firstName: cols[1] || '',
                        middleName: cols[2] || '',
                        lastName: cols[3] || '',
                        currentClass: cols[4] || '',
                        admissionClass: cols[4] || '',
                        division: cols[5] || '',
                        gender: cols[6] || '',
                        dob: cols[7] || '',
                        phone: cols[8] || '',
                        fatherName: cols[9] || '',
                        category: cols[10] || 'General',
                        religion: cols[11] || '',
                        createdAt: new Date().toISOString(),
                      }
                    }).filter((s) => s.firstName || s.lastName)
                    if (imported.length > 0) {
                      saveToStorage([...students, ...imported])
                      setSuccessMsg(`Imported ${imported.length} student(s) successfully!`)
                    }
                  }
                  reader.readAsText(file)
                  e.target.value = ''
                }}
              />
            </label>
          </div>
        </div>
      ) : activeSubTab === 'reports' ? (
        selectedReport === 'lc' ? (
          lcView === 'saved' ? (() => {
            const filteredLcs = issuedLcs.filter((rec) => {
              const cls = rec.className || ''
              const matchClass = lcClassFilter === 'All' || cls.startsWith(lcClassFilter)
              const matchDiv = lcDivFilter === 'All' || cls.includes(`- ${lcDivFilter}`) || cls.endsWith(lcDivFilter)
              return matchClass && matchDiv
            })
            return (
              <div className="student-directory-card" style={{ padding: '1.25rem 1.5rem', maxWidth: '920px', margin: '0 auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#0f172a' }}>
                    Issued Leaving Certificates ({filteredLcs.length})
                  </h3>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <select
                      value={lcClassFilter}
                      onChange={(e) => setLcClassFilter(e.target.value)}
                      style={{ padding: '0.35rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.84rem', background: '#fff' }}
                    >
                      <option value="All">All Classes</option>
                      {CLASS_OPTIONS.map((cls) => (
                        <option key={cls} value={cls}>Class {cls}</option>
                      ))}
                    </select>
                    <select
                      value={lcDivFilter}
                      onChange={(e) => setLcDivFilter(e.target.value)}
                      style={{ padding: '0.35rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.84rem', background: '#fff' }}
                    >
                      <option value="All">All Divisions</option>
                      {['A', 'B', 'C', 'D'].map((d) => (
                        <option key={d} value={d}>Div {d}</option>
                      ))}
                    </select>
                    <button type="button" className="btn-secondary-student" onClick={() => setLcView('form')}>
                      <Plus size={15} /> New LC
                    </button>
                  </div>
                </div>
                <div className="student-table-wrap">
                  <table className="student-table">
                    <thead>
                      <tr>
                        <th>Register No</th>
                        <th>Student Name</th>
                        <th>Class</th>
                        <th>Leaving Date</th>
                        <th>Reason</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredLcs.length === 0 ? (
                        <tr>
                          <td colSpan={6} style={{ textAlign: 'center', color: '#64748b', padding: '1rem' }}>
                            No Leaving Certificates found for selected Class / Division.
                          </td>
                        </tr>
                      ) : filteredLcs.map((rec) => (
                        <tr key={rec.id}>
                          <td className="mono-cell">{rec.registerNo || '—'}</td>
                          <td><strong>{rec.studentNameEnglish || '—'}</strong></td>
                          <td>{rec.className || '—'}</td>
                          <td className="mono-cell">{rec.dateOfLeaving || '—'}</td>
                          <td>{rec.reason || '—'}</td>
                          <td>
                            <div className="table-actions">
                              <button type="button" className="icon-btn" title="Re-Print Certificate" onClick={() => printLcDocument(rec)}>
                                <Printer size={15} />
                              </button>
                              <button type="button" className="icon-btn danger" title="Remove Record" onClick={() => saveIssuedLcs(issuedLcs.filter((x) => x.id !== rec.id))}>
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          })() : (
          <div style={{ display: 'grid', gap: '1.25rem', maxWidth: '920px', margin: '0 auto' }}>
          <div className="student-directory-card student-admission-print-area" style={{ padding: '1.25rem 1.5rem' }}>
            <div className="file-header-actions" style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '0.6rem', marginBottom: '0.75rem' }}>
              <button type="button" className="btn-secondary-student" onClick={() => setLcView('saved')}>
                Saved ({issuedLcs.length})
              </button>
              <button
                type="button"
                className="btn-primary-student"
                onClick={() => {
                  const rec = {
                    id: `lc-${Date.now()}`,
                    registerNo: lcForm.registerNo,
                    studentNameEnglish: lcForm.studentNameEnglish || lcForm.searchName,
                    className: lcForm.className,
                    sinceWhen: lcForm.sinceWhen,
                    progress: lcForm.progress,
                    conduct: lcForm.conduct,
                    reason: lcForm.reason,
                    remark: lcForm.remark,
                    owNo: lcForm.owNo,
                    showOwNo: lcForm.showOwNo,
                    dateOfLeaving: lcForm.dateOfLeaving,
                    certificatePrintDate: lcForm.certificatePrintDate,
                  }
                  if (rec.registerNo || rec.studentNameEnglish) {
                    saveIssuedLcs([rec, ...issuedLcs])
                  }
                  printLcDocument(rec)
                }}
              >
                <Printer size={15} /> Print Certificate
              </button>
            </div>

            <h2 style={{ textAlign: 'center', color: '#0f4c81', margin: '0 0 1rem', fontSize: '1.25rem' }}>
              Leaving Certificate
            </h2>

            <div className="cert-form-grid">
              {[
                { label: 'Register No', key: 'registerNo' as const, type: 'text', placeholder: '' },
                { label: 'Name', key: 'searchName' as const, type: 'text', placeholder: 'Search by name...' },
                { label: 'Student Name (English)', key: 'studentNameEnglish' as const, type: 'text', placeholder: 'Enter English Name' },
                { label: 'Class', key: 'className' as const, type: 'text', placeholder: '' },
                { label: 'Since When', key: 'sinceWhen' as const, type: 'text', placeholder: '' },
              ].map((field) => (
                <div key={field.key} className="cert-form-row">
                  <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>{field.label}</label>
                  <div style={{ position: 'relative', width: '100%' }}>
                    <input
                      type={field.type}
                      placeholder={field.placeholder}
                      value={lcForm[field.key]}
                      onFocus={() => {
                        if (field.key === 'searchName') setShowLcNameDropdown(true)
                      }}
                      onBlur={() => {
                        if (field.key === 'searchName') {
                          setTimeout(() => setShowLcNameDropdown(false), 150)
                        }
                      }}
                      onChange={(e) => {
                        const val = e.target.value
                        setLcForm((prev) => ({ ...prev, [field.key]: val }))
                        if (field.key === 'searchName') setShowLcNameDropdown(true)
                      }}
                      style={{
                        padding: '0.5rem 0.7rem',
                        border: '1px solid #cbd5e1',
                        borderRadius: '6px',
                        fontSize: '0.9rem',
                        width: '100%',
                      }}
                    />
                    {field.key === 'searchName' && showLcNameDropdown && (
                      <div
                        style={{
                          position: 'absolute',
                          top: '100%',
                          left: 0,
                          right: 0,
                          zIndex: 20,
                          background: '#ffffff',
                          border: '1px solid #cbd5e1',
                          borderRadius: '8px',
                          marginTop: '4px',
                          maxHeight: '200px',
                          overflowY: 'auto',
                          boxShadow: '0 8px 20px rgba(15, 23, 42, 0.12)',
                        }}
                      >
                        {students
                          .filter((s) =>
                            `${s.firstName} ${s.middleName} ${s.lastName} ${s.registerNo}`
                              .toLowerCase()
                              .includes(lcForm.searchName.trim().toLowerCase())
                          )
                          .map((s) => {
                            const fullName = `${s.firstName} ${s.middleName ? `${s.middleName} ` : ''}${s.lastName}`
                            return (
                              <button
                                key={s.id}
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault()
                                  setLcForm((prev) => ({
                                    ...prev,
                                    registerNo: s.registerNo,
                                    searchName: fullName,
                                    studentNameEnglish: fullName,
                                    className: `${s.currentClass}${s.division ? ` - ${s.division}` : ''}`,
                                    sinceWhen: s.dateOfAdmission || '',
                                  }))
                                  setShowLcNameDropdown(false)
                                }}
                                style={{
                                  display: 'block',
                                  width: '100%',
                                  textAlign: 'left',
                                  padding: '0.55rem 0.75rem',
                                  border: 'none',
                                  borderBottom: '1px solid #f1f5f9',
                                  background: '#ffffff',
                                  cursor: 'pointer',
                                  fontSize: '0.86rem',
                                  color: '#0f172a',
                                }}
                              >
                                <strong>{fullName}</strong>{' '}
                                <span style={{ color: '#64748b' }}>
                                  ({s.registerNo} · {s.currentClass}{s.division ? `-${s.division}` : ''})
                                </span>
                              </button>
                            )
                          })}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {[
                { label: 'Progress', key: 'progress' as const, options: ['Excellent', 'Very Good', 'Good', 'Satisfactory'] },
                { label: 'Conduct', key: 'conduct' as const, options: ['Excellent', 'Very Good', 'Good', 'Satisfactory'] },
                { label: 'Reason', key: 'reason' as const, options: ['Graduated', "Parent's Request", 'Transfer', 'Higher Studies', 'Other'] },
                { label: 'Remark', key: 'remark' as const, options: ['Going Elsewhere', 'Passed & Promoted', 'Completed Course', 'Other'] },
              ].map((sel) => (
                <div key={sel.key} className="cert-form-row">
                  <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>{sel.label}</label>
                  <select
                    value={lcForm[sel.key]}
                    onChange={(e) => setLcForm((prev) => ({ ...prev, [sel.key]: e.target.value }))}
                    style={{
                      padding: '0.5rem 0.7rem',
                      border: '1px solid #cbd5e1',
                      borderRadius: '6px',
                      fontSize: '0.9rem',
                      background: '#ffffff',
                      width: '100%',
                    }}
                  >
                    {sel.options.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                </div>
              ))}

              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>O.W. No.</label>
                <input
                  type="text"
                  placeholder="Temporary O.W.No change, no change to the database."
                  value={lcForm.owNo}
                  onChange={(e) => setLcForm((prev) => ({ ...prev, owNo: e.target.value }))}
                  style={{
                    padding: '0.5rem 0.7rem',
                    border: '1px solid #cbd5e1',
                    borderRadius: '6px',
                    fontSize: '0.9rem',
                    width: '100%',
                  }}
                />
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.86rem', color: '#334155', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={lcForm.showOwNo}
                  onChange={(e) => setLcForm((prev) => ({ ...prev, showOwNo: e.target.checked }))}
                />
                Show O.W. No. on Certificate
              </label>

              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Date of leaving school</label>
                <input
                  type="date"
                  value={lcForm.dateOfLeaving}
                  onChange={(e) => setLcForm((prev) => ({ ...prev, dateOfLeaving: e.target.value }))}
                  style={{ padding: '0.45rem 0.65rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: 'fit-content' }}
                />
              </div>

              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Certificate Print Date</label>
                <input
                  type="date"
                  value={lcForm.certificatePrintDate}
                  onChange={(e) => setLcForm((prev) => ({ ...prev, certificatePrintDate: e.target.value }))}
                  style={{ padding: '0.45rem 0.65rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: 'fit-content' }}
                />
              </div>
            </div>
          </div>
          </div>
          )
        ) : selectedReport === 'outward' ? (
          outwardView === 'register' ? (() => {
            const filteredOutwards = outwardRecords.filter((r) => {
              const q = outwardSearch.trim().toLowerCase()
              const matchQ = !q || r.outwardNo.toLowerCase().includes(q) || r.recipientName.toLowerCase().includes(q)
              const matchDoc = outwardDocFilter === 'All' || r.documentType === outwardDocFilter
              const matchDate = !outwardDateFilter || r.outwardDate === outwardDateFilter
              return matchQ && matchDoc && matchDate
            })
            return (
              <div className="student-directory-card student-admission-print-area" style={{ padding: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
                  <div>
                    <div style={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.06em', color: '#64748b', textTransform: 'uppercase' }}>OUTGOING DOCUMENTS</div>
                    <h2 style={{ margin: '0.15rem 0 0.25rem', color: '#0f172a', fontSize: '1.35rem' }}>Outward Register</h2>
                    <p style={{ margin: 0, color: '#64748b', fontSize: '0.86rem' }}>Search, filter, view and print school dispatch records.</p>
                  </div>
                  <div className="file-header-actions" style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                    <button type="button" className="btn-secondary-student" onClick={() => setOutwardView('form')}>
                      <Plus size={15} /> New Outward Record
                    </button>
                    <button type="button" className="btn-secondary-student" onClick={() => window.print()}>
                      <Printer size={15} /> Print Register
                    </button>
                  </div>
                </div>

                <div className="file-header-actions" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem', alignItems: 'end', marginBottom: '1rem', background: '#f8fafc', padding: '0.85rem', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                  <div>
                    <input
                      type="text"
                      placeholder="Search number or recipient..."
                      value={outwardSearch}
                      onChange={(e) => setOutwardSearch(e.target.value)}
                      style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.88rem', width: '100%', boxSizing: 'border-box' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, color: '#475569', marginBottom: '0.25rem' }}>Document Type</label>
                    <select value={outwardDocFilter} onChange={(e) => setOutwardDocFilter(e.target.value)} style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.88rem', background: '#fff', width: '100%' }}>
                      <option value="All">All document types</option>
                      {['Official Letter', 'Leaving Certificate', 'Bonafide', 'Transfer Certificate', 'Notice', 'Other'].map((o) => <option key={o} value={o}>{o}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, color: '#475569', marginBottom: '0.25rem' }}>Outward Date</label>
                    <input type="date" value={outwardDateFilter} onChange={(e) => setOutwardDateFilter(e.target.value)} style={{ padding: '0.45rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.88rem', width: '100%', boxSizing: 'border-box' }} />
                  </div>
                  <div>
                    <button type="button" className="btn-secondary-student" style={{ width: '100%' }} onClick={() => { setOutwardSearch(''); setOutwardDocFilter('All'); setOutwardDateFilter('') }}>
                      Reset Filters
                    </button>
                  </div>
                </div>

                <div style={{ fontSize: '0.82rem', color: '#64748b', marginBottom: '0.6rem' }}>{filteredOutwards.length} records</div>

                <div className="student-table-wrap">
                  <table className="student-table">
                    <thead>
                      <tr>
                        <th>Outward Number</th>
                        <th>Outward Date</th>
                        <th>Recipient Name</th>
                        <th>Recipient Type</th>
                        <th>Subject</th>
                        <th>Document Type</th>
                        <th>Sending Mode</th>
                        <th className="file-header-actions">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredOutwards.length === 0 ? (
                        <tr>
                          <td colSpan={8} style={{ textAlign: 'center', color: '#64748b', padding: '1.25rem' }}>No outward records found.</td>
                        </tr>
                      ) : filteredOutwards.map((rec) => (
                        <tr key={rec.id}>
                          <td className="mono-cell" style={{ color: '#0f4c81', fontWeight: 700 }}>{rec.outwardNo}</td>
                          <td className="mono-cell">{rec.outwardDate}</td>
                          <td><strong>{rec.recipientName}</strong></td>
                          <td>{rec.recipientType}</td>
                          <td>{rec.subject}</td>
                          <td><span className="app-id-pill">{rec.documentType}</span></td>
                          <td>{rec.sendingMode}</td>
                          <td className="file-header-actions">
                            <div className="table-actions">
                              <button
                                type="button"
                                className="icon-btn"
                                title="View"
                                onClick={() => alert(`${rec.outwardNo}\nRecipient: ${rec.recipientName} (${rec.recipientType})\nSubject: ${rec.subject}\nPurpose: ${rec.purpose}\nMode: ${rec.sendingMode}`)}
                              >
                                <Eye size={15} />
                              </button>
                              <button
                                type="button"
                                className="icon-btn"
                                title="Edit"
                                onClick={() => {
                                  setOutwardForm({
                                    outwardDate: rec.outwardDate,
                                    recipientName: rec.recipientName,
                                    recipientType: rec.recipientType,
                                    address: rec.address,
                                    studentId: rec.studentId,
                                    subject: rec.subject,
                                    documentType: rec.documentType,
                                    purpose: rec.purpose,
                                    sendingMode: rec.sendingMode,
                                    dispatchRef: rec.dispatchRef,
                                    remarks: rec.remarks,
                                    attachmentName: rec.attachmentName,
                                  })
                                  setOutwardView('form')
                                }}
                              >
                                <Pencil size={15} />
                              </button>
                              <button
                                type="button"
                                className="icon-btn"
                                title="Print"
                                onClick={() => {
                                  const stu = students.find((s) => s.id === rec.studentId)
                                  const win = window.open('', '_blank', 'width=820,height=920')
                                  if (!win) return
                                  win.document.write(`
                                    <!doctype html>
                                    <html>
                                      <head>
                                        <title>Outward ${rec.outwardNo}</title>
                                        <style>
                                          body { font-family: system-ui, -apple-system, sans-serif; margin: 0; padding: 28px 36px; color: #0f172a; background: #fff; }
                                          h1 { margin: 0 0 4px; font-size: 22px; color: #0f172a; }
                                          .sub { font-size: 13px; color: #475569; margin-bottom: 18px; }
                                          .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
                                          .box { border: 1px solid #cbd5e1; border-radius: 4px; padding: 10px 12px; }
                                          .lbl { font-size: 11px; color: #64748b; margin-bottom: 3px; }
                                          .val { font-size: 13px; font-weight: 700; color: #0f172a; }
                                          h2 { font-size: 15px; color: #0f4c81; margin: 22px 0 10px; }
                                          .footer { margin-top: 24px; padding-top: 10px; border-top: 1px solid #cbd5e1; font-size: 11px; color: #64748b; }
                                        </style>
                                      </head>
                                      <body>
                                        <h1>Outward Report</h1>
                                        <div class="sub">Outward Register Number: <strong>${rec.outwardNo}</strong> &nbsp;·&nbsp; Date: ${rec.outwardDate}</div>
                                        <div class="grid">
                                          <div class="box"><div class="lbl">Recipient name</div><div class="val">${rec.recipientName || '—'}</div></div>
                                          <div class="box"><div class="lbl">Recipient type</div><div class="val">${rec.recipientType || '—'}</div></div>
                                          <div class="box"><div class="lbl">Address</div><div class="val">${rec.address || '—'}</div></div>
                                          <div class="box"><div class="lbl">Subject</div><div class="val">${rec.subject || '—'}</div></div>
                                          <div class="box"><div class="lbl">Document type</div><div class="val">${rec.documentType || '—'}</div></div>
                                          <div class="box"><div class="lbl">Purpose / description</div><div class="val">${rec.purpose || '—'}</div></div>
                                          <div class="box"><div class="lbl">Sending mode</div><div class="val">${rec.sendingMode || '—'}</div></div>
                                          <div class="box"><div class="lbl">Dispatch reference number</div><div class="val">${rec.dispatchRef || '—'}</div></div>
                                          <div class="box"><div class="lbl">Remarks</div><div class="val">${rec.remarks || '—'}</div></div>
                                          <div class="box"><div class="lbl">Attachment</div><div class="val">${rec.attachmentName || '—'}</div></div>
                                        </div>
                                        ${stu ? `
                                          <h2>Student details</h2>
                                          <div class="grid">
                                            <div class="box"><div class="lbl">Student name</div><div class="val">${stu.firstName} ${stu.middleName ? `${stu.middleName} ` : ''}${stu.lastName}</div></div>
                                            <div class="box"><div class="lbl">Register number</div><div class="val">${stu.registerNo || '—'}</div></div>
                                            <div class="box"><div class="lbl">Class</div><div class="val">${stu.currentClass || '—'}</div></div>
                                            <div class="box"><div class="lbl">Division</div><div class="val">${stu.division || '—'}</div></div>
                                          </div>
                                        ` : ''}
                                        <div class="footer">School Outward Register · Printed ${new Date().toLocaleDateString()}</div>
                                        <script>setTimeout(() => { window.print(); }, 300);</script>
                                      </body>
                                    </html>
                                  `)
                                  win.document.close()
                                }}
                              >
                                <Printer size={15} />
                              </button>
                              <button type="button" className="icon-btn danger" title="Delete" onClick={() => saveOutwardRecords(outwardRecords.filter((x) => x.id !== rec.id))}>
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          })() : (
          <div style={{ display: 'grid', gap: '1.25rem', maxWidth: '920px', margin: '0 auto' }}>
            <form
              className="student-directory-card"
              style={{ padding: '1.25rem 1.5rem' }}
              onSubmit={(e) => {
                e.preventDefault()
                const rec = {
                  id: `out-${Date.now()}`,
                  outwardNo: nextOutwardNo(),
                  ...outwardForm,
                }
                saveOutwardRecords([rec, ...outwardRecords])
                setOutwardForm({
                  outwardDate: new Date().toISOString().slice(0, 10),
                  recipientName: '',
                  recipientType: 'Parent',
                  address: '',
                  studentId: '',
                  subject: '',
                  documentType: 'Official Letter',
                  purpose: '',
                  sendingMode: 'Hand Delivery',
                  dispatchRef: '',
                  remarks: '',
                  attachmentName: '',
                })
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                <h2 style={{ color: '#0f4c81', margin: 0, fontSize: '1.25rem' }}>
                  Outward Report
                </h2>
                <button type="button" className="btn-secondary-student" onClick={() => setOutwardView('register')}>
                  Saved ({outwardRecords.length})
                </button>
              </div>

              <div className="cert-form-grid">
                <div className="cert-form-row">
                  <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Outward Register Number</label>
                  <input type="text" readOnly value={nextOutwardNo()} style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', background: '#f1f5f9', fontWeight: 700, width: '100%' }} />
                </div>
                <div className="cert-form-row">
                  <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Outward Date *</label>
                  <input type="date" required value={outwardForm.outwardDate} onChange={(e) => setOutwardForm((p) => ({ ...p, outwardDate: e.target.value }))} style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }} />
                </div>
                <div className="cert-form-row">
                  <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Recipient Name *</label>
                  <input type="text" required placeholder="Enter recipient name" value={outwardForm.recipientName} onChange={(e) => setOutwardForm((p) => ({ ...p, recipientName: e.target.value }))} style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }} />
                </div>
                <div className="cert-form-row">
                  <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Recipient Type *</label>
                  <select value={outwardForm.recipientType} onChange={(e) => setOutwardForm((p) => ({ ...p, recipientType: e.target.value }))} style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', background: '#fff', width: '100%' }}>
                    {['Parent', 'School / College', 'Education Office', 'Government', 'Other'].map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
              </div>

              <div style={{ marginTop: '0.75rem' }}>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '0.88rem', color: '#334155', marginBottom: '0.35rem' }}>Address *</label>
                <textarea required rows={2} placeholder="Enter full postal address" value={outwardForm.address} onChange={(e) => setOutwardForm((p) => ({ ...p, address: e.target.value }))} style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%', boxSizing: 'border-box' }} />
              </div>

              <div style={{ marginTop: '1rem', paddingTop: '0.75rem', borderTop: '1px solid #e2e8f0' }}>
                <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#0f172a', marginBottom: '0.2rem' }}>Student Details <span style={{ fontWeight: 400, color: '#64748b', fontSize: '0.8rem' }}>Optional</span></div>
                <select value={outwardForm.studentId} onChange={(e) => setOutwardForm((p) => ({ ...p, studentId: e.target.value }))} style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', background: '#fff', width: '100%', marginTop: '0.35rem' }}>
                  <option value="">Not related to a student</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.registerNo} - {s.firstName} {s.middleName ? `${s.middleName} ` : ''}{s.lastName} ({s.currentClass}{s.division ? `-${s.division}` : ''})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ marginTop: '1rem', paddingTop: '0.75rem', borderTop: '1px solid #e2e8f0' }}>
                <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#0f172a', marginBottom: '0.65rem' }}>Document Information</div>
                <div className="cert-form-grid">
                  <div className="cert-form-row">
                    <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Subject *</label>
                    <input type="text" required placeholder="Enter document subject" value={outwardForm.subject} onChange={(e) => setOutwardForm((p) => ({ ...p, subject: e.target.value }))} style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }} />
                  </div>
                  <div className="cert-form-row">
                    <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Document Type *</label>
                    <select value={outwardForm.documentType} onChange={(e) => setOutwardForm((p) => ({ ...p, documentType: e.target.value }))} style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', background: '#fff', width: '100%' }}>
                      {['Official Letter', 'Leaving Certificate', 'Bonafide', 'Transfer Certificate', 'Notice', 'Other'].map((o) => <option key={o} value={o}>{o}</option>)}
                    </select>
                  </div>
                  <div className="cert-form-row">
                    <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Sending Mode *</label>
                    <select value={outwardForm.sendingMode} onChange={(e) => setOutwardForm((p) => ({ ...p, sendingMode: e.target.value }))} style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', background: '#fff', width: '100%' }}>
                      {['Hand Delivery', 'Registered Post', 'Speed Post', 'Courier', 'Email'].map((o) => <option key={o} value={o}>{o}</option>)}
                    </select>
                  </div>
                  <div className="cert-form-row">
                    <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Dispatch Ref No</label>
                    <input type="text" placeholder="Optional reference number" value={outwardForm.dispatchRef} onChange={(e) => setOutwardForm((p) => ({ ...p, dispatchRef: e.target.value }))} style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }} />
                  </div>
                </div>

                <div style={{ marginTop: '0.75rem' }}>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '0.88rem', color: '#334155', marginBottom: '0.35rem' }}>Purpose / Description *</label>
                  <textarea required rows={2} placeholder="Describe the purpose of this outward document" value={outwardForm.purpose} onChange={(e) => setOutwardForm((p) => ({ ...p, purpose: e.target.value }))} style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%', boxSizing: 'border-box' }} />
                </div>

                <div className="cert-form-grid" style={{ marginTop: '0.75rem' }}>
                  <div className="cert-form-row">
                    <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Remarks</label>
                    <input type="text" placeholder="Additional remarks (optional)" value={outwardForm.remarks} onChange={(e) => setOutwardForm((p) => ({ ...p, remarks: e.target.value }))} style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }} />
                  </div>
                  <div className="cert-form-row">
                    <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Attachment</label>
                    <input type="file" onChange={(e) => setOutwardForm((p) => ({ ...p, attachmentName: e.target.files?.[0]?.name || '' }))} style={{ fontSize: '0.85rem', width: '100%' }} />
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                <button
                  type="button"
                  className="btn-secondary-student"
                  onClick={() => setOutwardForm({
                    outwardDate: new Date().toISOString().slice(0, 10),
                    recipientName: '',
                    recipientType: 'Parent',
                    address: '',
                    studentId: '',
                    subject: '',
                    documentType: 'Official Letter',
                    purpose: '',
                    sendingMode: 'Hand Delivery',
                    dispatchRef: '',
                    remarks: '',
                    attachmentName: '',
                  })}
                >
                  Clear Form
                </button>
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <button type="button" className="btn-secondary-student" onClick={() => setSelectedReport(null)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary-student">
                    <CheckCircle2 size={15} /> Save Record
                  </button>
                </div>
              </div>
            </form>
          </div>
          )
        ) : selectedReport === 'bonafide' ? (
          bonafideView === 'saved' ? (() => {
            const filteredBonafides = issuedBonafides.filter((rec) => {
              const cls = rec.className || ''
              const matchClass = bonafideClassFilter === 'All' || cls.startsWith(bonafideClassFilter)
              const matchDiv = bonafideDivFilter === 'All' || cls.includes(`- ${bonafideDivFilter}`) || cls.endsWith(bonafideDivFilter)
              return matchClass && matchDiv
            })
            return (
              <div className="student-directory-card" style={{ padding: '1.25rem 1.5rem', maxWidth: '920px', margin: '0 auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#0f172a' }}>
                    Issued Bonafide Certificates ({filteredBonafides.length})
                  </h3>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <select
                      value={bonafideClassFilter}
                      onChange={(e) => setBonafideClassFilter(e.target.value)}
                      style={{ padding: '0.35rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.84rem', background: '#fff' }}
                    >
                      <option value="All">All Classes</option>
                      {CLASS_OPTIONS.map((cls) => (
                        <option key={cls} value={cls}>Class {cls}</option>
                      ))}
                    </select>
                    <select
                      value={bonafideDivFilter}
                      onChange={(e) => setBonafideDivFilter(e.target.value)}
                      style={{ padding: '0.35rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.84rem', background: '#fff' }}
                    >
                      <option value="All">All Divisions</option>
                      {['A', 'B', 'C', 'D'].map((d) => (
                        <option key={d} value={d}>Div {d}</option>
                      ))}
                    </select>
                    <button type="button" className="btn-secondary-student" onClick={() => setBonafideView('form')}>
                      <Plus size={15} /> New Bonafide
                    </button>
                  </div>
                </div>
                <div className="student-table-wrap">
                  <table className="student-table">
                    <thead>
                      <tr>
                        <th>Register No</th>
                        <th>Student Name</th>
                        <th>Class</th>
                        <th>Issued Date</th>
                        <th>Reason</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredBonafides.length === 0 ? (
                        <tr>
                          <td colSpan={6} style={{ textAlign: 'center', color: '#64748b', padding: '1rem' }}>
                            No Bonafide Certificates found for selected Class / Division.
                          </td>
                        </tr>
                      ) : filteredBonafides.map((rec) => (
                        <tr key={rec.id}>
                          <td className="mono-cell">{rec.registerNo || '—'}</td>
                          <td><strong>{rec.searchName || '—'}</strong></td>
                          <td>{rec.className || '—'}</td>
                          <td className="mono-cell">{rec.issuedDate || '—'}</td>
                          <td>{rec.reason || '—'}</td>
                          <td>
                            <div className="table-actions">
                              <button type="button" className="icon-btn" title="Re-Print Bonafide" onClick={() => printBonafideDocument(rec)}>
                                <Printer size={15} />
                              </button>
                              <button type="button" className="icon-btn danger" title="Remove Record" onClick={() => saveIssuedBonafides(issuedBonafides.filter((x) => x.id !== rec.id))}>
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          })() : (
          <div style={{ display: 'grid', gap: '1.25rem', maxWidth: '920px', margin: '0 auto' }}>
          <div className="student-directory-card" style={{ padding: '1.25rem 1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '0.6rem', marginBottom: '0.75rem' }}>
              <button type="button" className="btn-secondary-student" onClick={() => setBonafideView('saved')}>
                Saved ({issuedBonafides.length})
              </button>
              <button
                type="button"
                className="btn-primary-student"
                onClick={() => {
                  const rec = {
                    id: `bon-${Date.now()}`,
                    ...bonafideForm,
                    issuedDate: new Date().toISOString().slice(0, 10),
                  }
                  if (rec.registerNo || rec.searchName) {
                    saveIssuedBonafides([rec, ...issuedBonafides])
                  }
                  printBonafideDocument(rec)
                }}
              >
                <Printer size={15} /> Print Bonafide
              </button>
            </div>

            <h2 style={{ textAlign: 'center', color: '#0f4c81', margin: '0 0 1rem', fontSize: '1.25rem' }}>
              Bonafide Certificate
            </h2>

            <div className="cert-form-grid">
              {[
                { label: 'Register No', key: 'registerNo' as const, placeholder: '' },
                { label: 'Name', key: 'searchName' as const, placeholder: 'Search by name...' },
                { label: "Mother's Name", key: 'motherName' as const, placeholder: '' },
                { label: 'Religion', key: 'religion' as const, placeholder: '' },
                { label: 'Class', key: 'className' as const, placeholder: '' },
                { label: 'Academic Year', key: 'academicYear' as const, placeholder: '' },
                { label: 'DOB', key: 'dob' as const, placeholder: '' },
                { label: 'O.W. No.', key: 'owNo' as const, placeholder: 'Temporary O.W.No change, no change to the database.' },
              ].map((field) => (
                <div key={field.key} className="cert-form-row">
                  <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>{field.label}</label>
                  <div style={{ position: 'relative', width: '100%' }}>
                    <input
                      type="text"
                      placeholder={field.placeholder}
                      value={bonafideForm[field.key]}
                      onFocus={() => {
                        if (field.key === 'searchName') setShowBonafideNameDropdown(true)
                      }}
                      onBlur={() => {
                        if (field.key === 'searchName') setTimeout(() => setShowBonafideNameDropdown(false), 150)
                      }}
                      onChange={(e) => {
                        const val = e.target.value
                        setBonafideForm((prev) => ({ ...prev, [field.key]: val }))
                        if (field.key === 'searchName') setShowBonafideNameDropdown(true)
                      }}
                      style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }}
                    />
                    {field.key === 'searchName' && showBonafideNameDropdown && (
                      <div
                        style={{
                          position: 'absolute',
                          top: '100%',
                          left: 0,
                          right: 0,
                          zIndex: 20,
                          background: '#ffffff',
                          border: '1px solid #cbd5e1',
                          borderRadius: '8px',
                          marginTop: '4px',
                          maxHeight: '200px',
                          overflowY: 'auto',
                          boxShadow: '0 8px 20px rgba(15, 23, 42, 0.12)',
                        }}
                      >
                        {students
                          .filter((s) =>
                            `${s.firstName} ${s.middleName} ${s.lastName} ${s.registerNo}`
                              .toLowerCase()
                              .includes(bonafideForm.searchName.trim().toLowerCase())
                          )
                          .map((s) => {
                            const fullName = `${s.firstName} ${s.middleName ? `${s.middleName} ` : ''}${s.lastName}`
                            return (
                              <button
                                key={s.id}
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault()
                                  setBonafideForm((prev) => ({
                                    ...prev,
                                    registerNo: s.registerNo,
                                    searchName: fullName,
                                    motherName: s.motherName || '',
                                    religion: s.religion || '',
                                    className: `${s.currentClass}${s.division ? ` - ${s.division}` : ''}`,
                                    academicYear: s.educationalYear || '2026-27',
                                    dob: s.dob || '',
                                  }))
                                  setShowBonafideNameDropdown(false)
                                }}
                                style={{
                                  display: 'block',
                                  width: '100%',
                                  textAlign: 'left',
                                  padding: '0.55rem 0.75rem',
                                  border: 'none',
                                  borderBottom: '1px solid #f1f5f9',
                                  background: '#ffffff',
                                  cursor: 'pointer',
                                  fontSize: '0.86rem',
                                  color: '#0f172a',
                                }}
                              >
                                <strong>{fullName}</strong>{' '}
                                <span style={{ color: '#64748b' }}>
                                  ({s.registerNo} · {s.currentClass}{s.division ? `-${s.division}` : ''})
                                </span>
                              </button>
                            )
                          })}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Reason</label>
                <select
                  value={bonafideForm.reason}
                  onChange={(e) => setBonafideForm((prev) => ({ ...prev, reason: e.target.value }))}
                  style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', background: '#ffffff', width: '100%' }}
                >
                  {['To avail of travel benefits', 'Scholarship', 'Bank Account', 'Passport / ID', 'Other'].map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.86rem', color: '#334155', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={bonafideForm.showOwNo}
                  onChange={(e) => setBonafideForm((prev) => ({ ...prev, showOwNo: e.target.checked }))}
                />
                Show O.W. No. on Certificate
              </label>
            </div>
          </div>
          </div>
          )
        ) : false ? (
          bonafideView === 'saved' ? (() => {
            const filteredBonafides = issuedBonafides.filter((rec) => {
              const cls = rec.className || ''
              const matchClass = bonafideClassFilter === 'All' || cls.startsWith(bonafideClassFilter)
              const matchDiv = bonafideDivFilter === 'All' || cls.includes(`- ${bonafideDivFilter}`) || cls.endsWith(bonafideDivFilter)
              return matchClass && matchDiv
            })
            return (
              <div className="student-directory-card" style={{ padding: '1.25rem 1.5rem', maxWidth: '920px', margin: '0 auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#0f172a' }}>
                    Issued Bonafide Certificates ({filteredBonafides.length})
                  </h3>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <select
                      value={bonafideClassFilter}
                      onChange={(e) => setBonafideClassFilter(e.target.value)}
                      style={{ padding: '0.35rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.84rem', background: '#fff' }}
                    >
                      <option value="All">All Classes</option>
                      {CLASS_OPTIONS.map((cls) => (
                        <option key={cls} value={cls}>Class {cls}</option>
                      ))}
                    </select>
                    <select
                      value={bonafideDivFilter}
                      onChange={(e) => setBonafideDivFilter(e.target.value)}
                      style={{ padding: '0.35rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.84rem', background: '#fff' }}
                    >
                      <option value="All">All Divisions</option>
                      {['A', 'B', 'C', 'D'].map((d) => (
                        <option key={d} value={d}>Div {d}</option>
                      ))}
                    </select>
                    <button type="button" className="btn-secondary-student" onClick={() => setBonafideView('form')}>
                      <Plus size={15} /> New Bonafide
                    </button>
                  </div>
                </div>
                <div className="student-table-wrap">
                  <table className="student-table">
                    <thead>
                      <tr>
                        <th>Register No</th>
                        <th>Student Name</th>
                        <th>Class</th>
                        <th>Issued Date</th>
                        <th>Reason</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredBonafides.length === 0 ? (
                        <tr>
                          <td colSpan={6} style={{ textAlign: 'center', color: '#64748b', padding: '1rem' }}>
                            No Bonafide Certificates found for selected Class / Division.
                          </td>
                        </tr>
                      ) : filteredBonafides.map((rec) => (
                        <tr key={rec.id}>
                          <td className="mono-cell">{rec.registerNo || '—'}</td>
                          <td><strong>{rec.searchName || '—'}</strong></td>
                          <td>{rec.className || '—'}</td>
                          <td className="mono-cell">{rec.issuedDate || '—'}</td>
                          <td>{rec.reason || '—'}</td>
                          <td>
                            <div className="table-actions">
                              <button type="button" className="icon-btn" title="Re-Print Bonafide" onClick={() => printBonafideDocument(rec)}>
                                <Printer size={15} />
                              </button>
                              <button type="button" className="icon-btn danger" title="Remove Record" onClick={() => saveIssuedBonafides(issuedBonafides.filter((x) => x.id !== rec.id))}>
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          })() : (
          <div style={{ display: 'grid', gap: '1.25rem', maxWidth: '920px', margin: '0 auto' }}>
          <div className="student-directory-card" style={{ padding: '1.25rem 1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '0.6rem', marginBottom: '0.75rem' }}>
              <button type="button" className="btn-secondary-student" onClick={() => setBonafideView('saved')}>
                Saved ({issuedBonafides.length})
              </button>
              <button
                type="button"
                className="btn-primary-student"
                onClick={() => {
                  const rec = {
                    id: `bon-${Date.now()}`,
                    ...bonafideForm,
                    issuedDate: new Date().toISOString().slice(0, 10),
                  }
                  if (rec.registerNo || rec.searchName) {
                    saveIssuedBonafides([rec, ...issuedBonafides])
                  }
                  printBonafideDocument(rec)
                }}
              >
                <Printer size={15} /> Print Bonafide
              </button>
            </div>

            <h2 style={{ textAlign: 'center', color: '#0f4c81', margin: '0 0 1rem', fontSize: '1.25rem' }}>
              Bonafide Certificate
            </h2>

            <div className="cert-form-grid">
              {[
                { label: 'Register No', key: 'registerNo' as const, placeholder: '' },
                { label: 'Name', key: 'searchName' as const, placeholder: 'Search by name...' },
                { label: "Mother's Name", key: 'motherName' as const, placeholder: '' },
                { label: 'Religion', key: 'religion' as const, placeholder: '' },
                { label: 'Class', key: 'className' as const, placeholder: '' },
                { label: 'Academic Year', key: 'academicYear' as const, placeholder: '' },
                { label: 'DOB', key: 'dob' as const, placeholder: '' },
                { label: 'O.W. No.', key: 'owNo' as const, placeholder: 'Temporary O.W.No change, no change to the database.' },
              ].map((field) => (
                <div key={field.key} className="cert-form-row">
                  <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>{field.label}</label>
                  <div style={{ position: 'relative', width: '100%' }}>
                    <input
                      type="text"
                      placeholder={field.placeholder}
                      value={bonafideForm[field.key]}
                      onFocus={() => {
                        if (field.key === 'searchName') setShowBonafideNameDropdown(true)
                      }}
                      onBlur={() => {
                        if (field.key === 'searchName') setTimeout(() => setShowBonafideNameDropdown(false), 150)
                      }}
                      onChange={(e) => {
                        const val = e.target.value
                        setBonafideForm((prev) => ({ ...prev, [field.key]: val }))
                        if (field.key === 'searchName') setShowBonafideNameDropdown(true)
                      }}
                      style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }}
                    />
                    {field.key === 'searchName' && showBonafideNameDropdown && (
                      <div
                        style={{
                          position: 'absolute',
                          top: '100%',
                          left: 0,
                          right: 0,
                          zIndex: 20,
                          background: '#ffffff',
                          border: '1px solid #cbd5e1',
                          borderRadius: '8px',
                          marginTop: '4px',
                          maxHeight: '200px',
                          overflowY: 'auto',
                          boxShadow: '0 8px 20px rgba(15, 23, 42, 0.12)',
                        }}
                      >
                        {students
                          .filter((s) =>
                            `${s.firstName} ${s.middleName} ${s.lastName} ${s.registerNo}`
                              .toLowerCase()
                              .includes(bonafideForm.searchName.trim().toLowerCase())
                          )
                          .map((s) => {
                            const fullName = `${s.firstName} ${s.middleName ? `${s.middleName} ` : ''}${s.lastName}`
                            return (
                              <button
                                key={s.id}
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault()
                                  setBonafideForm((prev) => ({
                                    ...prev,
                                    registerNo: s.registerNo,
                                    searchName: fullName,
                                    motherName: s.motherName || '',
                                    religion: s.religion || '',
                                    className: `${s.currentClass}${s.division ? ` - ${s.division}` : ''}`,
                                    academicYear: s.educationalYear || '2026-27',
                                    dob: s.dob || '',
                                  }))
                                  setShowBonafideNameDropdown(false)
                                }}
                                style={{
                                  display: 'block',
                                  width: '100%',
                                  textAlign: 'left',
                                  padding: '0.55rem 0.75rem',
                                  border: 'none',
                                  borderBottom: '1px solid #f1f5f9',
                                  background: '#ffffff',
                                  cursor: 'pointer',
                                  fontSize: '0.86rem',
                                  color: '#0f172a',
                                }}
                              >
                                <strong>{fullName}</strong>{' '}
                                <span style={{ color: '#64748b' }}>
                                  ({s.registerNo} · {s.currentClass}{s.division ? `-${s.division}` : ''})
                                </span>
                              </button>
                            )
                          })}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Reason</label>
                <select
                  value={bonafideForm.reason}
                  onChange={(e) => setBonafideForm((prev) => ({ ...prev, reason: e.target.value }))}
                  style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', background: '#ffffff', width: '100%' }}
                >
                  {['To avail of travel benefits', 'Scholarship', 'Bank Account', 'Passport / ID', 'Other'].map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.86rem', color: '#334155', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={bonafideForm.showOwNo}
                  onChange={(e) => setBonafideForm((prev) => ({ ...prev, showOwNo: e.target.checked }))}
                />
                Show O.W. No. on Certificate
              </label>
            </div>
          </div>
          </div>
          )
        ) : selectedReport === 'nirgam' ? (
          nirgamView === 'saved' ? (() => {
            const filteredNirgams = issuedNirgams.filter((rec) => {
              const cls = rec.className || ''
              const matchClass = nirgamClassFilter === 'All' || cls.startsWith(nirgamClassFilter)
              const matchDiv = nirgamDivFilter === 'All' || cls.includes(`- ${nirgamDivFilter}`) || cls.endsWith(nirgamDivFilter)
              return matchClass && matchDiv
            })
            return (
              <div className="student-directory-card" style={{ padding: '1.25rem 1.5rem', maxWidth: '920px', margin: '0 auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#0f172a' }}>
                    Issued Nirgam Reports ({filteredNirgams.length})
                  </h3>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <select value={nirgamClassFilter} onChange={(e) => setNirgamClassFilter(e.target.value)} style={{ padding: '0.35rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.84rem', background: '#fff' }}>
                      <option value="All">All Classes</option>
                      {CLASS_OPTIONS.map((cls) => <option key={cls} value={cls}>Class {cls}</option>)}
                    </select>
                    <select value={nirgamDivFilter} onChange={(e) => setNirgamDivFilter(e.target.value)} style={{ padding: '0.35rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.84rem', background: '#fff' }}>
                      <option value="All">All Divisions</option>
                      {['A', 'B', 'C', 'D'].map((d) => <option key={d} value={d}>Div {d}</option>)}
                    </select>
                    <button type="button" className="btn-secondary-student" onClick={() => setNirgamView('form')}>
                      <Plus size={15} /> New Nirgam
                    </button>
                  </div>
                </div>
                <div className="student-table-wrap">
                  <table className="student-table">
                    <thead>
                      <tr>
                        <th>Register No</th>
                        <th>Student Name</th>
                        <th>Class</th>
                        <th>Nirgam Date</th>
                        <th>Reason</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredNirgams.length === 0 ? (
                        <tr><td colSpan={6} style={{ textAlign: 'center', color: '#64748b', padding: '1rem' }}>No Nirgam Reports found.</td></tr>
                      ) : filteredNirgams.map((rec) => (
                        <tr key={rec.id}>
                          <td className="mono-cell">{rec.registerNo || '—'}</td>
                          <td><strong>{rec.searchName || '—'}</strong></td>
                          <td>{rec.className || '—'}</td>
                          <td className="mono-cell">{rec.nirgamDate || '—'}</td>
                          <td>{rec.reason || '—'}</td>
                          <td>
                            <div className="table-actions">
                              <button type="button" className="icon-btn" title="Re-Print" onClick={() => printNirgamDocument(rec)}><Printer size={15} /></button>
                              <button type="button" className="icon-btn danger" title="Remove" onClick={() => saveIssuedNirgams(issuedNirgams.filter((x) => x.id !== rec.id))}><Trash2 size={15} /></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          })() : (
          <div className="student-directory-card" style={{ padding: '1.25rem 1.5rem', maxWidth: '920px', margin: '0 auto' }}>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.75rem' }}>
              <button type="button" className="btn-secondary-student" onClick={() => setNirgamView('saved')}>
                Saved ({issuedNirgams.length})
              </button>
            </div>
            <h2 style={{ textAlign: 'center', color: '#0f4c81', margin: '0 0 1rem', fontSize: '1.25rem' }}>
              Nirgam Report
            </h2>

            <div className="cert-form-grid">
              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Register No</label>
                <input type="text" value={nirgamForm.registerNo} onChange={(e) => setNirgamForm((p) => ({ ...p, registerNo: e.target.value }))} style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }} />
              </div>

              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Name</label>
                <div style={{ position: 'relative', width: '100%' }}>
                  <input
                    type="text"
                    placeholder="Search by name..."
                    value={nirgamForm.searchName}
                    onFocus={() => setShowNirgamNameDropdown(true)}
                    onBlur={() => setTimeout(() => setShowNirgamNameDropdown(false), 150)}
                    onChange={(e) => {
                      setNirgamForm((p) => ({ ...p, searchName: e.target.value }))
                      setShowNirgamNameDropdown(true)
                    }}
                    style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }}
                  />
                  {showNirgamNameDropdown && (
                    <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 20, background: '#fff', border: '1px solid #cbd5e1', borderRadius: '8px', marginTop: '4px', maxHeight: '200px', overflowY: 'auto', boxShadow: '0 8px 20px rgba(15, 23, 42, 0.12)' }}>
                      {students
                        .filter((s) => `${s.firstName} ${s.middleName} ${s.lastName} ${s.registerNo}`.toLowerCase().includes(nirgamForm.searchName.trim().toLowerCase()))
                        .map((s) => {
                          const fullName = `${s.firstName} ${s.middleName ? `${s.middleName} ` : ''}${s.lastName}`
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault()
                                setNirgamForm((p) => ({
                                  ...p,
                                  registerNo: s.registerNo,
                                  searchName: fullName,
                                  className: `${s.currentClass}${s.division ? ` - ${s.division}` : ''}`,
                                }))
                                setShowNirgamNameDropdown(false)
                              }}
                              style={{ display: 'block', width: '100%', textAlign: 'left', padding: '0.55rem 0.75rem', border: 'none', borderBottom: '1px solid #f1f5f9', background: '#fff', cursor: 'pointer', fontSize: '0.86rem', color: '#0f172a' }}
                            >
                              <strong>{fullName}</strong> <span style={{ color: '#64748b' }}>({s.registerNo} · {s.currentClass}{s.division ? `-${s.division}` : ''})</span>
                            </button>
                          )
                        })}
                    </div>
                  )}
                </div>
              </div>

              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Class</label>
                <input type="text" value={nirgamForm.className} onChange={(e) => setNirgamForm((p) => ({ ...p, className: e.target.value }))} style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }} />
              </div>

              {[
                { label: 'Conduct', key: 'conduct' as const, options: ['Excellent', 'Very Good', 'Good', 'Satisfactory'] },
                { label: 'Reason', key: 'reason' as const, options: ['Graduated', "Parent's Request", 'Transfer', 'Higher Studies', 'Other'] },
                { label: 'Remark', key: 'remark' as const, options: ['Going Elsewhere', 'Passed & Promoted', 'Completed Course', 'Other'] },
              ].map((sel) => (
                <div key={sel.key} className="cert-form-row">
                  <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>{sel.label}</label>
                  <select value={nirgamForm[sel.key]} onChange={(e) => setNirgamForm((p) => ({ ...p, [sel.key]: e.target.value }))} style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', background: '#fff', width: '100%' }}>
                    {sel.options.map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
              ))}

              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Nirgam Date</label>
                <input type="date" value={nirgamForm.nirgamDate} onChange={(e) => setNirgamForm((p) => ({ ...p, nirgamDate: e.target.value }))} style={{ padding: '0.45rem 0.65rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }} />
              </div>

              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Certificate Print Date</label>
                <input type="date" value={nirgamForm.certificatePrintDate} onChange={(e) => setNirgamForm((p) => ({ ...p, certificatePrintDate: e.target.value }))} style={{ padding: '0.45rem 0.65rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }} />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '1.25rem' }}>
              <button
                type="button"
                className="btn-primary-student"
                onClick={() => {
                  const rec = { id: `nir-${Date.now()}`, ...nirgamForm }
                  if (rec.registerNo || rec.searchName) {
                    saveIssuedNirgams([rec, ...issuedNirgams])
                  }
                  printNirgamDocument(rec)
                }}
              >
                <Printer size={15} /> Print
              </button>
            </div>
          </div>
          )
        ) : selectedReport === 'minority' ? (() => {
          const filteredMinority = students.filter((s) => {
            const rel = (s.religion || '').trim().toLowerCase()
            const isMinority = rel !== '' && rel !== 'hindu'
            const matchGender = minorityGender === 'All' || s.gender === minorityGender
            const matchClass = !minorityClass || s.currentClass === minorityClass
            const matchDiv = !minorityDiv || s.division === minorityDiv
            return isMinority && matchGender && matchClass && matchDiv
          })
          return (
            <div className="student-directory-card student-admission-print-area" style={{ padding: '1.25rem 1.5rem' }}>
              <h2 style={{ textAlign: 'center', color: '#0f4c81', margin: '0 0 1rem', fontSize: '1.25rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.65rem' }}>
                Minority Report
              </h2>
              <div className="file-header-actions" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.85rem' }}>
                <button type="button" className="btn-primary-student" onClick={() => { setMinorityGender('All'); setMinorityClass(''); setMinorityDiv('') }}>
                  Clear
                </button>
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155' }}>
                    Select Gender{' '}
                    <select value={minorityGender} onChange={(e) => setMinorityGender(e.target.value)} style={{ marginLeft: '0.35rem', padding: '0.4rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#fff' }}>
                      <option value="All">All</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                  </label>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155' }}>
                    Select Class{' '}
                    <select value={minorityClass} onChange={(e) => setMinorityClass(e.target.value)} style={{ marginLeft: '0.35rem', padding: '0.4rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#fff' }}>
                      <option value="">Select</option>
                      {CLASS_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </label>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155' }}>
                    Select Division{' '}
                    <select value={minorityDiv} onChange={(e) => setMinorityDiv(e.target.value)} style={{ marginLeft: '0.35rem', padding: '0.4rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#fff' }}>
                      <option value="">Select</option>
                      {['A', 'B', 'C', 'D'].map((d) => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </label>
                </div>
                <button type="button" className="btn-primary-student" onClick={() => window.print()}>
                  <Printer size={15} /> Print
                </button>
              </div>
              <div className="student-table-wrap">
                <table className="student-table">
                  <thead>
                    <tr>
                      <th>Register No</th>
                      <th>Student Name</th>
                      <th>Class &amp; Div</th>
                      <th>Gender</th>
                      <th>Religion</th>
                      <th>Category / Caste</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMinority.length === 0 ? (
                      <tr><td colSpan={6} style={{ textAlign: 'center', color: '#64748b', padding: '1.25rem' }}>No minority student records found.</td></tr>
                    ) : filteredMinority.map((s) => (
                      <tr key={s.id}>
                        <td className="mono-cell">{s.registerNo}</td>
                        <td><strong>{s.firstName} {s.middleName ? `${s.middleName} ` : ''}{s.lastName}</strong></td>
                        <td>{s.currentClass}{s.division ? ` - ${s.division}` : ''}</td>
                        <td>{s.gender || '—'}</td>
                        <td>{s.religion || '—'}</td>
                        <td>{s.category || s.caste || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )
        })() : selectedReport === 'caste' ? (() => {
          const isMr = localStorage.getItem('language') === 'mr'
          const divFiltered = students.filter((s) => casteDivFilter === 'All' || s.division === casteDivFilter)
          const defaultCastes = ['General', 'OBC', 'SC', 'ST', 'VJNT', 'SBC']
          const extraCastes = Array.from(new Set(divFiltered.map((s) => (s.category || s.caste || '').trim()).filter(Boolean)))
          const allCastes = Array.from(new Set([...defaultCastes, ...extraCastes]))
          const casteRows = casteCatFilter === 'All' ? allCastes : allCastes.filter((c) => c.toLowerCase() === casteCatFilter.toLowerCase())

          const countCell = (caste: string, cls: string, gender: 'Male' | 'Female') =>
            divFiltered.filter((s) => {
              const sCaste = (s.category || s.caste || 'General').trim()
              return sCaste.toLowerCase() === caste.toLowerCase() && s.currentClass === cls && s.gender === gender
            }).length

          return (
            <div className="student-directory-card student-admission-print-area" style={{ padding: '1.25rem 1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
                <h2 style={{ margin: 0, color: '#0f4c81', fontSize: '1.25rem' }}>
                  {isMr ? 'जातनिहाय विद्यार्थी अहवाल (Caste Wise Report)' : 'Caste Wise Report'}
                </h2>
                <div className="file-header-actions" style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <select
                    value={casteCatFilter}
                    onChange={(e) => setCasteCatFilter(e.target.value)}
                    style={{ padding: '0.45rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.88rem', background: '#fff' }}
                  >
                    <option value="All">{isMr ? 'सर्व जाती (All Castes)' : 'All Castes'}</option>
                    {allCastes.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <select
                    value={casteDivFilter}
                    onChange={(e) => setCasteDivFilter(e.target.value)}
                    style={{ padding: '0.45rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.88rem', background: '#fff' }}
                  >
                    <option value="">{isMr ? 'तुकडी निवडा (Select Division)' : 'Select Division'}</option>
                    <option value="All">{isMr ? 'सर्व तुकड्या (All Divisions)' : 'All Divisions'}</option>
                    {['A', 'B', 'C', 'D'].map((d) => (
                      <option key={d} value={d}>{isMr ? `तुकडी ${d}` : `Division ${d}`}</option>
                    ))}
                  </select>
                  <button type="button" className="btn-primary-student" onClick={() => window.print()}>
                    <Printer size={15} /> {isMr ? 'प्रिंट' : 'Print'}
                  </button>
                </div>
              </div>

              <div className="student-table-wrap" style={{ overflowX: 'auto' }}>
                <table className="student-table" style={{ fontSize: '0.8rem', textAlign: 'center', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: '#bfdbfe', color: '#0f172a' }}>
                      <th rowSpan={2} style={{ textAlign: 'center', verticalAlign: 'middle', border: '1px solid #64748b', background: '#bfdbfe' }}>{isMr ? 'जात / प्रवर्ग' : 'Caste'}</th>
                      {CLASS_OPTIONS.map((cls) => (
                        <th key={cls} colSpan={2} style={{ textAlign: 'center', border: '1px solid #64748b', background: '#bfdbfe' }}>{cls}</th>
                      ))}
                      <th colSpan={2} style={{ textAlign: 'center', border: '1px solid #64748b', background: '#bfdbfe' }}>{isMr ? 'एकूण' : 'Total'}</th>
                      <th rowSpan={2} style={{ textAlign: 'center', verticalAlign: 'middle', border: '1px solid #64748b', background: '#bfdbfe' }}>{isMr ? 'बेरीज' : 'Sum'}</th>
                    </tr>
                    <tr style={{ background: '#bfdbfe', color: '#0f172a' }}>
                      {CLASS_OPTIONS.map((cls) => (
                        <>
                          <th key={`${cls}-b`} style={{ border: '1px solid #64748b', padding: '0.35rem 0.4rem', background: '#bfdbfe' }}>{isMr ? 'मुले' : 'Boy'}</th>
                          <th key={`${cls}-g`} style={{ border: '1px solid #64748b', padding: '0.35rem 0.4rem', background: '#bfdbfe' }}>{isMr ? 'मुली' : 'Girl'}</th>
                        </>
                      ))}
                      <th style={{ border: '1px solid #64748b', padding: '0.35rem 0.4rem', background: '#bfdbfe' }}>{isMr ? 'मुले' : 'Boy'}</th>
                      <th style={{ border: '1px solid #64748b', padding: '0.35rem 0.4rem', background: '#bfdbfe' }}>{isMr ? 'मुली' : 'Girl'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {casteRows.map((caste) => {
                      const rowBoys = CLASS_OPTIONS.reduce((sum, cls) => sum + countCell(caste, cls, 'Male'), 0)
                      const rowGirls = CLASS_OPTIONS.reduce((sum, cls) => sum + countCell(caste, cls, 'Female'), 0)
                      return (
                        <tr key={caste}>
                          <td style={{ textAlign: 'left', fontWeight: 600 }}>{caste}</td>
                          {CLASS_OPTIONS.map((cls) => (
                            <>
                              <td key={`${caste}-${cls}-b`} style={{ borderLeft: '1px solid #f1f5f9' }}>{countCell(caste, cls, 'Male')}</td>
                              <td key={`${caste}-${cls}-g`}>{countCell(caste, cls, 'Female')}</td>
                            </>
                          ))}
                          <td style={{ borderLeft: '2px solid #cbd5e1', fontWeight: 600 }}>{rowBoys}</td>
                          <td style={{ fontWeight: 600 }}>{rowGirls}</td>
                          <td style={{ fontWeight: 700, color: '#0f4c81' }}>{rowBoys + rowGirls}</td>
                        </tr>
                      )
                    })}
                    <tr style={{ background: '#f8fafc', fontWeight: 700 }}>
                      <td style={{ textAlign: 'left' }}>{isMr ? 'एकूण' : 'Total'}</td>
                      {CLASS_OPTIONS.map((cls) => {
                        const b = casteRows.reduce((s, c) => s + countCell(c, cls, 'Male'), 0)
                        const g = casteRows.reduce((s, c) => s + countCell(c, cls, 'Female'), 0)
                        return (
                          <>
                            <td key={`tot-${cls}-b`} style={{ borderLeft: '1px solid #e2e8f0' }}>{b}</td>
                            <td key={`tot-${cls}-g`}>{g}</td>
                          </>
                        )
                      })}
                      {(() => {
                        const allB = casteRows.reduce((s, c) => s + CLASS_OPTIONS.reduce((cs, cls) => cs + countCell(c, cls, 'Male'), 0), 0)
                        const allG = casteRows.reduce((s, c) => s + CLASS_OPTIONS.reduce((cs, cls) => cs + countCell(c, cls, 'Female'), 0), 0)
                        return (
                          <>
                            <td style={{ borderLeft: '2px solid #cbd5e1' }}>{allB}</td>
                            <td>{allG}</td>
                            <td style={{ color: '#0f4c81' }}>{allB + allG}</td>
                          </>
                        )
                      })()}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )
        })() : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '1.25rem',
          }}
        >
          {[
            {
              title: 'Leaving Certificate',
              desc: 'Prepare and print student leaving certificates.',
            },
            {
              title: 'Bonafide',
              desc: 'Generate bonafide certificates for students.',
            },
            {
              title: 'Nirgam Report',
              desc: 'View and print student Nirgam records.',
            },
            {
              title: 'Outward Report',
              desc: 'Manage and view school outward records.',
            },
            {
              title: 'Caste Report',
              desc: 'View student records by caste.',
            },
            {
              title: 'Minority Report',
              desc: 'View student minority-category records.',
            },
          ].map((item) => (
            <div
              key={item.title}
              onClick={() => {
                if (item.title === 'Leaving Certificate') setSelectedReport('lc')
                if (item.title === 'Outward Report') setSelectedReport('outward')
                if (item.title === 'Bonafide') setSelectedReport('bonafide')
                if (item.title === 'Nirgam Report') setSelectedReport('nirgam')
                if (item.title === 'Caste Report') setSelectedReport('caste')
                if (item.title === 'Minority Report') setSelectedReport('minority')
              }}
              style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '14px',
                padding: '1.25rem 1.4rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
                boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
                cursor: 'pointer',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '10px',
                    background: '#eff6ff',
                    color: '#0f4c81',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <FileText size={20} />
                </div>
                <div>
                  <h4 style={{ margin: '0 0 0.25rem', fontSize: '1rem', color: '#0f172a' }}>
                    {item.title}
                  </h4>
                  <p style={{ margin: 0, fontSize: '0.85rem', color: '#64748b' }}>
                    {item.desc}
                  </p>
                </div>
              </div>
              <span style={{ color: '#0f4c81', fontSize: '1.1rem', fontWeight: 600 }}>→</span>
            </div>
          ))}
        </div>
        )
      ) : activeSubTab === 'forms' ? (
        selectedForm === 'shifaras' ? (() => {
          const isMr = localStorage.getItem('language') === 'mr'
          if (shifarasView === 'saved') {
            return (
              <div className="student-directory-card" style={{ padding: '1.25rem 1.5rem', maxWidth: '920px', margin: '0 auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#0f172a' }}>
                    Saved Shifaras Forms ({issuedShifaras.length})
                  </h3>
                  <button type="button" className="btn-secondary-student" onClick={() => setShifarasView('form')}>
                    <Plus size={15} /> New Shifaras
                  </button>
                </div>
                <div className="student-table-wrap">
                  <table className="student-table">
                    <thead>
                      <tr>
                        <th>GR No</th>
                        <th>Student Name</th>
                        <th>Class &amp; Div</th>
                        <th>Reason</th>
                        <th>Date</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {issuedShifaras.length === 0 ? (
                        <tr><td colSpan={6} style={{ textAlign: 'center', color: '#64748b', padding: '1rem' }}>No Shifaras Forms saved yet.</td></tr>
                      ) : issuedShifaras.map((rec) => (
                        <tr key={rec.id}>
                          <td className="mono-cell">{rec.registerNo || '—'}</td>
                          <td><strong>{rec.studentName || '—'}</strong></td>
                          <td>{rec.classDiv || '—'}</td>
                          <td>{rec.reason || '—'}</td>
                          <td className="mono-cell">{rec.date || '—'}</td>
                          <td>
                            <div className="table-actions">
                              <button type="button" className="icon-btn danger" title="Remove" onClick={() => saveIssuedShifaras(issuedShifaras.filter((x) => x.id !== rec.id))}>
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          }
          return (
            <div className="student-directory-card" style={{ padding: '1.25rem 1.5rem', maxWidth: '920px', margin: '0 auto' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                <h2 style={{ margin: 0, color: '#0f4c81', fontSize: '1.25rem' }}>
                  {isMr ? 'शिफारस पत्र (Shifaras Form)' : 'Shifaras Form (Recommendation Letter)'}
                </h2>
                <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
                  <button type="button" className="btn-secondary-student" onClick={() => setShifarasView('saved')}>
                    Saved ({issuedShifaras.length})
                  </button>
                  <button
                    type="button"
                    className="btn-primary-student"
                    onClick={() => {
                      if (shifarasForm.studentName || shifarasForm.registerNo) {
                        saveIssuedShifaras([{ id: `shif-${Date.now()}`, ...shifarasForm }, ...issuedShifaras])
                      }
                      const win = window.open('', '_blank', 'width=820,height=860')
                    if (!win) return
                    win.document.write(`
                      <!doctype html>
                      <html>
                        <head>
                          <title>Shifaras Form - ${shifarasForm.studentName || 'Student'}</title>
                          <style>
                            body { font-family: Georgia, serif; margin: 0; padding: 34px; color: #0f172a; background: #fff; }
                            .cert { border: 3px double #0f4c81; padding: 30px 36px; max-width: 700px; margin: 0 auto; }
                            .header { text-align: center; border-bottom: 2px solid #0f4c81; padding-bottom: 14px; margin-bottom: 22px; }
                            .school { font-size: 24px; font-weight: 700; color: #0f4c81; text-transform: uppercase; letter-spacing: 0.04em; }
                            .sub { font-size: 12px; color: #475569; margin-top: 4px; }
                            .title { display: inline-block; margin-top: 12px; padding: 6px 22px; background: #0f4c81; color: #fff; font-size: 15px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; border-radius: 4px; }
                            .meta { display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 18px; font-family: system-ui, sans-serif; }
                            .body-text { font-size: 15px; line-height: 1.85; margin: 16px 0 22px; text-align: justify; }
                            table { width: 100%; border-collapse: collapse; font-family: system-ui, sans-serif; font-size: 13px; margin-bottom: 22px; }
                            td { padding: 8px 12px; border: 1px solid #cbd5e1; }
                            td.lbl { width: 40%; font-weight: 600; background: #f8fafc; color: #334155; }
                            .sigs { display: flex; justify-content: space-between; margin-top: 56px; font-family: system-ui, sans-serif; font-size: 13px; font-weight: 600; }
                            .sig-line { border-top: 1px solid #334155; padding-top: 6px; width: 190px; text-align: center; }
                          </style>
                        </head>
                        <body>
                          <div class="cert">
                            <div class="header">
                              <div class="school">Northstar School</div>
                              <div class="sub">Central Student Records &amp; Academic Administration</div>
                              <div class="title">${isMr ? 'शिफारस पत्र / Shifaras Form' : 'Recommendation Letter (Shifaras Form)'}</div>
                            </div>
                            <div class="meta">
                              <div><strong>GR No:</strong> ${shifarasForm.registerNo || '—'}</div>
                              <div><strong>Date:</strong> ${shifarasForm.date || '—'}</div>
                            </div>
                            <div class="body-text">
                              This is to certify and recommend that <strong>${shifarasForm.studentName || '—'}</strong>,
                              son/daughter of <strong>${shifarasForm.parentName || '—'}</strong>,
                              studying in Class <strong>${shifarasForm.classDiv || '—'}</strong>
                              during Academic Year <strong>${shifarasForm.academicYear || '—'}</strong>,
                              bears a <strong>${shifarasForm.conduct}</strong> conduct and <strong>${shifarasForm.progress}</strong> academic progress.
                              This recommendation is issued for <strong>${shifarasForm.reason || '—'}</strong>.
                            </div>
                            <table>
                              <tr><td class="lbl">Student Name</td><td><strong>${shifarasForm.studentName || '—'}</strong></td></tr>
                              <tr><td class="lbl">Father / Mother Name</td><td>${shifarasForm.parentName || '—'}</td></tr>
                              <tr><td class="lbl">Class &amp; Division</td><td>${shifarasForm.classDiv || '—'}</td></tr>
                              <tr><td class="lbl">Date of Birth</td><td>${shifarasForm.dob || '—'}</td></tr>
                              <tr><td class="lbl">Progress / Conduct</td><td>${shifarasForm.progress} / ${shifarasForm.conduct}</td></tr>
                              <tr><td class="lbl">Remarks</td><td>${shifarasForm.remarks || '—'}</td></tr>
                            </table>
                            <div class="sigs">
                              <div class="sig-line">Class Teacher</div>
                              <div class="sig-line">Principal / Headmaster</div>
                            </div>
                          </div>
                          <script>setTimeout(() => { window.print(); }, 300);</script>
                        </body>
                      </html>
                    `)
                    win.document.close()
                  }}
                >
                  <Printer size={15} /> {isMr ? 'प्रिंट' : 'Print'}
                </button>
                </div>
              </div>

              <div className="cert-form-grid">
                <div className="cert-form-row">
                  <label>{isMr ? 'विद्यार्थ्याचे नाव' : 'Student Name'}</label>
                  <div style={{ position: 'relative', width: '100%' }}>
                    <input
                      type="text"
                      placeholder={isMr ? 'नाव किंवा GR No ने शोधा...' : 'Search by Name or GR No...'}
                      value={shifarasForm.studentName}
                      onFocus={() => setShowShifarasDropdown(true)}
                      onBlur={() => setTimeout(() => setShowShifarasDropdown(false), 150)}
                      onChange={(e) => {
                        setShifarasForm((p) => ({ ...p, studentName: e.target.value }))
                        setShowShifarasDropdown(true)
                      }}
                    />
                    {showShifarasDropdown && (
                      <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 20, background: '#fff', border: '1px solid #cbd5e1', borderRadius: '8px', marginTop: '4px', maxHeight: '200px', overflowY: 'auto', boxShadow: '0 8px 20px rgba(15, 23, 42, 0.12)' }}>
                        {students
                          .filter((s) => `${s.firstName} ${s.middleName} ${s.lastName} ${s.registerNo} ${s.currentClass}`.toLowerCase().includes(shifarasForm.studentName.trim().toLowerCase()))
                          .map((s) => {
                            const fullName = `${s.firstName} ${s.middleName ? `${s.middleName} ` : ''}${s.lastName}`
                            return (
                              <button
                                key={s.id}
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault()
                                  setShifarasForm((p) => ({
                                    ...p,
                                    studentName: fullName,
                                    parentName: s.fatherName || s.motherName || '',
                                    classDiv: `${s.currentClass}${s.division ? ` - ${s.division}` : ''}`,
                                    academicYear: s.educationalYear || '2026-27',
                                    registerNo: s.registerNo || '',
                                    dob: s.dob || '',
                                  }))
                                  setShowShifarasDropdown(false)
                                }}
                                style={{ display: 'block', width: '100%', textAlign: 'left', padding: '0.55rem 0.75rem', border: 'none', borderBottom: '1px solid #f1f5f9', background: '#fff', cursor: 'pointer', fontSize: '0.86rem', color: '#0f172a' }}
                              >
                                <strong>{fullName}</strong> <span style={{ color: '#64748b' }}>({s.registerNo} · {s.currentClass}{s.division ? `-${s.division}` : ''})</span>
                              </button>
                            )
                          })}
                      </div>
                    )}
                  </div>
                </div>
                <div className="cert-form-row"><label>{isMr ? 'पालकांचे नाव' : 'Father / Mother Name'}</label><input type="text" value={shifarasForm.parentName} onChange={(e) => setShifarasForm((p) => ({ ...p, parentName: e.target.value }))} /></div>
                <div className="cert-form-row"><label>{isMr ? 'इयत्ता व तुकडी' : 'Class & Division'}</label><input type="text" value={shifarasForm.classDiv} onChange={(e) => setShifarasForm((p) => ({ ...p, classDiv: e.target.value }))} /></div>
                <div className="cert-form-row"><label>{isMr ? 'शैक्षणिक वर्ष' : 'Academic Year'}</label><input type="text" value={shifarasForm.academicYear} onChange={(e) => setShifarasForm((p) => ({ ...p, academicYear: e.target.value }))} /></div>
                <div className="cert-form-row"><label>{isMr ? 'जनरल रजिस्टर क्र.' : 'General Register No.'}</label><input type="text" value={shifarasForm.registerNo} onChange={(e) => setShifarasForm((p) => ({ ...p, registerNo: e.target.value }))} /></div>
                <div className="cert-form-row"><label>{isMr ? 'जन्मतारीख' : 'Date of Birth'}</label><input type="date" value={shifarasForm.dob} onChange={(e) => setShifarasForm((p) => ({ ...p, dob: e.target.value }))} /></div>
                <div className="cert-form-row">
                  <label>{isMr ? 'प्रगती' : 'Progress'}</label>
                  <select value={shifarasForm.progress} onChange={(e) => setShifarasForm((p) => ({ ...p, progress: e.target.value }))}>
                    {['Excellent', 'Very Good', 'Good', 'Satisfactory'].map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
                <div className="cert-form-row">
                  <label>{isMr ? 'वर्तणूक' : 'Conduct'}</label>
                  <select value={shifarasForm.conduct} onChange={(e) => setShifarasForm((p) => ({ ...p, conduct: e.target.value }))}>
                    {['Excellent', 'Very Good', 'Good', 'Satisfactory'].map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
                <div className="cert-form-row">
                  <label>{isMr ? 'शिफारसीचे कारण' : 'Reason for Recommendation'}</label>
                  <select value={shifarasForm.reason} onChange={(e) => setShifarasForm((p) => ({ ...p, reason: e.target.value }))}>
                    {['Scholarship', 'Higher Studies', 'Admission', 'Hostel', 'Other'].map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
                <div className="cert-form-row"><label>{isMr ? 'दिनांक' : 'Date'}</label><input type="date" value={shifarasForm.date} onChange={(e) => setShifarasForm((p) => ({ ...p, date: e.target.value }))} /></div>
                <div className="cert-form-row"><label>{isMr ? 'शेरा' : 'Remarks'}</label><input type="text" value={shifarasForm.remarks} onChange={(e) => setShifarasForm((p) => ({ ...p, remarks: e.target.value }))} /></div>
              </div>
            </div>
          )
        })() : selectedForm === 'admission' ? (
          <div className="student-directory-card" style={{ padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
              <button
                type="button"
                className="btn-secondary-student"
                onClick={() => setSelectedForm(null)}
              >
                <ArrowLeft size={15} /> Back to Forms
              </button>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button
                  type="button"
                  className="btn-secondary-student"
                  onClick={() => {
                    const win = window.open('', '_blank', 'width=420,height=520')
                    if (!win) return
                    win.document.write(`
                      <!doctype html>
                      <html>
                        <head>
                          <title>Print Admission QR</title>
                          <style>
                            body { font-family: system-ui, sans-serif; display: flex; justify-content: center; align-items: center; min-height: 100vh; margin: 0; background: #ffffff; }
                            .card { border: 2px solid #0f4c81; border-radius: 20px; overflow: hidden; text-align: center; width: 460px; box-shadow: 0 4px 16px rgba(15, 76, 129, 0.12); }
                            .header { background: #0f4c81; color: #ffffff; padding: 18px 20px; }
                            .school { font-size: 13px; text-transform: uppercase; letter-spacing: 0.08em; opacity: 0.9; margin-bottom: 4px; }
                            .title { font-size: 22px; font-weight: 700; margin: 0; }
                            .qr-wrap { padding: 20px; background: #ffffff; }
                            iframe { width: 420px; height: 480px; border: none; display: block; margin: 0 auto; overflow: hidden; }
                            .footer { background: #eff6ff; color: #0f4c81; padding: 14px 20px; font-size: 14px; font-weight: 600; border-top: 1px solid #dbeafe; }
                            @media print { body { min-height: 100vh; } }
                          </style>
                        </head>
                        <body>
                          <div class="card">
                            <div class="header">
                              <div class="school">Northstar School</div>
                              <div class="title">Admission Form QR</div>
                            </div>
                            <div class="qr-wrap">
                              <iframe src="${window.location.origin}/admission-qr.pdf#toolbar=0&navpanes=0&scrollbar=0&view=Fit" scrolling="no"></iframe>
                            </div>
                            <div class="footer">Scan with Mobile Camera to Fill Admission Form</div>
                          </div>
                          <script>
                            setTimeout(() => { window.print(); }, 600);
                          </script>
                        </body>
                      </html>
                    `)
                    win.document.close()
                  }}
                >
                  <Printer size={15} /> Print QR
                </button>
                <button
                  type="button"
                  className="btn-primary-student"
                  onClick={() => {
                    setSelectedForm(null)
                    setSearchParams({})
                    setView('add')
                  }}
                >
                  <UserPlus size={15} /> Fill Admission Form
                </button>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'stretch', gap: '1.5rem', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: '260px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1rem' }}>
                <div>
                  <h3 style={{ margin: '0 0 0.4rem', color: '#0f172a', fontSize: '1.15rem' }}>Admission Form &amp; QR</h3>
                  <p style={{ margin: 0, color: '#64748b', fontSize: '0.9rem', lineHeight: 1.5 }}>
                    Share or display this QR code for parents and students to scan and open the Admission Form directly.
                  </p>
                </div>
                <div
                  style={{
                    background: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    borderRadius: '12px',
                    padding: '1rem 1.15rem',
                    display: 'grid',
                    gap: '0.55rem',
                    fontSize: '0.86rem',
                    color: '#334155',
                  }}
                >
                  <div><strong>1. Scan QR:</strong> Open camera or QR scanner on mobile.</div>
                  <div><strong>2. Fill Details:</strong> Complete student, parent &amp; document details.</div>
                  <div><strong>3. Auto Roll No:</strong> Roll number is assigned alphabetically by surname.</div>
                </div>
              </div>
              <div
                style={{
                  width: '215px',
                  border: '1px solid #e2e8f0',
                  borderRadius: '14px',
                  overflow: 'hidden',
                  background: '#ffffff',
                  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.06)',
                  flexShrink: 0,
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <div
                  style={{
                    padding: '0.5rem 0.75rem',
                    background: '#eff6ff',
                    borderBottom: '1px solid #dbeafe',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    color: '#0f4c81',
                    textAlign: 'center',
                    letterSpacing: '0.02em',
                  }}
                >
                  SCAN ADMISSION QR
                </div>
                <div style={{ width: '100%', height: '245px', overflow: 'hidden' }}>
                  <iframe
                    src="/admission-qr.pdf#toolbar=0&navpanes=0&scrollbar=0&view=Fit"
                    title="Admission Form QR"
                    scrolling="no"
                    style={{
                      width: 'calc(100% + 18px)',
                      height: '255px',
                      border: 'none',
                      display: 'block',
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        ) : selectedReport === 'bonafide' ? (
          bonafideView === 'saved' ? (() => {
            const filteredBonafides = issuedBonafides.filter((rec) => {
              const cls = rec.className || ''
              const matchClass = bonafideClassFilter === 'All' || cls.startsWith(bonafideClassFilter)
              const matchDiv = bonafideDivFilter === 'All' || cls.includes(`- ${bonafideDivFilter}`) || cls.endsWith(bonafideDivFilter)
              return matchClass && matchDiv
            })
            return (
              <div className="student-directory-card" style={{ padding: '1.25rem 1.5rem', maxWidth: '920px', margin: '0 auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#0f172a' }}>
                    Issued Bonafide Certificates ({filteredBonafides.length})
                  </h3>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <select
                      value={bonafideClassFilter}
                      onChange={(e) => setBonafideClassFilter(e.target.value)}
                      style={{ padding: '0.35rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.84rem', background: '#fff' }}
                    >
                      <option value="All">All Classes</option>
                      {CLASS_OPTIONS.map((cls) => (
                        <option key={cls} value={cls}>Class {cls}</option>
                      ))}
                    </select>
                    <select
                      value={bonafideDivFilter}
                      onChange={(e) => setBonafideDivFilter(e.target.value)}
                      style={{ padding: '0.35rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.84rem', background: '#fff' }}
                    >
                      <option value="All">All Divisions</option>
                      {['A', 'B', 'C', 'D'].map((d) => (
                        <option key={d} value={d}>Div {d}</option>
                      ))}
                    </select>
                    <button type="button" className="btn-secondary-student" onClick={() => setBonafideView('form')}>
                      <Plus size={15} /> New Bonafide
                    </button>
                  </div>
                </div>
                <div className="student-table-wrap">
                  <table className="student-table">
                    <thead>
                      <tr>
                        <th>Register No</th>
                        <th>Student Name</th>
                        <th>Class</th>
                        <th>Issued Date</th>
                        <th>Reason</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredBonafides.length === 0 ? (
                        <tr>
                          <td colSpan={6} style={{ textAlign: 'center', color: '#64748b', padding: '1rem' }}>
                            No Bonafide Certificates found for selected Class / Division.
                          </td>
                        </tr>
                      ) : filteredBonafides.map((rec) => (
                        <tr key={rec.id}>
                          <td className="mono-cell">{rec.registerNo || '—'}</td>
                          <td><strong>{rec.searchName || '—'}</strong></td>
                          <td>{rec.className || '—'}</td>
                          <td className="mono-cell">{rec.issuedDate || '—'}</td>
                          <td>{rec.reason || '—'}</td>
                          <td>
                            <div className="table-actions">
                              <button type="button" className="icon-btn" title="Re-Print Bonafide" onClick={() => printBonafideDocument(rec)}>
                                <Printer size={15} />
                              </button>
                              <button type="button" className="icon-btn danger" title="Remove Record" onClick={() => saveIssuedBonafides(issuedBonafides.filter((x) => x.id !== rec.id))}>
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          })() : (
          <div style={{ display: 'grid', gap: '1.25rem', maxWidth: '920px', margin: '0 auto' }}>
          <div className="student-directory-card" style={{ padding: '1.25rem 1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '0.6rem', marginBottom: '0.75rem' }}>
              <button type="button" className="btn-secondary-student" onClick={() => setBonafideView('saved')}>
                Saved ({issuedBonafides.length})
              </button>
              <button
                type="button"
                className="btn-primary-student"
                onClick={() => {
                  const rec = {
                    id: `bon-${Date.now()}`,
                    ...bonafideForm,
                    issuedDate: new Date().toISOString().slice(0, 10),
                  }
                  if (rec.registerNo || rec.searchName) {
                    saveIssuedBonafides([rec, ...issuedBonafides])
                  }
                  printBonafideDocument(rec)
                }}
              >
                <Printer size={15} /> Print Bonafide
              </button>
            </div>

            <h2 style={{ textAlign: 'center', color: '#0f4c81', margin: '0 0 1rem', fontSize: '1.25rem' }}>
              Bonafide Certificate
            </h2>

            <div className="cert-form-grid">
              {[
                { label: 'Register No', key: 'registerNo' as const, placeholder: '' },
                { label: 'Name', key: 'searchName' as const, placeholder: 'Search by name...' },
                { label: "Mother's Name", key: 'motherName' as const, placeholder: '' },
                { label: 'Religion', key: 'religion' as const, placeholder: '' },
                { label: 'Class', key: 'className' as const, placeholder: '' },
                { label: 'Academic Year', key: 'academicYear' as const, placeholder: '' },
                { label: 'DOB', key: 'dob' as const, placeholder: '' },
                { label: 'O.W. No.', key: 'owNo' as const, placeholder: 'Temporary O.W.No change, no change to the database.' },
              ].map((field) => (
                <div key={field.key} className="cert-form-row">
                  <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>{field.label}</label>
                  <div style={{ position: 'relative', width: '100%' }}>
                    <input
                      type="text"
                      placeholder={field.placeholder}
                      value={bonafideForm[field.key]}
                      onFocus={() => {
                        if (field.key === 'searchName') setShowBonafideNameDropdown(true)
                      }}
                      onBlur={() => {
                        if (field.key === 'searchName') setTimeout(() => setShowBonafideNameDropdown(false), 150)
                      }}
                      onChange={(e) => {
                        const val = e.target.value
                        setBonafideForm((prev) => ({ ...prev, [field.key]: val }))
                        if (field.key === 'searchName') setShowBonafideNameDropdown(true)
                      }}
                      style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }}
                    />
                    {field.key === 'searchName' && showBonafideNameDropdown && (
                      <div
                        style={{
                          position: 'absolute',
                          top: '100%',
                          left: 0,
                          right: 0,
                          zIndex: 20,
                          background: '#ffffff',
                          border: '1px solid #cbd5e1',
                          borderRadius: '8px',
                          marginTop: '4px',
                          maxHeight: '200px',
                          overflowY: 'auto',
                          boxShadow: '0 8px 20px rgba(15, 23, 42, 0.12)',
                        }}
                      >
                        {students
                          .filter((s) =>
                            `${s.firstName} ${s.middleName} ${s.lastName} ${s.registerNo}`
                              .toLowerCase()
                              .includes(bonafideForm.searchName.trim().toLowerCase())
                          )
                          .map((s) => {
                            const fullName = `${s.firstName} ${s.middleName ? `${s.middleName} ` : ''}${s.lastName}`
                            return (
                              <button
                                key={s.id}
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault()
                                  setBonafideForm((prev) => ({
                                    ...prev,
                                    registerNo: s.registerNo,
                                    searchName: fullName,
                                    motherName: s.motherName || '',
                                    religion: s.religion || '',
                                    className: `${s.currentClass}${s.division ? ` - ${s.division}` : ''}`,
                                    academicYear: s.educationalYear || '2026-27',
                                    dob: s.dob || '',
                                  }))
                                  setShowBonafideNameDropdown(false)
                                }}
                                style={{
                                  display: 'block',
                                  width: '100%',
                                  textAlign: 'left',
                                  padding: '0.55rem 0.75rem',
                                  border: 'none',
                                  borderBottom: '1px solid #f1f5f9',
                                  background: '#ffffff',
                                  cursor: 'pointer',
                                  fontSize: '0.86rem',
                                  color: '#0f172a',
                                }}
                              >
                                <strong>{fullName}</strong>{' '}
                                <span style={{ color: '#64748b' }}>
                                  ({s.registerNo} · {s.currentClass}{s.division ? `-${s.division}` : ''})
                                </span>
                              </button>
                            )
                          })}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Reason</label>
                <select
                  value={bonafideForm.reason}
                  onChange={(e) => setBonafideForm((prev) => ({ ...prev, reason: e.target.value }))}
                  style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', background: '#ffffff', width: '100%' }}
                >
                  {['To avail of travel benefits', 'Scholarship', 'Bank Account', 'Passport / ID', 'Other'].map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.86rem', color: '#334155', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={bonafideForm.showOwNo}
                  onChange={(e) => setBonafideForm((prev) => ({ ...prev, showOwNo: e.target.checked }))}
                />
                Show O.W. No. on Certificate
              </label>
            </div>
          </div>
          </div>
          )
        ) : selectedReport === 'nirgam' ? (
          nirgamView === 'saved' ? (() => {
            const filteredNirgams = issuedNirgams.filter((rec) => {
              const cls = rec.className || ''
              const matchClass = nirgamClassFilter === 'All' || cls.startsWith(nirgamClassFilter)
              const matchDiv = nirgamDivFilter === 'All' || cls.includes(`- ${nirgamDivFilter}`) || cls.endsWith(nirgamDivFilter)
              return matchClass && matchDiv
            })
            return (
              <div className="student-directory-card" style={{ padding: '1.25rem 1.5rem', maxWidth: '920px', margin: '0 auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#0f172a' }}>
                    Issued Nirgam Reports ({filteredNirgams.length})
                  </h3>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <select value={nirgamClassFilter} onChange={(e) => setNirgamClassFilter(e.target.value)} style={{ padding: '0.35rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.84rem', background: '#fff' }}>
                      <option value="All">All Classes</option>
                      {CLASS_OPTIONS.map((cls) => <option key={cls} value={cls}>Class {cls}</option>)}
                    </select>
                    <select value={nirgamDivFilter} onChange={(e) => setNirgamDivFilter(e.target.value)} style={{ padding: '0.35rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.84rem', background: '#fff' }}>
                      <option value="All">All Divisions</option>
                      {['A', 'B', 'C', 'D'].map((d) => <option key={d} value={d}>Div {d}</option>)}
                    </select>
                    <button type="button" className="btn-secondary-student" onClick={() => setNirgamView('form')}>
                      <Plus size={15} /> New Nirgam
                    </button>
                  </div>
                </div>
                <div className="student-table-wrap">
                  <table className="student-table">
                    <thead>
                      <tr>
                        <th>Register No</th>
                        <th>Student Name</th>
                        <th>Class</th>
                        <th>Nirgam Date</th>
                        <th>Reason</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredNirgams.length === 0 ? (
                        <tr><td colSpan={6} style={{ textAlign: 'center', color: '#64748b', padding: '1rem' }}>No Nirgam Reports found.</td></tr>
                      ) : filteredNirgams.map((rec) => (
                        <tr key={rec.id}>
                          <td className="mono-cell">{rec.registerNo || '—'}</td>
                          <td><strong>{rec.searchName || '—'}</strong></td>
                          <td>{rec.className || '—'}</td>
                          <td className="mono-cell">{rec.nirgamDate || '—'}</td>
                          <td>{rec.reason || '—'}</td>
                          <td>
                            <div className="table-actions">
                              <button type="button" className="icon-btn" title="Re-Print" onClick={() => printNirgamDocument(rec)}><Printer size={15} /></button>
                              <button type="button" className="icon-btn danger" title="Remove" onClick={() => saveIssuedNirgams(issuedNirgams.filter((x) => x.id !== rec.id))}><Trash2 size={15} /></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          })() : (
          <div className="student-directory-card" style={{ padding: '1.25rem 1.5rem', maxWidth: '920px', margin: '0 auto' }}>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.75rem' }}>
              <button type="button" className="btn-secondary-student" onClick={() => setNirgamView('saved')}>
                Saved ({issuedNirgams.length})
              </button>
            </div>
            <h2 style={{ textAlign: 'center', color: '#0f4c81', margin: '0 0 1rem', fontSize: '1.25rem' }}>
              Nirgam Report
            </h2>

            <div className="cert-form-grid">
              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Register No</label>
                <input type="text" value={nirgamForm.registerNo} onChange={(e) => setNirgamForm((p) => ({ ...p, registerNo: e.target.value }))} style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }} />
              </div>

              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Name</label>
                <div style={{ position: 'relative', width: '100%' }}>
                  <input
                    type="text"
                    placeholder="Search by name..."
                    value={nirgamForm.searchName}
                    onFocus={() => setShowNirgamNameDropdown(true)}
                    onBlur={() => setTimeout(() => setShowNirgamNameDropdown(false), 150)}
                    onChange={(e) => {
                      setNirgamForm((p) => ({ ...p, searchName: e.target.value }))
                      setShowNirgamNameDropdown(true)
                    }}
                    style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }}
                  />
                  {showNirgamNameDropdown && (
                    <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 20, background: '#fff', border: '1px solid #cbd5e1', borderRadius: '8px', marginTop: '4px', maxHeight: '200px', overflowY: 'auto', boxShadow: '0 8px 20px rgba(15, 23, 42, 0.12)' }}>
                      {students
                        .filter((s) => `${s.firstName} ${s.middleName} ${s.lastName} ${s.registerNo}`.toLowerCase().includes(nirgamForm.searchName.trim().toLowerCase()))
                        .map((s) => {
                          const fullName = `${s.firstName} ${s.middleName ? `${s.middleName} ` : ''}${s.lastName}`
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault()
                                setNirgamForm((p) => ({
                                  ...p,
                                  registerNo: s.registerNo,
                                  searchName: fullName,
                                  className: `${s.currentClass}${s.division ? ` - ${s.division}` : ''}`,
                                }))
                                setShowNirgamNameDropdown(false)
                              }}
                              style={{ display: 'block', width: '100%', textAlign: 'left', padding: '0.55rem 0.75rem', border: 'none', borderBottom: '1px solid #f1f5f9', background: '#fff', cursor: 'pointer', fontSize: '0.86rem', color: '#0f172a' }}
                            >
                              <strong>{fullName}</strong> <span style={{ color: '#64748b' }}>({s.registerNo} · {s.currentClass}{s.division ? `-${s.division}` : ''})</span>
                            </button>
                          )
                        })}
                    </div>
                  )}
                </div>
              </div>

              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Class</label>
                <input type="text" value={nirgamForm.className} onChange={(e) => setNirgamForm((p) => ({ ...p, className: e.target.value }))} style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }} />
              </div>

              {[
                { label: 'Conduct', key: 'conduct' as const, options: ['Excellent', 'Very Good', 'Good', 'Satisfactory'] },
                { label: 'Reason', key: 'reason' as const, options: ['Graduated', "Parent's Request", 'Transfer', 'Higher Studies', 'Other'] },
                { label: 'Remark', key: 'remark' as const, options: ['Going Elsewhere', 'Passed & Promoted', 'Completed Course', 'Other'] },
              ].map((sel) => (
                <div key={sel.key} className="cert-form-row">
                  <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>{sel.label}</label>
                  <select value={nirgamForm[sel.key]} onChange={(e) => setNirgamForm((p) => ({ ...p, [sel.key]: e.target.value }))} style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', background: '#fff', width: '100%' }}>
                    {sel.options.map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
              ))}

              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Nirgam Date</label>
                <input type="date" value={nirgamForm.nirgamDate} onChange={(e) => setNirgamForm((p) => ({ ...p, nirgamDate: e.target.value }))} style={{ padding: '0.45rem 0.65rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }} />
              </div>

              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Certificate Print Date</label>
                <input type="date" value={nirgamForm.certificatePrintDate} onChange={(e) => setNirgamForm((p) => ({ ...p, certificatePrintDate: e.target.value }))} style={{ padding: '0.45rem 0.65rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }} />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '1.25rem' }}>
              <button
                type="button"
                className="btn-primary-student"
                onClick={() => {
                  const rec = { id: `nir-${Date.now()}`, ...nirgamForm }
                  if (rec.registerNo || rec.searchName) {
                    saveIssuedNirgams([rec, ...issuedNirgams])
                  }
                  printNirgamDocument(rec)
                }}
              >
                <Printer size={15} /> Print
              </button>
            </div>
          </div>
          )
        ) : selectedReport === 'minority' ? (() => {
          const filteredMinority = students.filter((s) => {
            const rel = (s.religion || '').trim().toLowerCase()
            const isMinority = rel !== '' && rel !== 'hindu'
            const matchGender = minorityGender === 'All' || s.gender === minorityGender
            const matchClass = !minorityClass || s.currentClass === minorityClass
            const matchDiv = !minorityDiv || s.division === minorityDiv
            return isMinority && matchGender && matchClass && matchDiv
          })
          return (
            <div className="student-directory-card student-admission-print-area" style={{ padding: '1.25rem 1.5rem' }}>
              <h2 style={{ textAlign: 'center', color: '#0f4c81', margin: '0 0 1rem', fontSize: '1.25rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.65rem' }}>
                Minority Report
              </h2>
              <div className="file-header-actions" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.85rem' }}>
                <button type="button" className="btn-primary-student" onClick={() => { setMinorityGender('All'); setMinorityClass(''); setMinorityDiv('') }}>
                  Clear
                </button>
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155' }}>
                    Select Gender{' '}
                    <select value={minorityGender} onChange={(e) => setMinorityGender(e.target.value)} style={{ marginLeft: '0.35rem', padding: '0.4rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#fff' }}>
                      <option value="All">All</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                  </label>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155' }}>
                    Select Class{' '}
                    <select value={minorityClass} onChange={(e) => setMinorityClass(e.target.value)} style={{ marginLeft: '0.35rem', padding: '0.4rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#fff' }}>
                      <option value="">Select</option>
                      {CLASS_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </label>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155' }}>
                    Select Division{' '}
                    <select value={minorityDiv} onChange={(e) => setMinorityDiv(e.target.value)} style={{ marginLeft: '0.35rem', padding: '0.4rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#fff' }}>
                      <option value="">Select</option>
                      {['A', 'B', 'C', 'D'].map((d) => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </label>
                </div>
                <button type="button" className="btn-primary-student" onClick={() => window.print()}>
                  <Printer size={15} /> Print
                </button>
              </div>
              <div className="student-table-wrap">
                <table className="student-table">
                  <thead>
                    <tr>
                      <th>Register No</th>
                      <th>Student Name</th>
                      <th>Class &amp; Div</th>
                      <th>Gender</th>
                      <th>Religion</th>
                      <th>Category / Caste</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMinority.length === 0 ? (
                      <tr><td colSpan={6} style={{ textAlign: 'center', color: '#64748b', padding: '1.25rem' }}>No minority student records found.</td></tr>
                    ) : filteredMinority.map((s) => (
                      <tr key={s.id}>
                        <td className="mono-cell">{s.registerNo}</td>
                        <td><strong>{s.firstName} {s.middleName ? `${s.middleName} ` : ''}{s.lastName}</strong></td>
                        <td>{s.currentClass}{s.division ? ` - ${s.division}` : ''}</td>
                        <td>{s.gender || '—'}</td>
                        <td>{s.religion || '—'}</td>
                        <td>{s.category || s.caste || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )
        })() : selectedReport === 'caste' ? (() => {
          const isMr = localStorage.getItem('language') === 'mr'
          const divFiltered = students.filter((s) => casteDivFilter === 'All' || s.division === casteDivFilter)
          const defaultCastes = ['General', 'OBC', 'SC', 'ST', 'VJNT', 'SBC']
          const extraCastes = Array.from(new Set(divFiltered.map((s) => (s.category || s.caste || '').trim()).filter(Boolean)))
          const allCastes = Array.from(new Set([...defaultCastes, ...extraCastes]))
          const casteRows = casteCatFilter === 'All' ? allCastes : allCastes.filter((c) => c.toLowerCase() === casteCatFilter.toLowerCase())

          const countCell = (caste: string, cls: string, gender: 'Male' | 'Female') =>
            divFiltered.filter((s) => {
              const sCaste = (s.category || s.caste || 'General').trim()
              return sCaste.toLowerCase() === caste.toLowerCase() && s.currentClass === cls && s.gender === gender
            }).length

          return (
            <div className="student-directory-card student-admission-print-area" style={{ padding: '1.25rem 1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
                <h2 style={{ margin: 0, color: '#0f4c81', fontSize: '1.25rem' }}>
                  {isMr ? 'जातनिहाय विद्यार्थी अहवाल (Caste Wise Report)' : 'Caste Wise Report'}
                </h2>
                <div className="file-header-actions" style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <select
                    value={casteCatFilter}
                    onChange={(e) => setCasteCatFilter(e.target.value)}
                    style={{ padding: '0.45rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.88rem', background: '#fff' }}
                  >
                    <option value="All">{isMr ? 'सर्व जाती (All Castes)' : 'All Castes'}</option>
                    {allCastes.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <select
                    value={casteDivFilter}
                    onChange={(e) => setCasteDivFilter(e.target.value)}
                    style={{ padding: '0.45rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.88rem', background: '#fff' }}
                  >
                    <option value="">{isMr ? 'तुकडी निवडा (Select Division)' : 'Select Division'}</option>
                    <option value="All">{isMr ? 'सर्व तुकड्या (All Divisions)' : 'All Divisions'}</option>
                    {['A', 'B', 'C', 'D'].map((d) => (
                      <option key={d} value={d}>{isMr ? `तुकडी ${d}` : `Division ${d}`}</option>
                    ))}
                  </select>
                  <button type="button" className="btn-primary-student" onClick={() => window.print()}>
                    <Printer size={15} /> {isMr ? 'प्रिंट' : 'Print'}
                  </button>
                </div>
              </div>

              <div className="student-table-wrap" style={{ overflowX: 'auto' }}>
                <table className="student-table" style={{ fontSize: '0.8rem', textAlign: 'center', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: '#bfdbfe', color: '#0f172a' }}>
                      <th rowSpan={2} style={{ textAlign: 'center', verticalAlign: 'middle', border: '1px solid #64748b', background: '#bfdbfe' }}>{isMr ? 'जात / प्रवर्ग' : 'Caste'}</th>
                      {CLASS_OPTIONS.map((cls) => (
                        <th key={cls} colSpan={2} style={{ textAlign: 'center', border: '1px solid #64748b', background: '#bfdbfe' }}>{cls}</th>
                      ))}
                      <th colSpan={2} style={{ textAlign: 'center', border: '1px solid #64748b', background: '#bfdbfe' }}>{isMr ? 'एकूण' : 'Total'}</th>
                      <th rowSpan={2} style={{ textAlign: 'center', verticalAlign: 'middle', border: '1px solid #64748b', background: '#bfdbfe' }}>{isMr ? 'बेरीज' : 'Sum'}</th>
                    </tr>
                    <tr style={{ background: '#bfdbfe', color: '#0f172a' }}>
                      {CLASS_OPTIONS.map((cls) => (
                        <>
                          <th key={`${cls}-b`} style={{ border: '1px solid #64748b', padding: '0.35rem 0.4rem', background: '#bfdbfe' }}>{isMr ? 'मुले' : 'Boy'}</th>
                          <th key={`${cls}-g`} style={{ border: '1px solid #64748b', padding: '0.35rem 0.4rem', background: '#bfdbfe' }}>{isMr ? 'मुली' : 'Girl'}</th>
                        </>
                      ))}
                      <th style={{ border: '1px solid #64748b', padding: '0.35rem 0.4rem', background: '#bfdbfe' }}>{isMr ? 'मुले' : 'Boy'}</th>
                      <th style={{ border: '1px solid #64748b', padding: '0.35rem 0.4rem', background: '#bfdbfe' }}>{isMr ? 'मुली' : 'Girl'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {casteRows.map((caste) => {
                      const rowBoys = CLASS_OPTIONS.reduce((sum, cls) => sum + countCell(caste, cls, 'Male'), 0)
                      const rowGirls = CLASS_OPTIONS.reduce((sum, cls) => sum + countCell(caste, cls, 'Female'), 0)
                      return (
                        <tr key={caste}>
                          <td style={{ textAlign: 'left', fontWeight: 600 }}>{caste}</td>
                          {CLASS_OPTIONS.map((cls) => (
                            <>
                              <td key={`${caste}-${cls}-b`} style={{ borderLeft: '1px solid #f1f5f9' }}>{countCell(caste, cls, 'Male')}</td>
                              <td key={`${caste}-${cls}-g`}>{countCell(caste, cls, 'Female')}</td>
                            </>
                          ))}
                          <td style={{ borderLeft: '2px solid #cbd5e1', fontWeight: 600 }}>{rowBoys}</td>
                          <td style={{ fontWeight: 600 }}>{rowGirls}</td>
                          <td style={{ fontWeight: 700, color: '#0f4c81' }}>{rowBoys + rowGirls}</td>
                        </tr>
                      )
                    })}
                    <tr style={{ background: '#f8fafc', fontWeight: 700 }}>
                      <td style={{ textAlign: 'left' }}>{isMr ? 'एकूण' : 'Total'}</td>
                      {CLASS_OPTIONS.map((cls) => {
                        const b = casteRows.reduce((s, c) => s + countCell(c, cls, 'Male'), 0)
                        const g = casteRows.reduce((s, c) => s + countCell(c, cls, 'Female'), 0)
                        return (
                          <>
                            <td key={`tot-${cls}-b`} style={{ borderLeft: '1px solid #e2e8f0' }}>{b}</td>
                            <td key={`tot-${cls}-g`}>{g}</td>
                          </>
                        )
                      })}
                      {(() => {
                        const allB = casteRows.reduce((s, c) => s + CLASS_OPTIONS.reduce((cs, cls) => cs + countCell(c, cls, 'Male'), 0), 0)
                        const allG = casteRows.reduce((s, c) => s + CLASS_OPTIONS.reduce((cs, cls) => cs + countCell(c, cls, 'Female'), 0), 0)
                        return (
                          <>
                            <td style={{ borderLeft: '2px solid #cbd5e1' }}>{allB}</td>
                            <td>{allG}</td>
                            <td style={{ color: '#0f4c81' }}>{allB + allG}</td>
                          </>
                        )
                      })()}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )
        })() : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '1.25rem',
          }}
        >
          {[
            {
              key: 'admission' as const,
              title: 'Admission Forms',
              desc: 'Create and manage student admission forms.',
            },
            {
              key: 'shifaras' as const,
              title: 'Shifaras Form',
              desc: 'Prepare student recommendation forms.',
            },
            {
              key: 'form15a' as const,
              title: 'Form 15A',
              desc: 'Create and print Form 15A.',
            },
          ].map((item) => (
            <div
              key={item.title}
              onClick={() => {
                if (item.key === 'admission') setSelectedForm('admission')
                if (item.key === 'shifaras') setSelectedForm('shifaras')
              }}
              style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '14px',
                padding: '1.25rem 1.4rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
                boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
                cursor: 'pointer',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '10px',
                    background: '#eff6ff',
                    color: '#0f4c81',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <FileText size={20} />
                </div>
                <div>
                  <h4 style={{ margin: '0 0 0.25rem', fontSize: '1rem', color: '#0f172a' }}>
                    {item.title}
                  </h4>
                  <p style={{ margin: 0, fontSize: '0.85rem', color: '#64748b' }}>
                    {item.desc}
                  </p>
                </div>
              </div>
              <span style={{ color: '#0f4c81', fontSize: '1.1rem', fontWeight: 600 }}>→</span>
            </div>
          ))}
        </div>
        )
      ) : (
        <>
      {successMsg && (
        <div className="student-success-banner">
          <CheckCircle2 size={18} />
          <span>{successMsg}</span>
          <button type="button" onClick={() => setSuccessMsg('')} aria-label="Dismiss">
            <X size={15} />
          </button>
        </div>
      )}

      {view === 'directory' ? (
        <div className="student-directory-card">
          <div className="directory-toolbar">
            <div className="directory-search">
              <Search size={16} />
              <input
                type="text"
                placeholder="Search by name, Register NO, SARAL ID, or phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="directory-filters">
              <select value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
                <option value="All">All Classes</option>
                {CLASS_OPTIONS.map((cls) => (
                  <option key={cls} value={cls}>
                    Class {cls}
                  </option>
                ))}
              </select>
              <span className="student-count-pill">{filteredStudents.length} students</span>
            </div>
          </div>

          {filteredStudents.length === 0 ? (
            <div className="student-empty-state">
              <Users size={36} />
              <h3>No students found</h3>
              <p>Try adjusting your search or add a new student to the directory.</p>
              <button
                type="button"
                className="btn-primary-student"
                onClick={() => setView('add')}
              >
                <Plus size={16} /> Add New Student
              </button>
            </div>
          ) : selectedReport === 'bonafide' ? (
          bonafideView === 'saved' ? (() => {
            const filteredBonafides = issuedBonafides.filter((rec) => {
              const cls = rec.className || ''
              const matchClass = bonafideClassFilter === 'All' || cls.startsWith(bonafideClassFilter)
              const matchDiv = bonafideDivFilter === 'All' || cls.includes(`- ${bonafideDivFilter}`) || cls.endsWith(bonafideDivFilter)
              return matchClass && matchDiv
            })
            return (
              <div className="student-directory-card" style={{ padding: '1.25rem 1.5rem', maxWidth: '920px', margin: '0 auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#0f172a' }}>
                    Issued Bonafide Certificates ({filteredBonafides.length})
                  </h3>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <select
                      value={bonafideClassFilter}
                      onChange={(e) => setBonafideClassFilter(e.target.value)}
                      style={{ padding: '0.35rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.84rem', background: '#fff' }}
                    >
                      <option value="All">All Classes</option>
                      {CLASS_OPTIONS.map((cls) => (
                        <option key={cls} value={cls}>Class {cls}</option>
                      ))}
                    </select>
                    <select
                      value={bonafideDivFilter}
                      onChange={(e) => setBonafideDivFilter(e.target.value)}
                      style={{ padding: '0.35rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.84rem', background: '#fff' }}
                    >
                      <option value="All">All Divisions</option>
                      {['A', 'B', 'C', 'D'].map((d) => (
                        <option key={d} value={d}>Div {d}</option>
                      ))}
                    </select>
                    <button type="button" className="btn-secondary-student" onClick={() => setBonafideView('form')}>
                      <Plus size={15} /> New Bonafide
                    </button>
                  </div>
                </div>
                <div className="student-table-wrap">
                  <table className="student-table">
                    <thead>
                      <tr>
                        <th>Register No</th>
                        <th>Student Name</th>
                        <th>Class</th>
                        <th>Issued Date</th>
                        <th>Reason</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredBonafides.length === 0 ? (
                        <tr>
                          <td colSpan={6} style={{ textAlign: 'center', color: '#64748b', padding: '1rem' }}>
                            No Bonafide Certificates found for selected Class / Division.
                          </td>
                        </tr>
                      ) : filteredBonafides.map((rec) => (
                        <tr key={rec.id}>
                          <td className="mono-cell">{rec.registerNo || '—'}</td>
                          <td><strong>{rec.searchName || '—'}</strong></td>
                          <td>{rec.className || '—'}</td>
                          <td className="mono-cell">{rec.issuedDate || '—'}</td>
                          <td>{rec.reason || '—'}</td>
                          <td>
                            <div className="table-actions">
                              <button type="button" className="icon-btn" title="Re-Print Bonafide" onClick={() => printBonafideDocument(rec)}>
                                <Printer size={15} />
                              </button>
                              <button type="button" className="icon-btn danger" title="Remove Record" onClick={() => saveIssuedBonafides(issuedBonafides.filter((x) => x.id !== rec.id))}>
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          })() : (
          <div style={{ display: 'grid', gap: '1.25rem', maxWidth: '920px', margin: '0 auto' }}>
          <div className="student-directory-card" style={{ padding: '1.25rem 1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '0.6rem', marginBottom: '0.75rem' }}>
              <button type="button" className="btn-secondary-student" onClick={() => setBonafideView('saved')}>
                Saved ({issuedBonafides.length})
              </button>
              <button
                type="button"
                className="btn-primary-student"
                onClick={() => {
                  const rec = {
                    id: `bon-${Date.now()}`,
                    ...bonafideForm,
                    issuedDate: new Date().toISOString().slice(0, 10),
                  }
                  if (rec.registerNo || rec.searchName) {
                    saveIssuedBonafides([rec, ...issuedBonafides])
                  }
                  printBonafideDocument(rec)
                }}
              >
                <Printer size={15} /> Print Bonafide
              </button>
            </div>

            <h2 style={{ textAlign: 'center', color: '#0f4c81', margin: '0 0 1rem', fontSize: '1.25rem' }}>
              Bonafide Certificate
            </h2>

            <div className="cert-form-grid">
              {[
                { label: 'Register No', key: 'registerNo' as const, placeholder: '' },
                { label: 'Name', key: 'searchName' as const, placeholder: 'Search by name...' },
                { label: "Mother's Name", key: 'motherName' as const, placeholder: '' },
                { label: 'Religion', key: 'religion' as const, placeholder: '' },
                { label: 'Class', key: 'className' as const, placeholder: '' },
                { label: 'Academic Year', key: 'academicYear' as const, placeholder: '' },
                { label: 'DOB', key: 'dob' as const, placeholder: '' },
                { label: 'O.W. No.', key: 'owNo' as const, placeholder: 'Temporary O.W.No change, no change to the database.' },
              ].map((field) => (
                <div key={field.key} className="cert-form-row">
                  <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>{field.label}</label>
                  <div style={{ position: 'relative', width: '100%' }}>
                    <input
                      type="text"
                      placeholder={field.placeholder}
                      value={bonafideForm[field.key]}
                      onFocus={() => {
                        if (field.key === 'searchName') setShowBonafideNameDropdown(true)
                      }}
                      onBlur={() => {
                        if (field.key === 'searchName') setTimeout(() => setShowBonafideNameDropdown(false), 150)
                      }}
                      onChange={(e) => {
                        const val = e.target.value
                        setBonafideForm((prev) => ({ ...prev, [field.key]: val }))
                        if (field.key === 'searchName') setShowBonafideNameDropdown(true)
                      }}
                      style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }}
                    />
                    {field.key === 'searchName' && showBonafideNameDropdown && (
                      <div
                        style={{
                          position: 'absolute',
                          top: '100%',
                          left: 0,
                          right: 0,
                          zIndex: 20,
                          background: '#ffffff',
                          border: '1px solid #cbd5e1',
                          borderRadius: '8px',
                          marginTop: '4px',
                          maxHeight: '200px',
                          overflowY: 'auto',
                          boxShadow: '0 8px 20px rgba(15, 23, 42, 0.12)',
                        }}
                      >
                        {students
                          .filter((s) =>
                            `${s.firstName} ${s.middleName} ${s.lastName} ${s.registerNo}`
                              .toLowerCase()
                              .includes(bonafideForm.searchName.trim().toLowerCase())
                          )
                          .map((s) => {
                            const fullName = `${s.firstName} ${s.middleName ? `${s.middleName} ` : ''}${s.lastName}`
                            return (
                              <button
                                key={s.id}
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault()
                                  setBonafideForm((prev) => ({
                                    ...prev,
                                    registerNo: s.registerNo,
                                    searchName: fullName,
                                    motherName: s.motherName || '',
                                    religion: s.religion || '',
                                    className: `${s.currentClass}${s.division ? ` - ${s.division}` : ''}`,
                                    academicYear: s.educationalYear || '2026-27',
                                    dob: s.dob || '',
                                  }))
                                  setShowBonafideNameDropdown(false)
                                }}
                                style={{
                                  display: 'block',
                                  width: '100%',
                                  textAlign: 'left',
                                  padding: '0.55rem 0.75rem',
                                  border: 'none',
                                  borderBottom: '1px solid #f1f5f9',
                                  background: '#ffffff',
                                  cursor: 'pointer',
                                  fontSize: '0.86rem',
                                  color: '#0f172a',
                                }}
                              >
                                <strong>{fullName}</strong>{' '}
                                <span style={{ color: '#64748b' }}>
                                  ({s.registerNo} · {s.currentClass}{s.division ? `-${s.division}` : ''})
                                </span>
                              </button>
                            )
                          })}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Reason</label>
                <select
                  value={bonafideForm.reason}
                  onChange={(e) => setBonafideForm((prev) => ({ ...prev, reason: e.target.value }))}
                  style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', background: '#ffffff', width: '100%' }}
                >
                  {['To avail of travel benefits', 'Scholarship', 'Bank Account', 'Passport / ID', 'Other'].map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.86rem', color: '#334155', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={bonafideForm.showOwNo}
                  onChange={(e) => setBonafideForm((prev) => ({ ...prev, showOwNo: e.target.checked }))}
                />
                Show O.W. No. on Certificate
              </label>
            </div>
          </div>
          </div>
          )
        ) : selectedReport === 'nirgam' ? (
          nirgamView === 'saved' ? (() => {
            const filteredNirgams = issuedNirgams.filter((rec) => {
              const cls = rec.className || ''
              const matchClass = nirgamClassFilter === 'All' || cls.startsWith(nirgamClassFilter)
              const matchDiv = nirgamDivFilter === 'All' || cls.includes(`- ${nirgamDivFilter}`) || cls.endsWith(nirgamDivFilter)
              return matchClass && matchDiv
            })
            return (
              <div className="student-directory-card" style={{ padding: '1.25rem 1.5rem', maxWidth: '920px', margin: '0 auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#0f172a' }}>
                    Issued Nirgam Reports ({filteredNirgams.length})
                  </h3>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <select value={nirgamClassFilter} onChange={(e) => setNirgamClassFilter(e.target.value)} style={{ padding: '0.35rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.84rem', background: '#fff' }}>
                      <option value="All">All Classes</option>
                      {CLASS_OPTIONS.map((cls) => <option key={cls} value={cls}>Class {cls}</option>)}
                    </select>
                    <select value={nirgamDivFilter} onChange={(e) => setNirgamDivFilter(e.target.value)} style={{ padding: '0.35rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.84rem', background: '#fff' }}>
                      <option value="All">All Divisions</option>
                      {['A', 'B', 'C', 'D'].map((d) => <option key={d} value={d}>Div {d}</option>)}
                    </select>
                    <button type="button" className="btn-secondary-student" onClick={() => setNirgamView('form')}>
                      <Plus size={15} /> New Nirgam
                    </button>
                  </div>
                </div>
                <div className="student-table-wrap">
                  <table className="student-table">
                    <thead>
                      <tr>
                        <th>Register No</th>
                        <th>Student Name</th>
                        <th>Class</th>
                        <th>Nirgam Date</th>
                        <th>Reason</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredNirgams.length === 0 ? (
                        <tr><td colSpan={6} style={{ textAlign: 'center', color: '#64748b', padding: '1rem' }}>No Nirgam Reports found.</td></tr>
                      ) : filteredNirgams.map((rec) => (
                        <tr key={rec.id}>
                          <td className="mono-cell">{rec.registerNo || '—'}</td>
                          <td><strong>{rec.searchName || '—'}</strong></td>
                          <td>{rec.className || '—'}</td>
                          <td className="mono-cell">{rec.nirgamDate || '—'}</td>
                          <td>{rec.reason || '—'}</td>
                          <td>
                            <div className="table-actions">
                              <button type="button" className="icon-btn" title="Re-Print" onClick={() => printNirgamDocument(rec)}><Printer size={15} /></button>
                              <button type="button" className="icon-btn danger" title="Remove" onClick={() => saveIssuedNirgams(issuedNirgams.filter((x) => x.id !== rec.id))}><Trash2 size={15} /></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          })() : (
          <div className="student-directory-card" style={{ padding: '1.25rem 1.5rem', maxWidth: '920px', margin: '0 auto' }}>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.75rem' }}>
              <button type="button" className="btn-secondary-student" onClick={() => setNirgamView('saved')}>
                Saved ({issuedNirgams.length})
              </button>
            </div>
            <h2 style={{ textAlign: 'center', color: '#0f4c81', margin: '0 0 1rem', fontSize: '1.25rem' }}>
              Nirgam Report
            </h2>

            <div className="cert-form-grid">
              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Register No</label>
                <input type="text" value={nirgamForm.registerNo} onChange={(e) => setNirgamForm((p) => ({ ...p, registerNo: e.target.value }))} style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }} />
              </div>

              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Name</label>
                <div style={{ position: 'relative', width: '100%' }}>
                  <input
                    type="text"
                    placeholder="Search by name..."
                    value={nirgamForm.searchName}
                    onFocus={() => setShowNirgamNameDropdown(true)}
                    onBlur={() => setTimeout(() => setShowNirgamNameDropdown(false), 150)}
                    onChange={(e) => {
                      setNirgamForm((p) => ({ ...p, searchName: e.target.value }))
                      setShowNirgamNameDropdown(true)
                    }}
                    style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }}
                  />
                  {showNirgamNameDropdown && (
                    <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 20, background: '#fff', border: '1px solid #cbd5e1', borderRadius: '8px', marginTop: '4px', maxHeight: '200px', overflowY: 'auto', boxShadow: '0 8px 20px rgba(15, 23, 42, 0.12)' }}>
                      {students
                        .filter((s) => `${s.firstName} ${s.middleName} ${s.lastName} ${s.registerNo}`.toLowerCase().includes(nirgamForm.searchName.trim().toLowerCase()))
                        .map((s) => {
                          const fullName = `${s.firstName} ${s.middleName ? `${s.middleName} ` : ''}${s.lastName}`
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault()
                                setNirgamForm((p) => ({
                                  ...p,
                                  registerNo: s.registerNo,
                                  searchName: fullName,
                                  className: `${s.currentClass}${s.division ? ` - ${s.division}` : ''}`,
                                }))
                                setShowNirgamNameDropdown(false)
                              }}
                              style={{ display: 'block', width: '100%', textAlign: 'left', padding: '0.55rem 0.75rem', border: 'none', borderBottom: '1px solid #f1f5f9', background: '#fff', cursor: 'pointer', fontSize: '0.86rem', color: '#0f172a' }}
                            >
                              <strong>{fullName}</strong> <span style={{ color: '#64748b' }}>({s.registerNo} · {s.currentClass}{s.division ? `-${s.division}` : ''})</span>
                            </button>
                          )
                        })}
                    </div>
                  )}
                </div>
              </div>

              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Class</label>
                <input type="text" value={nirgamForm.className} onChange={(e) => setNirgamForm((p) => ({ ...p, className: e.target.value }))} style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }} />
              </div>

              {[
                { label: 'Conduct', key: 'conduct' as const, options: ['Excellent', 'Very Good', 'Good', 'Satisfactory'] },
                { label: 'Reason', key: 'reason' as const, options: ['Graduated', "Parent's Request", 'Transfer', 'Higher Studies', 'Other'] },
                { label: 'Remark', key: 'remark' as const, options: ['Going Elsewhere', 'Passed & Promoted', 'Completed Course', 'Other'] },
              ].map((sel) => (
                <div key={sel.key} className="cert-form-row">
                  <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>{sel.label}</label>
                  <select value={nirgamForm[sel.key]} onChange={(e) => setNirgamForm((p) => ({ ...p, [sel.key]: e.target.value }))} style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', background: '#fff', width: '100%' }}>
                    {sel.options.map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
              ))}

              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Nirgam Date</label>
                <input type="date" value={nirgamForm.nirgamDate} onChange={(e) => setNirgamForm((p) => ({ ...p, nirgamDate: e.target.value }))} style={{ padding: '0.45rem 0.65rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }} />
              </div>

              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Certificate Print Date</label>
                <input type="date" value={nirgamForm.certificatePrintDate} onChange={(e) => setNirgamForm((p) => ({ ...p, certificatePrintDate: e.target.value }))} style={{ padding: '0.45rem 0.65rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }} />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '1.25rem' }}>
              <button
                type="button"
                className="btn-primary-student"
                onClick={() => {
                  const rec = { id: `nir-${Date.now()}`, ...nirgamForm }
                  if (rec.registerNo || rec.searchName) {
                    saveIssuedNirgams([rec, ...issuedNirgams])
                  }
                  printNirgamDocument(rec)
                }}
              >
                <Printer size={15} /> Print
              </button>
            </div>
          </div>
          )
        ) : selectedReport === 'minority' ? (() => {
          const filteredMinority = students.filter((s) => {
            const rel = (s.religion || '').trim().toLowerCase()
            const isMinority = rel !== '' && rel !== 'hindu'
            const matchGender = minorityGender === 'All' || s.gender === minorityGender
            const matchClass = !minorityClass || s.currentClass === minorityClass
            const matchDiv = !minorityDiv || s.division === minorityDiv
            return isMinority && matchGender && matchClass && matchDiv
          })
          return (
            <div className="student-directory-card student-admission-print-area" style={{ padding: '1.25rem 1.5rem' }}>
              <h2 style={{ textAlign: 'center', color: '#0f4c81', margin: '0 0 1rem', fontSize: '1.25rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.65rem' }}>
                Minority Report
              </h2>
              <div className="file-header-actions" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.85rem' }}>
                <button type="button" className="btn-primary-student" onClick={() => { setMinorityGender('All'); setMinorityClass(''); setMinorityDiv('') }}>
                  Clear
                </button>
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155' }}>
                    Select Gender{' '}
                    <select value={minorityGender} onChange={(e) => setMinorityGender(e.target.value)} style={{ marginLeft: '0.35rem', padding: '0.4rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#fff' }}>
                      <option value="All">All</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                  </label>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155' }}>
                    Select Class{' '}
                    <select value={minorityClass} onChange={(e) => setMinorityClass(e.target.value)} style={{ marginLeft: '0.35rem', padding: '0.4rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#fff' }}>
                      <option value="">Select</option>
                      {CLASS_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </label>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155' }}>
                    Select Division{' '}
                    <select value={minorityDiv} onChange={(e) => setMinorityDiv(e.target.value)} style={{ marginLeft: '0.35rem', padding: '0.4rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#fff' }}>
                      <option value="">Select</option>
                      {['A', 'B', 'C', 'D'].map((d) => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </label>
                </div>
                <button type="button" className="btn-primary-student" onClick={() => window.print()}>
                  <Printer size={15} /> Print
                </button>
              </div>
              <div className="student-table-wrap">
                <table className="student-table">
                  <thead>
                    <tr>
                      <th>Register No</th>
                      <th>Student Name</th>
                      <th>Class &amp; Div</th>
                      <th>Gender</th>
                      <th>Religion</th>
                      <th>Category / Caste</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMinority.length === 0 ? (
                      <tr><td colSpan={6} style={{ textAlign: 'center', color: '#64748b', padding: '1.25rem' }}>No minority student records found.</td></tr>
                    ) : filteredMinority.map((s) => (
                      <tr key={s.id}>
                        <td className="mono-cell">{s.registerNo}</td>
                        <td><strong>{s.firstName} {s.middleName ? `${s.middleName} ` : ''}{s.lastName}</strong></td>
                        <td>{s.currentClass}{s.division ? ` - ${s.division}` : ''}</td>
                        <td>{s.gender || '—'}</td>
                        <td>{s.religion || '—'}</td>
                        <td>{s.category || s.caste || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )
        })() : selectedReport === 'caste' ? (() => {
          const isMr = localStorage.getItem('language') === 'mr'
          const divFiltered = students.filter((s) => casteDivFilter === 'All' || s.division === casteDivFilter)
          const defaultCastes = ['General', 'OBC', 'SC', 'ST', 'VJNT', 'SBC']
          const extraCastes = Array.from(new Set(divFiltered.map((s) => (s.category || s.caste || '').trim()).filter(Boolean)))
          const allCastes = Array.from(new Set([...defaultCastes, ...extraCastes]))
          const casteRows = casteCatFilter === 'All' ? allCastes : allCastes.filter((c) => c.toLowerCase() === casteCatFilter.toLowerCase())

          const countCell = (caste: string, cls: string, gender: 'Male' | 'Female') =>
            divFiltered.filter((s) => {
              const sCaste = (s.category || s.caste || 'General').trim()
              return sCaste.toLowerCase() === caste.toLowerCase() && s.currentClass === cls && s.gender === gender
            }).length

          return (
            <div className="student-directory-card student-admission-print-area" style={{ padding: '1.25rem 1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
                <h2 style={{ margin: 0, color: '#0f4c81', fontSize: '1.25rem' }}>
                  {isMr ? 'जातनिहाय विद्यार्थी अहवाल (Caste Wise Report)' : 'Caste Wise Report'}
                </h2>
                <div className="file-header-actions" style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <select
                    value={casteCatFilter}
                    onChange={(e) => setCasteCatFilter(e.target.value)}
                    style={{ padding: '0.45rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.88rem', background: '#fff' }}
                  >
                    <option value="All">{isMr ? 'सर्व जाती (All Castes)' : 'All Castes'}</option>
                    {allCastes.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <select
                    value={casteDivFilter}
                    onChange={(e) => setCasteDivFilter(e.target.value)}
                    style={{ padding: '0.45rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.88rem', background: '#fff' }}
                  >
                    <option value="">{isMr ? 'तुकडी निवडा (Select Division)' : 'Select Division'}</option>
                    <option value="All">{isMr ? 'सर्व तुकड्या (All Divisions)' : 'All Divisions'}</option>
                    {['A', 'B', 'C', 'D'].map((d) => (
                      <option key={d} value={d}>{isMr ? `तुकडी ${d}` : `Division ${d}`}</option>
                    ))}
                  </select>
                  <button type="button" className="btn-primary-student" onClick={() => window.print()}>
                    <Printer size={15} /> {isMr ? 'प्रिंट' : 'Print'}
                  </button>
                </div>
              </div>

              <div className="student-table-wrap" style={{ overflowX: 'auto' }}>
                <table className="student-table" style={{ fontSize: '0.8rem', textAlign: 'center', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: '#bfdbfe', color: '#0f172a' }}>
                      <th rowSpan={2} style={{ textAlign: 'center', verticalAlign: 'middle', border: '1px solid #64748b', background: '#bfdbfe' }}>{isMr ? 'जात / प्रवर्ग' : 'Caste'}</th>
                      {CLASS_OPTIONS.map((cls) => (
                        <th key={cls} colSpan={2} style={{ textAlign: 'center', border: '1px solid #64748b', background: '#bfdbfe' }}>{cls}</th>
                      ))}
                      <th colSpan={2} style={{ textAlign: 'center', border: '1px solid #64748b', background: '#bfdbfe' }}>{isMr ? 'एकूण' : 'Total'}</th>
                      <th rowSpan={2} style={{ textAlign: 'center', verticalAlign: 'middle', border: '1px solid #64748b', background: '#bfdbfe' }}>{isMr ? 'बेरीज' : 'Sum'}</th>
                    </tr>
                    <tr style={{ background: '#bfdbfe', color: '#0f172a' }}>
                      {CLASS_OPTIONS.map((cls) => (
                        <>
                          <th key={`${cls}-b`} style={{ border: '1px solid #64748b', padding: '0.35rem 0.4rem', background: '#bfdbfe' }}>{isMr ? 'मुले' : 'Boy'}</th>
                          <th key={`${cls}-g`} style={{ border: '1px solid #64748b', padding: '0.35rem 0.4rem', background: '#bfdbfe' }}>{isMr ? 'मुली' : 'Girl'}</th>
                        </>
                      ))}
                      <th style={{ border: '1px solid #64748b', padding: '0.35rem 0.4rem', background: '#bfdbfe' }}>{isMr ? 'मुले' : 'Boy'}</th>
                      <th style={{ border: '1px solid #64748b', padding: '0.35rem 0.4rem', background: '#bfdbfe' }}>{isMr ? 'मुली' : 'Girl'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {casteRows.map((caste) => {
                      const rowBoys = CLASS_OPTIONS.reduce((sum, cls) => sum + countCell(caste, cls, 'Male'), 0)
                      const rowGirls = CLASS_OPTIONS.reduce((sum, cls) => sum + countCell(caste, cls, 'Female'), 0)
                      return (
                        <tr key={caste}>
                          <td style={{ textAlign: 'left', fontWeight: 600 }}>{caste}</td>
                          {CLASS_OPTIONS.map((cls) => (
                            <>
                              <td key={`${caste}-${cls}-b`} style={{ borderLeft: '1px solid #f1f5f9' }}>{countCell(caste, cls, 'Male')}</td>
                              <td key={`${caste}-${cls}-g`}>{countCell(caste, cls, 'Female')}</td>
                            </>
                          ))}
                          <td style={{ borderLeft: '2px solid #cbd5e1', fontWeight: 600 }}>{rowBoys}</td>
                          <td style={{ fontWeight: 600 }}>{rowGirls}</td>
                          <td style={{ fontWeight: 700, color: '#0f4c81' }}>{rowBoys + rowGirls}</td>
                        </tr>
                      )
                    })}
                    <tr style={{ background: '#f8fafc', fontWeight: 700 }}>
                      <td style={{ textAlign: 'left' }}>{isMr ? 'एकूण' : 'Total'}</td>
                      {CLASS_OPTIONS.map((cls) => {
                        const b = casteRows.reduce((s, c) => s + countCell(c, cls, 'Male'), 0)
                        const g = casteRows.reduce((s, c) => s + countCell(c, cls, 'Female'), 0)
                        return (
                          <>
                            <td key={`tot-${cls}-b`} style={{ borderLeft: '1px solid #e2e8f0' }}>{b}</td>
                            <td key={`tot-${cls}-g`}>{g}</td>
                          </>
                        )
                      })}
                      {(() => {
                        const allB = casteRows.reduce((s, c) => s + CLASS_OPTIONS.reduce((cs, cls) => cs + countCell(c, cls, 'Male'), 0), 0)
                        const allG = casteRows.reduce((s, c) => s + CLASS_OPTIONS.reduce((cs, cls) => cs + countCell(c, cls, 'Female'), 0), 0)
                        return (
                          <>
                            <td style={{ borderLeft: '2px solid #cbd5e1' }}>{allB}</td>
                            <td>{allG}</td>
                            <td style={{ color: '#0f4c81' }}>{allB + allG}</td>
                          </>
                        )
                      })()}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )
        })() : (
            <div className="student-table-wrap">
              <table className="student-table">
                <thead>
                  <tr>
                    <th>Application ID</th>
                    <th>Register NO</th>
                    <th>Roll No</th>
                    <th>Student Name</th>
                    <th>Class &amp; Div</th>
                    <th>SARAL / PEN</th>
                    <th>Parent / Contact</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map((stu) => (
                    <tr key={stu.id}>
                      <td className="mono-cell">
                        <span className="app-id-pill">{stu.applicationId || '—'}</span>
                      </td>
                      <td className="mono-cell">{stu.registerNo}</td>
                      <td className="mono-cell">{stu.rollNo || '—'}</td>
                      <td>
                        <div className="student-name-cell">
                          <strong>
                            {stu.firstName} {stu.middleName ? `${stu.middleName} ` : ''}
                            {stu.lastName}
                          </strong>
                          <span>DOB: {stu.dob || '—'}</span>
                        </div>
                      </td>
                      <td>
                        <span className="class-badge">
                          {stu.currentClass} {stu.division ? `- ${stu.division}` : ''}
                        </span>
                      </td>
                      <td>
                        <div className="student-name-cell">
                          <span className="mono-cell">{stu.saralId || '—'}</span>
                          <span className="mono-cell">{stu.pen || '—'}</span>
                        </div>
                      </td>
                      <td>
                        <div className="student-name-cell">
                          <span>{stu.fatherName || stu.motherName || stu.guardianName || '—'}</span>
                          <span className="mono-cell">
                            {stu.fatherPhone || stu.motherPhone || stu.phone || '—'}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="icon-action-btn"
                            title="View full details"
                            onClick={() => {
                              setSelectedStudent(stu)
                              setView('profile')
                            }}
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            type="button"
                            className="icon-action-btn danger"
                            title="Delete student"
                            onClick={() => handleDelete(stu.id)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : view === 'profile' && selectedStudent ? (
        <div className="register-student-shell student-admission-print-area">
          <div className="student-modal-header">
            <div className="file-header-left">
              {selectedStudent.photoUrl ? (
                <img
                  src={selectedStudent.photoUrl}
                  alt={`${selectedStudent.firstName} ${selectedStudent.lastName}`}
                  className="file-student-photo"
                />
              ) : selectedReport === 'bonafide' ? (
          bonafideView === 'saved' ? (() => {
            const filteredBonafides = issuedBonafides.filter((rec) => {
              const cls = rec.className || ''
              const matchClass = bonafideClassFilter === 'All' || cls.startsWith(bonafideClassFilter)
              const matchDiv = bonafideDivFilter === 'All' || cls.includes(`- ${bonafideDivFilter}`) || cls.endsWith(bonafideDivFilter)
              return matchClass && matchDiv
            })
            return (
              <div className="student-directory-card" style={{ padding: '1.25rem 1.5rem', maxWidth: '920px', margin: '0 auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#0f172a' }}>
                    Issued Bonafide Certificates ({filteredBonafides.length})
                  </h3>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <select
                      value={bonafideClassFilter}
                      onChange={(e) => setBonafideClassFilter(e.target.value)}
                      style={{ padding: '0.35rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.84rem', background: '#fff' }}
                    >
                      <option value="All">All Classes</option>
                      {CLASS_OPTIONS.map((cls) => (
                        <option key={cls} value={cls}>Class {cls}</option>
                      ))}
                    </select>
                    <select
                      value={bonafideDivFilter}
                      onChange={(e) => setBonafideDivFilter(e.target.value)}
                      style={{ padding: '0.35rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.84rem', background: '#fff' }}
                    >
                      <option value="All">All Divisions</option>
                      {['A', 'B', 'C', 'D'].map((d) => (
                        <option key={d} value={d}>Div {d}</option>
                      ))}
                    </select>
                    <button type="button" className="btn-secondary-student" onClick={() => setBonafideView('form')}>
                      <Plus size={15} /> New Bonafide
                    </button>
                  </div>
                </div>
                <div className="student-table-wrap">
                  <table className="student-table">
                    <thead>
                      <tr>
                        <th>Register No</th>
                        <th>Student Name</th>
                        <th>Class</th>
                        <th>Issued Date</th>
                        <th>Reason</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredBonafides.length === 0 ? (
                        <tr>
                          <td colSpan={6} style={{ textAlign: 'center', color: '#64748b', padding: '1rem' }}>
                            No Bonafide Certificates found for selected Class / Division.
                          </td>
                        </tr>
                      ) : filteredBonafides.map((rec) => (
                        <tr key={rec.id}>
                          <td className="mono-cell">{rec.registerNo || '—'}</td>
                          <td><strong>{rec.searchName || '—'}</strong></td>
                          <td>{rec.className || '—'}</td>
                          <td className="mono-cell">{rec.issuedDate || '—'}</td>
                          <td>{rec.reason || '—'}</td>
                          <td>
                            <div className="table-actions">
                              <button type="button" className="icon-btn" title="Re-Print Bonafide" onClick={() => printBonafideDocument(rec)}>
                                <Printer size={15} />
                              </button>
                              <button type="button" className="icon-btn danger" title="Remove Record" onClick={() => saveIssuedBonafides(issuedBonafides.filter((x) => x.id !== rec.id))}>
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          })() : (
          <div style={{ display: 'grid', gap: '1.25rem', maxWidth: '920px', margin: '0 auto' }}>
          <div className="student-directory-card" style={{ padding: '1.25rem 1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '0.6rem', marginBottom: '0.75rem' }}>
              <button type="button" className="btn-secondary-student" onClick={() => setBonafideView('saved')}>
                Saved ({issuedBonafides.length})
              </button>
              <button
                type="button"
                className="btn-primary-student"
                onClick={() => {
                  const rec = {
                    id: `bon-${Date.now()}`,
                    ...bonafideForm,
                    issuedDate: new Date().toISOString().slice(0, 10),
                  }
                  if (rec.registerNo || rec.searchName) {
                    saveIssuedBonafides([rec, ...issuedBonafides])
                  }
                  printBonafideDocument(rec)
                }}
              >
                <Printer size={15} /> Print Bonafide
              </button>
            </div>

            <h2 style={{ textAlign: 'center', color: '#0f4c81', margin: '0 0 1rem', fontSize: '1.25rem' }}>
              Bonafide Certificate
            </h2>

            <div className="cert-form-grid">
              {[
                { label: 'Register No', key: 'registerNo' as const, placeholder: '' },
                { label: 'Name', key: 'searchName' as const, placeholder: 'Search by name...' },
                { label: "Mother's Name", key: 'motherName' as const, placeholder: '' },
                { label: 'Religion', key: 'religion' as const, placeholder: '' },
                { label: 'Class', key: 'className' as const, placeholder: '' },
                { label: 'Academic Year', key: 'academicYear' as const, placeholder: '' },
                { label: 'DOB', key: 'dob' as const, placeholder: '' },
                { label: 'O.W. No.', key: 'owNo' as const, placeholder: 'Temporary O.W.No change, no change to the database.' },
              ].map((field) => (
                <div key={field.key} className="cert-form-row">
                  <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>{field.label}</label>
                  <div style={{ position: 'relative', width: '100%' }}>
                    <input
                      type="text"
                      placeholder={field.placeholder}
                      value={bonafideForm[field.key]}
                      onFocus={() => {
                        if (field.key === 'searchName') setShowBonafideNameDropdown(true)
                      }}
                      onBlur={() => {
                        if (field.key === 'searchName') setTimeout(() => setShowBonafideNameDropdown(false), 150)
                      }}
                      onChange={(e) => {
                        const val = e.target.value
                        setBonafideForm((prev) => ({ ...prev, [field.key]: val }))
                        if (field.key === 'searchName') setShowBonafideNameDropdown(true)
                      }}
                      style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }}
                    />
                    {field.key === 'searchName' && showBonafideNameDropdown && (
                      <div
                        style={{
                          position: 'absolute',
                          top: '100%',
                          left: 0,
                          right: 0,
                          zIndex: 20,
                          background: '#ffffff',
                          border: '1px solid #cbd5e1',
                          borderRadius: '8px',
                          marginTop: '4px',
                          maxHeight: '200px',
                          overflowY: 'auto',
                          boxShadow: '0 8px 20px rgba(15, 23, 42, 0.12)',
                        }}
                      >
                        {students
                          .filter((s) =>
                            `${s.firstName} ${s.middleName} ${s.lastName} ${s.registerNo}`
                              .toLowerCase()
                              .includes(bonafideForm.searchName.trim().toLowerCase())
                          )
                          .map((s) => {
                            const fullName = `${s.firstName} ${s.middleName ? `${s.middleName} ` : ''}${s.lastName}`
                            return (
                              <button
                                key={s.id}
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault()
                                  setBonafideForm((prev) => ({
                                    ...prev,
                                    registerNo: s.registerNo,
                                    searchName: fullName,
                                    motherName: s.motherName || '',
                                    religion: s.religion || '',
                                    className: `${s.currentClass}${s.division ? ` - ${s.division}` : ''}`,
                                    academicYear: s.educationalYear || '2026-27',
                                    dob: s.dob || '',
                                  }))
                                  setShowBonafideNameDropdown(false)
                                }}
                                style={{
                                  display: 'block',
                                  width: '100%',
                                  textAlign: 'left',
                                  padding: '0.55rem 0.75rem',
                                  border: 'none',
                                  borderBottom: '1px solid #f1f5f9',
                                  background: '#ffffff',
                                  cursor: 'pointer',
                                  fontSize: '0.86rem',
                                  color: '#0f172a',
                                }}
                              >
                                <strong>{fullName}</strong>{' '}
                                <span style={{ color: '#64748b' }}>
                                  ({s.registerNo} · {s.currentClass}{s.division ? `-${s.division}` : ''})
                                </span>
                              </button>
                            )
                          })}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Reason</label>
                <select
                  value={bonafideForm.reason}
                  onChange={(e) => setBonafideForm((prev) => ({ ...prev, reason: e.target.value }))}
                  style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', background: '#ffffff', width: '100%' }}
                >
                  {['To avail of travel benefits', 'Scholarship', 'Bank Account', 'Passport / ID', 'Other'].map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.86rem', color: '#334155', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={bonafideForm.showOwNo}
                  onChange={(e) => setBonafideForm((prev) => ({ ...prev, showOwNo: e.target.checked }))}
                />
                Show O.W. No. on Certificate
              </label>
            </div>
          </div>
          </div>
          )
        ) : selectedReport === 'nirgam' ? (
          nirgamView === 'saved' ? (() => {
            const filteredNirgams = issuedNirgams.filter((rec) => {
              const cls = rec.className || ''
              const matchClass = nirgamClassFilter === 'All' || cls.startsWith(nirgamClassFilter)
              const matchDiv = nirgamDivFilter === 'All' || cls.includes(`- ${nirgamDivFilter}`) || cls.endsWith(nirgamDivFilter)
              return matchClass && matchDiv
            })
            return (
              <div className="student-directory-card" style={{ padding: '1.25rem 1.5rem', maxWidth: '920px', margin: '0 auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#0f172a' }}>
                    Issued Nirgam Reports ({filteredNirgams.length})
                  </h3>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <select value={nirgamClassFilter} onChange={(e) => setNirgamClassFilter(e.target.value)} style={{ padding: '0.35rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.84rem', background: '#fff' }}>
                      <option value="All">All Classes</option>
                      {CLASS_OPTIONS.map((cls) => <option key={cls} value={cls}>Class {cls}</option>)}
                    </select>
                    <select value={nirgamDivFilter} onChange={(e) => setNirgamDivFilter(e.target.value)} style={{ padding: '0.35rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.84rem', background: '#fff' }}>
                      <option value="All">All Divisions</option>
                      {['A', 'B', 'C', 'D'].map((d) => <option key={d} value={d}>Div {d}</option>)}
                    </select>
                    <button type="button" className="btn-secondary-student" onClick={() => setNirgamView('form')}>
                      <Plus size={15} /> New Nirgam
                    </button>
                  </div>
                </div>
                <div className="student-table-wrap">
                  <table className="student-table">
                    <thead>
                      <tr>
                        <th>Register No</th>
                        <th>Student Name</th>
                        <th>Class</th>
                        <th>Nirgam Date</th>
                        <th>Reason</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredNirgams.length === 0 ? (
                        <tr><td colSpan={6} style={{ textAlign: 'center', color: '#64748b', padding: '1rem' }}>No Nirgam Reports found.</td></tr>
                      ) : filteredNirgams.map((rec) => (
                        <tr key={rec.id}>
                          <td className="mono-cell">{rec.registerNo || '—'}</td>
                          <td><strong>{rec.searchName || '—'}</strong></td>
                          <td>{rec.className || '—'}</td>
                          <td className="mono-cell">{rec.nirgamDate || '—'}</td>
                          <td>{rec.reason || '—'}</td>
                          <td>
                            <div className="table-actions">
                              <button type="button" className="icon-btn" title="Re-Print" onClick={() => printNirgamDocument(rec)}><Printer size={15} /></button>
                              <button type="button" className="icon-btn danger" title="Remove" onClick={() => saveIssuedNirgams(issuedNirgams.filter((x) => x.id !== rec.id))}><Trash2 size={15} /></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          })() : (
          <div className="student-directory-card" style={{ padding: '1.25rem 1.5rem', maxWidth: '920px', margin: '0 auto' }}>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.75rem' }}>
              <button type="button" className="btn-secondary-student" onClick={() => setNirgamView('saved')}>
                Saved ({issuedNirgams.length})
              </button>
            </div>
            <h2 style={{ textAlign: 'center', color: '#0f4c81', margin: '0 0 1rem', fontSize: '1.25rem' }}>
              Nirgam Report
            </h2>

            <div className="cert-form-grid">
              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Register No</label>
                <input type="text" value={nirgamForm.registerNo} onChange={(e) => setNirgamForm((p) => ({ ...p, registerNo: e.target.value }))} style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }} />
              </div>

              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Name</label>
                <div style={{ position: 'relative', width: '100%' }}>
                  <input
                    type="text"
                    placeholder="Search by name..."
                    value={nirgamForm.searchName}
                    onFocus={() => setShowNirgamNameDropdown(true)}
                    onBlur={() => setTimeout(() => setShowNirgamNameDropdown(false), 150)}
                    onChange={(e) => {
                      setNirgamForm((p) => ({ ...p, searchName: e.target.value }))
                      setShowNirgamNameDropdown(true)
                    }}
                    style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }}
                  />
                  {showNirgamNameDropdown && (
                    <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 20, background: '#fff', border: '1px solid #cbd5e1', borderRadius: '8px', marginTop: '4px', maxHeight: '200px', overflowY: 'auto', boxShadow: '0 8px 20px rgba(15, 23, 42, 0.12)' }}>
                      {students
                        .filter((s) => `${s.firstName} ${s.middleName} ${s.lastName} ${s.registerNo}`.toLowerCase().includes(nirgamForm.searchName.trim().toLowerCase()))
                        .map((s) => {
                          const fullName = `${s.firstName} ${s.middleName ? `${s.middleName} ` : ''}${s.lastName}`
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault()
                                setNirgamForm((p) => ({
                                  ...p,
                                  registerNo: s.registerNo,
                                  searchName: fullName,
                                  className: `${s.currentClass}${s.division ? ` - ${s.division}` : ''}`,
                                }))
                                setShowNirgamNameDropdown(false)
                              }}
                              style={{ display: 'block', width: '100%', textAlign: 'left', padding: '0.55rem 0.75rem', border: 'none', borderBottom: '1px solid #f1f5f9', background: '#fff', cursor: 'pointer', fontSize: '0.86rem', color: '#0f172a' }}
                            >
                              <strong>{fullName}</strong> <span style={{ color: '#64748b' }}>({s.registerNo} · {s.currentClass}{s.division ? `-${s.division}` : ''})</span>
                            </button>
                          )
                        })}
                    </div>
                  )}
                </div>
              </div>

              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Class</label>
                <input type="text" value={nirgamForm.className} onChange={(e) => setNirgamForm((p) => ({ ...p, className: e.target.value }))} style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }} />
              </div>

              {[
                { label: 'Conduct', key: 'conduct' as const, options: ['Excellent', 'Very Good', 'Good', 'Satisfactory'] },
                { label: 'Reason', key: 'reason' as const, options: ['Graduated', "Parent's Request", 'Transfer', 'Higher Studies', 'Other'] },
                { label: 'Remark', key: 'remark' as const, options: ['Going Elsewhere', 'Passed & Promoted', 'Completed Course', 'Other'] },
              ].map((sel) => (
                <div key={sel.key} className="cert-form-row">
                  <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>{sel.label}</label>
                  <select value={nirgamForm[sel.key]} onChange={(e) => setNirgamForm((p) => ({ ...p, [sel.key]: e.target.value }))} style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', background: '#fff', width: '100%' }}>
                    {sel.options.map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
              ))}

              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Nirgam Date</label>
                <input type="date" value={nirgamForm.nirgamDate} onChange={(e) => setNirgamForm((p) => ({ ...p, nirgamDate: e.target.value }))} style={{ padding: '0.45rem 0.65rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }} />
              </div>

              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Certificate Print Date</label>
                <input type="date" value={nirgamForm.certificatePrintDate} onChange={(e) => setNirgamForm((p) => ({ ...p, certificatePrintDate: e.target.value }))} style={{ padding: '0.45rem 0.65rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }} />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '1.25rem' }}>
              <button
                type="button"
                className="btn-primary-student"
                onClick={() => {
                  const rec = { id: `nir-${Date.now()}`, ...nirgamForm }
                  if (rec.registerNo || rec.searchName) {
                    saveIssuedNirgams([rec, ...issuedNirgams])
                  }
                  printNirgamDocument(rec)
                }}
              >
                <Printer size={15} /> Print
              </button>
            </div>
          </div>
          )
        ) : selectedReport === 'minority' ? (() => {
          const filteredMinority = students.filter((s) => {
            const rel = (s.religion || '').trim().toLowerCase()
            const isMinority = rel !== '' && rel !== 'hindu'
            const matchGender = minorityGender === 'All' || s.gender === minorityGender
            const matchClass = !minorityClass || s.currentClass === minorityClass
            const matchDiv = !minorityDiv || s.division === minorityDiv
            return isMinority && matchGender && matchClass && matchDiv
          })
          return (
            <div className="student-directory-card student-admission-print-area" style={{ padding: '1.25rem 1.5rem' }}>
              <h2 style={{ textAlign: 'center', color: '#0f4c81', margin: '0 0 1rem', fontSize: '1.25rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.65rem' }}>
                Minority Report
              </h2>
              <div className="file-header-actions" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.85rem' }}>
                <button type="button" className="btn-primary-student" onClick={() => { setMinorityGender('All'); setMinorityClass(''); setMinorityDiv('') }}>
                  Clear
                </button>
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155' }}>
                    Select Gender{' '}
                    <select value={minorityGender} onChange={(e) => setMinorityGender(e.target.value)} style={{ marginLeft: '0.35rem', padding: '0.4rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#fff' }}>
                      <option value="All">All</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                  </label>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155' }}>
                    Select Class{' '}
                    <select value={minorityClass} onChange={(e) => setMinorityClass(e.target.value)} style={{ marginLeft: '0.35rem', padding: '0.4rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#fff' }}>
                      <option value="">Select</option>
                      {CLASS_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </label>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155' }}>
                    Select Division{' '}
                    <select value={minorityDiv} onChange={(e) => setMinorityDiv(e.target.value)} style={{ marginLeft: '0.35rem', padding: '0.4rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#fff' }}>
                      <option value="">Select</option>
                      {['A', 'B', 'C', 'D'].map((d) => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </label>
                </div>
                <button type="button" className="btn-primary-student" onClick={() => window.print()}>
                  <Printer size={15} /> Print
                </button>
              </div>
              <div className="student-table-wrap">
                <table className="student-table">
                  <thead>
                    <tr>
                      <th>Register No</th>
                      <th>Student Name</th>
                      <th>Class &amp; Div</th>
                      <th>Gender</th>
                      <th>Religion</th>
                      <th>Category / Caste</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMinority.length === 0 ? (
                      <tr><td colSpan={6} style={{ textAlign: 'center', color: '#64748b', padding: '1.25rem' }}>No minority student records found.</td></tr>
                    ) : filteredMinority.map((s) => (
                      <tr key={s.id}>
                        <td className="mono-cell">{s.registerNo}</td>
                        <td><strong>{s.firstName} {s.middleName ? `${s.middleName} ` : ''}{s.lastName}</strong></td>
                        <td>{s.currentClass}{s.division ? ` - ${s.division}` : ''}</td>
                        <td>{s.gender || '—'}</td>
                        <td>{s.religion || '—'}</td>
                        <td>{s.category || s.caste || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )
        })() : selectedReport === 'caste' ? (() => {
          const isMr = localStorage.getItem('language') === 'mr'
          const divFiltered = students.filter((s) => casteDivFilter === 'All' || s.division === casteDivFilter)
          const defaultCastes = ['General', 'OBC', 'SC', 'ST', 'VJNT', 'SBC']
          const extraCastes = Array.from(new Set(divFiltered.map((s) => (s.category || s.caste || '').trim()).filter(Boolean)))
          const allCastes = Array.from(new Set([...defaultCastes, ...extraCastes]))
          const casteRows = casteCatFilter === 'All' ? allCastes : allCastes.filter((c) => c.toLowerCase() === casteCatFilter.toLowerCase())

          const countCell = (caste: string, cls: string, gender: 'Male' | 'Female') =>
            divFiltered.filter((s) => {
              const sCaste = (s.category || s.caste || 'General').trim()
              return sCaste.toLowerCase() === caste.toLowerCase() && s.currentClass === cls && s.gender === gender
            }).length

          return (
            <div className="student-directory-card student-admission-print-area" style={{ padding: '1.25rem 1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
                <h2 style={{ margin: 0, color: '#0f4c81', fontSize: '1.25rem' }}>
                  {isMr ? 'जातनिहाय विद्यार्थी अहवाल (Caste Wise Report)' : 'Caste Wise Report'}
                </h2>
                <div className="file-header-actions" style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <select
                    value={casteCatFilter}
                    onChange={(e) => setCasteCatFilter(e.target.value)}
                    style={{ padding: '0.45rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.88rem', background: '#fff' }}
                  >
                    <option value="All">{isMr ? 'सर्व जाती (All Castes)' : 'All Castes'}</option>
                    {allCastes.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <select
                    value={casteDivFilter}
                    onChange={(e) => setCasteDivFilter(e.target.value)}
                    style={{ padding: '0.45rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.88rem', background: '#fff' }}
                  >
                    <option value="">{isMr ? 'तुकडी निवडा (Select Division)' : 'Select Division'}</option>
                    <option value="All">{isMr ? 'सर्व तुकड्या (All Divisions)' : 'All Divisions'}</option>
                    {['A', 'B', 'C', 'D'].map((d) => (
                      <option key={d} value={d}>{isMr ? `तुकडी ${d}` : `Division ${d}`}</option>
                    ))}
                  </select>
                  <button type="button" className="btn-primary-student" onClick={() => window.print()}>
                    <Printer size={15} /> {isMr ? 'प्रिंट' : 'Print'}
                  </button>
                </div>
              </div>

              <div className="student-table-wrap" style={{ overflowX: 'auto' }}>
                <table className="student-table" style={{ fontSize: '0.8rem', textAlign: 'center', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: '#bfdbfe', color: '#0f172a' }}>
                      <th rowSpan={2} style={{ textAlign: 'center', verticalAlign: 'middle', border: '1px solid #64748b', background: '#bfdbfe' }}>{isMr ? 'जात / प्रवर्ग' : 'Caste'}</th>
                      {CLASS_OPTIONS.map((cls) => (
                        <th key={cls} colSpan={2} style={{ textAlign: 'center', border: '1px solid #64748b', background: '#bfdbfe' }}>{cls}</th>
                      ))}
                      <th colSpan={2} style={{ textAlign: 'center', border: '1px solid #64748b', background: '#bfdbfe' }}>{isMr ? 'एकूण' : 'Total'}</th>
                      <th rowSpan={2} style={{ textAlign: 'center', verticalAlign: 'middle', border: '1px solid #64748b', background: '#bfdbfe' }}>{isMr ? 'बेरीज' : 'Sum'}</th>
                    </tr>
                    <tr style={{ background: '#bfdbfe', color: '#0f172a' }}>
                      {CLASS_OPTIONS.map((cls) => (
                        <>
                          <th key={`${cls}-b`} style={{ border: '1px solid #64748b', padding: '0.35rem 0.4rem', background: '#bfdbfe' }}>{isMr ? 'मुले' : 'Boy'}</th>
                          <th key={`${cls}-g`} style={{ border: '1px solid #64748b', padding: '0.35rem 0.4rem', background: '#bfdbfe' }}>{isMr ? 'मुली' : 'Girl'}</th>
                        </>
                      ))}
                      <th style={{ border: '1px solid #64748b', padding: '0.35rem 0.4rem', background: '#bfdbfe' }}>{isMr ? 'मुले' : 'Boy'}</th>
                      <th style={{ border: '1px solid #64748b', padding: '0.35rem 0.4rem', background: '#bfdbfe' }}>{isMr ? 'मुली' : 'Girl'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {casteRows.map((caste) => {
                      const rowBoys = CLASS_OPTIONS.reduce((sum, cls) => sum + countCell(caste, cls, 'Male'), 0)
                      const rowGirls = CLASS_OPTIONS.reduce((sum, cls) => sum + countCell(caste, cls, 'Female'), 0)
                      return (
                        <tr key={caste}>
                          <td style={{ textAlign: 'left', fontWeight: 600 }}>{caste}</td>
                          {CLASS_OPTIONS.map((cls) => (
                            <>
                              <td key={`${caste}-${cls}-b`} style={{ borderLeft: '1px solid #f1f5f9' }}>{countCell(caste, cls, 'Male')}</td>
                              <td key={`${caste}-${cls}-g`}>{countCell(caste, cls, 'Female')}</td>
                            </>
                          ))}
                          <td style={{ borderLeft: '2px solid #cbd5e1', fontWeight: 600 }}>{rowBoys}</td>
                          <td style={{ fontWeight: 600 }}>{rowGirls}</td>
                          <td style={{ fontWeight: 700, color: '#0f4c81' }}>{rowBoys + rowGirls}</td>
                        </tr>
                      )
                    })}
                    <tr style={{ background: '#f8fafc', fontWeight: 700 }}>
                      <td style={{ textAlign: 'left' }}>{isMr ? 'एकूण' : 'Total'}</td>
                      {CLASS_OPTIONS.map((cls) => {
                        const b = casteRows.reduce((s, c) => s + countCell(c, cls, 'Male'), 0)
                        const g = casteRows.reduce((s, c) => s + countCell(c, cls, 'Female'), 0)
                        return (
                          <>
                            <td key={`tot-${cls}-b`} style={{ borderLeft: '1px solid #e2e8f0' }}>{b}</td>
                            <td key={`tot-${cls}-g`}>{g}</td>
                          </>
                        )
                      })}
                      {(() => {
                        const allB = casteRows.reduce((s, c) => s + CLASS_OPTIONS.reduce((cs, cls) => cs + countCell(c, cls, 'Male'), 0), 0)
                        const allG = casteRows.reduce((s, c) => s + CLASS_OPTIONS.reduce((cs, cls) => cs + countCell(c, cls, 'Female'), 0), 0)
                        return (
                          <>
                            <td style={{ borderLeft: '2px solid #cbd5e1' }}>{allB}</td>
                            <td>{allG}</td>
                            <td style={{ color: '#0f4c81' }}>{allB + allG}</td>
                          </>
                        )
                      })()}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )
        })() : (
                <div className="file-student-photo-placeholder">
                  <Users size={28} />
                </div>
              )}
              <div>
                <span className="section-kicker">STUDENT ADMISSION FILE</span>
                <h2>
                  {selectedStudent.firstName} {selectedStudent.middleName}{' '}
                  {selectedStudent.lastName}
                </h2>
                <p>
                  Application ID: <strong>{selectedStudent.applicationId || '—'}</strong> ·
                  Register NO: <strong>{selectedStudent.registerNo}</strong> · Roll No:{' '}
                  <strong>{selectedStudent.rollNo || '—'}</strong> · Class{' '}
                  <strong>
                    {selectedStudent.currentClass} {selectedStudent.division}
                  </strong>
                </p>
              </div>
            </div>
            <div className="file-header-actions">
              <button
                type="button"
                className="btn-primary-student"
                onClick={() => window.print()}
              >
                <Printer size={15} /> Print / Save PDF
              </button>
            </div>
          </div>

          <div className="file-sections">
            <div className="file-section">
              <h3>1. Registration &amp; Academic Details</h3>
              <div className="detail-grid-3">
                <div><span>Application ID</span><strong>{selectedStudent.applicationId || '—'}</strong></div>
                <div><span>Book No</span><strong>{selectedStudent.bookNo || '—'}</strong></div>
                <div><span>Register NO</span><strong>{selectedStudent.registerNo || '—'}</strong></div>
                <div><span>Student SARAL ID</span><strong>{selectedStudent.saralId || '—'}</strong></div>
                <div><span>Student APAAR ID</span><strong>{selectedStudent.apaarId || '—'}</strong></div>
                <div><span>Student PEN</span><strong>{selectedStudent.pen || '—'}</strong></div>
                <div><span>Educational Year</span><strong>{selectedStudent.educationalYear || '—'}</strong></div>
                <div><span>Admission Class</span><strong>{selectedStudent.admissionClass || '—'}</strong></div>
                <div><span>Current Class &amp; Div</span><strong>{selectedStudent.currentClass || '—'} {selectedStudent.division}</strong></div>
                <div><span>Roll No</span><strong>{selectedStudent.rollNo || '—'}</strong></div>
                <div><span>Date Of Admission</span><strong>{selectedStudent.dateOfAdmission || '—'}</strong></div>
              </div>
            </div>

            <div className="file-section">
              <h3>2. Student&apos;s Personal Details</h3>
              <div className="detail-grid-3">
                <div><span>Full Name</span><strong>{selectedStudent.firstName} {selectedStudent.middleName} {selectedStudent.lastName}</strong></div>
                <div><span>Date of Birth</span><strong>{selectedStudent.dob || '—'}</strong></div>
                <div><span>Gender</span><strong>{selectedStudent.gender || '—'}</strong></div>
                <div><span>Aadhar Number</span><strong>{selectedStudent.aadharNo || '—'}</strong></div>
                <div><span>Nationality</span><strong>{selectedStudent.nationality || '—'}</strong></div>
                <div><span>Religion</span><strong>{selectedStudent.religion || '—'}</strong></div>
                <div><span>Category</span><strong>{selectedStudent.category || '—'}</strong></div>
                <div><span>Caste / Sub-caste</span><strong>{selectedStudent.caste || '—'}</strong></div>
                <div><span>Mother Tongue</span><strong>{selectedStudent.motherTongue || '—'}</strong></div>
                <div><span>Student Mobile</span><strong>{selectedStudent.phone || '—'}</strong></div>
                <div><span>Student Email</span><strong>{selectedStudent.email || '—'}</strong></div>
              </div>
            </div>

            <div className="file-section">
              <h3>3. Address Details</h3>
              <div className="detail-grid-3">
                <div className="span-2"><span>Current Address</span><strong>{selectedStudent.currentAddress || '—'}</strong></div>
                <div><span>City / Village</span><strong>{selectedStudent.city || '—'}</strong></div>
                <div><span>State</span><strong>{selectedStudent.state || '—'}</strong></div>
                <div><span>PIN Code</span><strong>{selectedStudent.pinCode || '—'}</strong></div>
                <div className="span-2"><span>Permanent Address</span><strong>{selectedStudent.permanentAddress || '—'}</strong></div>
              </div>
            </div>

            <div className="file-section">
              <h3>4. Previous School Details</h3>
              <div className="detail-grid-3">
                <div className="span-2"><span>Previous School Name</span><strong>{selectedStudent.previousSchool || '—'}</strong></div>
                <div><span>Previous Class Passed</span><strong>{selectedStudent.previousClass || '—'}</strong></div>
                <div><span>Medium of Instruction</span><strong>{selectedStudent.medium || '—'}</strong></div>
                <div><span>TC Number</span><strong>{selectedStudent.tcNumber || '—'}</strong></div>
                <div><span>TC Issue Date</span><strong>{selectedStudent.tcDate || '—'}</strong></div>
              </div>
            </div>

            <div className="file-section">
              <h3>5. Other Details</h3>
              <div className="detail-grid-3">
                <div><span>Aadhaar Linked Mobile</span><strong>{selectedStudent.aadhaarLinkedMobile || '—'}</strong></div>
                <div><span>Birthmark</span><strong>{selectedStudent.birthmark || '—'}</strong></div>
                <div><span>Physically Challenged (CWSN)</span><strong>{selectedStudent.physicallyChallenged || '—'}</strong></div>
                <div><span>ELGA Level</span><strong>{selectedStudent.elgaLevel || '—'}</strong></div>
                <div><span>RTE Admission</span><strong>{selectedStudent.rteAdmission || '—'}</strong></div>
                <div><span>Blood Group</span><strong>{selectedStudent.bloodGroup || '—'}</strong></div>
                <div><span>BPL Beneficiary</span><strong>{selectedStudent.bplBeneficiary || '—'}</strong></div>
                <div><span>AAY Beneficiary</span><strong>{selectedStudent.aayBeneficiary || '—'}</strong></div>
                <div><span>Boarder/Resident Student</span><strong>{selectedStudent.boarderStudent || '—'}</strong></div>
                <div><span>Scholarship</span><strong>{selectedStudent.scholarship || '—'}</strong></div>
                <div><span>NCC / Scout Guide</span><strong>{selectedStudent.nccScoutGuide || '—'}</strong></div>
              </div>
            </div>

            <div className="file-section">
              <h3>6. Parents &amp; Emergency Contact Details</h3>
              <div className="detail-grid-3">
                <div><span>Father&apos;s Name</span><strong>{selectedStudent.fatherName || '—'}</strong></div>
                <div><span>Father&apos;s Occupation</span><strong>{selectedStudent.fatherOccupation || '—'}</strong></div>
                <div><span>Father&apos;s Phone</span><strong>{selectedStudent.fatherPhone || '—'}</strong></div>
                <div><span>Father&apos;s Email</span><strong>{selectedStudent.fatherEmail || '—'}</strong></div>
                <div><span>Mother&apos;s Name</span><strong>{selectedStudent.motherName || '—'}</strong></div>
                <div><span>Mother&apos;s Occupation</span><strong>{selectedStudent.motherOccupation || '—'}</strong></div>
                <div><span>Mother&apos;s Phone</span><strong>{selectedStudent.motherPhone || '—'}</strong></div>
                <div><span>Mother&apos;s Email</span><strong>{selectedStudent.motherEmail || '—'}</strong></div>
                <div><span>Local Guardian</span><strong>{selectedStudent.guardianName || '—'} {selectedStudent.guardianRelation ? `(${selectedStudent.guardianRelation})` : ''}</strong></div>
                <div><span>Emergency Contact</span><strong>{selectedStudent.emergencyContactName || '—'} {selectedStudent.emergencyContactPhone ? `(${selectedStudent.emergencyContactPhone})` : ''}</strong></div>
              </div>
            </div>

            <div className="file-section">
              <h3>7. Bank Details</h3>
              <div className="detail-grid-3">
                <div><span>Account Holder Name</span><strong>{selectedStudent.accountHolderName || '—'}</strong></div>
                <div><span>Bank Name</span><strong>{selectedStudent.bankName || '—'}</strong></div>
                <div><span>Branch Name</span><strong>{selectedStudent.branchName || '—'}</strong></div>
                <div><span>Account Number</span><strong>{selectedStudent.accountNumber || '—'}</strong></div>
                <div><span>IFSC Code</span><strong>{selectedStudent.ifscCode || '—'}</strong></div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <form className="register-student-shell" onSubmit={handleSubmit} noValidate>
          <div className="register-card-top">
            <div className="register-card-title-row">
              <div>
                <h2>Register New Student</h2>
                <p>Fill in the registration details and expand each section below.</p>
              </div>
              <div className="expand-controls">
                <button
                  type="button"
                  className="text-link-btn"
                  onClick={() => setAllSections(true)}
                >
                  Expand All
                </button>
                <span>·</span>
                <button
                  type="button"
                  className="text-link-btn"
                  onClick={() => setAllSections(false)}
                >
                  Collapse All
                </button>
              </div>
            </div>

            <div className="register-top-with-photo">
              <div className="photo-upload-box">
                {form.photoUrl ? (
                  <div className="photo-preview-wrap">
                    <img src={form.photoUrl} alt="Student ID preview" className="photo-preview" />
                    <button
                      type="button"
                      className="photo-remove-btn"
                      onClick={() => updateField('photoUrl', '')}
                    >
                      Remove
                    </button>
                  </div>
                ) : selectedReport === 'bonafide' ? (
          bonafideView === 'saved' ? (() => {
            const filteredBonafides = issuedBonafides.filter((rec) => {
              const cls = rec.className || ''
              const matchClass = bonafideClassFilter === 'All' || cls.startsWith(bonafideClassFilter)
              const matchDiv = bonafideDivFilter === 'All' || cls.includes(`- ${bonafideDivFilter}`) || cls.endsWith(bonafideDivFilter)
              return matchClass && matchDiv
            })
            return (
              <div className="student-directory-card" style={{ padding: '1.25rem 1.5rem', maxWidth: '920px', margin: '0 auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#0f172a' }}>
                    Issued Bonafide Certificates ({filteredBonafides.length})
                  </h3>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <select
                      value={bonafideClassFilter}
                      onChange={(e) => setBonafideClassFilter(e.target.value)}
                      style={{ padding: '0.35rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.84rem', background: '#fff' }}
                    >
                      <option value="All">All Classes</option>
                      {CLASS_OPTIONS.map((cls) => (
                        <option key={cls} value={cls}>Class {cls}</option>
                      ))}
                    </select>
                    <select
                      value={bonafideDivFilter}
                      onChange={(e) => setBonafideDivFilter(e.target.value)}
                      style={{ padding: '0.35rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.84rem', background: '#fff' }}
                    >
                      <option value="All">All Divisions</option>
                      {['A', 'B', 'C', 'D'].map((d) => (
                        <option key={d} value={d}>Div {d}</option>
                      ))}
                    </select>
                    <button type="button" className="btn-secondary-student" onClick={() => setBonafideView('form')}>
                      <Plus size={15} /> New Bonafide
                    </button>
                  </div>
                </div>
                <div className="student-table-wrap">
                  <table className="student-table">
                    <thead>
                      <tr>
                        <th>Register No</th>
                        <th>Student Name</th>
                        <th>Class</th>
                        <th>Issued Date</th>
                        <th>Reason</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredBonafides.length === 0 ? (
                        <tr>
                          <td colSpan={6} style={{ textAlign: 'center', color: '#64748b', padding: '1rem' }}>
                            No Bonafide Certificates found for selected Class / Division.
                          </td>
                        </tr>
                      ) : filteredBonafides.map((rec) => (
                        <tr key={rec.id}>
                          <td className="mono-cell">{rec.registerNo || '—'}</td>
                          <td><strong>{rec.searchName || '—'}</strong></td>
                          <td>{rec.className || '—'}</td>
                          <td className="mono-cell">{rec.issuedDate || '—'}</td>
                          <td>{rec.reason || '—'}</td>
                          <td>
                            <div className="table-actions">
                              <button type="button" className="icon-btn" title="Re-Print Bonafide" onClick={() => printBonafideDocument(rec)}>
                                <Printer size={15} />
                              </button>
                              <button type="button" className="icon-btn danger" title="Remove Record" onClick={() => saveIssuedBonafides(issuedBonafides.filter((x) => x.id !== rec.id))}>
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          })() : (
          <div style={{ display: 'grid', gap: '1.25rem', maxWidth: '920px', margin: '0 auto' }}>
          <div className="student-directory-card" style={{ padding: '1.25rem 1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '0.6rem', marginBottom: '0.75rem' }}>
              <button type="button" className="btn-secondary-student" onClick={() => setBonafideView('saved')}>
                Saved ({issuedBonafides.length})
              </button>
              <button
                type="button"
                className="btn-primary-student"
                onClick={() => {
                  const rec = {
                    id: `bon-${Date.now()}`,
                    ...bonafideForm,
                    issuedDate: new Date().toISOString().slice(0, 10),
                  }
                  if (rec.registerNo || rec.searchName) {
                    saveIssuedBonafides([rec, ...issuedBonafides])
                  }
                  printBonafideDocument(rec)
                }}
              >
                <Printer size={15} /> Print Bonafide
              </button>
            </div>

            <h2 style={{ textAlign: 'center', color: '#0f4c81', margin: '0 0 1rem', fontSize: '1.25rem' }}>
              Bonafide Certificate
            </h2>

            <div className="cert-form-grid">
              {[
                { label: 'Register No', key: 'registerNo' as const, placeholder: '' },
                { label: 'Name', key: 'searchName' as const, placeholder: 'Search by name...' },
                { label: "Mother's Name", key: 'motherName' as const, placeholder: '' },
                { label: 'Religion', key: 'religion' as const, placeholder: '' },
                { label: 'Class', key: 'className' as const, placeholder: '' },
                { label: 'Academic Year', key: 'academicYear' as const, placeholder: '' },
                { label: 'DOB', key: 'dob' as const, placeholder: '' },
                { label: 'O.W. No.', key: 'owNo' as const, placeholder: 'Temporary O.W.No change, no change to the database.' },
              ].map((field) => (
                <div key={field.key} className="cert-form-row">
                  <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>{field.label}</label>
                  <div style={{ position: 'relative', width: '100%' }}>
                    <input
                      type="text"
                      placeholder={field.placeholder}
                      value={bonafideForm[field.key]}
                      onFocus={() => {
                        if (field.key === 'searchName') setShowBonafideNameDropdown(true)
                      }}
                      onBlur={() => {
                        if (field.key === 'searchName') setTimeout(() => setShowBonafideNameDropdown(false), 150)
                      }}
                      onChange={(e) => {
                        const val = e.target.value
                        setBonafideForm((prev) => ({ ...prev, [field.key]: val }))
                        if (field.key === 'searchName') setShowBonafideNameDropdown(true)
                      }}
                      style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }}
                    />
                    {field.key === 'searchName' && showBonafideNameDropdown && (
                      <div
                        style={{
                          position: 'absolute',
                          top: '100%',
                          left: 0,
                          right: 0,
                          zIndex: 20,
                          background: '#ffffff',
                          border: '1px solid #cbd5e1',
                          borderRadius: '8px',
                          marginTop: '4px',
                          maxHeight: '200px',
                          overflowY: 'auto',
                          boxShadow: '0 8px 20px rgba(15, 23, 42, 0.12)',
                        }}
                      >
                        {students
                          .filter((s) =>
                            `${s.firstName} ${s.middleName} ${s.lastName} ${s.registerNo}`
                              .toLowerCase()
                              .includes(bonafideForm.searchName.trim().toLowerCase())
                          )
                          .map((s) => {
                            const fullName = `${s.firstName} ${s.middleName ? `${s.middleName} ` : ''}${s.lastName}`
                            return (
                              <button
                                key={s.id}
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault()
                                  setBonafideForm((prev) => ({
                                    ...prev,
                                    registerNo: s.registerNo,
                                    searchName: fullName,
                                    motherName: s.motherName || '',
                                    religion: s.religion || '',
                                    className: `${s.currentClass}${s.division ? ` - ${s.division}` : ''}`,
                                    academicYear: s.educationalYear || '2026-27',
                                    dob: s.dob || '',
                                  }))
                                  setShowBonafideNameDropdown(false)
                                }}
                                style={{
                                  display: 'block',
                                  width: '100%',
                                  textAlign: 'left',
                                  padding: '0.55rem 0.75rem',
                                  border: 'none',
                                  borderBottom: '1px solid #f1f5f9',
                                  background: '#ffffff',
                                  cursor: 'pointer',
                                  fontSize: '0.86rem',
                                  color: '#0f172a',
                                }}
                              >
                                <strong>{fullName}</strong>{' '}
                                <span style={{ color: '#64748b' }}>
                                  ({s.registerNo} · {s.currentClass}{s.division ? `-${s.division}` : ''})
                                </span>
                              </button>
                            )
                          })}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Reason</label>
                <select
                  value={bonafideForm.reason}
                  onChange={(e) => setBonafideForm((prev) => ({ ...prev, reason: e.target.value }))}
                  style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', background: '#ffffff', width: '100%' }}
                >
                  {['To avail of travel benefits', 'Scholarship', 'Bank Account', 'Passport / ID', 'Other'].map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.86rem', color: '#334155', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={bonafideForm.showOwNo}
                  onChange={(e) => setBonafideForm((prev) => ({ ...prev, showOwNo: e.target.checked }))}
                />
                Show O.W. No. on Certificate
              </label>
            </div>
          </div>
          </div>
          )
        ) : selectedReport === 'nirgam' ? (
          nirgamView === 'saved' ? (() => {
            const filteredNirgams = issuedNirgams.filter((rec) => {
              const cls = rec.className || ''
              const matchClass = nirgamClassFilter === 'All' || cls.startsWith(nirgamClassFilter)
              const matchDiv = nirgamDivFilter === 'All' || cls.includes(`- ${nirgamDivFilter}`) || cls.endsWith(nirgamDivFilter)
              return matchClass && matchDiv
            })
            return (
              <div className="student-directory-card" style={{ padding: '1.25rem 1.5rem', maxWidth: '920px', margin: '0 auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#0f172a' }}>
                    Issued Nirgam Reports ({filteredNirgams.length})
                  </h3>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <select value={nirgamClassFilter} onChange={(e) => setNirgamClassFilter(e.target.value)} style={{ padding: '0.35rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.84rem', background: '#fff' }}>
                      <option value="All">All Classes</option>
                      {CLASS_OPTIONS.map((cls) => <option key={cls} value={cls}>Class {cls}</option>)}
                    </select>
                    <select value={nirgamDivFilter} onChange={(e) => setNirgamDivFilter(e.target.value)} style={{ padding: '0.35rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.84rem', background: '#fff' }}>
                      <option value="All">All Divisions</option>
                      {['A', 'B', 'C', 'D'].map((d) => <option key={d} value={d}>Div {d}</option>)}
                    </select>
                    <button type="button" className="btn-secondary-student" onClick={() => setNirgamView('form')}>
                      <Plus size={15} /> New Nirgam
                    </button>
                  </div>
                </div>
                <div className="student-table-wrap">
                  <table className="student-table">
                    <thead>
                      <tr>
                        <th>Register No</th>
                        <th>Student Name</th>
                        <th>Class</th>
                        <th>Nirgam Date</th>
                        <th>Reason</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredNirgams.length === 0 ? (
                        <tr><td colSpan={6} style={{ textAlign: 'center', color: '#64748b', padding: '1rem' }}>No Nirgam Reports found.</td></tr>
                      ) : filteredNirgams.map((rec) => (
                        <tr key={rec.id}>
                          <td className="mono-cell">{rec.registerNo || '—'}</td>
                          <td><strong>{rec.searchName || '—'}</strong></td>
                          <td>{rec.className || '—'}</td>
                          <td className="mono-cell">{rec.nirgamDate || '—'}</td>
                          <td>{rec.reason || '—'}</td>
                          <td>
                            <div className="table-actions">
                              <button type="button" className="icon-btn" title="Re-Print" onClick={() => printNirgamDocument(rec)}><Printer size={15} /></button>
                              <button type="button" className="icon-btn danger" title="Remove" onClick={() => saveIssuedNirgams(issuedNirgams.filter((x) => x.id !== rec.id))}><Trash2 size={15} /></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          })() : (
          <div className="student-directory-card" style={{ padding: '1.25rem 1.5rem', maxWidth: '920px', margin: '0 auto' }}>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.75rem' }}>
              <button type="button" className="btn-secondary-student" onClick={() => setNirgamView('saved')}>
                Saved ({issuedNirgams.length})
              </button>
            </div>
            <h2 style={{ textAlign: 'center', color: '#0f4c81', margin: '0 0 1rem', fontSize: '1.25rem' }}>
              Nirgam Report
            </h2>

            <div className="cert-form-grid">
              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Register No</label>
                <input type="text" value={nirgamForm.registerNo} onChange={(e) => setNirgamForm((p) => ({ ...p, registerNo: e.target.value }))} style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }} />
              </div>

              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Name</label>
                <div style={{ position: 'relative', width: '100%' }}>
                  <input
                    type="text"
                    placeholder="Search by name..."
                    value={nirgamForm.searchName}
                    onFocus={() => setShowNirgamNameDropdown(true)}
                    onBlur={() => setTimeout(() => setShowNirgamNameDropdown(false), 150)}
                    onChange={(e) => {
                      setNirgamForm((p) => ({ ...p, searchName: e.target.value }))
                      setShowNirgamNameDropdown(true)
                    }}
                    style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }}
                  />
                  {showNirgamNameDropdown && (
                    <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 20, background: '#fff', border: '1px solid #cbd5e1', borderRadius: '8px', marginTop: '4px', maxHeight: '200px', overflowY: 'auto', boxShadow: '0 8px 20px rgba(15, 23, 42, 0.12)' }}>
                      {students
                        .filter((s) => `${s.firstName} ${s.middleName} ${s.lastName} ${s.registerNo}`.toLowerCase().includes(nirgamForm.searchName.trim().toLowerCase()))
                        .map((s) => {
                          const fullName = `${s.firstName} ${s.middleName ? `${s.middleName} ` : ''}${s.lastName}`
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault()
                                setNirgamForm((p) => ({
                                  ...p,
                                  registerNo: s.registerNo,
                                  searchName: fullName,
                                  className: `${s.currentClass}${s.division ? ` - ${s.division}` : ''}`,
                                }))
                                setShowNirgamNameDropdown(false)
                              }}
                              style={{ display: 'block', width: '100%', textAlign: 'left', padding: '0.55rem 0.75rem', border: 'none', borderBottom: '1px solid #f1f5f9', background: '#fff', cursor: 'pointer', fontSize: '0.86rem', color: '#0f172a' }}
                            >
                              <strong>{fullName}</strong> <span style={{ color: '#64748b' }}>({s.registerNo} · {s.currentClass}{s.division ? `-${s.division}` : ''})</span>
                            </button>
                          )
                        })}
                    </div>
                  )}
                </div>
              </div>

              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Class</label>
                <input type="text" value={nirgamForm.className} onChange={(e) => setNirgamForm((p) => ({ ...p, className: e.target.value }))} style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }} />
              </div>

              {[
                { label: 'Conduct', key: 'conduct' as const, options: ['Excellent', 'Very Good', 'Good', 'Satisfactory'] },
                { label: 'Reason', key: 'reason' as const, options: ['Graduated', "Parent's Request", 'Transfer', 'Higher Studies', 'Other'] },
                { label: 'Remark', key: 'remark' as const, options: ['Going Elsewhere', 'Passed & Promoted', 'Completed Course', 'Other'] },
              ].map((sel) => (
                <div key={sel.key} className="cert-form-row">
                  <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>{sel.label}</label>
                  <select value={nirgamForm[sel.key]} onChange={(e) => setNirgamForm((p) => ({ ...p, [sel.key]: e.target.value }))} style={{ padding: '0.5rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', background: '#fff', width: '100%' }}>
                    {sel.options.map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
              ))}

              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Nirgam Date</label>
                <input type="date" value={nirgamForm.nirgamDate} onChange={(e) => setNirgamForm((p) => ({ ...p, nirgamDate: e.target.value }))} style={{ padding: '0.45rem 0.65rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }} />
              </div>

              <div className="cert-form-row">
                <label style={{ fontWeight: 600, fontSize: '0.88rem', color: '#334155' }}>Certificate Print Date</label>
                <input type="date" value={nirgamForm.certificatePrintDate} onChange={(e) => setNirgamForm((p) => ({ ...p, certificatePrintDate: e.target.value }))} style={{ padding: '0.45rem 0.65rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.9rem', width: '100%' }} />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '1.25rem' }}>
              <button
                type="button"
                className="btn-primary-student"
                onClick={() => {
                  const rec = { id: `nir-${Date.now()}`, ...nirgamForm }
                  if (rec.registerNo || rec.searchName) {
                    saveIssuedNirgams([rec, ...issuedNirgams])
                  }
                  printNirgamDocument(rec)
                }}
              >
                <Printer size={15} /> Print
              </button>
            </div>
          </div>
          )
        ) : selectedReport === 'minority' ? (() => {
          const filteredMinority = students.filter((s) => {
            const rel = (s.religion || '').trim().toLowerCase()
            const isMinority = rel !== '' && rel !== 'hindu'
            const matchGender = minorityGender === 'All' || s.gender === minorityGender
            const matchClass = !minorityClass || s.currentClass === minorityClass
            const matchDiv = !minorityDiv || s.division === minorityDiv
            return isMinority && matchGender && matchClass && matchDiv
          })
          return (
            <div className="student-directory-card student-admission-print-area" style={{ padding: '1.25rem 1.5rem' }}>
              <h2 style={{ textAlign: 'center', color: '#0f4c81', margin: '0 0 1rem', fontSize: '1.25rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.65rem' }}>
                Minority Report
              </h2>
              <div className="file-header-actions" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.85rem' }}>
                <button type="button" className="btn-primary-student" onClick={() => { setMinorityGender('All'); setMinorityClass(''); setMinorityDiv('') }}>
                  Clear
                </button>
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155' }}>
                    Select Gender{' '}
                    <select value={minorityGender} onChange={(e) => setMinorityGender(e.target.value)} style={{ marginLeft: '0.35rem', padding: '0.4rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#fff' }}>
                      <option value="All">All</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                  </label>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155' }}>
                    Select Class{' '}
                    <select value={minorityClass} onChange={(e) => setMinorityClass(e.target.value)} style={{ marginLeft: '0.35rem', padding: '0.4rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#fff' }}>
                      <option value="">Select</option>
                      {CLASS_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </label>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155' }}>
                    Select Division{' '}
                    <select value={minorityDiv} onChange={(e) => setMinorityDiv(e.target.value)} style={{ marginLeft: '0.35rem', padding: '0.4rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#fff' }}>
                      <option value="">Select</option>
                      {['A', 'B', 'C', 'D'].map((d) => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </label>
                </div>
                <button type="button" className="btn-primary-student" onClick={() => window.print()}>
                  <Printer size={15} /> Print
                </button>
              </div>
              <div className="student-table-wrap">
                <table className="student-table">
                  <thead>
                    <tr>
                      <th>Register No</th>
                      <th>Student Name</th>
                      <th>Class &amp; Div</th>
                      <th>Gender</th>
                      <th>Religion</th>
                      <th>Category / Caste</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMinority.length === 0 ? (
                      <tr><td colSpan={6} style={{ textAlign: 'center', color: '#64748b', padding: '1.25rem' }}>No minority student records found.</td></tr>
                    ) : filteredMinority.map((s) => (
                      <tr key={s.id}>
                        <td className="mono-cell">{s.registerNo}</td>
                        <td><strong>{s.firstName} {s.middleName ? `${s.middleName} ` : ''}{s.lastName}</strong></td>
                        <td>{s.currentClass}{s.division ? ` - ${s.division}` : ''}</td>
                        <td>{s.gender || '—'}</td>
                        <td>{s.religion || '—'}</td>
                        <td>{s.category || s.caste || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )
        })() : selectedReport === 'caste' ? (() => {
          const isMr = localStorage.getItem('language') === 'mr'
          const divFiltered = students.filter((s) => casteDivFilter === 'All' || s.division === casteDivFilter)
          const defaultCastes = ['General', 'OBC', 'SC', 'ST', 'VJNT', 'SBC']
          const extraCastes = Array.from(new Set(divFiltered.map((s) => (s.category || s.caste || '').trim()).filter(Boolean)))
          const allCastes = Array.from(new Set([...defaultCastes, ...extraCastes]))
          const casteRows = casteCatFilter === 'All' ? allCastes : allCastes.filter((c) => c.toLowerCase() === casteCatFilter.toLowerCase())

          const countCell = (caste: string, cls: string, gender: 'Male' | 'Female') =>
            divFiltered.filter((s) => {
              const sCaste = (s.category || s.caste || 'General').trim()
              return sCaste.toLowerCase() === caste.toLowerCase() && s.currentClass === cls && s.gender === gender
            }).length

          return (
            <div className="student-directory-card student-admission-print-area" style={{ padding: '1.25rem 1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
                <h2 style={{ margin: 0, color: '#0f4c81', fontSize: '1.25rem' }}>
                  {isMr ? 'जातनिहाय विद्यार्थी अहवाल (Caste Wise Report)' : 'Caste Wise Report'}
                </h2>
                <div className="file-header-actions" style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <select
                    value={casteCatFilter}
                    onChange={(e) => setCasteCatFilter(e.target.value)}
                    style={{ padding: '0.45rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.88rem', background: '#fff' }}
                  >
                    <option value="All">{isMr ? 'सर्व जाती (All Castes)' : 'All Castes'}</option>
                    {allCastes.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <select
                    value={casteDivFilter}
                    onChange={(e) => setCasteDivFilter(e.target.value)}
                    style={{ padding: '0.45rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '0.88rem', background: '#fff' }}
                  >
                    <option value="">{isMr ? 'तुकडी निवडा (Select Division)' : 'Select Division'}</option>
                    <option value="All">{isMr ? 'सर्व तुकड्या (All Divisions)' : 'All Divisions'}</option>
                    {['A', 'B', 'C', 'D'].map((d) => (
                      <option key={d} value={d}>{isMr ? `तुकडी ${d}` : `Division ${d}`}</option>
                    ))}
                  </select>
                  <button type="button" className="btn-primary-student" onClick={() => window.print()}>
                    <Printer size={15} /> {isMr ? 'प्रिंट' : 'Print'}
                  </button>
                </div>
              </div>

              <div className="student-table-wrap" style={{ overflowX: 'auto' }}>
                <table className="student-table" style={{ fontSize: '0.8rem', textAlign: 'center', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: '#bfdbfe', color: '#0f172a' }}>
                      <th rowSpan={2} style={{ textAlign: 'center', verticalAlign: 'middle', border: '1px solid #64748b', background: '#bfdbfe' }}>{isMr ? 'जात / प्रवर्ग' : 'Caste'}</th>
                      {CLASS_OPTIONS.map((cls) => (
                        <th key={cls} colSpan={2} style={{ textAlign: 'center', border: '1px solid #64748b', background: '#bfdbfe' }}>{cls}</th>
                      ))}
                      <th colSpan={2} style={{ textAlign: 'center', border: '1px solid #64748b', background: '#bfdbfe' }}>{isMr ? 'एकूण' : 'Total'}</th>
                      <th rowSpan={2} style={{ textAlign: 'center', verticalAlign: 'middle', border: '1px solid #64748b', background: '#bfdbfe' }}>{isMr ? 'बेरीज' : 'Sum'}</th>
                    </tr>
                    <tr style={{ background: '#bfdbfe', color: '#0f172a' }}>
                      {CLASS_OPTIONS.map((cls) => (
                        <>
                          <th key={`${cls}-b`} style={{ border: '1px solid #64748b', padding: '0.35rem 0.4rem', background: '#bfdbfe' }}>{isMr ? 'मुले' : 'Boy'}</th>
                          <th key={`${cls}-g`} style={{ border: '1px solid #64748b', padding: '0.35rem 0.4rem', background: '#bfdbfe' }}>{isMr ? 'मुली' : 'Girl'}</th>
                        </>
                      ))}
                      <th style={{ border: '1px solid #64748b', padding: '0.35rem 0.4rem', background: '#bfdbfe' }}>{isMr ? 'मुले' : 'Boy'}</th>
                      <th style={{ border: '1px solid #64748b', padding: '0.35rem 0.4rem', background: '#bfdbfe' }}>{isMr ? 'मुली' : 'Girl'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {casteRows.map((caste) => {
                      const rowBoys = CLASS_OPTIONS.reduce((sum, cls) => sum + countCell(caste, cls, 'Male'), 0)
                      const rowGirls = CLASS_OPTIONS.reduce((sum, cls) => sum + countCell(caste, cls, 'Female'), 0)
                      return (
                        <tr key={caste}>
                          <td style={{ textAlign: 'left', fontWeight: 600 }}>{caste}</td>
                          {CLASS_OPTIONS.map((cls) => (
                            <>
                              <td key={`${caste}-${cls}-b`} style={{ borderLeft: '1px solid #f1f5f9' }}>{countCell(caste, cls, 'Male')}</td>
                              <td key={`${caste}-${cls}-g`}>{countCell(caste, cls, 'Female')}</td>
                            </>
                          ))}
                          <td style={{ borderLeft: '2px solid #cbd5e1', fontWeight: 600 }}>{rowBoys}</td>
                          <td style={{ fontWeight: 600 }}>{rowGirls}</td>
                          <td style={{ fontWeight: 700, color: '#0f4c81' }}>{rowBoys + rowGirls}</td>
                        </tr>
                      )
                    })}
                    <tr style={{ background: '#f8fafc', fontWeight: 700 }}>
                      <td style={{ textAlign: 'left' }}>{isMr ? 'एकूण' : 'Total'}</td>
                      {CLASS_OPTIONS.map((cls) => {
                        const b = casteRows.reduce((s, c) => s + countCell(c, cls, 'Male'), 0)
                        const g = casteRows.reduce((s, c) => s + countCell(c, cls, 'Female'), 0)
                        return (
                          <>
                            <td key={`tot-${cls}-b`} style={{ borderLeft: '1px solid #e2e8f0' }}>{b}</td>
                            <td key={`tot-${cls}-g`}>{g}</td>
                          </>
                        )
                      })}
                      {(() => {
                        const allB = casteRows.reduce((s, c) => s + CLASS_OPTIONS.reduce((cs, cls) => cs + countCell(c, cls, 'Male'), 0), 0)
                        const allG = casteRows.reduce((s, c) => s + CLASS_OPTIONS.reduce((cs, cls) => cs + countCell(c, cls, 'Female'), 0), 0)
                        return (
                          <>
                            <td style={{ borderLeft: '2px solid #cbd5e1' }}>{allB}</td>
                            <td>{allG}</td>
                            <td style={{ color: '#0f4c81' }}>{allB + allG}</td>
                          </>
                        )
                      })()}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )
        })() : (
                  <label className="photo-upload-label">
                    <Upload size={20} />
                    <span>Upload ID Photo</span>
                    <small>Passport size</small>
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={(e) => handlePhotoChange(e.target.files?.[0])}
                    />
                  </label>
                )}
              </div>

              <div className="form-grid-4 register-fields-grid">
              <div className="form-field">
                <label>Book No</label>
                <select value={form.bookNo} onChange={(e) => updateField('bookNo', e.target.value)}>
                  <option value="">Select Book No</option>
                  {BOOK_OPTIONS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-field">
                <label>
                  Register NO <span className="req">*</span>
                </label>
                <input
                  type="text"
                  placeholder="Enter Register NO"
                  value={form.registerNo}
                  onChange={(e) => updateField('registerNo', e.target.value)}
                />
                {errors.registerNo && <span className="field-error">{errors.registerNo}</span>}
              </div>
              <div className="form-field">
                <label>Student SARAL ID</label>
                <input
                  type="text"
                  placeholder="Enter SARAL ID"
                  value={form.saralId}
                  onChange={(e) => updateField('saralId', e.target.value)}
                />
              </div>
              <div className="form-field">
                <label>Student APAAR ID</label>
                <input
                  type="text"
                  placeholder="Enter APAAR ID"
                  value={form.apaarId}
                  onChange={(e) => updateField('apaarId', e.target.value)}
                />
              </div>

              <div className="form-field">
                <label>Student PEN</label>
                <input
                  type="text"
                  placeholder="Enter Student PEN"
                  value={form.pen}
                  onChange={(e) => updateField('pen', e.target.value)}
                />
              </div>
              <div className="form-field">
                <label>Educational Year</label>
                <select
                  value={form.educationalYear}
                  onChange={(e) => updateField('educationalYear', e.target.value)}
                >
                  <option value="">Select Education Year</option>
                  {YEAR_OPTIONS.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-field">
                <label>Admission Class</label>
                <select
                  value={form.admissionClass}
                  onChange={(e) => updateField('admissionClass', e.target.value)}
                >
                  <option value="">Select Admission Class</option>
                  {CLASS_OPTIONS.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-field">
                <label>
                  Current Class <span className="req">*</span>
                </label>
                <select
                  value={form.currentClass}
                  onChange={(e) => updateField('currentClass', e.target.value)}
                >
                  <option value="">Select Current Class</option>
                  {CLASS_OPTIONS.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>
                {errors.currentClass && <span className="field-error">{errors.currentClass}</span>}
              </div>

              <div className="form-field">
                <label>Division</label>
                <select
                  value={form.division}
                  onChange={(e) => updateField('division', e.target.value)}
                >
                  <option value="">Select Division</option>
                  {DIVISION_OPTIONS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-field">
                <label>Date Of Admission</label>
                <input
                  type="date"
                  value={form.dateOfAdmission}
                  onChange={(e) => updateField('dateOfAdmission', e.target.value)}
                />
              </div>
            </div>
            </div>
          </div>

          {/* Accordion 1: Student's Personal Details */}
          <div className="accordion-section">
            <button
              type="button"
              className="accordion-trigger"
              onClick={() => toggleSection('personal')}
            >
              {openSections.personal ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
              <span>Student&apos;s Personal Details</span>
            </button>
            {openSections.personal && (
              <div className="accordion-body">
                <div className="form-grid-4">
                  <div className="form-field">
                    <label>
                      First Name <span className="req">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="First name"
                      value={form.firstName}
                      onChange={(e) => updateField('firstName', e.target.value)}
                    />
                    {errors.firstName && <span className="field-error">{errors.firstName}</span>}
                  </div>
                  <div className="form-field">
                    <label>Middle Name</label>
                    <input
                      type="text"
                      placeholder="Middle name"
                      value={form.middleName}
                      onChange={(e) => updateField('middleName', e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label>
                      Last Name <span className="req">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Last name"
                      value={form.lastName}
                      onChange={(e) => updateField('lastName', e.target.value)}
                    />
                    {errors.lastName && <span className="field-error">{errors.lastName}</span>}
                  </div>
                  <div className="form-field">
                    <label>
                      Date of Birth <span className="req">*</span>
                    </label>
                    <input
                      type="date"
                      value={form.dob}
                      onChange={(e) => updateField('dob', e.target.value)}
                    />
                    {errors.dob && <span className="field-error">{errors.dob}</span>}
                  </div>
                  <div className="form-field">
                    <label>
                      Gender <span className="req">*</span>
                    </label>
                    <select
                      value={form.gender}
                      onChange={(e) => updateField('gender', e.target.value)}
                    >
                      <option value="">Select Gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                    {errors.gender && <span className="field-error">{errors.gender}</span>}
                  </div>
                  <div className="form-field">
                    <label>Aadhar Number</label>
                    <input
                      type="text"
                      placeholder="XXXX-XXXX-XXXX"
                      value={form.aadharNo}
                      onChange={(e) => updateField('aadharNo', e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label>Nationality</label>
                    <input
                      type="text"
                      value={form.nationality}
                      onChange={(e) => updateField('nationality', e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label>Religion</label>
                    <input
                      type="text"
                      placeholder="Religion"
                      value={form.religion}
                      onChange={(e) => updateField('religion', e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label>Category</label>
                    <select
                      value={form.category}
                      onChange={(e) => updateField('category', e.target.value)}
                    >
                      {['General', 'OBC', 'SC', 'ST', 'NT', 'VJNT', 'SBC', 'EWS'].map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-field">
                    <label>Caste / Sub-caste</label>
                    <input
                      type="text"
                      placeholder="Optional"
                      value={form.caste}
                      onChange={(e) => updateField('caste', e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label>Mother Tongue</label>
                    <input
                      type="text"
                      placeholder="e.g. Marathi, Hindi"
                      value={form.motherTongue}
                      onChange={(e) => updateField('motherTongue', e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label>Student Mobile</label>
                    <input
                      type="tel"
                      placeholder="10-digit mobile"
                      value={form.phone}
                      onChange={(e) => updateField('phone', e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label>Student Email</label>
                    <input
                      type="email"
                      placeholder="student@example.com"
                      value={form.email}
                      onChange={(e) => updateField('email', e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Accordion 2: Address Details */}
          <div className="accordion-section">
            <button
              type="button"
              className="accordion-trigger"
              onClick={() => toggleSection('address')}
            >
              {openSections.address ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
              <span>Address Details</span>
            </button>
            {openSections.address && (
              <div className="accordion-body">
                <div className="form-grid-4">
                  <div className="form-field span-2">
                    <label>Current / Residential Address</label>
                    <input
                      type="text"
                      placeholder="House/Flat No., Street, Area"
                      value={form.currentAddress}
                      onChange={(e) => updateField('currentAddress', e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label>City / Village</label>
                    <input
                      type="text"
                      placeholder="City"
                      value={form.city}
                      onChange={(e) => updateField('city', e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label>State</label>
                    <input
                      type="text"
                      placeholder="State"
                      value={form.state}
                      onChange={(e) => updateField('state', e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label>PIN Code</label>
                    <input
                      type="text"
                      placeholder="e.g. 411005"
                      value={form.pinCode}
                      onChange={(e) => updateField('pinCode', e.target.value)}
                    />
                  </div>
                  <div className="form-field checkbox-field span-2">
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={form.sameAsCurrent}
                        onChange={(e) => updateField('sameAsCurrent', e.target.checked)}
                      />
                      Permanent address same as current
                    </label>
                  </div>
                  {!form.sameAsCurrent && (
                    <div className="form-field span-4">
                      <label>Permanent Address</label>
                      <input
                        type="text"
                        placeholder="Full permanent address"
                        value={form.permanentAddress}
                        onChange={(e) => updateField('permanentAddress', e.target.value)}
                      />
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Accordion 3: Previous School Details */}
          <div className="accordion-section">
            <button
              type="button"
              className="accordion-trigger"
              onClick={() => toggleSection('previous')}
            >
              {openSections.previous ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
              <span>Previous School Details</span>
            </button>
            {openSections.previous && (
              <div className="accordion-body">
                <div className="form-grid-4">
                  <div className="form-field span-2">
                    <label>Previous School Name</label>
                    <input
                      type="text"
                      placeholder="Name of previous school"
                      value={form.previousSchool}
                      onChange={(e) => updateField('previousSchool', e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label>Previous Class Passed</label>
                    <input
                      type="text"
                      placeholder="e.g. 7th"
                      value={form.previousClass}
                      onChange={(e) => updateField('previousClass', e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label>Medium of Instruction</label>
                    <select
                      value={form.medium}
                      onChange={(e) => updateField('medium', e.target.value)}
                    >
                      <option value="English">English</option>
                      <option value="Semi-English">Semi-English</option>
                      <option value="Marathi">Marathi</option>
                      <option value="Hindi">Hindi</option>
                    </select>
                  </div>
                  <div className="form-field">
                    <label>TC Number</label>
                    <input
                      type="text"
                      placeholder="Transfer Certificate No."
                      value={form.tcNumber}
                      onChange={(e) => updateField('tcNumber', e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label>TC Issue Date</label>
                    <input
                      type="date"
                      value={form.tcDate}
                      onChange={(e) => updateField('tcDate', e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Accordion 4: Other Details */}
          <div className="accordion-section">
            <button
              type="button"
              className="accordion-trigger"
              onClick={() => toggleSection('other')}
            >
              {openSections.other ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
              <span>Other Details</span>
            </button>
            {openSections.other && (
              <div className="accordion-body">
                <div className="form-grid-4">
                  <div className="form-field">
                    <label>Aadhaar Linked Mobile No</label>
                    <input
                      type="tel"
                      placeholder="10-digit mobile"
                      value={form.aadhaarLinkedMobile}
                      onChange={(e) => updateField('aadhaarLinkedMobile', e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label>Birthmark</label>
                    <input
                      type="text"
                      placeholder="Enter birthmark"
                      value={form.birthmark}
                      onChange={(e) => updateField('birthmark', e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label>Physically challenged (CWSN)?</label>
                    <div className="radio-group">
                      {(['Yes', 'No'] as const).map((opt) => (
                        <label key={opt} className="radio-option">
                          <input
                            type="radio"
                            name="physicallyChallenged"
                            checked={form.physicallyChallenged === opt}
                            onChange={() => updateField('physicallyChallenged', opt)}
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="form-field">
                    <label>ELGA</label>
                    <select
                      value={form.elgaLevel}
                      onChange={(e) => updateField('elgaLevel', e.target.value)}
                    >
                      <option value="">Select ELGA Level</option>
                      {[
                        'Level 1',
                        'Level 2',
                        'Level 3',
                        'Level 4',
                        'Level 5',
                        'Level 6',
                        'Level 7',
                        'Level 8',
                      ].map((lvl) => (
                        <option key={lvl} value={lvl}>
                          {lvl}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-field">
                    <label>RTE Admission</label>
                    <div className="radio-group">
                      {(['Yes', 'No'] as const).map((opt) => (
                        <label key={opt} className="radio-option">
                          <input
                            type="radio"
                            name="rteAdmission"
                            checked={form.rteAdmission === opt}
                            onChange={() => updateField('rteAdmission', opt)}
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="form-field">
                    <label>Blood Group</label>
                    <select
                      value={form.bloodGroup}
                      onChange={(e) => updateField('bloodGroup', e.target.value)}
                    >
                      <option value="">Select Blood Group</option>
                      {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map((bg) => (
                        <option key={bg} value={bg}>
                          {bg}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-field">
                    <label>BPL Beneficiary (Ration card)?</label>
                    <div className="radio-group">
                      {(['Yes', 'No'] as const).map((opt) => (
                        <label key={opt} className="radio-option">
                          <input
                            type="radio"
                            name="bplBeneficiary"
                            checked={form.bplBeneficiary === opt}
                            onChange={() => updateField('bplBeneficiary', opt)}
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="form-field">
                    <label>AAY Beneficiary</label>
                    <div className="radio-group">
                      {(['Yes', 'No'] as const).map((opt) => (
                        <label key={opt} className="radio-option">
                          <input
                            type="radio"
                            name="aayBeneficiary"
                            checked={form.aayBeneficiary === opt}
                            onChange={() => updateField('aayBeneficiary', opt)}
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="form-field">
                    <label>Boarder/Resident Student?</label>
                    <div className="radio-group">
                      {(['Yes', 'No'] as const).map((opt) => (
                        <label key={opt} className="radio-option">
                          <input
                            type="radio"
                            name="boarderStudent"
                            checked={form.boarderStudent === opt}
                            onChange={() => updateField('boarderStudent', opt)}
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="form-field">
                    <label>Scholarship?</label>
                    <div className="radio-group">
                      {(['Yes', 'No'] as const).map((opt) => (
                        <label key={opt} className="radio-option">
                          <input
                            type="radio"
                            name="scholarship"
                            checked={form.scholarship === opt}
                            onChange={() => updateField('scholarship', opt)}
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="form-field">
                    <label>NCC/Scout Guide:</label>
                    <div className="radio-group">
                      {(['NCC', 'Scout Guide'] as const).map((opt) => (
                        <label key={opt} className="radio-option">
                          <input
                            type="radio"
                            name="nccScoutGuide"
                            checked={form.nccScoutGuide === opt}
                            onChange={() => updateField('nccScoutGuide', opt)}
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Accordion 5: Parents Details */}
          <div className="accordion-section">
            <button
              type="button"
              className="accordion-trigger"
              onClick={() => toggleSection('parents')}
            >
              {openSections.parents ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
              <span>Parents Details</span>
            </button>
            {openSections.parents && (
              <div className="accordion-body">
                <div className="form-grid-4">
                  <div className="form-field">
                    <label>
                      Father&apos;s Full Name <span className="req">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Father's name"
                      value={form.fatherName}
                      onChange={(e) => updateField('fatherName', e.target.value)}
                    />
                    {errors.fatherName && <span className="field-error">{errors.fatherName}</span>}
                  </div>
                  <div className="form-field">
                    <label>Father&apos;s Occupation</label>
                    <input
                      type="text"
                      placeholder="Occupation"
                      value={form.fatherOccupation}
                      onChange={(e) => updateField('fatherOccupation', e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label>
                      Father&apos;s Phone <span className="req">*</span>
                    </label>
                    <input
                      type="tel"
                      placeholder="10-digit mobile"
                      value={form.fatherPhone}
                      onChange={(e) => updateField('fatherPhone', e.target.value)}
                    />
                    {errors.fatherPhone && (
                      <span className="field-error">{errors.fatherPhone}</span>
                    )}
                  </div>
                  <div className="form-field">
                    <label>Father&apos;s Email</label>
                    <input
                      type="email"
                      placeholder="father@example.com"
                      value={form.fatherEmail}
                      onChange={(e) => updateField('fatherEmail', e.target.value)}
                    />
                  </div>

                  <div className="form-field">
                    <label>Mother&apos;s Full Name</label>
                    <input
                      type="text"
                      placeholder="Mother's name"
                      value={form.motherName}
                      onChange={(e) => updateField('motherName', e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label>Mother&apos;s Occupation</label>
                    <input
                      type="text"
                      placeholder="Occupation"
                      value={form.motherOccupation}
                      onChange={(e) => updateField('motherOccupation', e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label>Mother&apos;s Phone</label>
                    <input
                      type="tel"
                      placeholder="10-digit mobile"
                      value={form.motherPhone}
                      onChange={(e) => updateField('motherPhone', e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label>Mother&apos;s Email</label>
                    <input
                      type="email"
                      placeholder="mother@example.com"
                      value={form.motherEmail}
                      onChange={(e) => updateField('motherEmail', e.target.value)}
                    />
                  </div>

                  <div className="form-field">
                    <label>Local Guardian Name</label>
                    <input
                      type="text"
                      placeholder="Optional"
                      value={form.guardianName}
                      onChange={(e) => updateField('guardianName', e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label>Relation with Student</label>
                    <input
                      type="text"
                      placeholder="e.g. Uncle, Aunt"
                      value={form.guardianRelation}
                      onChange={(e) => updateField('guardianRelation', e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label>Emergency Contact Name</label>
                    <input
                      type="text"
                      placeholder="Emergency contact person"
                      value={form.emergencyContactName}
                      onChange={(e) => updateField('emergencyContactName', e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label>Emergency Contact Phone</label>
                    <input
                      type="tel"
                      placeholder="Emergency phone"
                      value={form.emergencyContactPhone}
                      onChange={(e) => updateField('emergencyContactPhone', e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Accordion 6: Bank Details */}
          <div className="accordion-section">
            <button
              type="button"
              className="accordion-trigger"
              onClick={() => toggleSection('bank')}
            >
              {openSections.bank ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
              <span>Bank Details</span>
            </button>
            {openSections.bank && (
              <div className="accordion-body">
                <div className="form-grid-4">
                  <div className="form-field">
                    <label>Account Holder Name</label>
                    <input
                      type="text"
                      placeholder="Name as per bank passbook"
                      value={form.accountHolderName}
                      onChange={(e) => updateField('accountHolderName', e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label>Bank Name</label>
                    <input
                      type="text"
                      placeholder="e.g. State Bank of India"
                      value={form.bankName}
                      onChange={(e) => updateField('bankName', e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label>Branch Name</label>
                    <input
                      type="text"
                      placeholder="Branch name"
                      value={form.branchName}
                      onChange={(e) => updateField('branchName', e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label>Account Number</label>
                    <input
                      type="text"
                      placeholder="Bank account number"
                      value={form.accountNumber}
                      onChange={(e) => updateField('accountNumber', e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label>IFSC Code</label>
                    <input
                      type="text"
                      placeholder="e.g. SBIN0000454"
                      value={form.ifscCode}
                      onChange={(e) => updateField('ifscCode', e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="form-actions-bar">
            <button
              type="button"
              className="btn-secondary-student"
              onClick={() => {
                setForm(EMPTY_FORM)
                setErrors({})
              }}
            >
              Reset Form
            </button>
            <div className="form-actions-right">
              <button
                type="button"
                className="btn-secondary-student"
                onClick={() => setView('directory')}
              >
                Cancel
              </button>
              <button type="submit" className="btn-primary-student">
                <UserPlus size={16} /> Register Student
              </button>
            </div>
          </div>
        </form>
      )}
        </>
      )}

    </div>
  )
}
