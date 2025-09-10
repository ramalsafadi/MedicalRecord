// CSV utility functions for patient data management

export const parseCSV = (csvText) => {
  if (!csvText || csvText.trim() === '') {
    return [];
  }

  const lines = csvText.trim().split('\n');
  if (lines.length === 0) {
    return [];
  }

  const headers = lines[0].split(',').map(header => header.trim().replace(/"/g, ''));
  const data = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim() === '') continue;

    const values = parseCSVLine(line);
    const row = {};
    
    headers.forEach((header, index) => {
      row[header] = values[index] || '';
    });
    
    data.push(row);
  }

  return data;
};

export const parseCSVLine = (line) => {
  const result = [];
  let current = '';
  let inQuotes = false;
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  
  result.push(current.trim());
  return result;
};

export const formatCSV = (data, headers) => {
  if (!data || data.length === 0) {
    return headers ? headers.join(',') + '\n' : '';
  }

  const csvHeaders = headers || Object.keys(data[0]);
  let csv = csvHeaders.join(',') + '\n';

  data.forEach(row => {
    const values = csvHeaders.map(header => {
      const value = row[header] || '';
      // Escape quotes and wrap in quotes if contains comma or quote
      if (value.includes(',') || value.includes('"') || value.includes('\n')) {
        return '"' + value.replace(/"/g, '""') + '"';
      }
      return value;
    });
    csv += values.join(',') + '\n';
  });

  return csv;
};

export const generatePatientId = (existingPatients) => {
  if (!existingPatients || existingPatients.length === 0) {
    return 'P000001';
  }

  const maxId = existingPatients.reduce((max, patient) => {
    const idNumber = parseInt(patient.patient_id?.replace('P', '') || '0');
    return Math.max(max, idNumber);
  }, 0);

  return `P${String(maxId + 1).padStart(6, '0')}`;
};

export const validatePatientData = (patient) => {
  const errors = [];

  if (!patient.first_name || patient.first_name.trim() === '') {
    errors.push('الاسم الأول مطلوب');
  }

  if (!patient.last_name || patient.last_name.trim() === '') {
    errors.push('اسم العائلة مطلوب');
  }

  if (!patient.phone_primary || patient.phone_primary.trim() === '') {
    errors.push('رقم الهاتف الرئيسي مطلوب');
  }

  if (patient.date_of_birth && !isValidDate(patient.date_of_birth)) {
    errors.push('تاريخ الميلاد غير صحيح');
  }

  return errors;
};

export const isValidDate = (dateString) => {
  const regex = /^\d{4}-\d{2}-\d{2}$/;
  if (!regex.test(dateString)) {
    return false;
  }

  const date = new Date(dateString);
  return date instanceof Date && !isNaN(date);
};

export const calculateAge = (dateOfBirth) => {
  if (!dateOfBirth || !isValidDate(dateOfBirth)) {
    return '';
  }

  const today = new Date();
  const birthDate = new Date(dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();

  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }

  return age;
};

export const formatCurrency = (amount) => {
  if (!amount || isNaN(amount)) {
    return '0.00';
  }
  return parseFloat(amount).toFixed(2);
};

export const calculateBalance = (totalDue, totalPaid) => {
  const due = parseFloat(totalDue) || 0;
  const paid = parseFloat(totalPaid) || 0;
  return due - paid;
};

