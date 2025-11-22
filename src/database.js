// database.js
const fs = require('fs');
const path = require('path');
const { app } = require('electron');

class Database {
  constructor() {
    this.userDataPath = app.getPath('userData');
    this.dataDir = path.join(this.userDataPath, 'data');
    this.backupDir = path.join(this.userDataPath, 'backups');
    this.files = {
      patients: path.join(this.dataDir, 'patients.json'),
      payments: path.join(this.dataDir, 'payments.json'),
      // Legacy paths for migration
      patientsCsv: path.join(this.dataDir, 'patients.csv'),
      paymentsCsv: path.join(this.dataDir, 'payments.csv')
    };
    
    this.state = {
      patients: [],
      payments: []
    };

    this.init();
  }

  init() {
    // Ensure directories exist
    if (!fs.existsSync(this.dataDir)) fs.mkdirSync(this.dataDir, { recursive: true });
    if (!fs.existsSync(this.backupDir)) fs.mkdirSync(this.backupDir, { recursive: true });

    // Load data or migrate from CSV
    this.loadData();
  }

  // --- SAFETY NET 1: MIGRATION ---
  csvToJson(csvText) {
    if (!csvText) return [];
    const lines = csvText.trim().split('\n');
    if (lines.length < 2) return [];
    const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
    const result = [];

    for (let i = 1; i < lines.length; i++) {
      // Simple regex parse to handle quotes
      const matches = lines[i].match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g);
      if (!matches) continue;
      const row = {};
      headers.forEach((h, idx) => {
        let val = matches[idx] || '';
        val = val.replace(/^"|"$/g, '').replace(/""/g, '"'); // Unescape
        row[h] = val;
      });
      result.push(row);
    }
    return result;
  }

  loadData() {
    // 1. Try loading JSON (Primary Storage)
    try {
      if (fs.existsSync(this.files.patients)) {
        this.state.patients = JSON.parse(fs.readFileSync(this.files.patients, 'utf8'));
      } else if (fs.existsSync(this.files.patientsCsv)) {
        console.log('Migrating Patients CSV to JSON...');
        const csv = fs.readFileSync(this.files.patientsCsv, 'utf8');
        this.state.patients = this.csvToJson(csv);
        this.save('patients'); // Immediate save to JSON
      }

      if (fs.existsSync(this.files.payments)) {
        this.state.payments = JSON.parse(fs.readFileSync(this.files.payments, 'utf8'));
      } else if (fs.existsSync(this.files.paymentsCsv)) {
        console.log('Migrating Payments CSV to JSON...');
        const csv = fs.readFileSync(this.files.paymentsCsv, 'utf8');
        this.state.payments = this.csvToJson(csv);
        this.save('payments');
      }
    } catch (e) {
      console.error("CRITICAL ERROR LOADING DATA:", e);
      // If JSON is corrupt, we might want to look for a backup here
    }
  }

  // --- SAFETY NET 2 & 3: BACKUPS & ATOMIC WRITES ---
  save(type) {
    const filePath = this.files[type];
    const data = this.state[type];
    const tempPath = `${filePath}.tmp`;
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupPath = path.join(this.backupDir, `${type}_${timestamp}.bak`);

    try {
      // 1. Create a backup of the CURRENT file before overwriting
      if (fs.existsSync(filePath)) {
        fs.copyFileSync(filePath, backupPath);
        
        // Clean up old backups (keep last 50)
        const backups = fs.readdirSync(this.backupDir)
          .filter(f => f.startsWith(type))
          .sort()
          .reverse();
        if (backups.length > 50) {
          backups.slice(50).forEach(f => fs.unlinkSync(path.join(this.backupDir, f)));
        }
      }

      // 2. Atomic Write: Write to temp file first
      fs.writeFileSync(tempPath, JSON.stringify(data, null, 2));

      // 3. Rename temp file to actual file (Atomic operation)
      fs.renameSync(tempPath, filePath);
      
      return true;
    } catch (err) {
      console.error(`FAILED TO SAVE ${type}:`, err);
      return false;
    }
  }

  // --- PUBLIC API ---

  getAll(type) {
    return this.state[type] || [];
  }

  // Update or Insert a Patient
  upsertPatient(patientData) {
    const index = this.state.patients.findIndex(p => p.patient_id === patientData.patient_id);
    
    if (index >= 0) {
      // Update existing (Merge to preserve fields not in form)
      this.state.patients[index] = { ...this.state.patients[index], ...patientData };
    } else {
      // Insert new
      this.state.patients.push(patientData);
    }
    
    return this.save('patients');
  }

  addPayment(paymentData) {
    this.state.payments.push(paymentData);
    // Also update patient totals automatically
    const pIndex = this.state.patients.findIndex(p => p.patient_id === paymentData.patient_id);
    if (pIndex >= 0) {
      const currentPaid = parseFloat(this.state.patients[pIndex].total_paid || 0);
      const amount = parseFloat(paymentData.amount || 0);
      this.state.patients[pIndex].total_paid = (currentPaid + amount).toFixed(2);
      this.save('patients'); // Save updated patient total
    }
    
    return this.save('payments');
  }
  
  getPatientFollowup(patientId) {
    const jsonPath = path.join(this.dataDir, `followup_${patientId}.json`);
    const csvPath = path.join(this.dataDir, `followup_${patientId}.csv`);

    try {
      // 1. Try JSON first
      if (fs.existsSync(jsonPath)) {
        return JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
      }
      
      // 2. Migrate legacy CSV if exists
      if (fs.existsSync(csvPath)) {
        console.log(`Migrating Followup for ${patientId}...`);
        const csv = fs.readFileSync(csvPath, 'utf8');
        const data = this.csvToJson(csv);
        // Save immediately to JSON for next time
        this.savePatientFollowup(patientId, data); 
        return data;
      }
    } catch (e) {
      console.error(`Error loading followup for ${patientId}:`, e);
    }

    return []; // Return empty if nothing found
  }

  savePatientFollowup(patientId, sessions) {
    const filePath = path.join(this.dataDir, `followup_${patientId}.json`);
    const tempPath = `${filePath}.tmp`;
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    
    // Unique backup folder for followups so we don't clutter the main backup folder
    const backupDir = path.join(this.backupDir, 'followups');
    if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir, { recursive: true });
    
    const backupPath = path.join(backupDir, `${patientId}_${timestamp}.bak`);

    try {
      // 1. Backup existing file
      if (fs.existsSync(filePath)) {
        fs.copyFileSync(filePath, backupPath);
      }

      // 2. Atomic Write
      fs.writeFileSync(tempPath, JSON.stringify(sessions, null, 2));
      fs.renameSync(tempPath, filePath);
      
      return true;
    } catch (err) {
      console.error(`FAILED TO SAVE FOLLOWUP ${patientId}:`, err);
      return false;
    }
  }
}

module.exports = new Database();