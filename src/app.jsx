import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import './styles/main.css';
import { parseCSV, formatCSV, generatePatientId, validatePatientData, calculateAge, calculateBalance, formatCurrency } from './utils/csvUtils';
import { createAttachmentPath, getAttachmentDirectory, createSequentialFilename, isImageFile, formatFileSize } from './utils/fileUtils';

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

  // Initialize app and load data
  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    try {
      // Get app data path
      const dataPath = await window.electronAPI.getAppPath();
      setAppPath(dataPath);

      // Create necessary directories
      await window.electronAPI.createDirectory(`${dataPath}/data`);
      await window.electronAPI.createDirectory(`${dataPath}/data/attachments`);
      await window.electronAPI.createDirectory(`${dataPath}/backups`);

      // Load patients and payments data
      await loadPatientsData(dataPath);
      await loadPaymentsData(dataPath);
    } catch (error) {
      console.error('Error initializing app:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadPatientsData = async (dataPath) => {
    try {
      const csvData = await window.electronAPI.readCSV(`${dataPath}/patients.csv`);
      if (csvData) {
        const parsedPatients = parseCSV(csvData);
        setPatients(parsedPatients);
      } else {
        // Create initial CSV file with headers
        const headers = 'patient_id,first_name,last_name,preferred_name,gender,date_of_birth,initial_diagnosis,passport_number,phone_primary,phone_secondary,address,city,postal_code,email,occupation,notes,registration_date,last_visit_date,total_due,total_paid,active,attachments_folder\n';
        await window.electronAPI.writeCSV(`${dataPath}/patients.csv`, headers);
      }
    } catch (error) {
      console.error('Error loading patients data:', error);
    }
  };

  const loadPaymentsData = async (dataPath) => {
    try {
      const csvData = await window.electronAPI.readCSV(`${dataPath}/payments.csv`);
      if (csvData) {
        const parsedPayments = parseCSV(csvData);
        setPayments(parsedPayments);
      } else {
        // Create initial payments CSV file
        const headers = 'payment_id,patient_id,date,amount,type,notes\n';
        await window.electronAPI.writeCSV(`${dataPath}/payments.csv`, headers);
      }
    } catch (error) {
      console.error('Error loading payments data:', error);
    }
  };

  const savePatientsData = async (updatedPatients) => {
    try {
      const headers = ['patient_id', 'first_name', 'last_name', 'preferred_name', 'gender', 'date_of_birth', 'initial_diagnosis', 'passport_number', 'phone_primary', 'phone_secondary', 'address', 'city', 'postal_code', 'email', 'occupation', 'notes', 'registration_date', 'last_visit_date', 'total_due', 'total_paid', 'active', 'attachments_folder'];
      const csvData = formatCSV(updatedPatients, headers);
      await window.electronAPI.writeCSV(`${appPath}/patients.csv`, csvData);
      setPatients(updatedPatients);
    } catch (error) {
      console.error('Error saving patients data:', error);
    }
  };

  const savePaymentsData = async (updatedPayments) => {
    try {
      const headers = ['payment_id', 'patient_id', 'date', 'amount', 'type', 'notes'];
      const csvData = formatCSV(updatedPayments, headers);
      await window.electronAPI.writeCSV(`${appPath}/payments.csv`, csvData);
      setPayments(updatedPayments);
    } catch (error) {
      console.error('Error saving payments data:', error);
    }
  };

  // Filter patients based on search term
  const filteredPatients = patients.filter(patient => {
    const searchLower = searchTerm.toLowerCase();
    return (
      patient.first_name?.toLowerCase().includes(searchLower) ||
      patient.last_name?.toLowerCase().includes(searchLower) ||
      patient.preferred_name?.toLowerCase().includes(searchLower) ||
      patient.initial_diagnosis?.toLowerCase().includes(searchLower) ||
      patient.passport_number?.toLowerCase().includes(searchLower) ||
      patient.phone_primary?.includes(searchTerm) ||
      patient.phone_secondary?.includes(searchTerm)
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

  const handleSavePayment = async (paymentData) => {
    try {
      const newPayment = {
        payment_id: `PAY${payments.length + 1}`,
        patient_id: selectedPatient.patient_id,
        date: new Date().toISOString().split("T")[0],
        amount: parseFloat(paymentData.amount).toFixed(2),
        type: paymentData.type,
        notes: paymentData.notes,
      };

      const updatedPayments = [...payments, newPayment];
      await savePaymentsData(updatedPayments);

      // Update patient's total_paid
      const updatedPatients = patients.map((p) =>
        p.patient_id === selectedPatient.patient_id
          ? { ...p, total_paid: (parseFloat(p.total_paid) + parseFloat(newPayment.amount)).toFixed(2) }
          : p
      );
      await savePatientsData(updatedPatients);

      setShowAddPaymentModal(false);
      setSelectedPatient(null);
    } catch (error) {
      console.error("Error saving payment:", error);
    }
  };

  const handleBackup = async () => {
    await window.electronAPI.showMessageBox({
      type: 'info',
      title: 'نسخ احتياطي',
      message: 'وظيفة النسخ الاحتياطي قيد التنفيذ.',
    });
  };

  const handleRestore = async () => {
    await window.electronAPI.showMessageBox({
      type: 'info',
      title: 'استعادة',
      message: 'وظيفة الاستعادة قيد التنفيذ.',
    });
  };

  const handleExportCSV = async () => {
    await window.electronAPI.showMessageBox({
      type: 'info',
      title: 'تصدير CSV',
      message: 'وظيفة تصدير CSV قيد التنفيذ.',
    });
  };

  const handleSettings = async () => {
    await window.electronAPI.showMessageBox({
      type: 'info',
      title: 'الإعدادات',
      message: 'وظيفة الإعدادات قيد التنفيذ.',
    });
  };

  const handleAbout = async () => {
    await window.electronAPI.showMessageBox({
      type: 'info',
      title: 'حول',
      message: 'وظيفة حول قيد التنفيذ.',
    });
  };

  const handleSavePatient = async (patientData) => {
    try {
      const errors = validatePatientData(patientData);
      if (errors.length > 0) {
        await window.electronAPI.showMessageBox({
          type: 'error',
          title: 'خطأ في البيانات',
          message: 'يرجى تصحيح الأخطاء التالية:\n' + errors.join('\n'),
        });
        return;
      }

      let updatedPatients;
      if (selectedPatient) {
        // Update existing patient
        updatedPatients = patients.map(p => 
          p.patient_id === selectedPatient.patient_id ? { ...patientData, patient_id: selectedPatient.patient_id } : p
        );
      } else {
        // Add new patient
        const newPatient = {
          ...patientData,
          patient_id: generatePatientId(patients),
          registration_date: new Date().toISOString().split('T')[0],
          last_visit_date: new Date().toISOString().split('T')[0],
          total_due: patientData.total_due || '0.00',
          total_paid: patientData.total_paid || '0.00',
          active: '1',
          attachments_folder: `data/attachments/${generatePatientId(patients)}/`
        };
        
        // Create patient attachments directory
        await window.electronAPI.createDirectory(`${appPath}/${newPatient.attachments_folder}`);
        
        updatedPatients = [...patients, newPatient];
      }

      await savePatientsData(updatedPatients);
      setShowAddPatient(false);
      setSelectedPatient(null);
    } catch (error) {
      console.error('Error saving patient:', error);
    }
  };

  if (loading) {
    return (
      <div className="app-container">
        <div className="loading">
          <h2>جاري تحميل التطبيق...</h2>
        </div>
      </div>
    );
  }

  return (
    <div className="app-container">
      {/* Header */}
      <header className="header">
        <h1>تطبيق RAM GHASSAN</h1>
        <p>مسجّل المرضى المحلي والآمن</p>
      </header>

      {/* Action Bar */}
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
          <button className="btn btn-primary" onClick={handleAddPatient}>
            إضافة مريض جديد
          </button>
          <button className="btn btn-secondary" onClick={handleBackup}>
            نسخ احتياطي
          </button>
          <button className="btn btn-secondary" onClick={handleRestore}>
            استعادة
          </button>
          <button className="btn btn-secondary" onClick={handleExportCSV}>
            تصدير CSV
          </button>
          <button className="btn btn-secondary" onClick={handleSettings}>
            الإعدادات
          </button>
          <button className="btn btn-secondary" onClick={handleAbout}>
            حول
          </button>
        </div>
      </div>

      {/* Patients List */}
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
                <th>تاريخ الميلاد</th>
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
                    <td className="patient-name">
                      {patient.preferred_name || `${patient.first_name} ${patient.last_name}`}
                    </td>
                    <td className="patient-id">{patient.patient_id}</td>
                    <td>{patient.phone_primary}</td>
                    <td>{patient.date_of_birth}</td>
                    <td>{calculateAge(patient.date_of_birth)}</td>
                    <td>{patient.last_visit_date}</td>
                    <td className={balanceClass}>
                      {formatCurrency(Math.abs(balance))} ل.س
                    </td>
                    <td>
                      <div className="button-group">
                        <button 
                          className="btn btn-primary"
                          onClick={() => handleViewPatient(patient)}
                        >
                          عرض
                        </button>
                        <button 
                          className="btn btn-secondary"
                          onClick={() => handleEditPatient(patient)}
                        >
                          تعديل
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Add/Edit Patient Modal */}
      {showAddPatient && (
        <PatientForm
          patient={selectedPatient}
          onSave={handleSavePatient}
          onCancel={() => {
            setShowAddPatient(false);
            setSelectedPatient(null);
          }}
        />
      )}

      {/* Patient Details Modal */}
      {showPatientDetails && selectedPatient && (
        <PatientDetails
          patient={selectedPatient}
          payments={payments?.filter(p => p.patient_id === selectedPatient.patient_id) || []}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          onClose={() => {
            setShowPatientDetails(false);
            setSelectedPatient(null);
          }}
          onEdit={() => {
            setShowPatientDetails(false);
            handleEditPatient(selectedPatient);
          }}
          appPath={appPath}
          onAddPayment={() => handleShowAddPayment(selectedPatient)}
        />
      )}

      {showAddPaymentModal && selectedPatient && (
        <AddPaymentModal
          patient={selectedPatient}
          onSavePayment={handleSavePayment}
          onCancel={() => {
            setShowAddPaymentModal(false);
            setSelectedPatient(null);
          }}
        />
      )}
    </div>
  );
};

// Patient Form Component
const PatientForm = ({ patient, onSave, onCancel }) => {
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    preferred_name: '',
    gender: 'M',
    date_of_birth: '',
    initial_diagnosis: '',
    passport_number: '',
    phone_primary: '',
    phone_secondary: '',
    address: '',
    city: '',
    postal_code: '',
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
    onSave(formData);
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2 className="modal-title">
            {patient ? 'تعديل بيانات المريض' : 'إضافة مريض جديد'}
          </h2>
          <button className="close-button" onClick={onCancel}>×</button>
        </div>
        
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">الاسم الأول *</label>
              <input
                type="text"
                name="first_name"
                className="form-input"
                value={formData.first_name}
                onChange={handleChange}
                required
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">اسم العائلة *</label>
              <input
                type="text"
                name="last_name"
                className="form-input"
                value={formData.last_name}
                onChange={handleChange}
                required
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">الاسم المفضل</label>
              <input
                type="text"
                name="preferred_name"
                className="form-input"
                value={formData.preferred_name}
                onChange={handleChange}
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">الجنس</label>
              <select
                name="gender"
                className="form-select"
                value={formData.gender}
                onChange={handleChange}
              >
                <option value="M">ذكر</option>
                <option value="F">أنثى</option>
              </select>
            </div>
            
            <div className="form-group">
              <label className="form-label">تاريخ الميلاد</label>
              <input
                type="date"
                name="date_of_birth"
                className="form-input"
                value={formData.date_of_birth}
                onChange={handleChange}
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">التشخيص المبدئي</label>
              <input
                type="text"
                name="initial_diagnosis"
                className="form-input"
                value={formData.initial_diagnosis}
                onChange={handleChange}
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">رقم الجواز</label>
              <input
                type="text"
                name="passport_number"
                className="form-input"
                value={formData.passport_number}
                onChange={handleChange}
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">الهاتف الرئيسي *</label>
              <input
                type="tel"
                name="phone_primary"
                className="form-input"
                value={formData.phone_primary}
                onChange={handleChange}
                required
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">الهاتف الثانوي</label>
              <input
                type="tel"
                name="phone_secondary"
                className="form-input"
                value={formData.phone_secondary}
                onChange={handleChange}
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">العنوان</label>
              <input
                type="text"
                name="address"
                className="form-input"
                value={formData.address}
                onChange={handleChange}
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">المدينة</label>
              <input
                type="text"
                name="city"
                className="form-input"
                value={formData.city}
                onChange={handleChange}
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">الرمز البريدي</label>
              <input
                type="text"
                name="postal_code"
                className="form-input"
                value={formData.postal_code}
                onChange={handleChange}
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">البريد الإلكتروني</label>
              <input
                type="email"
                name="email"
                className="form-input"
                value={formData.email}
                onChange={handleChange}
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">المهنة</label>
              <input
                type="text"
                name="occupation"
                className="form-input"
                value={formData.occupation}
                onChange={handleChange}
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">المبلغ المستحق</label>
              <input
                type="number"
                step="0.01"
                name="total_due"
                className="form-input"
                value={formData.total_due}
                onChange={handleChange}
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">المبلغ المدفوع</label>
              <input
                type="number"
                step="0.01"
                name="total_paid"
                className="form-input"
                value={formData.total_paid}
                onChange={handleChange}
              />
            </div>
          </div>
          
          <div className="form-group">
            <label className="form-label">ملاحظات</label>
            <textarea
              name="notes"
              className="form-textarea"
              value={formData.notes}
              onChange={handleChange}
              rows="4"
            />
          </div>
          
          <div className="button-group">
            <button type="submit" className="btn btn-primary">
              حفظ
            </button>
            <button type="button" className="btn btn-secondary" onClick={onCancel}>
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Patient Details Component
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
        
        {/* Patient Summary Card */}
        <div className="card" style={{ marginBottom: '20px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
            <div>
              <strong>معرف المريض:</strong> {patient.patient_id}
            </div>
            <div>
              <strong>العمر:</strong> {age} سنة
            </div>
            <div>
              <strong>الهاتف:</strong> {patient.phone_primary}
            </div>
            <div>
              <strong>الرصيد:</strong> 
              <span className={balance > 0 ? 'balance-negative' : balance < 0 ? 'balance-positive' : 'balance-zero'}>
                {formatCurrency(Math.abs(balance))} ل.س
              </span>
            </div>
          </div>
        </div>
        
        {/* Tabs */}
        <div className="tabs-container">
          <div className="tabs-nav">
            <button 
              className={`tab-button ${activeTab === 'info' ? 'active' : ''}`}
              onClick={() => onTabChange('info')}
            >
              معلومات عامة
            </button>
            <button 
              className={`tab-button ${activeTab === 'files' ? 'active' : ''}`}
              onClick={() => onTabChange('files')}
            >
              الملفات
            </button>
            <button 
              className={`tab-button ${activeTab === 'payments' ? 'active' : ''}`}
              onClick={() => onTabChange('payments')}
            >
              السجل المالي
            </button>
            <button 
              className={`tab-button ${activeTab === 'notes' ? 'active' : ''}`}
              onClick={() => onTabChange('notes')}
            >
              ملاحظات
            </button>
            <button 
              className={`tab-button ${activeTab === 'followup' ? 'active' : ''}`}
              onClick={() => onTabChange('followup')}
            >
              المتابعة الطبية
            </button>
          </div>
          
          <div className="tab-content">
            {activeTab === 'info' && (
              <PatientInfoTab patient={patient} onEdit={onEdit} />
            )}
            {activeTab === 'files' && (
              <PatientFilesTab patient={patient} appPath={appPath} />
            )}
            {activeTab === 'payments' && (
              <PatientPaymentsTab patient={patient} payments={payments} onAddPayment={onAddPayment} />
            )}
            {activeTab === 'notes' && (
              <PatientNotesTab patient={patient} />
            )}
            {activeTab === 'followup' && (
              <MedicalFollowupTab patient={patient} appPath={appPath} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// Patient Info Tab
const PatientInfoTab = ({ patient, onEdit }) => (
  <div>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
      <h3>المعلومات الشخصية</h3>
      <button className="btn btn-primary" onClick={onEdit}>
        تعديل
      </button>
    </div>
    
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '15px' }}>
      <div><strong>الاسم الأول:</strong> {patient.first_name}</div>
      <div><strong>اسم العائلة:</strong> {patient.last_name}</div>
      <div><strong>الاسم المفضل:</strong> {patient.preferred_name}</div>
      <div><strong>الجنس:</strong> {patient.gender === 'M' ? 'ذكر' : 'أنثى'}</div>
      <div><strong>تاريخ الميلاد:</strong> {patient.date_of_birth}</div>
      <div><strong>التشخيص المبدئي:</strong> {patient.initial_diagnosis}</div>
      <div><strong>رقم الجواز:</strong> {patient.passport_number}</div>
      <div><strong>الهاتف الرئيسي:</strong> {patient.phone_primary}</div>
      <div><strong>الهاتف الثانوي:</strong> {patient.phone_secondary}</div>
      <div><strong>العنوان:</strong> {patient.address}</div>
      <div><strong>المدينة:</strong> {patient.city}</div>
      <div><strong>الرمز البريدي:</strong> {patient.postal_code}</div>
      <div><strong>البريد الإلكتروني:</strong> {patient.email}</div>
      <div><strong>المهنة:</strong> {patient.occupation}</div>
      <div><strong>تاريخ التسجيل:</strong> {patient.registration_date}</div>
      <div><strong>آخر زيارة:</strong> {patient.last_visit_date}</div>
    </div>
  </div>
);

// Patient Files Tab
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
                  {/* The only change is adding className="file-name" here */}
                  <div className="file-name">{file.name}</div>
                  <div style={{ fontSize: '14px', color: '#718096' }}>
                    {formatFileSize(file.size)} • {new Date(file.modified).toLocaleDateString('ar-AE')}
                  </div>
                </div>
              </div>
              <div className="file-actions">
                <button 
                  className="btn btn-secondary"
                  onClick={() => handleFileOpen(file.path)}
                >
                  عرض
                </button>
                <button 
                  className="btn btn-danger"
                  onClick={() => handleFileDelete(file.path)}
                >
                  حذف
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// Patient Payments Tab
const PatientPaymentsTab = ({ patient, payments, onAddPayment }) => {
  const balance = calculateBalance(patient.total_due, patient.total_paid);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h3>السجل المالي</h3>
        <button className="btn btn-primary" onClick={onAddPayment}>
          إضافة دفعة
        </button>
      </div>
      
      {/* Financial Summary */}
      <div className="card" style={{ marginBottom: '20px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '20px', textAlign: 'center' }}>
          <div>
            <div style={{ fontSize: '24px', fontWeight: '600', color: '#e53e3e' }}>
              {formatCurrency(patient.total_due)} ل.س
            </div>
            <div style={{ color: '#718096' }}>المستحق</div>
          </div>
          <div>
            <div style={{ fontSize: '24px', fontWeight: '600', color: '#38a169' }}>
              {formatCurrency(patient.total_paid)} ل.س
            </div>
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
      
      {/* Payments List */}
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

// Patient Notes Tab
const PatientNotesTab = ({ patient }) => (
  <div>
    <h3 style={{ marginBottom: '20px' }}>ملاحظات المريض</h3>
    <div className="form-group">
      <textarea
        className="form-textarea"
        value={patient.notes || ''}
        readOnly
        rows="10"
        style={{ minHeight: '200px' }}
        placeholder="لا توجد ملاحظات"
      />
    </div>
  </div>
);

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);




// Add Payment Modal Component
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
          <h2 className="modal-title">إضافة دفعة جديدة لـ {patient.preferred_name || `${patient.first_name} ${patient.last_name}`}</h2>
          <button className="close-button" onClick={onCancel}>×</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">المبلغ *</label>
            <input
              type="number"
              name="amount"
              className="form-input"
              value={paymentData.amount}
              onChange={handleChange}
              required
              step="0.01"
            />
          </div>
          <div className="form-group">
            <label className="form-label">نوع الدفعة</label>
            <select
              name="type"
              className="form-select"
              value={paymentData.type}
              onChange={handleChange}
            >
              <option value="نقد">نقد</option>
              <option value="بطاقة ائتمان">بطاقة ائتمان</option>
              <option value="تحويل بنكي">تحويل بنكي</option>
              <option value="شيك">شيك</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">ملاحظات</label>
            <textarea
              name="notes"
              className="form-textarea"
              value={paymentData.notes}
              onChange={handleChange}
              rows="3"
            />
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



// Medical Follow-up Tab Component
const MedicalFollowupTab = ({ patient, appPath }) => {
  const [followupSessions, setFollowupSessions] = useState([]);
  const [showAddSession, setShowAddSession] = useState(false);

  useEffect(() => {
    loadFollowupSessions();
  }, [patient]);

  const loadFollowupSessions = async () => {
    try {
      const followupPath = `${appPath}/data/followup_${patient.patient_id}.csv`;
      const csvData = await window.electronAPI.readCSV(followupPath);
      if (csvData) {
        const parsedSessions = parseCSV(csvData);
        setFollowupSessions(parsedSessions);
      } else {
        // Create initial followup CSV file
        const headers = 'session_id,patient_id,date,session_notes,medications,next_appointment,doctor_notes\n';
        await window.electronAPI.writeCSV(followupPath, headers);
      }
    } catch (error) {
      console.error('Error loading followup sessions:', error);
    }
  };

  const saveFollowupSessions = async (updatedSessions) => {
    try {
      const followupPath = `${appPath}/data/followup_${patient.patient_id}.csv`;
      const headers = ['session_id', 'patient_id', 'date', 'session_notes', 'medications', 'next_appointment', 'doctor_notes'];
      const csvData = formatCSV(updatedSessions, headers);
      await window.electronAPI.writeCSV(followupPath, csvData);
      setFollowupSessions(updatedSessions);
    } catch (error) {
      console.error('Error saving followup sessions:', error);
    }
  };

  const handleAddSession = async (sessionData) => {
    try {
      const newSession = {
        session_id: `SES${followupSessions.length + 1}`,
        patient_id: patient.patient_id,
        date: new Date().toISOString().split('T')[0],
        session_notes: sessionData.session_notes,
        medications: sessionData.medications,
        next_appointment: sessionData.next_appointment,
        doctor_notes: sessionData.doctor_notes,
      };

      const updatedSessions = [...followupSessions, newSession];
      await saveFollowupSessions(updatedSessions);
      setShowAddSession(false);
    } catch (error) {
      console.error('Error adding session:', error);
    }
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
          <p>ابدأ بإضافة جلسة متابعة طبية جديدة لتتبع حالة المريض</p>
        </div>
      ) : (
        <div className="followup-sessions">
          {followupSessions.map((session, index) => (
            <div key={index} className="card" style={{ marginBottom: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                <h4>جلسة {session.session_id}</h4>
                <span style={{ color: '#718096', fontSize: '14px' }}>{session.date}</span>
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '15px' }}>
                <div>
                  <strong>ملاحظات الجلسة:</strong>
                  <p style={{ margin: '5px 0', padding: '10px', background: '#f7fafc', borderRadius: '8px' }}>
                    {session.session_notes || 'لا توجد ملاحظات'}
                  </p>
                </div>
                
                <div>
                  <strong>الأدوية:</strong>
                  <p style={{ margin: '5px 0', padding: '10px', background: '#f7fafc', borderRadius: '8px' }}>
                    {session.medications || 'لا توجد أدوية محددة'}
                  </p>
                </div>
                
                <div>
                  <strong>الموعد القادم:</strong>
                  <p style={{ margin: '5px 0', padding: '10px', background: '#f7fafc', borderRadius: '8px' }}>
                    {session.next_appointment || 'لم يتم تحديد موعد'}
                  </p>
                </div>
                
                <div>
                  <strong>ملاحظات الطبيب:</strong>
                  <p style={{ margin: '5px 0', padding: '10px', background: '#f7fafc', borderRadius: '8px' }}>
                    {session.doctor_notes || 'لا توجد ملاحظات إضافية'}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      
      {showAddSession && (
        <AddSessionModal
          patient={patient}
          onSaveSession={handleAddSession}
          onCancel={() => setShowAddSession(false)}
        />
      )}
    </div>
  );
};

// Add Session Modal Component
const AddSessionModal = ({ patient, onSaveSession, onCancel }) => {
  const [sessionData, setSessionData] = useState({
    session_notes: "",
    medications: "",
    next_appointment: "",
    doctor_notes: "",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setSessionData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSaveSession(sessionData);
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2 className="modal-title">إضافة جلسة متابعة جديدة لـ {patient.preferred_name || `${patient.first_name} ${patient.last_name}`}</h2>
          <button className="close-button" onClick={onCancel}>×</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">ملاحظات الجلسة</label>
            <textarea
              name="session_notes"
              className="form-textarea"
              value={sessionData.session_notes}
              onChange={handleChange}
              rows="4"
              placeholder="اكتب ملاحظات حول حالة المريض في هذه الجلسة..."
            />
          </div>
          
          <div className="form-group">
            <label className="form-label">الأدوية الموصوفة</label>
            <textarea
              name="medications"
              className="form-textarea"
              value={sessionData.medications}
              onChange={handleChange}
              rows="3"
              placeholder="اكتب الأدوية الموصوفة والجرعات..."
            />
          </div>
          
          <div className="form-group">
            <label className="form-label">الموعد القادم</label>
            <input
              type="date"
              name="next_appointment"
              className="form-input"
              value={sessionData.next_appointment}
              onChange={handleChange}
            />
          </div>
          
          <div className="form-group">
            <label className="form-label">ملاحظات الطبيب</label>
            <textarea
              name="doctor_notes"
              className="form-textarea"
              value={sessionData.doctor_notes}
              onChange={handleChange}
              rows="3"
              placeholder="ملاحظات إضافية من الطبيب..."
            />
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