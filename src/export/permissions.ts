// 权限辅助函数

import { createHash, createCipheriv, createDecipheriv, randomBytes } from 'crypto';

/**
 * 生成 SHA-256 哈希
 */
export function generateHash(data: string): string {
  return createHash('sha256').update(data).digest('hex');
}

/**
 * 生成访问令牌
 */
export function generateToken(payload: any): string {
  const secret = process.env.PERMISSION_SECRET || 'default-secret-key';
  const iv = randomBytes(16);
  const cipher = createCipheriv('aes-256-cbc', Buffer.from(secret.substring(0, 32)), iv);
  let encrypted = cipher.update(JSON.stringify(payload), 'utf-8', 'hex');
  encrypted += cipher.final('hex');
  return iv.toString('hex') + ':' + encrypted;
}

/**
 * 验证权限令牌
 */
export function verifyPermission(token: string): any {
  const secret = process.env.PERMISSION_SECRET || 'default-secret-key';
  const parts = token.split(':');
  if (parts.length !== 2) {
    return null;
  }
  const iv = Buffer.from(parts[0], 'hex');
  const encrypted = parts[1];
  try {
    const decipher = createDecipheriv('aes-256-cbc', Buffer.from(secret.substring(0, 32)), iv);
    let decrypted = decipher.update(encrypted, 'hex', 'utf-8');
    decrypted += decipher.final('utf-8');
    return JSON.parse(decrypted);
  } catch (e) {
    return null;
  }
}

/**
 * 生成密钥派生函数
 */
export function deriveKey(seed: string, salt: string): string {
  return generateHash(seed + salt);
}
