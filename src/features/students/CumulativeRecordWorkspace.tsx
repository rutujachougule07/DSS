import { useMemo, useState } from 'react'
import { ArrowLeft, CheckCircle2, Eye, FileText, Printer, Save, Trash2, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import './StudentWorkspace.css'

const CLASSES = ['Nursery', 'LKG', 'UKG', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th', '12th']
const DIVISIONS = ['A', 'B', 'C', 'D']
const MONTHS = ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr']
const SECTIONS = [
  { id: 'cover', label: 'Cover Page' },
  { id: 'personal', label: 'Personal Info' },
  { id: 'family', label: 'Family Info' },
  { id: 'previous', label: 'Previous School' },
  { id: 'academic', label: 'Academic Performance' },
  { id: 'attendance', label: 'Attendance' },
  { id: 'facilities', label: 'Govt Facilities' },
] as const

type SectionId = (typeof SECTIONS)[number]['id']

interface CumulativeRecord {
  studentId: string
  registerNo: string
  studentName: string
  className: string
  division: string
  academicYear: string
  dob: string
  gender: string
  bloodGroup: string
  aadharNo: string
  pen: string
  saralId: string
  address: string
  phone: string
  fatherName: string
  fatherOccupation: string
  fatherIncome: string
  fatherPhone: string
  motherName: string
  motherOccupation: string
  motherPhone: string
  guardianName: string
  previousSchool: string
  previousClass: string
  tcNumber: string
  academicNotes: string
  marks: Record<string, { marathi: string; english: string; maths: string; science: string; social: string; grade: string }>
  attendance: Record<string, { workingDays: string; presentDays: string }>
  facilities: {
    scholarship: string
    uniform: string
    textbooks: string
    mdm: string
    bicycle: string
    remarks: string
  }
}

const emptyRecord = (): CumulativeRecord => ({
  studentId: '',
  registerNo: '',
  studentName: '',
  className: '1st',
  division: 'A',
  academicYear: '2026-27',
  dob: '',
  gender: '',
  bloodGroup: '',
  aadharNo: '',
  pen: '',
  saralId: '',
  address: '',
  phone: '',
  fatherName: '',
  fatherOccupation: '',
  fatherIncome: '',
  fatherPhone: '',
  motherName: '',
  motherOccupation: '',
  motherPhone: '',
  guardianName: '',
  previousSchool: '',
  previousClass: '',
  tcNumber: '',
  academicNotes: '',
  marks: Object.fromEntries(
    CLASSES.map((c) => [c, { marathi: '', english: '', maths: '', science: '', social: '', grade: '' }])
  ),
  attendance: Object.fromEntries(MONTHS.map((m) => [m, { workingDays: '', presentDays: '' }])),
  facilities: {
    scholarship: 'No',
    uniform: 'No',
    textbooks: 'No',
    mdm: 'Yes',
    bicycle: 'No',
    remarks: '',
  },
})

export function CumulativeRecordWorkspace() {
  const navigate = useNavigate()
  const [classFilter, setClassFilter] = useState('All')
  const [divFilter, setDivFilter] = useState('All')
  const [searchQuery, setSearchQuery] = useState('')
  const [activeSection, setActiveSection] = useState<SectionId>('cover')
  const [showForm, setShowForm] = useState(false)
  const [previewMode, setPreviewMode] = useState(false)
  const [banner, setBanner] = useState('')

  const students = useMemo(() => {
    try {
      const raw = localStorage.getItem('dss_students_v2')
      return raw ? (JSON.parse(raw) as Array<Record<string, string>>) : []
    } catch {
      return []
    }
  }, [])

  const [records, setRecords] = useState<Record<string, CumulativeRecord>>(() => {
    try {
      const raw = localStorage.getItem('studentCumulativeRecords')
      return raw ? JSON.parse(raw) : {}
    } catch {
      return {}
    }
  })

  const [form, setForm] = useState<CumulativeRecord>(emptyRecord)

  const filteredStudents = students.filter((s) => {
    const matchCls = classFilter === 'All' || s.currentClass === classFilter
    const matchDiv = divFilter === 'All' || s.division === divFilter
    const name = `${s.firstName || ''} ${s.middleName || ''} ${s.lastName || ''} ${s.registerNo || ''}`.toLowerCase()
    const matchQ = !searchQuery.trim() || name.includes(searchQuery.trim().toLowerCase())
    return matchCls && matchDiv && matchQ
  })

  const selectStudent = (id: string) => {
    if (!id) {
      setForm(emptyRecord())
      return
    }
    if (records[id]) {
      setForm(records[id])
      return
    }
    const s = students.find((x) => x.id === id)
    if (!s) return
    const base = emptyRecord()
    setForm({
      ...base,
      studentId: s.id,
      registerNo: s.registerNo || '',
      studentName: `${s.firstName || ''} ${s.middleName ? `${s.middleName} ` : ''}${s.lastName || ''}`.trim(),
      className: s.currentClass || '1st',
      division: s.division || 'A',
      academicYear: s.educationalYear || '2026-27',
      dob: s.dob || '',
      gender: s.gender || '',
      bloodGroup: s.bloodGroup || '',
      aadharNo: s.aadharNo || '',
      pen: s.pen || '',
      saralId: s.saralId || '',
      address: s.currentAddress || '',
      phone: s.phone || '',
      fatherName: s.fatherName || '',
      fatherOccupation: s.fatherOccupation || '',
      fatherPhone: s.fatherPhone || '',
      motherName: s.motherName || '',
      motherOccupation: s.motherOccupation || '',
      motherPhone: s.motherPhone || '',
      guardianName: s.guardianName || '',
      previousSchool: s.previousSchool || '',
      previousClass: s.previousClass || '',
      tcNumber: s.tcNumber || '',
    })
  }

  const persistRecords = (next: Record<string, CumulativeRecord>) => {
    setRecords(next)
    try {
      localStorage.setItem('studentCumulativeRecords', JSON.stringify(next))
    } catch {
      // ignore
    }
  }

  const handleSave = () => {
    const key = form.studentId || form.registerNo || `rec-${Date.now()}`
    const updated = { ...form, studentId: key }
    persistRecords({ ...records, [key]: updated })
    setForm(updated)
    setBanner('Cumulative record saved successfully!')
  }

  const handleDelete = () => {
    if (!form.studentId || !records[form.studentId]) return
    const next = { ...records }
    delete next[form.studentId]
    persistRecords(next)
    setForm(emptyRecord())
    setBanner('Cumulative record deleted.')
  }

  return (
    <div className="module-workspace-page">
      <div className="breadcrumbs file-header-actions">
        <button
          type="button"
          onClick={() => {
            if (previewMode) { setPreviewMode(false); return }
            if (showForm) { setShowForm(false); return }
            navigate(-1)
          }}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', background: 'none', border: 'none', padding: 0, color: 'inherit', font: 'inherit', cursor: 'pointer' }}
        >
          <ArrowLeft size={15} /> Back
        </button>
      </div>

      <div className="workspace-heading file-header-actions" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div className="workspace-icon tone-blue">
            <FileText size={24} />
          </div>
          <div className="workspace-title">
            <div className="eyebrow">STUDENT DEVELOPMENT</div>
            <h1>
              विद्यार्थी संचिका | Student Cumulative Record<span className="title-period">.</span>
            </h1>
            <p className="page-intro">
              One year-wise record for each student, combining school data with teacher observations.
            </p>
          </div>
        </div>
        {!showForm && (
          <button
            type="button"
            className="btn-primary-student"
            onClick={() => {
              setForm(emptyRecord())
              setShowForm(true)
            }}
          >
            + Create New Sanchika
          </button>
        )}
      </div>

      {banner && (
        <div className="student-success-banner file-header-actions" style={{ marginBottom: '1rem' }}>
          <CheckCircle2 size={18} />
          <span>{banner}</span>
          <button type="button" onClick={() => setBanner('')} aria-label="Dismiss">
            <X size={15} />
          </button>
        </div>
      )}

      {!showForm ? (
        <div className="student-directory-card" style={{ padding: '1.25rem 1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div>
              <h3 style={{ margin: '0 0 0.2rem', color: '#0f172a' }}>Student records</h3>
              <p style={{ margin: 0, fontSize: '0.84rem', color: '#64748b' }}>Select a class and division to view, update, or export student cumulative records.</p>
            </div>
            <span className="student-count-pill">{filteredStudents.length} students</span>
          </div>

          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
            <select value={classFilter} onChange={(e) => setClassFilter(e.target.value)} style={{ padding: '0.45rem 0.65rem', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#fff' }}>
              <option value="All">All Classes</option>
              {CLASSES.map((c) => <option key={c} value={c}>Class {c}</option>)}
            </select>
            <select value={divFilter} onChange={(e) => setDivFilter(e.target.value)} style={{ padding: '0.45rem 0.65rem', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#fff' }}>
              <option value="All">All Divisions</option>
              {DIVISIONS.map((d) => <option key={d} value={d}>Div {d}</option>)}
            </select>
            <input
              type="text"
              placeholder="Search student by name or admission no."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ padding: '0.45rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', flex: 1, minWidth: '200px' }}
            />
            <button type="button" className="btn-secondary-student" onClick={() => { setClassFilter('All'); setDivFilter('All'); setSearchQuery('') }}>
              Clear filters
            </button>
          </div>

          <div className="student-table-wrap">
            <table className="student-table">
              <thead>
                <tr>
                  <th>Student Name</th>
                  <th>ID / Reg No</th>
                  <th>Class</th>
                  <th>Division</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.length === 0 ? (
                  <tr><td colSpan={5} style={{ textAlign: 'center', color: '#64748b', padding: '1.5rem' }}>No students found.</td></tr>
                ) : filteredStudents.map((s) => (
                  <tr key={s.id}>
                    <td><strong>{s.firstName} {s.middleName ? `${s.middleName} ` : ''}{s.lastName}</strong></td>
                    <td className="mono-cell">{s.registerNo || '—'}</td>
                    <td>{s.currentClass || '—'}</td>
                    <td>{s.division || '—'}</td>
                    <td>
                      <button
                        type="button"
                        className="btn-primary-student"
                        style={{ padding: '0.35rem 0.75rem', fontSize: '0.82rem' }}
                        onClick={() => {
                          selectStudent(s.id)
                          setShowForm(true)
                        }}
                      >
                        {records[s.id] ? 'Open / Edit' : '+ Create'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <>
      {/* Top Student Selection & Actions */}
      <div className="student-directory-card file-header-actions" style={{ padding: '1rem 1.25rem', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', flex: 1, minWidth: '260px' }}>
            <select value={classFilter} onChange={(e) => setClassFilter(e.target.value)} style={{ padding: '0.45rem 0.65rem', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#fff' }}>
              <option value="All">All Classes</option>
              {CLASSES.map((c) => <option key={c} value={c}>Class {c}</option>)}
            </select>
            <select value={divFilter} onChange={(e) => setDivFilter(e.target.value)} style={{ padding: '0.45rem 0.65rem', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#fff' }}>
              <option value="All">All Divisions</option>
              {DIVISIONS.map((d) => <option key={d} value={d}>Div {d}</option>)}
            </select>
            <input
              type="text"
              placeholder="Search Name or GR No..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ padding: '0.45rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '6px', minWidth: '180px' }}
            />
            <select
              value={form.studentId}
              onChange={(e) => selectStudent(e.target.value)}
              style={{ padding: '0.45rem 0.65rem', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#fff', minWidth: '220px' }}
            >
              <option value="">-- Select Student ({filteredStudents.length}) --</option>
              {filteredStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.registerNo} - {s.firstName} {s.lastName} ({s.currentClass}-{s.division})
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button type="button" className="btn-primary-student" onClick={handleSave}>
              <Save size={15} /> Save
            </button>
            <button type="button" className="btn-secondary-student" onClick={() => setPreviewMode((p) => !p)}>
              <Eye size={15} /> {previewMode ? 'Edit Mode' : 'Preview'}
            </button>
            <button type="button" className="btn-secondary-student" onClick={() => window.print()}>
              <Printer size={15} /> Print PDF
            </button>
            {form.studentId && records[form.studentId] && (
              <button type="button" className="icon-btn danger" title="Delete Record" onClick={handleDelete}>
                <Trash2 size={15} />
              </button>
            )}
          </div>
        </div>
      </div>

      {previewMode ? (
        <div className="student-directory-card student-admission-print-area" style={{ padding: '1.75rem', maxWidth: '900px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', borderBottom: '2px solid #0f4c81', paddingBottom: '0.85rem', marginBottom: '1.25rem' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#64748b', letterSpacing: '0.06em' }}>NORTHSTAR SCHOOL</div>
            <h2 style={{ margin: '0.2rem 0', color: '#0f4c81' }}>STUDENT CUMULATIVE RECORD</h2>
            <div style={{ fontSize: '0.88rem', color: '#334155' }}>
              Academic Year: <strong>{form.academicYear}</strong> · Register No: <strong>{form.registerNo || '—'}</strong> · Class: <strong>{form.className} - {form.division}</strong>
            </div>
          </div>

          <div className="file-sections">
            <div className="file-section">
              <h3>1. Personal Information</h3>
              <div className="detail-grid-3">
                <div><span>Student Name</span><strong>{form.studentName || '—'}</strong></div>
                <div><span>DOB</span><strong>{form.dob || '—'}</strong></div>
                <div><span>Gender</span><strong>{form.gender || '—'}</strong></div>
                <div><span>Blood Group</span><strong>{form.bloodGroup || '—'}</strong></div>
                <div><span>Aadhar No</span><strong>{form.aadharNo || '—'}</strong></div>
                <div><span>PEN / SARAL</span><strong>{form.pen || form.saralId || '—'}</strong></div>
                <div className="span-2"><span>Address</span><strong>{form.address || '—'}</strong></div>
                <div><span>Contact</span><strong>{form.phone || '—'}</strong></div>
              </div>
            </div>

            <div className="file-section">
              <h3>2. Family Information</h3>
              <div className="detail-grid-3">
                <div><span>Father Name</span><strong>{form.fatherName || '—'}</strong></div>
                <div><span>Occupation</span><strong>{form.fatherOccupation || '—'}</strong></div>
                <div><span>Annual Income</span><strong>{form.fatherIncome || '—'}</strong></div>
                <div><span>Mother Name</span><strong>{form.motherName || '—'}</strong></div>
                <div><span>Mother Phone</span><strong>{form.motherPhone || '—'}</strong></div>
                <div><span>Guardian</span><strong>{form.guardianName || '—'}</strong></div>
              </div>
            </div>

            <div className="file-section">
              <h3>3. Previous School &amp; Government Facilities</h3>
              <div className="detail-grid-3">
                <div><span>Previous School</span><strong>{form.previousSchool || '—'}</strong></div>
                <div><span>Previous Class</span><strong>{form.previousClass || '—'}</strong></div>
                <div><span>TC Number</span><strong>{form.tcNumber || '—'}</strong></div>
                <div><span>Scholarship</span><strong>{form.facilities.scholarship}</strong></div>
                <div><span>Uniform / Textbooks</span><strong>{form.facilities.uniform} / {form.facilities.textbooks}</strong></div>
                <div><span>MDM / Bicycle</span><strong>{form.facilities.mdm} / {form.facilities.bicycle}</strong></div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="student-directory-card" style={{ padding: '1.25rem 1.5rem' }}>
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.75rem', marginBottom: '1.25rem' }}>
            {SECTIONS.map((sec) => (
              <button
                key={sec.id}
                type="button"
                className={activeSection === sec.id ? 'btn-primary-student' : 'btn-secondary-student'}
                style={{ fontSize: '0.84rem', padding: '0.45rem 0.85rem' }}
                onClick={() => setActiveSection(sec.id)}
              >
                {sec.label}
              </button>
            ))}
          </div>

          {activeSection === 'cover' && (
            <div className="cert-form-grid">
              <div className="cert-form-row"><label>Student Name</label><input type="text" value={form.studentName} onChange={(e) => setForm({ ...form, studentName: e.target.value })} /></div>
              <div className="cert-form-row"><label>Register No</label><input type="text" value={form.registerNo} onChange={(e) => setForm({ ...form, registerNo: e.target.value })} /></div>
              <div className="cert-form-row"><label>Class</label><input type="text" value={form.className} onChange={(e) => setForm({ ...form, className: e.target.value })} /></div>
              <div className="cert-form-row"><label>Division</label><input type="text" value={form.division} onChange={(e) => setForm({ ...form, division: e.target.value })} /></div>
              <div className="cert-form-row"><label>Academic Year</label><input type="text" value={form.academicYear} onChange={(e) => setForm({ ...form, academicYear: e.target.value })} /></div>
            </div>
          )}

          {activeSection === 'personal' && (
            <div className="cert-form-grid">
              <div className="cert-form-row"><label>DOB</label><input type="date" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} /></div>
              <div className="cert-form-row"><label>Gender</label><input type="text" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} /></div>
              <div className="cert-form-row"><label>Blood Group</label><input type="text" value={form.bloodGroup} onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })} /></div>
              <div className="cert-form-row"><label>Aadhar No</label><input type="text" value={form.aadharNo} onChange={(e) => setForm({ ...form, aadharNo: e.target.value })} /></div>
              <div className="cert-form-row"><label>PEN</label><input type="text" value={form.pen} onChange={(e) => setForm({ ...form, pen: e.target.value })} /></div>
              <div className="cert-form-row"><label>SARAL ID</label><input type="text" value={form.saralId} onChange={(e) => setForm({ ...form, saralId: e.target.value })} /></div>
              <div className="cert-form-row"><label>Address</label><input type="text" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
              <div className="cert-form-row"><label>Contact</label><input type="text" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            </div>
          )}

          {activeSection === 'family' && (
            <div className="cert-form-grid">
              <div className="cert-form-row"><label>Father Name</label><input type="text" value={form.fatherName} onChange={(e) => setForm({ ...form, fatherName: e.target.value })} /></div>
              <div className="cert-form-row"><label>Father Occupation</label><input type="text" value={form.fatherOccupation} onChange={(e) => setForm({ ...form, fatherOccupation: e.target.value })} /></div>
              <div className="cert-form-row"><label>Annual Income</label><input type="text" value={form.fatherIncome} onChange={(e) => setForm({ ...form, fatherIncome: e.target.value })} /></div>
              <div className="cert-form-row"><label>Father Phone</label><input type="text" value={form.fatherPhone} onChange={(e) => setForm({ ...form, fatherPhone: e.target.value })} /></div>
              <div className="cert-form-row"><label>Mother Name</label><input type="text" value={form.motherName} onChange={(e) => setForm({ ...form, motherName: e.target.value })} /></div>
              <div className="cert-form-row"><label>Mother Occupation</label><input type="text" value={form.motherOccupation} onChange={(e) => setForm({ ...form, motherOccupation: e.target.value })} /></div>
              <div className="cert-form-row"><label>Mother Phone</label><input type="text" value={form.motherPhone} onChange={(e) => setForm({ ...form, motherPhone: e.target.value })} /></div>
              <div className="cert-form-row"><label>Guardian Name</label><input type="text" value={form.guardianName} onChange={(e) => setForm({ ...form, guardianName: e.target.value })} /></div>
            </div>
          )}

          {activeSection === 'previous' && (
            <div className="cert-form-grid">
              <div className="cert-form-row"><label>Previous School</label><input type="text" value={form.previousSchool} onChange={(e) => setForm({ ...form, previousSchool: e.target.value })} /></div>
              <div className="cert-form-row"><label>Previous Class</label><input type="text" value={form.previousClass} onChange={(e) => setForm({ ...form, previousClass: e.target.value })} /></div>
              <div className="cert-form-row"><label>TC Number</label><input type="text" value={form.tcNumber} onChange={(e) => setForm({ ...form, tcNumber: e.target.value })} /></div>
              <div className="cert-form-row"><label>Academic Notes</label><input type="text" value={form.academicNotes} onChange={(e) => setForm({ ...form, academicNotes: e.target.value })} /></div>
            </div>
          )}

          {activeSection === 'academic' && (
            <div className="student-table-wrap">
              <table className="student-table">
                <thead>
                  <tr>
                    <th>Class</th>
                    <th>Marathi</th>
                    <th>English</th>
                    <th>Maths</th>
                    <th>Science</th>
                    <th>Social</th>
                    <th>Grade</th>
                  </tr>
                </thead>
                <tbody>
                  {CLASSES.map((cls) => (
                    <tr key={cls}>
                      <td><strong>{cls}</strong></td>
                      {(['marathi', 'english', 'maths', 'science', 'social', 'grade'] as const).map((subj) => (
                        <td key={subj}>
                          <input
                            type="text"
                            value={form.marks[cls]?.[subj] || ''}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                marks: { ...p.marks, [cls]: { ...p.marks[cls], [subj]: e.target.value } },
                              }))
                            }
                            style={{ width: '64px', padding: '0.3rem 0.45rem', border: '1px solid #cbd5e1', borderRadius: '4px' }}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeSection === 'attendance' && (
            <div className="student-table-wrap">
              <table className="student-table">
                <thead>
                  <tr>
                    <th>Month</th>
                    <th>Working Days</th>
                    <th>Present Days</th>
                  </tr>
                </thead>
                <tbody>
                  {MONTHS.map((m) => (
                    <tr key={m}>
                      <td><strong>{m}</strong></td>
                      <td>
                        <input
                          type="number"
                          value={form.attendance[m]?.workingDays || ''}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              attendance: { ...p.attendance, [m]: { ...p.attendance[m], workingDays: e.target.value } },
                            }))
                          }
                          style={{ width: '90px', padding: '0.3rem 0.45rem', border: '1px solid #cbd5e1', borderRadius: '4px' }}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          value={form.attendance[m]?.presentDays || ''}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              attendance: { ...p.attendance, [m]: { ...p.attendance[m], presentDays: e.target.value } },
                            }))
                          }
                          style={{ width: '90px', padding: '0.3rem 0.45rem', border: '1px solid #cbd5e1', borderRadius: '4px' }}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeSection === 'facilities' && (
            <div className="cert-form-grid">
              {(['scholarship', 'uniform', 'textbooks', 'mdm', 'bicycle'] as const).map((key) => (
                <div key={key} className="cert-form-row">
                  <label style={{ textTransform: 'capitalize' }}>{key === 'mdm' ? 'Mid-Day Meal (MDM)' : key}</label>
                  <select
                    value={form.facilities[key]}
                    onChange={(e) => setForm((p) => ({ ...p, facilities: { ...p.facilities, [key]: e.target.value } }))}
                  >
                    <option value="Yes">Yes</option>
                    <option value="No">No</option>
                  </select>
                </div>
              ))}
              <div className="cert-form-row">
                <label>Remarks</label>
                <input
                  type="text"
                  value={form.facilities.remarks}
                  onChange={(e) => setForm((p) => ({ ...p, facilities: { ...p.facilities, remarks: e.target.value } }))}
                />
              </div>
            </div>
          )}
        </div>
      )}
        </>
      )}
    </div>
  )
}
