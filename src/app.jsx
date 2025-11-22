import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom/client'; // Updated for React 18
import './styles/main.css';
import { createSequentialFilename, isImageFile, formatFileSize } from './utils/fileUtils';

// --- HELPER FUNCTIONS (Moved from csvUtils since we removed that file) ---
const calculateAge = (dateOfBirth) => {
  if (!dateOfBirth) return '';
  const today = new Date();
  const birthDate = new Date(dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
};

const formatCurrency = (amount) => {
  if (!amount || isNaN(amount)) return '0.00';
  return parseFloat(amount).toFixed(2);
};

const calculateBalance = (totalDue, totalPaid) => {
  const due = parseFloat(totalDue) || 0;
  const paid = parseFloat(totalPaid) || 0;
  return due - paid;
};

const generatePatientId = (existingPatients) => {
  if (!existingPatients || existingPatients.length === 0) return 'P000001';
  const maxId = existingPatients.reduce((max, patient) => {
    const idNumber = parseInt(patient.patient_id?.replace('P', '') || '0');
    return Math.max(max, idNumber);
  }, 0);
  return `P${String(maxId + 1).padStart(6, '0')}`;
};

const validatePatientData = (patient) => {
  const errors = [];
  if (!patient.first_name || patient.first_name.trim() === '') errors.push('الاسم الأول مطلوب');
  if (!patient.last_name || patient.last_name.trim() === '') errors.push('اسم العائلة مطلوب');
  if (!patient.phone_primary || patient.phone_primary.trim() === '') errors.push('رقم الهاتف الرئيسي مطلوب');
  return errors;
};

// --- COMPONENTS ---

const TeethSelector = ({ selectedTeeth = [], onChange, readOnly = false }) => {
  const handleToothClick = (id) => {
    if (readOnly) return;
    const newSelection = selectedTeeth.includes(id)
      ? selectedTeeth.filter(t => t !== id)
      : [...selectedTeeth, id];
    onChange(newSelection);
  };

  const renderTooth = (id, label) => {
    const isSelected = selectedTeeth.includes(id);
    return (
      <div 
        key={id}
        onClick={() => handleToothClick(id)}
        className={`tooth ${isSelected ? 'selected' : ''} ${readOnly ? 'readonly' : ''}`}
        title={`Tooth ${id}`}
      >
        <div className="tooth-shape"></div>
        <span className="tooth-label">{label}</span>
      </div>
    );
  };

  return (
    <div className="teeth-chart">
      <div className="teeth-row-label">الفك العلوي (Upper)</div>
      <div className="teeth-row">
        {[...Array(16)].map((_, i) => renderTooth(i + 1, i + 1))}
      </div>
      <div className="teeth-divider"></div>
      <div className="teeth-row">
        {[...Array(16)].map((_, i) => renderTooth(32 - i, 32 - i))}
      </div>
      <div className="teeth-row-label">الفك السفلي (Lower)</div>
    </div>
  );
};

const PatientForm = ({ patient, onSave, onCancel }) => {
  const getInitialAge = () => {
    if (patient && patient.date_of_birth) {
      return calculateAge(patient.date_of_birth);
    }
    return '';
  };

  const [age, setAge] = useState(getInitialAge());
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    preferred_name: '',
    gender: 'M',
    initial_diagnosis: '',
    phone_primary: '',
    address: '',
    email: '',
    occupation: '',
    notes: '',
    total_due: '0.00',
    total_paid: '0.00',
    ...patient
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    let derivedDob = '';
    if (age) {
      const currentYear = new Date().getFullYear();
      const birthYear = currentYear - parseInt(age);
      derivedDob = `${birthYear}-01-01`;
    } else if (patient && patient.date_of_birth) {
       derivedDob = patient.date_of_birth;
    }

    onSave({ ...formData, date_of_birth: derivedDob });
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2 className="modal-title">{patient ? 'تعديل بيانات المريض' : 'إضافة مريض جديد'}</h2>
          <button className="close-button" onClick={onCancel}>×</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">الاسم الأول *</label>
              <input type="text" name="first_name" className="form-input" value={formData.first_name} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label className="form-label">اسم العائلة *</label>
              <input type="text" name="last_name" className="form-input" value={formData.last_name} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label className="form-label">الاسم المفضل</label>
              <input type="text" name="preferred_name" className="form-input" value={formData.preferred_name} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label className="form-label">الجنس</label>
              <select name="gender" className="form-select" value={formData.gender} onChange={handleChange}>
                <option value="M">ذكر</option>
                <option value="F">أنثى</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">العمر (بالسنوات)</label>
              <input type="number" className="form-input" value={age} onChange={(e) => setAge(e.target.value)} placeholder="مثال: 35" min="0" max="120" />
            </div>
            <div className="form-group">
              <label className="form-label">التشخيص المبدئي</label>
              <input type="text" name="initial_diagnosis" className="form-input" value={formData.initial_diagnosis} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label className="form-label">الهاتف الرئيسي *</label>
              <input type="tel" name="phone_primary" className="form-input" value={formData.phone_primary} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label className="form-label">العنوان</label>
              <input type="text" name="address" className="form-input" value={formData.address} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label className="form-label">البريد الإلكتروني</label>
              <input type="email" name="email" className="form-input" value={formData.email} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label className="form-label">المهنة</label>
              <input type="text" name="occupation" className="form-input" value={formData.occupation} onChange={handleChange} />
            </div>
            {!patient && (
              <>
                <div className="form-group">
                  <label className="form-label">رصيد سابق (مستحق)</label>
                  <input type="number" step="0.01" name="total_due" className="form-input" value={formData.total_due} onChange={handleChange} />
                </div>
                <div className="form-group">
                  <label className="form-label">رصيد سابق (مدفوع)</label>
                  <input type="number" step="0.01" name="total_paid" className="form-input" value={formData.total_paid} onChange={handleChange} />
                </div>
              </>
            )}
          </div>
          <div className="form-group">
            <label className="form-label">ملاحظات</label>
            <textarea name="notes" className="form-textarea" value={formData.notes} onChange={handleChange} rows="4" />
          </div>
          <div className="button-group">
            <button type="submit" className="btn btn-primary">حفظ</button>
            <button type="button" className="btn btn-secondary" onClick={onCancel}>إلغاء</button>
          </div>
        </form>
      </div>
    </div>
  );
};

