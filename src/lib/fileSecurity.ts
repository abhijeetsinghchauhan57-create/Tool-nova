/**
 * File Security & Validation Utility for ToolNova
 * Handles file extension, MIME type, magic bytes verification, filename sanitization, and path traversal prevention.
 */

// Dangerous executable and script file extensions
const DANGEROUS_EXTENSIONS = new Set([
  'exe', 'dll', 'bat', 'cmd', 'sh', 'php', 'phtml', 'php3', 'php4', 'php5', 'phps',
  'js', 'vbs', 'vbe', 'jse', 'wsf', 'wsh', 'scr', 'jar', 'com', 'msi', 'asp', 'aspx',
  'jsp', 'cgi', 'pl', 'py', 'rb', 'ps1', 'psm1', 'bash', 'csh', 'ksh', 'htm', 'html',
  'xhtml', 'svg', 'xml', 'swf', 'htaccess', 'env', 'ini', 'sh'
]);

// Allowed MIME types mapped to extensions
const SUPPORTED_MIME_TYPES: Record<string, string[]> = {
  pdf: ['application/pdf'],
  docx: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/msword'],
  doc: ['application/msword'],
  txt: ['text/plain'],
  csv: ['text/csv', 'application/csv'],
  png: ['image/png'],
  jpg: ['image/jpeg'],
  jpeg: ['image/jpeg'],
  webp: ['image/webp'],
  gif: ['image/gif'],
  zip: ['application/zip', 'application/x-zip-compressed']
};

/**
 * Sanitizes a filename by removing path traversal characters, control characters,
 * and generating a safe clean filename string.
 */
export function sanitizeFilename(filename: string): string {
  if (!filename) return 'unnamed_file';

  // Strip path information (e.g. /etc/passwd or C:\Windows\...)
  let name = filename.replace(/^.*[\\/]/, '');

  // Remove null bytes and non-printable characters
  name = name.replace(/[\x00-\x1F\x7F]/g, '');

  // Remove path traversal patterns
  name = name.replace(/\.\./g, '');

  // Replace multiple spaces or suspicious characters
  name = name.replace(/[^\w\.\-\s]/g, '_').trim();

  // Ensure reasonable length
  if (name.length > 100) {
    const extIndex = name.lastIndexOf('.');
    const ext = extIndex !== -1 ? name.substring(extIndex) : '';
    name = name.substring(0, 90) + ext;
  }

  return name || 'safe_file';
}

/**
 * Verifies if a file is safe based on extension, MIME type, size, and magic bytes.
 */
export async function validateFileSecurity(
  file: File,
  allowedTypes: string[] = ['pdf', 'docx', 'txt', 'jpg', 'jpeg', 'png', 'webp'],
  maxSizeBytes: number = 50 * 1024 * 1024
): Promise<{ valid: boolean; error?: string; sanitizedName: string }> {
  const sanitizedName = sanitizeFilename(file.name);

  // 1. Check File Size
  if (file.size <= 0) {
    return { valid: false, error: 'File is empty (0 bytes).', sanitizedName };
  }
  if (file.size > maxSizeBytes) {
    const maxMb = (maxSizeBytes / (1024 * 1024)).toFixed(0);
    return { valid: false, error: `File exceeds maximum allowed size of ${maxMb}MB.`, sanitizedName };
  }

  // 2. Check File Extension
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  if (!ext || DANGEROUS_EXTENSIONS.has(ext)) {
    return { valid: false, error: `Executable or potentially dangerous file extension (.${ext}) is prohibited.`, sanitizedName };
  }

  if (allowedTypes.length > 0 && !allowedTypes.includes(ext) && !allowedTypes.includes('*')) {
    return { valid: false, error: `Unsupported file type .${ext}. Allowed formats: ${allowedTypes.join(', ')}`, sanitizedName };
  }

  // 3. Verify Magic Bytes (File Signatures) where possible
  try {
    const magicValid = await verifyMagicBytes(file, ext);
    if (!magicValid) {
      return { valid: false, error: `File content header (magic bytes) does not match extension .${ext}. File may be corrupted or disguised.`, sanitizedName };
    }
  } catch (err) {
    console.warn('Magic byte validation skipped due to reading error:', err);
  }

  return { valid: true, sanitizedName };
}

/**
 * Reads initial bytes of file to verify signature matches expected header
 */
async function verifyMagicBytes(file: File, extension: string): Promise<boolean> {
  const slice = file.slice(0, 16);
  const buffer = await slice.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  if (bytes.length < 4) return true; // Too small to verify magic bytes safely

  switch (extension) {
    case 'pdf':
      // PDF magic bytes: %PDF (0x25 0x50 0x44 0x46)
      return bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;

    case 'png':
      // PNG magic bytes: 0x89 0x50 0x4E 0x47
      return bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47;

    case 'jpg':
    case 'jpeg':
      // JPEG magic bytes: 0xFF 0xD8 0xFF
      return bytes[0] === 0xFF && bytes[1] === 0xD8 && bytes[2] === 0xFF;

    case 'gif':
      // GIF magic bytes: GIF8 (0x47 0x49 0x46 0x38)
      return bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38;

    case 'zip':
    case 'docx':
    case 'xlsx':
    case 'pptx':
      // PK zip header: PK\x03\x04 (0x50 0x4B 0x03 0x04)
      return bytes[0] === 0x50 && bytes[1] === 0x4B && bytes[2] === 0x03 && bytes[3] === 0x04;

    default:
      return true; // For plain text, csv, etc., skip binary magic byte check
  }
}
