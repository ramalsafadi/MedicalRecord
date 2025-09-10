// File utility functions for attachment management

export const getFileExtension = (filename) => {
  return filename.split('.').pop().toLowerCase();
};

export const isImageFile = (filename) => {
  const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'];
  return imageExtensions.includes(getFileExtension(filename));
};

export const isPdfFile = (filename) => {
  return getFileExtension(filename) === 'pdf';
};

export const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

export const generateUniqueFilename = (originalName, existingFiles) => {
  const extension = getFileExtension(originalName);
  const baseName = originalName.replace(`.${extension}`, '');
  
  let counter = 1;
  let newName = originalName;
  
  while (existingFiles.some(file => file.name === newName)) {
    newName = `${baseName}_${counter}.${extension}`;
    counter++;
  }
  
  return newName;
};

export const createAttachmentPath = (patientId, filename) => {
  return `data/attachments/${patientId}/${filename}`;
};

export const getAttachmentDirectory = (patientId) => {
  return `data/attachments/${patientId}`;
};

export const sanitizeFilename = (filename) => {
  // Remove or replace invalid characters for Windows file names
  return filename
    .replace(/[<>:"/\\|?*]/g, '_')
    .replace(/\s+/g, '_')
    .toLowerCase();
};

export const createSequentialFilename = (originalName, sequence) => {
  const extension = getFileExtension(originalName);
  const sanitizedName = sanitizeFilename(originalName.replace(`.${extension}`, ''));
  return `${String(sequence).padStart(3, '0')}_${sanitizedName}.${extension}`;
};