const AddPaymentModal = ({ patient, onSavePayment, onCancel }) => {
  const [paymentData, setPaymentData] = useState({
    amount: "",
    type: "نقد",
    notes: "",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setPaymentData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSavePayment(paymentData);
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2 className="modal-title">إضافة دفعة جديدة</h2>
          <button className="close-button" onClick={onCancel}>×</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">المبلغ *</label>
            <input type="number" name="amount" className="form-input" value={paymentData.amount} onChange={handleChange} required step="0.01" />
          </div>
          <div className="form-group">
            <label className="form-label">نوع الدفعة</label>
            <select name="type" className="form-select" value={paymentData.type} onChange={handleChange}>
              <option value="نقد">نقد</option>
              <option value="بطاقة ائتمان">بطاقة ائتمان</option>
              <option value="تحويل بنكي">تحويل بنكي</option>
              <option value="شيك">شيك</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">ملاحظات</label>
            <textarea name="notes" className="form-textarea" value={paymentData.notes} onChange={handleChange} rows="3" />
          </div>
          <div className="button-group">
            <button type="submit" className="btn btn-primary">حفظ الدفعة</button>
            <button type="button" className="btn btn-secondary" onClick={onCancel}>إلغاء</button>
          </div>
        </form>
      </div>
    </div>
  );
};

const AddSessionModal = ({ patient, initialTeeth, onSaveSession, onCancel }) => {
  const [sessionData, setSessionData] = useState({
    session_notes: "",
    medications: "",
    next_appointment: "",
    doctor_notes: "",
  });
  
  const [selectedTeeth, setSelectedTeeth] = useState(initialTeeth || []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setSessionData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSaveSession({ ...sessionData, selectedTeeth: selectedTeeth });
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxHeight: '90vh', overflowY: 'auto' }}>
        <div className="modal-header">
          <h2 className="modal-title">إضافة جلسة متابعة جديدة</h2>
          <button className="close-button" onClick={onCancel}>×</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" style={{marginBottom: '10px', display: 'block'}}>
              مخطط الأسنان (حدد الأسنان المعالجة)
            </label>
            <TeethSelector selectedTeeth={selectedTeeth} onChange={setSelectedTeeth} />
          </div>
          <div className="form-group">
            <label className="form-label">ملاحظات الجلسة</label>
            <textarea name="session_notes" className="form-textarea" value={sessionData.session_notes} onChange={handleChange} rows="4" />
          </div>
          <div className="form-group">
            <label className="form-label">الأدوية الموصوفة</label>
            <textarea name="medications" className="form-textarea" value={sessionData.medications} onChange={handleChange} rows="3" />
          </div>
          <div className="form-group">
            <label className="form-label">الموعد القادم</label>
            <input type="date" name="next_appointment" className="form-input" value={sessionData.next_appointment} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label className="form-label">ملاحظات الطبيب</label>
            <textarea name="doctor_notes" className="form-textarea" value={sessionData.doctor_notes} onChange={handleChange} rows="3" />
          </div>
          <div className="button-group">
            <button type="submit" className="btn btn-primary">حفظ الجلسة</button>
            <button type="button" className="btn btn-secondary" onClick={onCancel}>إلغاء</button>
          </div>
        </form>
      </div>
    </div>
  );
};

const MedicalFollowupTab = ({ patient, appPath }) => {
  const [followupSessions, setFollowupSessions] = useState([]);
  const [showAddSession, setShowAddSession] = useState(false);

  useEffect(() => {
    loadFollowupSessions();
  }, [patient]);

  const loadFollowupSessions = async () => {
    try {
      const sessions = await window.electronAPI.getFollowup(patient.patient_id);
      setFollowupSessions(sessions || []);
    } catch (error) {
      console.error('Error loading followup sessions:', error);
    }
  };

  const handleAddSession = async (sessionData) => {
    try {
      const newSession = {
        session_id: `SES${Date.now()}`,
        patient_id: patient.patient_id,
        date: new Date().toISOString().split('T')[0],
        ...sessionData
      };

      const updatedSessions = [...followupSessions, newSession];
      const result = await window.electronAPI.saveFollowup(patient.patient_id, updatedSessions);
      
      if (result.success) {
        setFollowupSessions(updatedSessions);
        setShowAddSession(false);
      }
    } catch (error) {
      window.electronAPI.showMessageBox({ type: 'error', title: 'Error', message: 'Save failed' });
    }
  };

  const handleDeleteSession = async (sessionId) => {
    const confirm = await window.electronAPI.showMessageBox({
      type: 'question',
      title: 'تأكيد الحذف',
      message: 'هل أنت متأكد من حذف هذه الجلسة؟ لا يمكن التراجع عن هذا الإجراء.',
      buttons: ['نعم, احذف', 'إلغاء'],
      defaultId: 1
    });

    if (confirm.response === 0) {
      const updatedSessions = followupSessions.filter(s => s.session_id !== sessionId);
      const result = await window.electronAPI.saveFollowup(patient.patient_id, updatedSessions);
      if (result.success) {
        setFollowupSessions(updatedSessions);
      }
    }
  };

  const getLastSessionTeeth = () => {
    if (followupSessions.length === 0) return [];
    return followupSessions[followupSessions.length - 1].selectedTeeth || [];
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h3>المتابعة الطبية ({followupSessions.length} جلسة)</h3>
        <button className="btn btn-primary" onClick={() => setShowAddSession(true)}>
          إضافة جلسة جديدة
        </button>
      </div>
      
      {followupSessions.length === 0 ? (
        <div className="empty-state">
          <h4>لا توجد جلسات متابعة</h4>
          <p>ابدأ بإضافة جلسة متابعة طبية جديدة</p>
        </div>
      ) : (
        <div className="followup-sessions">
          {[...followupSessions].reverse().map((session, index) => (
            <div key={index} className="card" style={{ marginBottom: '20px', position: 'relative' }}>
              <button 
                onClick={() => handleDeleteSession(session.session_id)}
                style={{
                  position: 'absolute',
                  top: '15px',
                  left: '15px',
                  background: '#feb2b2',
                  color: '#c53030',
                  border: 'none',
                  borderRadius: '4px',
                  padding: '4px 8px',
                  cursor: 'pointer',
                  fontSize: '12px'
                }}
              >
                حذف الجلسة
              </button>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                <h4>جلسة {session.date}</h4>
              </div>
              <div style={{ marginBottom: '15px' }}>
                <TeethSelector selectedTeeth={session.selectedTeeth || []} readOnly={true} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '15px' }}>
                {session.session_notes && (
                  <div>
                    <strong>ملاحظات الجلسة:</strong>
                    <p style={{ background: '#f7fafc', padding: '10px', borderRadius: '8px' }}>{session.session_notes}</p>
                  </div>
                )}
                {session.medications && (
                  <div>
                    <strong>الأدوية:</strong>
                    <p style={{ background: '#f7fafc', padding: '10px', borderRadius: '8px' }}>{session.medications}</p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      
      {showAddSession && (
        <AddSessionModal
          patient={patient}
          initialTeeth={getLastSessionTeeth()}
          onSaveSession={handleAddSession}
          onCancel={() => setShowAddSession(false)}
        />
      )}
    </div>
  );
};

const PatientFilesTab = ({ patient, appPath }) => {
  const [files, setFiles] = useState([]);

  useEffect(() => {
    loadPatientFiles();
  }, [patient]);

  const loadPatientFiles = async () => {
    try {
      const attachmentDir = `${appPath}/${patient.attachments_folder}`;
      const fileList = await window.electronAPI.listFiles(attachmentDir);
      setFiles(fileList.filter(f => !f.isDirectory));
    } catch (error) {
      console.error('Error loading patient files:', error);
    }
  };

  const handleFileUpload = async () => {
    try {
      const selectedFile = await window.electronAPI.selectFile();
      if (selectedFile) {
        const fileName = selectedFile.split('/').pop();
        const sequence = files.length + 1;
        const newFileName = createSequentialFilename(fileName, sequence);
        const destPath = `${appPath}/${patient.attachments_folder}${newFileName}`;
        
        const success = await window.electronAPI.saveFile(selectedFile, destPath);
        if (success) {
          loadPatientFiles();
        }
      }
    } catch (error) {
      console.error('Error uploading file:', error);
    }
  };

  const handleFileOpen = async (filePath) => {
    await window.electronAPI.openFile(filePath);
  };

  const handleFileDelete = async (filePath) => {
    const result = await window.electronAPI.showMessageBox({
      type: 'question',
      title: 'تأكيد الحذف',
      message: 'هل أنت متأكد من حذف هذا الملف؟',
      buttons: ['نعم', 'لا'],
      defaultId: 1,
    });

    if (result.response === 0) {
      const success = await window.electronAPI.deleteFile(filePath);
      if (success) {
        loadPatientFiles();
      }
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h3>ملفات المريض ({files.length})</h3>
        <button className="btn btn-primary" onClick={handleFileUpload}>
          تحميل ملف
        </button>
      </div>
      
      {files.length === 0 ? (
        <div className="empty-state">
          <h4>لا توجد ملفات</h4>
          <p>قم بتحميل ملفات المريض مثل الأشعة والتقارير الطبية</p>
        </div>
      ) : (
        <div className="file-list">
          {files.map((file, index) => (
            <div key={index} className="file-item">
              <div className="file-info">
                <div className="file-icon">
                  {isImageFile(file.name) ? '🖼️' : '📄'}
                </div>
                <div>
                  <div className="file-name">{file.name}</div>
                  <div style={{ fontSize: '14px', color: '#718096' }}>
                    {formatFileSize(file.size)} • {new Date(file.modified).toLocaleDateString('ar-AE')}
                  </div>
                </div>
              </div>
              <div className="file-actions">
                <button className="btn btn-secondary" onClick={() => handleFileOpen(file.path)}>عرض</button>
                <button className="btn btn-danger" onClick={() => handleFileDelete(file.path)}>حذف</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const PatientPaymentsTab = ({ patient, payments, onAddPayment }) => {
  const balance = calculateBalance(patient.total_due, patient.total_paid);
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h3>السجل المالي</h3>
        <button className="btn btn-primary" onClick={onAddPayment}>إضافة دفعة</button>
      </div>
      <div className="card" style={{ marginBottom: '20px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '20px', textAlign: 'center' }}>
          <div>
            <div style={{ fontSize: '24px', fontWeight: '600', color: '#e53e3e' }}>{formatCurrency(patient.total_due)} ل.س</div>
            <div style={{ color: '#718096' }}>المستحق</div>
          </div>
          <div>
            <div style={{ fontSize: '24px', fontWeight: '600', color: '#38a169' }}>{formatCurrency(patient.total_paid)} ل.س</div>
            <div style={{ color: '#718096' }}>المدفوع</div>
          </div>
          <div>
            <div style={{ fontSize: '24px', fontWeight: '600', color: balance > 0 ? '#e53e3e' : '#38a169' }}>
              {formatCurrency(Math.abs(balance))} ل.س
            </div>
            <div style={{ color: '#718096' }}>الرصيد</div>
          </div>
        </div>
      </div>
      {payments.length === 0 ? (
        <div className="empty-state">
          <h4>لا توجد مدفوعات</h4>
          <p>لم يتم تسجيل أي مدفوعات لهذا المريض بعد</p>
        </div>
      ) : (
        <table className="patients-table">
          <thead>
            <tr>
              <th>التاريخ</th>
              <th>المبلغ</th>
              <th>النوع</th>
              <th>ملاحظات</th>
            </tr>
          </thead>
          <tbody>
            {payments.map((payment, index) => (
              <tr key={index}>
                <td>{payment.date}</td>
                <td>{formatCurrency(payment.amount)} ل.س</td>
                <td>{payment.type}</td>
                <td>{payment.notes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

const PatientNotesTab = ({ patient }) => (
  <div>
    <h3 style={{ marginBottom: '20px' }}>ملاحظات المريض</h3>
    <div className="form-group">
      <textarea className="form-textarea" value={patient.notes || ''} readOnly rows="10" style={{ minHeight: '200px' }} placeholder="لا توجد ملاحظات" />
    </div>
  </div>
);

const PatientInfoTab = ({ patient, onEdit }) => (
  <div>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
      <h3>المعلومات الشخصية</h3>
      <button className="btn btn-primary" onClick={onEdit}>تعديل</button>
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '15px' }}>
      <div><strong>الاسم الأول:</strong> {patient.first_name}</div>
      <div><strong>اسم العائلة:</strong> {patient.last_name}</div>
      <div><strong>الاسم المفضل:</strong> {patient.preferred_name}</div>
      <div><strong>الجنس:</strong> {patient.gender === 'M' ? 'ذكر' : 'أنثى'}</div>
      <div>
        <strong>العمر:</strong> {calculateAge(patient.date_of_birth)} سنة 
        <span style={{color: '#718096', fontSize: '0.9em'}}> (مواليد: {patient.date_of_birth?.split('-')[0]})</span>
      </div>
      <div><strong>التشخيص المبدئي:</strong> {patient.initial_diagnosis}</div>
      <div><strong>الهاتف الرئيسي:</strong> {patient.phone_primary}</div>
      <div><strong>العنوان:</strong> {patient.address}</div>
      <div><strong>تاريخ التسجيل:</strong> {patient.registration_date}</div>
      <div><strong>آخر زيارة:</strong> {patient.last_visit_date}</div>
    </div>
  </div>
);

const PatientDetails = ({ patient, payments, activeTab, onTabChange, onClose, onEdit, appPath, onAddPayment }) => {
  const balance = calculateBalance(patient.total_due, patient.total_paid);
  const age = calculateAge(patient.date_of_birth);

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: '800px' }}>
        <div className="modal-header">
          <h2 className="modal-title">
            {patient.preferred_name || `${patient.first_name} ${patient.last_name}`}
          </h2>
          <button className="close-button" onClick={onClose}>×</button>
        </div>
        <div className="card" style={{ marginBottom: '20px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
            <div><strong>معرف المريض:</strong> {patient.patient_id}</div>
            <div><strong>العمر:</strong> {age} سنة</div>
            <div><strong>الهاتف:</strong> {patient.phone_primary}</div>
            <div>
              <strong>الرصيد:</strong> 
              <span className={balance > 0 ? 'balance-negative' : balance < 0 ? 'balance-positive' : 'balance-zero'}>
                {formatCurrency(Math.abs(balance))} ل.س
              </span>
            </div>
          </div>
        </div>
        <div className="tabs-container">
          <div className="tabs-nav">
            <button className={`tab-button ${activeTab === 'info' ? 'active' : ''}`} onClick={() => onTabChange('info')}>معلومات عامة</button>
            <button className={`tab-button ${activeTab === 'files' ? 'active' : ''}`} onClick={() => onTabChange('files')}>الملفات</button>
            <button className={`tab-button ${activeTab === 'payments' ? 'active' : ''}`} onClick={() => onTabChange('payments')}>السجل المالي</button>
            <button className={`tab-button ${activeTab === 'notes' ? 'active' : ''}`} onClick={() => onTabChange('notes')}>ملاحظات</button>
            <button className={`tab-button ${activeTab === 'followup' ? 'active' : ''}`} onClick={() => onTabChange('followup')}>المتابعة الطبية</button>
          </div>
          <div className="tab-content">
            {activeTab === 'info' && <PatientInfoTab patient={patient} onEdit={onEdit} />}
            {activeTab === 'files' && <PatientFilesTab patient={patient} appPath={appPath} />}
            {activeTab === 'payments' && <PatientPaymentsTab patient={patient} payments={payments} onAddPayment={onAddPayment} />}
            {activeTab === 'notes' && <PatientNotesTab patient={patient} />}
            {activeTab === 'followup' && <MedicalFollowupTab patient={patient} appPath={appPath} />}
          </div>
        </div>
      </div>
    </div>
  );
};

// --- MAIN APP COMPONENT ---

const App = () => {
  const [patients, setPatients] = useState([]);
  const [payments, setPayments] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [showAddPatient, setShowAddPatient] = useState(false);
  const [showPatientDetails, setShowPatientDetails] = useState(false);
  const [showAddPaymentModal, setShowAddPaymentModal] = useState(false);
  const [activeTab, setActiveTab] = useState('info');
  const [appPath, setAppPath] = useState('');
  const [loading, setLoading] = useState(true);

  const initializeApp = async () => {
    try {
      const dataPath = await window.electronAPI.getAppPath();
      setAppPath(dataPath);
      await window.electronAPI.createDirectory(`${dataPath}/data/attachments`);
      await loadData();
    } catch (error) {
      console.error('Error initializing app:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadData = async () => {
    const loadedPatients = await window.electronAPI.getPatients();
    const loadedPayments = await window.electronAPI.getPayments();
    setPatients(loadedPatients || []);
    setPayments(loadedPayments || []);
  };

  useEffect(() => {
    initializeApp();
    
    const handleWheel = (e) => {
      if (document.activeElement.type === "number") {
        document.activeElement.blur();
      }
    };
    window.addEventListener("wheel", handleWheel);
    return () => {
      window.removeEventListener("wheel", handleWheel);
    };
  }, []);

  const filteredPatients = patients.filter(patient => {
    const searchLower = searchTerm.toLowerCase();
    return (
      patient.first_name?.toLowerCase().includes(searchLower) ||
      patient.last_name?.toLowerCase().includes(searchLower) ||
      patient.preferred_name?.toLowerCase().includes(searchLower) ||
      patient.initial_diagnosis?.toLowerCase().includes(searchLower) ||
      patient.phone_primary?.includes(searchTerm)
    );
  });

  const handleAddPatient = () => {
    setSelectedPatient(null);
    setShowAddPatient(true);
  };

  const handleEditPatient = (patient) => {
    setSelectedPatient(patient);
    setShowAddPatient(true);
  };

  const handleViewPatient = (patient) => {
    setSelectedPatient(patient);
    setActiveTab('info');
    setShowPatientDetails(true);
  };

  const handleShowAddPayment = (patient) => {
    setSelectedPatient(patient);
    setShowAddPaymentModal(true);
  };

  const handleSavePatient = async (patientData) => {
    try {
      const errors = validatePatientData(patientData);
      if (errors.length > 0) {
        await window.electronAPI.showMessageBox({ type: 'error', title: 'خطأ', message: errors.join('\n') });
        return;
      }

      let dataToSave = { ...patientData };
      if (!selectedPatient) {
         dataToSave.patient_id = generatePatientId(patients);
         dataToSave.registration_date = new Date().toISOString().split('T')[0];
         dataToSave.attachments_folder = `data/attachments/${dataToSave.patient_id}/`;
         dataToSave.active = '1';
         await window.electronAPI.createDirectory(`${appPath}/${dataToSave.attachments_folder}`);
      }

      const result = await window.electronAPI.savePatient(dataToSave);
      
      if (result.success) {
        await loadData();
        setShowAddPatient(false);
        setSelectedPatient(null);
        await window.electronAPI.showMessageBox({ type: 'info', title: 'نجاح', message: 'تم حفظ بيانات المريض بنجاح' });
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      window.electronAPI.showMessageBox({ type: 'error', title: 'خطأ في الحفظ', message: 'فشل الحفظ.\n' + error.message });
    }
  };

  const handleSavePayment = async (paymentData) => {
    try {
      const newPayment = {
        payment_id: `PAY${Date.now()}`,
        patient_id: selectedPatient.patient_id,
        date: new Date().toISOString().split("T")[0],
        amount: parseFloat(paymentData.amount).toFixed(2),
        type: paymentData.type,
        notes: paymentData.notes,
      };

      const result = await window.electronAPI.addPayment(newPayment);
      if (result.success) {
        await loadData();
        setShowAddPaymentModal(false);
        setSelectedPatient(null);
      }
    } catch (error) {
      console.error("Error saving payment:", error);
    }
  };

  // Placeholder functions for buttons not yet implemented
  const handlePlaceholder = async (title) => {
    await window.electronAPI.showMessageBox({
      type: 'info',
      title: title,
      message: 'وظيفة قيد التنفيذ.',
    });
  };

  if (loading) {
    return (
      <div className="app-container">
        <div className="loading"><h2>جاري تحميل التطبيق...</h2></div>
      </div>
    );
  }

  return (
    <div className="app-container">
      <header className="header">
        <h1>تطبيق RAM GHASSAN</h1>
        <p>مسجّل المرضى المحلي والآمن</p>
      </header>

      <div className="action-bar">
        <div className="search-container">
          <input
            type="text"
            className="search-input"
            placeholder="ابحث باسم المريض أو التشخيص أو الهاتف..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="button-group">
          <button className="btn btn-primary" onClick={handleAddPatient}>إضافة مريض جديد</button>
          <button className="btn btn-secondary" onClick={() => handlePlaceholder('نسخ احتياطي')}>نسخ احتياطي</button>
          <button className="btn btn-secondary" onClick={() => handlePlaceholder('استعادة')}>استعادة</button>
          <button className="btn btn-secondary" onClick={() => handlePlaceholder('تصدير CSV')}>تصدير CSV</button>
          <button className="btn btn-secondary" onClick={() => handlePlaceholder('الإعدادات')}>الإعدادات</button>
          <button className="btn btn-secondary" onClick={() => handlePlaceholder('حول')}>حول</button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">قائمة المرضى ({filteredPatients.length})</h2>
        </div>
        
        {filteredPatients.length === 0 ? (
          <div className="empty-state">
            <h3>لا توجد مرضى</h3>
            <p>ابدأ بإضافة مريض جديد لرؤية البيانات هنا</p>
          </div>
        ) : (
          <table className="patients-table">
            <thead>
              <tr>
                <th>الاسم الكامل</th>
                <th>رقم المريض</th>
                <th>رقم الهاتف</th>
                <th>العمر</th>
                <th>آخر زيارة</th>
                <th>الرصيد</th>
                <th>الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filteredPatients.map((patient) => {
                const balance = calculateBalance(patient.total_due, patient.total_paid);
                const balanceClass = balance > 0 ? 'balance-negative' : balance < 0 ? 'balance-positive' : 'balance-zero';
                return (
                  <tr key={patient.patient_id}>
                    <td className="patient-name">{patient.preferred_name || `${patient.first_name} ${patient.last_name}`}</td>
                    <td className="patient-id">{patient.patient_id}</td>
                    <td>{patient.phone_primary}</td>
                    <td>{calculateAge(patient.date_of_birth)}</td>
                    <td>{patient.last_visit_date}</td>
                    <td className={balanceClass}>{formatCurrency(Math.abs(balance))} ل.س</td>
                    <td>
                      <div className="button-group">
                        <button className="btn btn-primary" onClick={() => handleViewPatient(patient)}>عرض</button>
                        <button className="btn btn-secondary" onClick={() => handleEditPatient(patient)}>تعديل</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {showAddPatient && (
        <PatientForm
          patient={selectedPatient}
          onSave={handleSavePatient}
          onCancel={() => { setShowAddPatient(false); setSelectedPatient(null); }}
        />
      )}

      {showPatientDetails && selectedPatient && (
        <PatientDetails
          patient={selectedPatient}
          payments={payments?.filter(p => p.patient_id === selectedPatient.patient_id) || []}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          onClose={() => { setShowPatientDetails(false); setSelectedPatient(null); }}
          onEdit={() => { setShowPatientDetails(false); handleEditPatient(selectedPatient); }}
          appPath={appPath}
          onAddPayment={() => handleShowAddPayment(selectedPatient)}
        />
      )}

      {showAddPaymentModal && selectedPatient && (
        <AddPaymentModal
          patient={selectedPatient}
          onSavePayment={handleSavePayment}
          onCancel={() => { setShowAddPaymentModal(false); setSelectedPatient(null); }}
        />
      )}
    </div>
  );
};

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);